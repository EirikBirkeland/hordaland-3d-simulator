"""Sample the 8 m Kartverket NHM DTM covering Sotra and Øygarden.
© Kartverket, Nasjonal høydemodell, CC BY 4.0. Run this script once to
cache GeoTIFFs. --coarse prepares the 24 m fallback grid first and exits.
Set SOTRA_DEM to use another cache directory.
"""
import os
import sys
from pathlib import Path
from functools import lru_cache
from concurrent.futures import ThreadPoolExecutor, as_completed
import numpy as np
import tifffile
from scipy.ndimage import map_coordinates
import height
import south_dem

WEST,NORTH,SIZE = -71000,6776000,8
N,NX,NY = 1000,6,9
CACHE = Path(os.environ.get('SOTRA_DEM',Path(__file__).resolve().parents[2]/'work/sotra/dem'))

def keys():
    return sorted(((i,j) for j in range(NY) for i in range(NX)),
                  key=lambda ij: abs(ij[0]-2.7)*2 + abs(ij[1]-4))

def acquire(coarse=False):
    folder=CACHE.parent/'quick' if coarse else CACHE
    folder.mkdir(parents=True,exist_ok=True)
    south_dem.WEST,south_dem.NORTH,south_dem.RESOLUTION=WEST,NORTH,SIZE*(3 if coarse else 1)
    south_dem.WIDTH=south_dem.HEIGHT=N
    def fetch(key):
        south_dem.tile(folder,*key)
        print('cached',key,flush=True)
    with ThreadPoolExecutor(9) as pool:
        jobs=[pool.submit(fetch,k) for k in keys() if not coarse or (k[0]<NX//3 and k[1]<NY//3)]
        for job in as_completed(jobs):
            job.result()

@lru_cache(None)
def grid():
    data=np.empty((NY*N,NX*N),dtype='float32')
    quick=None
    for i,j in keys():
        path=CACHE/f'dem-{i}-{j}.tif'
        if height.valid(path,(WEST+i*N*SIZE,NORTH-j*N*SIZE,SIZE,N,N)):
            tile=tifffile.imread(path)
        else:
            # Coarser cache allows the full area to be sampled while
            # finer tiles are downloading. Align pixel centres precisely.
            if quick is None:
                quick=np.block([[tifffile.imread(CACHE.parent/'quick'/f'dem-{u}-{v}.tif')
                                for u in range(NX//3)] for v in range(NY//3)])
                quick=np.where(np.isfinite(quick)&(quick>0),quick,0)
            r=(np.arange(N)+j*N+.5)/3-.5
            c=(np.arange(N)+i*N+.5)/3-.5
            tile=map_coordinates(quick,np.meshgrid(r,c,indexing='ij'),
                                 order=1,prefilter=False,mode='nearest')
        data[j*N:(j+1)*N,i*N:(i+1)*N]=np.where(np.isfinite(tile)&(tile>0),tile,0)
    return data

def sample(x,z):
    """Bilinear relief in metres at game coordinates. Sea and outside are zero."""
    x,z=np.broadcast_arrays(x,z)
    e,n=height._utm.transform(5.302267+x.ravel()/54440,60.808954-z.ravel()/111420)
    y=map_coordinates(grid(),[(NORTH-n)/SIZE-.5,(e-WEST)/SIZE-.5],
                      order=1,prefilter=False,output=np.float64)
    return y.reshape(x.shape) if x.ndim else float(y[0])

if __name__=='__main__':
    acquire('--coarse' in sys.argv)
