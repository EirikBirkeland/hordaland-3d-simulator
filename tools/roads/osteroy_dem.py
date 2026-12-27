"""Bake Osterøy terrain using Kartverket NHM DTM, CC BY 4.0.

Run with --fetch before preparing road grades, then again without flags
after the road and lake data have been generated.
"""
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
import json
from pathlib import Path
import sys

import numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import Delaunay

import height
import south_dem

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT/'public/data'
CACHE = ROOT / 'work/osteroy-dem'
X0, Z0, X1, Z1 = 9500, 10300, 31200, 77000
COARSE = (-43200,6772800,32,660,800)
FINE = (-28560,6764000,12,890,950)


def fetch():
    CACHE.mkdir(exist_ok=True)
    def load(folder,spec,keys):
        folder.mkdir(exist_ok=True)
        south_dem.WEST,south_dem.NORTH,south_dem.RESOLUTION,south_dem.WIDTH,south_dem.HEIGHT = spec
        def get(k):
            south_dem.tile(folder,*k)
            print(folder.name,k,flush=True)
        with ThreadPoolExecutor(5) as pool:
            list(pool.map(get,keys))
    load(CACHE.parent/'bergen-coarse',COARSE,[(i,j) for i in range(3) for j in range(4)])
    load(CACHE/'detail',FINE,[(i,j) for i in range(3) for j in range(4)])


@lru_cache(maxsize=2)
def mosaic(detail):
    folder,spec = (CACHE/'detail', FINE) if detail else (CACHE.parent/'bergen-coarse',COARSE)
    west,north,step,w,h = spec
    out = np.full((4*h,3*w),np.nan,dtype='float32')
    for path in sorted(folder.glob('dem-*-*.tif')):
        i,j = map(int,path.stem.split('-')[1:])
        if i<3 and j<4 and height.valid(path,(west+step*i*w,north-step*j*h,step,w,h)):
            out[j*h:(j+1)*h,i*w:(i+1)*w] = height._read(path)[0]
    return out


def sample(points, detail=True):
    x,z = np.asarray(points).T
    e,n = height._utm.transform(5.302267+x/54440,60.808954-z/111420)
    def read(spec):
        west,north,step,_,_ = spec
        return map_coordinates(mosaic(spec==FINE),[(north-n)/step-.5,(e-west)/step-.5],
                               order=1,mode='constant',cval=np.nan,output=np.float64)
    y = read(COARSE)
    if detail:
        fine = read(FINE)
        y = np.where(np.isfinite(fine),fine,y)
    return np.where(np.isfinite(y) & (y>.05),y,-3)


def combined_roads():
    """Use one sequence on all patches so both sides agree at seam crossings."""
    roads=[]
    for name,identifier,width,kind in [('bergen',662,7.2,'trunk'),('austfjord',663,6.1,'secondary')]:
        path = ROOT/f'src/coast/highway/places/{name}/alignment.js'
        rows = [json.loads(s.strip().rstrip(',')) for s in path.read_text().splitlines()
                if s.strip().startswith('[')]
        roads.append(dict(id=identifier,w=width,kind=kind,paved=True,
                          points=[row[:2] for row in rows],ys=[row[2] for row in rows],
                          flags=[row[4] for row in rows[:-1]]))
    for name in ['bergen-city','sotra','osteroy','askoy','nordhordland']:
        path=DATA/f'{name}.json'
        if path.exists():
            roads.extend(json.loads(path.read_text())['roads'])
        else:
            print(f'Missing road data: {name}',file=sys.stderr)
    return roads


def elevation(x,z):
    x,z = np.broadcast_arrays(np.asarray(x,dtype=float),np.asarray(z,dtype=float))
    flat = np.column_stack([x.ravel(),z.ravel()])
    y = sample(flat)
    # Blend into the exactly shared seam with the Arna side of the survey.
    along = (flat[:,0] < X0+90) & (flat[:,1] >= 14000)
    if along.any():
        from bergen_city_dem import sample as adjacent
        v=adjacent(*flat[along].T)
        f=np.clip((flat[along,0]-X0)/90,0,1)
        y[along]=np.where(v>.05,v,-3)*(1-f)+f*y[along]
    return np.maximum(0,y).reshape(x.shape)


def trim_horizon(g, roads):
    """Follow the original Duesund horizon at the stepped northwest corner."""
    from sotra_terrain import seam
    east,north = 11298,10978
    # Preserve the coarse horizon intervals; the renderer supplies final
    # heights there. The open diameter disks keep these edges in Delaunay.
    x=np.r_[X0, east-np.arange(4,-1,-1)*(22628/51)]
    z=np.r_[Z0,north-22308/51,north]
    intervals=[np.column_stack([x,np.full_like(x,north)]),
               np.column_stack([np.full_like(z,east),z])]
    keep=~((g[:,0]<=east)&(g[:,1]<=north))
    keep &= g[:,0]>X0
    for edge in intervals:
        for a,b in zip(edge,edge[1:]):
            dx,dz=(g-(a+b)/2).T
            keep &= dx*dx+dz*dz>np.sum((b-a)**2)/4+.005
    left=seam([X0,14000],[X0,Z1],roads)
    gap=np.arange(11000,14000,100)
    return np.unique(np.round(np.vstack([g[keep],*intervals,left,
                     np.column_stack([np.full_like(gap,X0),gap])]),2),axis=0)


def new_lakes():
    source=Path(__file__).with_name('bergen-lakes-game.json')
    selected=[a for a in json.loads(source.read_text()) if a['name'] in ('Odnåstjørna','Husdalsvatnet')]
    extra=source.with_name('osteroy-lakes.json')
    if extra.exists():
        for item in json.loads(extra.read_text()):
            selected.append(dict(points=item['ring'],y=item['level'],holes=item.get('holes',[])))
    return selected


def lake_vertices(lakes):
    import shapely as sh
    points=[]
    for lake in lakes:
        for ring in [lake['points'], *lake.get('holes',[])]:
            line=sh.get_coordinates(sh.segmentize(sh.LinearRing(ring).simplify(2),12))
            normal=np.gradient(line,axis=0)[:,::-1]*[1,-1]
            normal/=np.maximum(.01,np.linalg.norm(normal,axis=1,keepdims=True))
            points.extend([line-normal*2,line+normal*2])
    v=np.vstack(points)
    x,z=v.T
    return v[(x>X0)&(x<X1)&(z>Z0)&(z<Z1)]


def bake():
    from sotra_terrain import sites,grade,save,smooth,clearance
    from austfjord_dem import banks
    roads = combined_roads()
    lakes = new_lakes()
    g = sites([X0,Z0,X1,Z1],elevation,roads)
    g = trim_horizon(np.vstack([g,lake_vertices(lakes)]),roads)
    tri = Delaunay(g)
    faces = tri.simplices[:,::-1]
    center = g[faces].mean(axis=1)
    faces = faces[(center[:,0]>11298)|(center[:,1]>10978)]
    y = elevation(*g.T)
    y = np.where(y>.05,y,-3.)
    banks(g,y,lakes)
    grade(g,y,roads)
    # Leave the full road network on surveyed terrain and fade the
    # untravelled eastern margin into water at the end of the map.
    y = -3+(y+3)*smooth((X1-g[:,0])/1200)
    clearance(tri,y,roads)
    out=DATA/'osteroy-terrain.json'
    save(out,np.column_stack([g[:,0],y,g[:,1]]),faces)
    print(out, len(g), 'vertices', len(faces), 'triangles', out.stat().st_size, 'bytes')


if __name__=='__main__':
    if '--fetch' in sys.argv:
        fetch()
    else:
        bake()
