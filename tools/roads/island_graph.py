"""Compile OSM out geom ways into ribbons with shared vertex coordinates.
All distances are game metres and the XY plane is east / south.
"""
from collections import Counter, defaultdict
from math import ceil
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree

WIDTH = dict(motorway=7.6,trunk=7.1,primary=6.6,secondary=6.0,tertiary=5.2,
             residential=4.5,unclassified=4.3,living_street=3.7,service=3.6)

def local(lat,lon):
    return round((lon-5.302267)*54440,2), round((60.808954-lat)*111420,2)

def number(text,fallback):
    try:
        return float(str(text).split(' ')[0].replace(',','.'))
    except ValueError:
        return fallback

def specs(t):
    k=t['highway']
    one=t.get('oneway','yes' if k=='motorway' or t.get('junction')=='roundabout' else 'no') in ('yes','1','-1','true')
    n=int(number(t.get('lanes'),0))
    w=WIDTH.get(k,4.8)
    if one:
        w=6.9 if n>=2 else 4.1
    elif n==1:
        w=min(w,4.5)
    elif n>1:
        w=max(w,5.9)
    w=round(max(3.2,min(8.2,number(t.get('width'),w))),1)
    return k,one,w,t.get('surface','') not in ('dirt','gravel','compacted','unpaved','ground','fine_gravel')

def speed(t):
    defaults={'residential':30,'living_street':20,'unclassified':50,'service':20,'motorway':80,'tertiary':60}
    v=number(t.get('maxspeed'),50 if t['highway'].endswith('_link') else defaults.get(t['highway'],80))
    return max(10,min(110,round(v)))

def flag(t):
    return 1 if t.get('tunnel') in ('yes','avalanche_protector') else 2 if t.get('bridge','no')!='no' else 0

def ribbon(i,chain,tags):
    # Keep exact junction positions. Smooth only inside each road, and
    # explicitly sample both ends of structures including short bridges.
    p=np.array(chain)
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    k,one,w,paved=specs(tags[0])
    step=3 if d[-1]<100 else 5 if d[-1]<400 else 7
    flags=[flag(t) for t in tags]
    anchors=[0,*[j for j in range(1,len(tags)) if flags[j]!=flags[j-1]],len(tags)]
    s=np.concatenate([*[np.linspace(d[a],d[b],ceil((d[b]-d[a])/step),endpoint=False)
                         for a,b in zip(anchors,anchors[1:])],[d[-1]]])
    q=np.stack([np.interp(s,d,c) for c in p.T],axis=1)
    if len(q)>2:
        smooth=gaussian_filter1d(q,.64,axis=0,mode='nearest')
        q[1:-1]=smooth[1:-1]
    q=np.round(q,2)
    keep=np.r_[True,np.any(q[1:]!=q[:-1],axis=1)]
    q,s=q[keep],s[keep]
    if len(q)<2:
        return
    spans=[tags[j] for j in np.searchsorted(d[1:],.5*(s[1:]+s[:-1]))]
    flags=[flag(t) for t in spans]
    structures=[]
    for j,(f,t) in enumerate(zip(flags,spans)):
        if not f:continue
        if j and flags[j-1]==f:
            structures[-1]['end']=j+1
        else:
            name=t.get('bridge:name',t.get('tunnel:name',t.get('name','')))
            clearance=number(t.get('seamark:bridge:clearance_height',t.get('bridge:clearance')),0)
            structures.append(dict(start=j,end=j+1,flag=f,name=name,clearance=clearance))
    def common(key):
        return Counter(t.get(key,'') for t in spans).most_common(1)[0][0]
    r=dict(id=i,points=q.tolist(),flags=flags,limits=[speed(t) for t in spans],kind=k,w=w,
           ref=common('ref').replace(' ',''),name=common('name'),paved=paved,oneway=one,count=int(number(common('lanes'),0)))
    if structures:r['structures']=structures
    return r

def graph(elements,id_base,include=None,*,stops=()):
    neighbors=defaultdict(dict)
    for way in elements:
        t=way.get('tags',{})
        if way.get('type')!='way' or t.get('highway','').removesuffix('_link') not in WIDTH:continue
        if t.get('access') in ('no','private') or t.get('motor_vehicle') in ('no','private'):continue
        if include and not include(way):continue
        a=None
        for g in way['geometry']:
            b=local(g['lat'],g['lon']) if g else None
            if a and b and a!=b:
                neighbors[a][b]=neighbors[b][a]=t
            a=b
    # A continuation of an already surveyed road can be a degree-two
    # vertex in this partial graph. Preserve its exact x,z before smoothing.
    stops={tuple(p[:2]) for p in stops} & neighbors.keys()
    stops.update(a for a,b in neighbors.items() if len(b)!=2 or len({specs(t) for t in b.values()})!=1)
    roads=[]
    used=set()
    for start in [*sorted(stops),*neighbors]:
        for nxt in neighbors[start]:
            if (start,nxt) in used:continue
            a,b=start,nxt
            chain=[start]
            tags=[]
            while True:
                chain.append(b)
                tags.append(neighbors[a][b])
                used.add((a,b))
                used.add((b,a))
                if b in stops or b==start:break
                a,b=b,next(c for c in neighbors[b] if c!=a)
            r=ribbon(id_base+len(roads),chain,tags)
            if r:roads.append(r)
    return roads

def main_component(roads,origin=None):
    by_node=defaultdict(list)
    for i,r in enumerate(roads):
        for p in (r['points'][0],r['points'][-1]):
            by_node[tuple(p)].append(i)
    if not by_node:return []
    def connected(i):
        out=set()
        queue=[i]
        while queue:
            j=queue.pop()
            if j in out:continue
            out.add(j)
            p=roads[j]['points']
            queue.extend(by_node[tuple(p[0])])
            queue.extend(by_node[tuple(p[-1])])
        return out
    if origin is not None:
        x,z=origin
        pt=min(by_node,key=lambda p:(p[0]-x)**2+(p[1]-z)**2)
        best=connected(by_node[pt][0])
    else:
        best=set()
        rest=set(range(len(roads)))
        while rest:
            component=connected(next(iter(rest)))
            rest.difference_update(component)
            if len(component)>len(best):best=component
    return [roads[i] for i in sorted(best)]

def snap(roads,places):
    pts=[(r['id'],p) for r in roads for j,p in enumerate(r['points'])
         if r['flags'][min(len(r['flags'])-1,j)]==0]
    tree=cKDTree([p for _,p in pts])
    pins=[]
    for place in places:
        _,i=tree.query([place['x'],place['z']])
        way,(x,z)=pts[i]
        pins.append(dict(place,way=way,x=x,z=z))
    return pins
