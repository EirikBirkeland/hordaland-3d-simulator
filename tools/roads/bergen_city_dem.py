"""Bergen and Flesland terrain, Kartverket national digital terrain model (CC BY 4.0).

Use tools/roads/height.py dependencies plus SciPy and Shapely. Run with --fetch before
compiling the city's road elevations. Finish with a normal run once adjacent
island road graphs and the city road graph have been built.
"""
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
import argparse
import numpy as np
from scipy.ndimage import map_coordinates
import height
import south_dem

HERE = Path(__file__).resolve().parent
DATA = HERE.parents[1]/'public/data'
CACHE = HERE.parents[1]/'work/bergen-city/dem'
WEST, NORTH, STEP, SIZE = -48000, 6772800, 12, 800
COLS, ROWS = 3, 8
EXTRA = (COLS,0)  # The rotated top east corner extends beyond the mosaic.


def fetch():
    CACHE.mkdir(parents=True, exist_ok=True)
    south_dem.WEST, south_dem.NORTH, south_dem.RESOLUTION = WEST, NORTH, STEP
    south_dem.WIDTH = south_dem.HEIGHT = SIZE
    keys = [(i,j) for j in range(ROWS) for i in range(COLS)] + [EXTRA]
    def load(key):
        i,j = key
        south_dem.tile(CACHE,i,j)
        print('DEM',i,j,flush=True)
    with ThreadPoolExecutor(6) as pool:
        list(pool.map(load,keys))


@lru_cache(maxsize=1)
def mosaic():
    import tifffile
    result = np.full((SIZE*ROWS,SIZE*(COLS+1)),np.nan,dtype=np.float32)
    for j in range(ROWS):
        for i in range(COLS+(j==0)):
            path = CACHE/f'dem-{i}-{j}.tif'
            if not path.exists():
                continue
            tile = tifffile.imread(path)
            result[j*SIZE:(j+1)*SIZE,i*SIZE:(i+1)*SIZE] = tile
    return result


def airfield(x,z):
    u = (x+4580)*.98683-(z-57445)*.16175
    v = (x+4580)*.16175+(z-57445)*.98683
    return u,v


def runway(x,z):
    """Weight of the level, 45 m Flesland runway and terminal platforms."""
    u,v = airfield(x,z)
    runway = np.maximum(abs(u-75)-170,abs(v)-1520)
    apron = np.maximum(abs(u-330)-125, abs(v-47.5)-697.5)
    terminal = np.maximum(abs(u-412.5)-197.5,abs(v-255.5)-705.5)
    south = np.maximum(abs(u-295)-80,abs(v-1130)-210)
    bus = np.maximum(abs(u-650)-70, abs(v-735.5)-145.5)
    t = np.clip(1-np.minimum.reduce([runway,apron,terminal,south,bus])/60,0,1)
    return t*t*(3-2*t)


def sample(x,z):
    x,z = np.broadcast_arrays(np.asarray(x,dtype=float),np.asarray(z,dtype=float))
    e,n = height._utm.transform(5.302267+x.ravel()/54440,60.808954-z.ravel()/111420)
    y = map_coordinates(mosaic(),[(NORTH-n)/STEP-.5,(e-WEST)/STEP-.5],
                        order=1, mode='nearest',output=np.float64).reshape(x.shape)
    # Road graph builders can work while NHM details are downloading.
    # Use the shared 32 m regional cache wherever detail is unavailable.
    missing = ~np.isfinite(y)
    if missing.any():
        from osteroy_dem import sample as coarse
        y[missing] = coarse(np.column_stack([x[missing],z[missing]]),False)
    y = np.where((y>0)&np.isfinite(y),y,0)
    return y+(45-y)*runway(x,z)


def harbour(g,y):
    """Keep the historic Bryggen quay straight, with water to its west."""
    x,z = g.T
    edge = np.interp(x,[1030,1161.7,1232],[45830,45952.1,46021.5])
    depth = (edge-z)*.724
    along = (x-1030)*.728+(z-45830)*.685
    pad = np.clip(np.minimum.reduce([along+18,300-along,60-depth,depth+20])/15,0,1)
    h = np.where(depth<0,-2,1.5+.63*np.clip(depth/10,0,1))
    y += (h-y)*pad


def detail(lakes):
    """Terrain supports at quays, runway shoulders, apron and old lake banks."""
    import shapely as sh
    def edges():
        # Extra support directly beneath the long runway and its shoulders.
        for u in [-148,-95,-45,0,65,170,245,300]:
            v = np.arange(-1600,1601,25)
            yield np.column_stack([-4580+u*.98683+v*.16175,57445-u*.16175+v*.98683])
        for u in [330,375,425,510,610,665,720,775]:
            v = np.arange(-755,1400,25)
            yield np.column_stack([-4580+u*.98683+v*.16175,57445-u*.16175+v*.98683])
        yield np.mgrid[580:1560:11,44900:46500:11].reshape(2,-1).T
        # Retain narrow tidal inlets and bridge landings across the city,
        # Flesland approach and the east coast of Askøy.
        for x0,z0,x1,z1 in [(-6200,54500,100,60300),(-2200,43200,3300,49700),
                            (-600,49700,3200,57400),(-8000,32100,-2200,46900)]:
            x,z = np.mgrid[x0:x1:12,z0:z1:12]
            wet = sample(x,z)<=.05
            for axis in (0,1):
                i,j = np.where(np.diff(wet,axis=axis))
                for side in (0,1):
                    a,b = i+side*(1-axis),j+side*axis
                    yield np.column_stack([x[a,b],z[a,b]])
        quay = sh.LineString([[1030,45830],[1161.7,45952.1],[1232,46021.5]])
        for ring,step,distances in [(quay,4,[-40,-16,-9,-.4,.6,5])]+[
                (sh.LinearRing(r).simplify(3),17,[-2,2]) for lake in lakes
                for r in [lake['points'],*lake.get('holes',[])]]:
            line = sh.get_coordinates(sh.segmentize(ring,step))
            normal = np.gradient(line,axis=0)[:,::-1]*[1,-1]
            normal /= np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),.001)
            for d in distances:
                yield line+normal*d
    return np.vstack(list(edges()))


def bake():
    import json
    from scipy.spatial import Delaunay
    from osteroy_dem import combined_roads, new_lakes
    from austfjord_dem import banks
    from sotra_terrain import sites,grade,clearance,save
    bounds = -8000,14000,9500,77000
    roads = combined_roads()
    lakes = [lake for lake in json.loads((HERE/'bergen-lakes-game.json').read_text())
             if lake['points'][0][0]<bounds[2]]
    city = HERE/'bergen-city-lakes.json'
    if city.exists():
        lakes += json.loads(city.read_text())
    lakes += [lake for lake in new_lakes() if min(p[0] for p in lake['points']) < bounds[2]+25]
    # Use the same basin profile on both sides of a shared survey edge,
    # including the 25 m collar of terrain outside the actual shoreline.
    for name in ('askoy','nordhordland'):
        source = HERE/(name+'-lakes.json')
        if not source.exists():
            continue
        for lake in json.loads(source.read_text()):
            x,z = np.asarray(lake['points']).T
            if (x.max()>bounds[0]-25 and x.min()<bounds[2]+25 and
                    z.max()>bounds[1]-25 and z.min()<bounds[3]+25):
                lakes.append(lake)
    g = sites(bounds,sample,roads)
    extra = np.round(detail(lakes),2)
    inside = ((extra > np.array(bounds[:2])+.12)&(extra < np.array(bounds[2:])-.12)).all(1)
    g = np.unique(np.vstack([g,extra[inside]]),axis=0)
    print('Bergen terrain samples',len(g),flush=True)
    y = sample(*g.T)
    y = np.where(y>.05,y,-3.)
    banks(g,y,lakes)
    harbour(g,y)
    grade(g,y,roads)
    # Keep elevated terminal road fill out of the flat airside apron.
    u,v = airfield(*g.T)
    airside = (u<595)&(abs(v)<1510)&(runway(*g.T)==1)
    y[airside] = np.minimum(y[airside],45)
    tri = Delaunay(g)
    clearance(tri,y,roads)
    faces = tri.simplices[:,::-1]
    save(DATA/'bergen-city-terrain.json',np.column_stack([g[:,0],y,g[:,1]]),faces)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch',action='store_true')
    if parser.parse_args().fetch:
        fetch()
    else:
        bake()
