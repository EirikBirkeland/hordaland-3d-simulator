"""Run python3 map.py [WORKDIR] after height.py and the regional DEM bakes.

Use the Kartverket NHM tiles from the road build plus a lower-resolution
backdrop across the full regional chart. WORKDIR holds the E39 raster caches
and its fv570 subdirectory holds the finer survey around Kjekallevågen.
Include the Bergen, Sotra, Osterøy and Nordhordland DTM caches where available.
"""
import sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.ndimage import distance_transform_edt
from PIL import Image,PngImagePlugin
import height
import south_dem
import sotra_dem
import bergen_city_dem
import nordhordland_dem

work = Path(sys.argv[1]) if len(sys.argv)>1 else Path.cwd()
folder = work/'islands-chart'
folder.mkdir(exist_ok=True,parents=True)
south_dem.WEST,south_dem.NORTH,south_dem.RESOLUTION = -104000,6829000,64
south_dem.WIDTH,south_dem.HEIGHT = 768,784
with ThreadPoolExecutor(3) as pool:
    tiles = list(pool.map(lambda k:south_dem.tile(folder,k%3,k//3), range(9)))
outer = np.block([tiles[i:i+3] for i in range(0,9,3)])
sources = [(outer,-104000,6829000,64), *height._sources()]
caches=[work/name for name in ('rom-hills','rom-grid','bergen-coarse','bergen-fine','fv570','osteroy-dem/detail')]
caches.extend([sotra_dem.CACHE.parent/'quick',sotra_dem.CACHE,bergen_city_dem.CACHE])
caches.extend(nordhordland_dem.CACHE/str(spec[0]) for spec in (nordhordland_dem.COARSE,nordhordland_dem.FINE))
for cache in caches:
    sources.extend(height._read(tile) for tile in sorted(cache.glob('dem-*.tif')))
sources.sort(key=lambda s:-s[3])

# Keep this extent in sync with src/coast/highway/map.js.
n,step = 4992,24
x = (np.arange(n)+.5)*step-58000
z = (np.arange(n)+.5)*step-33936
heights = np.empty((n,n),'float32')
for j in range(0,n,64):
    X,Z = np.meshgrid(x,z[j:j+64])
    _,north = height._utm.transform(5.302267+x[[0,-1]]/54440, 60.808954-Z[[0,-1],[0,-1]]/111420)
    band = [s for s in sources if s[2]>=north.min() and s[2]-s[0].shape[0]*s[3]<=north.max()]
    heights[j:j+64] = height._sample(X.ravel(),Z.ravel(),band).reshape(X.shape)
np.nan_to_num(heights,copy=False)
water=heights<.2
depth=distance_transform_edt(water)
dy,dx=np.gradient(heights,step)
shade= np.clip(1+(dx+dy)*.5,-.1,1.7)
slope= np.hypot(dx,dy)
rgb=np.ones((*shade.shape,3),'float32')
for c,colors in enumerate(zip([45,79,65],[69,103,77],[90,119,90],[130,141,111],[177,177,158],[203,207,200])):
 land=np.interp(heights,[0,45,200,440,725,1200],colors)
 channel=[93,110,104][c]
 rock=np.clip((slope-.4)*.8,0,.9)
 relief=np.clip((land*(1-rock)+channel*rock)*(.3+shade*.7),0,255)
 rgb[:,:,c]=np.where(water,np.interp(depth,[0,1,8,22],[[54,130,127][c],[27,90,100][c],[8,59,75][c],[5,43,59][c]]),relief)
img=Image.fromarray(rgb.astype('uint8')).quantize(112,dither=Image.Dither.NONE)
meta=PngImagePlugin.PngInfo()
meta.add_text('Source','© Kartverket, Nasjonal høydemodell (DTM), CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Hill shading, colour and resampling for Hordaland.')
img.save('map.png',optimize=True,pnginfo=meta)
img.resize((512,512)).save('map-thumb.png')
