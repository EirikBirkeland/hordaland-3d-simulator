"""Bergen's connected public roads. Run after NVDB, OSM and DTM acquisition.

Source snapshots in work/bergen-city are Overpass way[highway] out body,
>;out skel qt (60.16,5.145,60.564,5.65 and 60.563,5.145,60.668,5.65).
Source attribution is also baked into the output.
"""
import json, re, math
from pathlib import Path
from collections import Counter, defaultdict
import numpy as np
from shapely.geometry import LineString
from bergen_city_dem import sample
from island_grade import grade
from osteroy_dem import sample as eastern

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT.parents[1] / 'work/bergen-city'
OUT = ROOT / 'public/data/bergen-city.json'
TERMINAL = {688058102,468940455,688058497,468940451,468940424,1463801858}
ARNA = {(9084.16,43591.62):15.04, (9243.55,40721.92):26.957}
SOTRA = {(-7978.16,48674.48):43.37}


def terrain(x,z):
    y = sample(x,z)
    mask = x>9500
    if mask.any():
        y[mask] = eastern(np.column_stack((x[mask],z[mask])))
    return y


def import_graph():
    nodes, ways = {}, {}
    for name in ['overpass','overpass-north']:
        for e in json.loads((WORK/(name+'.json')).read_text())['elements']:
            if e['type']=='node':
                nodes[e['id']] = (round((e['lon']-5.302267)*54440,2),round((60.808954-e['lat'])*111420,2))
            elif e['type']=='way':
                ways[e['id']] = e

    # The southbound E39 alignment already in the game follows the exact
    # survey vertices. Keep that ribbon and only attach its new branches.
    old = {}
    for line in (ROOT/'src/coast/highway/places/bergen/alignment.js').read_text().splitlines():
        if line.strip().startswith('['):
            x,z,y,*_ = json.loads(line.strip().rstrip(','))
            old[(x,z)] = (len(old),y)
    omit = set(json.loads((WORK.parent/'sotra/island-ways.json').read_text()))
    omit.update([414427211,3246513,3697802])
    omit.discard(23819587)
    def valid(x,z):
        return -8000 <= x <= (9500 if z < 44500 else 17200) and 16000<=z<=72400
    graph = defaultdict(list)
    paths = []
    for wid,way in ways.items():
        if wid in omit: continue
        t = way['tags']
        if wid not in TERMINAL and (t['highway']=='service' or
            t.get('motor_vehicle',t.get('vehicle',t.get('access'))) in ('no','private','delivery','customers','agricultural') or
            t.get('area')=='yes'): continue
        path = []
        for nid in way['nodes']:
            p = nodes[nid]
            if not valid(*p):
                if len(path)>1: paths.append((wid,path))
                path = []
                continue
            if path:
                q=path[-1]
                if q==p: continue
                if q in old and p in old and abs(old[p][0]-old[q][0]) < 150:
                    if len(path)>1: paths.append((wid,path))
                    path = []
                else:
                    graph[p].append(q)
                    graph[q].append(p)
            path.append(p)
        if len(path)>1: paths.append((wid,path))
    # Keep just the land network reachable from the existing road, excluding
    # disconnected ferry islands and the eastern Osterøy network.
    seen = set(old)
    queue = list(seen)
    while queue:
        for q in graph.get(queue.pop(),()):
            if q not in seen:
                queue.append(q)
                seen.add(q)
    return [(wid,ways[wid]['tags'],path) for wid,path in paths if path[0] in seen], old


def simplify(path,keep,tol):
    cuts = [0]+[j for j,p in enumerate(path[1:-1],1) if p in keep]+[len(path)-1]
    out=[path[0]]
    for a,b in zip(cuts,cuts[1:]):
        section=path[a:b+1]
        if len(section)>2:
            section=list(LineString(section).simplify(tol,preserve_topology=False).coords)
        out.extend(section[1:])
    return out


def resample(path, step):
    out=[path[0]]
    for a,b in zip(path,path[1:]):
        count = math.ceil(math.dist(a,b)/step)
        for j in range(1,count):
            out.append(tuple(round(i+(k-i)*j/count,2) for i,k in zip(a,b)))
        if a!=b: out.append(b)
    return out


def build():
    paths,old = import_graph()
    counts = Counter(p for _,_,path in paths for p in path)
    keep = {p for p,c in counts.items() if c>1 or p in old or p in ARNA or p in SOTRA}
    keep.add((-3761.09,58133.91))
    roads, anchors = [], {**ARNA,**SOTRA}
    for wid,t,path in paths:
        kind=t['highway']
        local=kind in ('living_street','residential','road','unclassified')
        ref=t.get('ref','').replace(' ','')
        name=t.get('name','')
        flag = 1 if t.get('tunnel')=='yes' else 2 if t.get('bridge') not in (None,'no') else 0
        # Retain local cross streets and loops. Trim short cul-de-sacs where
        # they only feed private drives. Keep open roads to outlying villages.
        if local and not flag and sum(p in keep for p in path)<2 and math.dist(path[0],path[-1]) < 180:
            continue
        corridor = wid in TERMINAL or ref in ('580','555','556','E39','E16;E39')
        points=simplify(path,keep,.13 if corridor else .6 if local else .29)
        points=resample(points,9 if corridor else 24 if local else 17)
        if len(points)<2: continue
        for p in points:
            if p in old: anchors[p]=old[p][1]
            if wid in (468940455,688058497): anchors[p]=50
        single=t.get('oneway') in ('yes','1','true','-1') or t.get('junction')=='roundabout'
        lanes=int((re.findall(r'\d+',t.get('lanes',''))or[1 if single else 2])[0])
        w=4.65 if local else 7.3 if kind in ('motorway','trunk') else 6.15
        if single: w=4.3 if lanes==1 else 7.1 if lanes==2 else 9.4
        if wid in TERMINAL: name,w='Flesland · Avgang',6.0
        width=re.match(r'^[0-9]+(?:[.][0-9]+)?',t.get('width',''))
        if width: w=max(3.45,min(10,float(width[0])))
        speed=t.get('maxspeed','')
        limit=int(speed) if speed.isdigit() else 30 if local or wid in TERMINAL else 50
        road=dict(id=200000+len(roads),osm=wid,points=points,kind=kind,ref=ref,name=name,w=w,paved=True,
                  flags=[flag]*(len(points)-1),limits=[limit]*(len(points)-1))
        if single: road.update(oneway=True,count=lanes)
        if flag:
            road['structures']=[dict(start=0,end=len(points)-1,flag=flag,name=t.get('bridge:name',name))]
        roads.append(road)
    print(len(roads),'ways',sum(len(r['points']) for r in roads),'vertices',len(anchors),'pins',flush=True)
    # Use the numeric NVDB key during matching. The E prefix belongs on the
    # game map and in the road data.
    refs=[r['ref'] for r in roads]
    for r in roads: r['ref']=r['ref'].replace('E','')
    files=[WORK.parent/'sotra/nvdb555.json',*(WORK/f'nvdb{i}.json' for i in (580,39,556))]
    grade(roads,terrain,[(*p,y) for p,y in anchors.items()],nvdb=files)
    for road,ref in zip(roads,refs): road['ref']=ref
    from bergen_city_pins import pins
    data=dict(source='© OpenStreetMap contributors ODbL 1.0, Kartverket NHM CC BY 4.0, Statens vegvesen NVDB',
              roads=roads,destinations=pins(roads))
    tmp=OUT.with_suffix('.building')
    tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
    tmp.replace(OUT)
    print(len(data['destinations']),'destinations,', round(sum(math.dist(a,b) for r in roads for a,b in zip(r['points'],r['points'][1:]))/1000),'km')


if __name__=='__main__':
    build()
