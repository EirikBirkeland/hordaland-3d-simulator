"""Extract likely freshwater surfaces from level patches in the Kartverket
8 m DTM. Boundaries are approximate, especially in narrow coves."""
import json
from pathlib import Path
import numpy as np
from scipy.ndimage import label, maximum_filter, minimum_filter, find_objects
from scipy.spatial import cKDTree
import shapely as sh
import sotra_dem as dem
import height

here=Path(__file__).resolve().parent
project=here.parents[1]
roads=json.loads((project/'public/data/sotra.json').read_text())['roads']
surface=np.array([[*r['points'][i],r['ys'][i]] for r in roads for i,f in enumerate(r['flags']) if f==0])
tree=cKDTree(surface[:,:2])

# Interior DTM samples over water often have identical centimetre values.
dtm=dem.grid()
flat=(maximum_filter(dtm,3)-minimum_filter(dtm,3)<.026)&(dtm>1)
mask,n=label(flat)
sizes=np.bincount(mask.ravel())
boxes=find_objects(mask)
out=[]

def local(coords):
    e=dem.WEST+coords[:,0]*dem.SIZE
    n=dem.NORTH-coords[:,1]*dem.SIZE
    lon,lat=height._utm.transform(e,n,direction='INVERSE')
    return np.c_[(lon-5.302267)*54440,(60.808954-lat)*111420]

def ring(line):
    return np.array(line.coords)[:-1].round(1).tolist()

for idx in np.argsort(-sizes):
    if not idx: continue
    if sizes[idx]<90:break
    box=boxes[idx-1]
    b=mask[box]==idx
    if np.mean(b)>.89:continue
    elev=float(np.median(dtm[box][b]))
    z,x=np.where(b)
    x+=box[1].start
    z+=box[0].start
    cx,cz=local(np.array([[x.mean(),z.mean()]]))[0]
    if not (-33250<cx<-8060 and 11050<cz<76950):continue
    geom=sh.coverage_union_all(sh.box(x,z,x+1,z+1))
    geom=sh.transform(geom,local)
    # Grow the core to recover the erosion from the 3x3 extrema filter,
    # smooth stair steps, and retain bedrock islands.
    poly=geom.buffer(17,quad_segs=2).buffer(-5,quad_segs=2).simplify(4)
    if not isinstance(poly,sh.Polygon) or not poly.is_valid:continue
    x0,z0,x1,z1=poly.bounds
    if x0<-33290 or x1>-8010 or z0<11000 or z1>76990:continue
    dist,i=tree.query(sh.get_coordinates(poly.exterior.segmentize(8)))
    d=min(dist)
    if d>2000 or (d>450 and poly.area<35000) or (d>150 and poly.area<16000):continue
    # Exclude road surfaces and allow room for the fitted embankment.
    if d<10:
        grade=surface[i[dist<10],2].min()
        if grade<elev-.7:continue
        elev=min(elev,grade-.37)
    out.append(dict(name='Øygarden · '+str(len(out)+1),y=round(float(elev),2),points=ring(poly.exterior),
                    holes=[ring(l) for l in poly.interiors if sh.Polygon(l).area>80]))
    if len(out)>=135:break
print(len(out),sum(len(p['points']) for p in out))
payload=json.dumps(out,ensure_ascii=False,separators=(',',':'))
(here/'sotra-lakes-game.json').write_text(payload)
target=project/'src/coast/highway/places/sotra'
target.mkdir(parents=True,exist_ok=True)
(target/'water-data.js').write_text('// Derived from Kartverket NHM DTM, CC BY 4.0. See tools/roads/sotra_lakes.py.\nexport const lakes='+payload+'\n')
