"""Bake Øygarden, Sotra, western Askøy and parts of Nordhordland.
Requires graded roads and the Kartverket caches for Sotra, Bergen and
Nordhordland. Adjacent surveys share sites, grade, clearance and save.
Coordinates are metres east and south. Heights are metres above sea level.
"""
from pathlib import Path
import base64
import json
import zlib

import numpy as np
from scipy.spatial import Delaunay, cKDTree

DATA = Path(__file__).resolve().parents[2]/'public/data'


def seam(a,b,roads):
    """Independent bakes agree on every boundary crossing, down to 2 m."""
    a,b = np.minimum(a,b), np.maximum(a,b)
    axis = int(np.argmax(b-a))
    along = np.arange(a[axis],b[axis]+1,2)
    points = np.tile(a.astype(float),(len(along),1))
    points[:,axis] = along
    keep = (along%100==0)
    if roads:
        nodes = np.asarray([p for r in roads for p in r['points']])
        nearby = nodes[(nodes>=a-61).all(1)&(nodes<=b+61).all(1)]
        if len(nearby):
            keep |= cKDTree(nearby).query(points,distance_upper_bound=60)[0]<60
    return np.unique(np.vstack([a,points[keep],b]),axis=0)


def sites(bounds,sample,roads):
    """Triangulate with more vertices at shoreline, road and portal edges."""
    x0,z0,x1,z1 = bounds
    corners = [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
    edges = [seam(a,b,roads) for a,b in zip(corners,corners[1:]+corners[:1])]
    groups=[]
    # Thin out the offshore mesh. Keep both banks of narrow channels
    # separate with explicit pairs either side of the wet/dry transition.
    step=24
    x,z=np.arange(x0,x1,step), np.arange(z0,z1,step)
    wet=np.empty((len(z),len(x)),bool)
    for i in range(0,len(z),300):
        g=np.meshgrid(x,z[i:i+300])
        wet[i:i+300]=np.asarray(sample(g[0].ravel(),g[1].ravel())).reshape(g[0].shape)<=.05
    for stride,water in [(4,False),(10,True)]:
        j,i=np.where(wet[::stride,::stride]==water)
        groups.append(np.c_[x[i*stride],z[j*stride]])
    for axis in (0,1):
        j,i=np.where(np.diff(wet,axis=axis))
        for side in (0,1):
            groups.append(np.c_[x[i+side*axis],z[j+side*(1-axis)]])
    for r in roads:
        p=np.asarray(r['points'])
        if not ((p[:,0]>=x0-40)&(p[:,0]<=x1+40)&(p[:,1]>=z0-40)&(p[:,1]<=z1+40)).any():
            continue
        f=np.asarray(r['flags'])
        # A pair of parallel shoulder lines keeps the asphalt exposed.
        tangent=np.gradient(p,axis=0)
        normal=tangent[:,::-1]*[1,-1]/np.maximum(.01,np.linalg.norm(tangent,axis=1,keepdims=True))
        major=r['kind'] in ('trunk','motorway','primary','secondary','tertiary')
        threshold=7 if major else 10
        distance=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
        keep=np.r_[True,np.diff(np.floor(distance/threshold))>0]
        keep[-1]=True
        keep &= np.r_[f==0,False]|np.r_[False,f==0]
        for sign in (-1,1):
            groups.append((p+normal*sign*(r['w']*.5+1.55))[keep])
            groups.append((p+normal*sign*12)[keep][::3])
        for k in np.flatnonzero(np.diff(np.r_[False,f==1,False])):
            local=np.arange(-21,21.1,3.)
            groups.append(p[k]+np.stack(np.meshgrid(local,local),axis=2).reshape(-1,2))
        for k in np.flatnonzero(np.diff(np.r_[False,f==2,False])):
            for d in (-.4,.4,1.8):
                direction=1 if k<len(f) and f[k]==2 else -1
                uv=p[k+direction]-p[k]
                uv/=max(.01,np.linalg.norm(uv))
                groups.append(p[k]+uv*d+np.arange(-6.,6.1,2.)[:,None]*normal[k])
    g=np.round(np.vstack(groups),2)
    g=g[(g[:,0]>x0+.12)&(g[:,0]<x1-.12)&(g[:,1]>z0+.12)&(g[:,1]<z1-.12)]
    return np.unique(np.vstack([*edges,g]),axis=0)


def smooth(t):
    t=np.clip(t,0,1)
    return t*t*(3-2*t)


def grade(g,y,roads):
    """Match road fill and cuts. Decks retain the seabed and hillside
    heights above bores are left for the game's exact portal cutter.
    """
    if not roads:return y
    starts=[]; ends=[]; widths=[]; flags=[]
    lower,upper=g.min(0)-40,g.max(0)+40
    for r in roads:
        p=np.asarray(r['points'])
        if not ((p>=lower)&(p<=upper)).all(1).any():continue
        a=np.column_stack((p,r['ys']))
        starts.append(a[:-1]);ends.append(a[1:])
        widths.extend([r['w']*.5]*(len(a)-1))
        flags.extend(r['flags'])
    if not starts:return y
    a,b=np.vstack(starts),np.vstack(ends)
    widths,flags=np.asarray(widths),np.asarray(flags)
    delta=b-a
    lengths=np.maximum((delta[:,:2]**2).sum(1),.0001)
    def fit(bridge):
        selection=np.flatnonzero(flags==(2 if bridge else 0))
        if not len(selection):return
        tree=cKDTree((a[selection,:2]+b[selection,:2])*.5)
        for offset in range(0,len(g),40000):
            pts=g[offset:offset+40000]
            dist,index=tree.query(pts,k=5,distance_upper_bound=25)
            active=np.flatnonzero(dist[:,0]<25)
            if not len(active):continue
            sub=index[active]
            i=selection[np.minimum(sub,len(selection)-1)]
            gap=pts[active,None,:]-a[i,:2]
            t=np.clip((gap*delta[i,:2]).sum(2)/lengths[i],0,1)
            d=np.linalg.norm(gap-delta[i,:2]*t[:,:,None],axis=2)
            d[sub==len(selection)]=1e6
            dist=d-widths[i]
            pick=(np.arange(len(i)),dist.argmin(1))
            i,t,edge=i[pick],t[pick],dist[pick]
            h=a[i,2]+t*delta[i,2]
            dest=active+offset
            base=y[dest]
            if bridge:
                y[dest]=np.minimum(base,h-1.8+np.maximum(0,edge-1.2)*1.75)
            else:
                bed=h-.23
                # Fade fast towards measured terrain under a nearby bridge.
                y[dest]=base+(bed-base)*smooth((11-edge)/8.9)
    fit(True)
    fit(False)
    # The three southern surveys share a horizon clear of all road ends.
    y[:]=-3+(y+3)*smooth((77000-g[:,1])/1200)
    return y


def clearance(tri,y,roads,*,domain=None,fixed_count=0):
    """Correct interpolation over steep cuts and crossing road grades.
    Constrain the actual mesh under both wheel paths and the road edges.
    Preserve shared boundary vertices exactly across the three surveys.
    """
    g=tri.points
    lower,upper=g.min(0),g.max(0)
    fixed=((g==lower)|(g==upper)).any(1)
    fixed[:fixed_count]=True
    rows=[]
    for r in roads:
        p=np.asarray(r['points'])
        if not ((p>=lower-8)&(p<=upper+8)).all(1).any():continue
        normal=np.gradient(p,axis=0)[:,::-1]*[-1,1]
        normal/=np.maximum(.001,np.linalg.norm(normal,axis=1,keepdims=True))
        keep=np.asarray(r['flags'])==0
        half=r['w']*.5
        for offset in (-half-.16,-half,-half*.5,0,half*.5,half,half+.16):
            a=np.column_stack((p+normal*offset,r['ys']))
            rows.append(np.stack([a[:-1][keep],(a[:-1][keep]+a[1:][keep])*.5,a[1:][keep]],axis=1).reshape(-1,3))
    if not rows:return
    samples=np.vstack(rows)
    drop=np.zeros(len(y))
    for j in range(0,len(samples),60000):
        p=samples[j:j+60000]
        if domain is not None:
            p=p[domain(p[:,:2])]
            if not len(p):continue
        face=tri.find_simplex(p[:,:2])
        inside=face>=0
        p,face=p[inside],face[inside]
        matrix=tri.transform[face]
        uv=(matrix[:,:2]@(p[:,:2]-matrix[:,2])[:,:,None])[:,:,0]
        weights=np.c_[uv,1-uv.sum(1)]
        ids=tri.simplices[face]
        excess=(weights*y[ids]).sum(1)+.105-p[:,2]
        fix=excess>0
        ids=ids[fix]
        w=weights[fix]*(~fixed[ids])
        delta=excess[fix]/np.maximum(.18,(w*w).sum(1))
        np.maximum.at(drop,ids,delta[:,None]*w)
    y-=drop


def pack(a):
    delta=np.diff(a,axis=0,prepend=[[0,0,0]]).astype('<i4')
    return base64.b64encode(zlib.compress(delta.tobytes(),4)).decode()


def save(path,xyz,faces):
    """Preserve indexed normals across tiles. Encode in local draw order."""
    path=Path(path)
    centers=xyz[faces].mean(1)[:,::2]
    keys=np.floor(centers/640).astype(int)@[1000,1]
    order=np.lexsort((centers[:,0],np.floor(centers[:,1]/22),keys))
    faces=faces[order]
    cuts=np.r_[0,np.flatnonzero(np.diff(keys[order]))+1,len(order)]
    tiles=[]
    for a,b in zip(cuts,cuts[1:]):
        cloud=xyz[faces[a:b].ravel()]
        center=np.rint((cloud.min(0)+cloud.max(0))/2)
        radius=int(np.linalg.norm(cloud-center,axis=1).max())+3
        tiles.append([int(a*3),int(b*3),*center.astype(int).tolist(),radius])
    vertices,first=np.unique(faces.ravel(),return_index=True)
    order=vertices[first.argsort()]
    inverse=np.empty(len(xyz),dtype=np.int32)
    inverse[order]=np.arange(len(order))
    data=dict(source='© Kartverket NHM DTM CC BY 4.0 / © OpenStreetMap contributors ODbL 1.0',
              xyz=pack(np.rint(xyz[order]*100)),index=pack(inverse[faces]),tiles=tiles)
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,separators=(',',':')))
    tmp.replace(path)
    print(path.name,len(vertices),'vertices',len(faces),'faces',len(tiles),'tiles',flush=True)


def bake():
    import sotra_dem
    import bergen_city_dem
    import nordhordland_dem
    from osteroy_dem import combined_roads
    from austfjord_dem import banks
    import shapely as sh
    roads=combined_roads()
    bounds=(-33300,10978,-8000,77000)
    g=sites(bounds,sotra_dem.sample,roads)
    lakes=[]
    for name in ('sotra-lakes-game.json','askoy-lakes.json','nordhordland-lakes.json'):
        path=Path(__file__).with_name(name)
        if path.exists():
            lakes.extend(lake for lake in json.loads(path.read_text())
                         if min(p[0] for p in lake['points']) < bounds[2]+25
                         and max(p[1] for p in lake['points']) > bounds[1]-25)
    banksites=[]
    for lake in lakes:
        for ring in [lake['points'],*lake.get('holes',[])]:
            line=sh.get_coordinates(sh.segmentize(sh.LinearRing(ring).simplify(2),15))
            normal=np.gradient(line,axis=0)[:,::-1]*[1,-1]
            normal/=np.maximum(.01,np.linalg.norm(normal,axis=1,keepdims=True))
            banksites.extend([line-normal*2,line+normal*2])
    if banksites:
        rim=np.round(np.vstack(banksites),2)
        inside=((rim>np.array(bounds[:2])+1)&(rim<np.array(bounds[2:])-1)).all(1)
        g=np.unique(np.vstack((g,rim[inside])),axis=0)
    tri=Delaunay(g)
    faces=tri.simplices[:,::-1]
    y=sotra_dem.sample(*g.T)
    # Meet the southern and stepped eastern edges of the Nordhordland
    # survey. At their three-way junction the city sample takes priority.
    x,z=g.T
    north=np.minimum(z-10978,np.hypot(x+8000,np.maximum(z-14000,0)))
    contact=north<60
    y[contact]+=(1-smooth(north[contact]/60))*(nordhordland_dem.sample(*g[contact].T)-y[contact])
    edge=(g[:,0]>=-8060)&(g[:,1]>=14000)
    weight=smooth((g[edge,0]+8060)/60)
    y[edge]+=weight*(bergen_city_dem.sample(*g[edge].T)-y[edge])
    y=np.where(y>.05,y,-3.)
    banks(g,y,lakes)
    grade(g,y,roads)
    clearance(tri,y,roads)
    save(DATA/'sotra-terrain.json',np.column_stack((g[:,0],y,g[:,1])),faces)


if __name__=='__main__':
    bake()
