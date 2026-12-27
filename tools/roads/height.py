"""Read Kartverket's Norwegian NHM DTM in local east/south metres.

Run python3 height.py to cache the tiles.
© Kartverket, Nasjonal høydemodell, CC BY 4.0. No network access on import.
"""
from pathlib import Path
from functools import lru_cache
from concurrent.futures import ThreadPoolExecutor
import subprocess
import numpy as np
import tifffile
from pyproj import Transformer
from scipy.ndimage import map_coordinates

BASE = Path(__file__).resolve().parent
WCS = ('https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25833?'
       'service=WCS&version=1.0.0&request=GetCoverage&coverage=nhm_dtm_topo_25833'
       '&crs=EPSG:25833')
# Western and northern edges, cell size, columns and rows, in UTM 33N.
TILES = {
    'far': (-40000,6804800,48,900,750),
    'matre': (-14160,6788160,8,640,448),
    'haug': (-16976,6791712,8,704,512),
    'eikemo': (-22160,6790688,8,768,512),
    'bergsvik': (-25744,6788160,8,576,704),
    'hosteland': (-30352,6785088,8,672,384),
}
# The regional grids are split into adjacent requests at exact pixel
# boundaries. Stitch before filtering to avoid steps across fetch edges.
GRIDS = {
    'coast': (-70600,6828600,50,512,640,3,2),
    'roads': (-56800,6817000,18,512,512,6,4),
}
for grid,(west,north,size,w,h,nx,ny) in GRIDS.items():
    for j in range(ny):
        for i in range(nx):
            TILES[f'{grid}-{i}-{j}']=(west+w*size*i,north-h*size*j,size,w,h)

def filename(key):
    return BASE / ('matre-' + key + '.tif')

def valid(path, spec):
    west,north,size,w,h = spec
    if not path.exists(): return False
    try:
        with tifffile.TiffFile(path) as tif:
            p = tif.pages[0]
            tags = p.geotiff_tags
            return (tags['ProjectedCSTypeGeoKey'] == 25833 and p.shape == (h,w)
                    and np.allclose(tags['ModelTiepoint'][3:5], [west,north], rtol=0, atol=.01)
                    and np.allclose(tags['ModelPixelScale'][:2], size)
                    and max(a+b for a,b in zip(p.dataoffsets,p.databytecounts)) <= path.stat().st_size)
    except Exception:
        return False

def fetch(key):
    path = filename(key)
    spec = TILES[key]
    if valid(path,spec): return
    west,north,size,w,h = spec
    bbox = f'{west},{north-size*h},{west+size*w},{north}'
    url = f'{WCS}&bbox={bbox}&width={w}&height={h}&format=GeoTIFF'
    tmp = path.with_suffix('.partial')
    subprocess.run(['curl','--compressed','--retry','2','--max-time','120','-fsSL','-A',
                    'HordalandRoadScene/1.0',url,'-o',str(tmp)], check=True)
    if not valid(tmp,spec):
        raise ValueError(f'Bad DEM tile {tmp}')
    tmp.replace(path)
    print(key, 'cached', flush=True)

if __name__ == '__main__':
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(fetch, TILES))

_utm = Transformer.from_crs(4326,25833,always_xy=True)
_local = BASE

@lru_cache(maxsize=None)
def _read(path):
    with tifffile.TiffFile(path) as tif:
        p = tif.pages[0]
        data = p.asarray()
        tags = p.geotiff_tags
        west,north = tags['ModelTiepoint'][3:5]
        size = tags['ModelPixelScale'][0]
        return data,west,north,size

@lru_cache(maxsize=None)
def _mosaic(name):
    west,north,size,w,h,nx,ny = GRIDS[name]
    files = [(i,j,filename(f'{name}-{i}-{j}')) for j in range(ny) for i in range(nx)]
    # Never cache part of a download. A subsequent build can use new data.
    for _,_,path in files:
        if not path.is_file():
            raise FileNotFoundError(path)
    data = np.empty((h*ny,w*nx),dtype=np.float32)
    for i,j,path in files:
        with tifffile.TiffFile(path) as tif:
            data[j*h:(j+1)*h,i*w:(i+1)*w] = tif.asarray()
    return data,west,north,size

def _sources():
    # Prefer the coarsest grid first. The last layer has precedence.
    for name in ('coast',filename('far'),_local/'horizon.complete.tif',
                 'roads',_local/'horizon.mid.tif'):
        try:
            yield _mosaic(name) if isinstance(name,str) else _read(name)
        except FileNotFoundError:
            continue
    for key,spec in TILES.items():
        if spec[2] == 8 and filename(key).is_file():
            yield _read(filename(key))

def _sample(x,z,sources):
    lon = x/54440 + 5.302267
    lat = 60.808954 - z/111420
    e,n = _utm.transform(lon,lat)
    y = np.zeros(e.size,dtype=np.float64)
    first = True
    for data,west,north,size in sources:
        high,wide = data.shape
        if first:
            select = slice(None)
        else:
            select = np.flatnonzero((e >= west) & (e <= west+size*wide) &
                                    (n <= north) & (n >= north-size*high))
            if not select.size: continue
        a,b = (north-n[select])/size-.5,(e[select]-west)/size-.5
        value = map_coordinates(data,[a,b],order=1,mode='nearest',prefilter=False)
        if first:
            y[:] = np.nan_to_num(value)
            first = False
        else:
            distance = np.minimum(np.minimum(a, high-1-a),np.minimum(b,wide-1-b))
            alpha = np.clip(distance/14.,0.,1.)
            alpha = alpha**2*(3.-2.*alpha)
            old = y[select]
            y[select] = np.where(np.isfinite(value), old+alpha*(value-old), old)
    return y

def dem(x,z):
    """Bilinearly interpolate bare-earth height in metres, including raw sea levels.

    x and z are east and south of the dive origin. Coarser scenery is retained
    under the edge of each finer survey with a short smooth blend. Outside
    all regional tiles return the closest edge height of the far raster.
    """
    x,z = np.broadcast_arrays(np.asarray(x,dtype=float), np.asarray(z,dtype=float))
    sources = tuple(_sources())
    if not sources:
        raise FileNotFoundError('Run height.py to fetch Kartverket terrain tiles')
    # Bound temporary memory for a 4K (or larger) shaded-relief map.
    step = 256*1024
    if x.size <= step:
        return _sample(x.ravel(),z.ravel(),sources).reshape(x.shape)
    y = np.empty(x.size, dtype=np.float64)
    for i in range(0,x.size,step):
        y[i:i+step] = _sample(x.flat[i:i+step],z.flat[i:i+step],sources)
    return y.reshape(x.shape)
