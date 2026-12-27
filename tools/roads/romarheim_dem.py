"""Run python3 romarheim_dem.py WORKDIR after romarheim.py WORKDIR.
Fetch Kartverket NHM (CC BY 4.0) to sample the E39 profile. Supply
romarheim-lakes-game.json (from the OSM lake extract) in WORKDIR for
the terrain mesh bake. Requires Shapely 2.1+ and GEOS 3.10+.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import sys
import south_dem as d
import height,json,numpy as np,tifffile,zlib,base64,shapely as sh
from scipy.spatial import Delaunay,cKDTree
from scipy.ndimage import map_coordinates
WORK = Path(sys.argv[1])
DATA = Path(__file__).resolve().parents[2] / 'public/data'

def grid_tiles(name, count, west, north, size, cols, rows):
    d.WEST, d.NORTH, d.RESOLUTION = west, north, size
    d.WIDTH, d.HEIGHT = cols, rows
    folder = WORK / ('rom-' + name)
    folder.mkdir(exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        return np.vstack(list(pool.map(lambda j: d.tile(folder, 0, j), range(count))))

road = np.array(json.loads((WORK / 'romarheim-lines.json').read_text())['661'])
raw = grid_tiles('grid', 5, -12000, 6785600, 4, 960, 900)
sections = d.sections(road, raw)
for name, rows in [('profile',sections[:,10]), ('sections',sections)]:
    (WORK / f'romarheim-{name}.json').write_text(json.dumps({'661':rows.tolist()}))

if not (WORK / 'romarheim-lakes-game.json').exists():
    sys.exit('Road sampled. Supply romarheim-lakes-game.json for terrain.')
grid_tiles('hills', 2, -16640, 6785920, 20, 800, 560)

def pack(a):
 return base64.b64encode(zlib.compress(np.diff(a,axis=0,prepend=[[0,0,0]]).astype('<i4').tobytes(),5)).decode()
host=json.load(open(DATA / 'hosteland.json'))
def decode(key):
 return np.cumsum(np.frombuffer(zlib.decompress(base64.b64decode(host[key])),np.int32).reshape(-1,3),axis=0)
xyz=decode('xyz')*.01
p=xyz[:,::2]
i=decode('index')
x,z=p.T
select=((x>12200)&(x<22000)&(z>-7055))[i].all(axis=1)
remove=np.flatnonzero(select)*3
region=sh.coverage_union_all(sh.polygons(p[i[select]]))
region=sh.union(region,sh.box(11298,-800,24500,12000))
sh.prepare(region)
border=sh.get_coordinates(region.boundary)
lakes=json.load(open(WORK / 'romarheim-lakes-game.json'))
sites=[border]
tree=cKDTree(road)
def grid(x0,z0,x1,z1,dx,limit):
 g=np.mgrid[x0:x1:dx,z0:z1:dx].reshape(2,-1).T
 if limit:g=g[tree.query(g,distance_upper_bound=limit)[0]<limit]
 sites.append(g)
grid(11300,-7000,24500,12000,65,None)
grid(13500,-6900,19800,10100,25,850)
grid(14500,-6950,18700,9600,10,150)
grid(15560,-3320,15880,-3230,3,None)
def strip(a,dist):
 n=np.gradient(a,axis=0)[:,::-1]*[1,-1]
 n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),.001)
 for t in dist:sites.append(a+n*t)
strip(road,[-20,-12,-8,-6,-4,0,4,6,8,12,20])
for l in lakes:
 for ring in [l['points'],*l.get('holes',[])]:
  v=sh.get_coordinates(sh.segmentize(sh.LinearRing(ring),6 if l==lakes[0] else 11))
  strip(v,[-6,-1.2,1.2,6])
sites.append(sh.get_coordinates(sh.segmentize(sh.box(11298,-800,24500,12000).boundary,65))[1:])
g=np.unique(np.round(np.vstack(sites),2),axis=0)
g=g[sh.intersects_xy(region,*g.T)]
tri=Delaunay(g)
faces=tri.simplices
# Keep interior faces, then fill the few concave gaps along the original mesh edge.
parts=sh.polygons(g[faces])
ok=sh.covers(region,parts)
missing=sh.difference(region,sh.coverage_union_all(parts[ok]))
extra=sh.get_parts(sh.constrained_delaunay_triangles(missing))
faces=faces[ok]
if len(extra):
 v=sh.get_coordinates(extra).reshape(-1,4,2)[:,:3]
 f=cKDTree(g).query(v)[1]
 # Winding must be clockwise for a Y-up mesh.
 a,b,c=v.transpose(1,0,2)
 cross=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0])
 f[cross<0]=f[cross<0,::-1]
 faces=np.vstack([faces,f])
faces=faces[:,::-1]
x,z=g.T
e,n=height._utm.transform(5.302267+x/54440,60.808954-z/111420)
def sample(folder,count,w,t,s):
 grid=np.vstack([tifffile.imread(WORK / f'rom-{folder}/dem-0-{j}.tif') for j in range(count)])
 row,col=(t-n)/s-.5,(e-w)/s-.5
 d=np.minimum.reduce([row,col,grid.shape[0]-1-row,grid.shape[1]-1-col])
 return map_coordinates(grid,[row,col],order=1,mode='nearest',output=np.float64),np.clip(d/24,0,1)
y,_=sample('hills',2,-16640,6785920,20)
fine,r=sample('grid',5,-12000,6785600,4)
y+=(fine-y)*r
# Keep the original Y of each vertex bordering the existing mesh.
k=z<=-800
d,j=cKDTree(p[(x0:=np.flatnonzero((xyz[:,0]>11000)&(xyz[:,2]>-7700))) ]).query(g[k])
y[k]=y[k]+(xyz[x0[j],1]-y[k])*np.clip(1-d/70,0,1)
shore=np.minimum(12000-z,24500-x)
y=-4+(np.maximum(-10,y)+4)*np.clip(shore/1400+np.clip(-z/800,0,1),0,1)
for l in lakes:
 poly=sh.Polygon(l['points'],l.get('holes'))
 a,b,c,d=poly.bounds
 mask=(x>a-30)&(x<c+30)&(z>b-30)&(z<d+30)
 pts=g[mask]
 side=sh.contains_xy(poly,*pts.T)
 dist=sh.distance(sh.points(pts),poly.boundary)
 target=l['y']+np.where(side,-np.minimum(5,.36*dist+.08),np.maximum(.14,dist*.23))
 y[mask]+=np.where(side,1,np.clip(1-(dist-2)/21,0,1))*(target-y[mask])
verts=np.column_stack((x,y,z))
keys=np.floor(g[faces].mean(1)/480).astype(int)@[1000,1]
order=keys.argsort()
faces=faces[order]
cuts=np.r_[0,np.flatnonzero(np.diff(keys[order]))+1,len(order)]
tiles=[]
for a,b in zip(cuts,cuts[1:]):
 cloud=verts[faces[a:b].ravel()]
 center=(cloud.min(0)+cloud.max(0))*.5
 rad=np.linalg.norm(cloud-center,axis=1).max()
 tiles.append([int(a*3),int(b*3),*np.round(center).astype(int).tolist(),int(rad)+100])
json.dump(dict(source='© Kartverket NHM DTM CC BY 4.0 / © OpenStreetMap contributors ODbL 1.0',xyz=pack(np.round(verts*100)),index=pack(faces),tiles=tiles,remove=remove.tolist()),open(DATA / 'romarheim.json','w'),separators=(',',':'))
