"""Sampler for Nordhordland, adapted from Kartverket NHM DTM (CC BY 4.0).

Run with --coarse to acquire the base grid and again without options for
the 12 m survey. Tiles are validated against the UTM33 cell boundaries.
Call sample(x,z) with local east/south coordinates in metres.
"""
from concurrent.futures import ThreadPoolExecutor,as_completed
from functools import lru_cache
from pathlib import Path
import sys

import numpy as np
from scipy.ndimage import map_coordinates

import height
import south_dem

CACHE=Path(__file__).resolve().parents[2]/'work/nordhordland/dem'
WEST,NORTH=-75000,6811440
# step, tile dimensions and number of columns and rows
COARSE=(32,768,840,3,2)
FINE=(12,850,880,7,5)


def fetch(spec):
    step,w,h,nx,ny=spec
    south_dem.WEST,south_dem.NORTH=WEST,NORTH
    south_dem.RESOLUTION,south_dem.WIDTH,south_dem.HEIGHT=step,w,h
    folder=CACHE/str(step)
    folder.mkdir(parents=True,exist_ok=True)
    keys=sorted(((i,j) for j in range(ny) for i in range(nx)),
                key=lambda k:(k[0]==0,abs(k[1]-2.7)+abs(k[0]-3)*.45))
    def get(key):
        south_dem.tile(folder,*key)
        return key
    with ThreadPoolExecutor(10) as pool:
        jobs=[pool.submit(get,key) for key in keys]
        for job in as_completed(jobs):
            print(step,job.result(),flush=True)


@lru_cache(maxsize=2)
def raster(spec):
    step,w,h,nx,ny=spec
    grid=np.full((ny*h,nx*w),np.nan,dtype=np.float32)
    for i in range(nx):
        for j in range(ny):
            path=CACHE/str(step)/f'dem-{i}-{j}.tif'
            if height.valid(path,(WEST+i*w*step,NORTH-j*h*step,step,w,h)):
                grid[j*h:(j+1)*h,i*w:(i+1)*w]=height._read(path)[0]
    return grid


def sample(x,z):
    x,z=np.broadcast_arrays(np.asarray(x,dtype=float),np.asarray(z,dtype=float))
    e,n=height._utm.transform(5.302267+x.ravel()/54440,60.808954-z.ravel()/111420)
    def read(spec,e,n):
        step=spec[0]
        return map_coordinates(raster(spec),[(NORTH-n)/step-.5,(e-WEST)/step-.5],
                               order=1,mode='constant',cval=np.nan,output=np.float64)
    y=read(FINE,e,n)
    missing=~np.isfinite(y)
    if missing.any():
        y[missing]=read(COARSE,e[missing],n[missing])
    return np.where(np.isfinite(y)&(y>.05),y,0).reshape(x.shape)


if __name__=='__main__':
    fetch(COARSE)
    if '--coarse' not in sys.argv:
        fetch(FINE)
