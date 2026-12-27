"""Compile the triangulated Kartverket terrain with cuttings for the mapped roads."""
from pathlib import Path
import json,zlib,base64
import numpy as np
from scipy.spatial import Delaunay,cKDTree
from height import dem
stage=json.loads(Path('stage.json').read_text())
extra=json.loads(Path('additions.json').read_text())
roads=stage['roads']+extra['roads']
destinations=[dict(name=n,x=r['points'][-1][0],z=r['points'][-1][1]) for n,r in zip(['Hosteland','Matre'],roads[1:3])]+extra['destinations']
roadpoints=np.vstack([a['points'] for a in roads])
ry=np.concatenate([a['ys'] for a in roads])
rw=np.concatenate([np.full(len(a['ys']),a['w']/2) for a in roads])
rf=np.concatenate([np.r_[a['flags'],-1] for a in roads])
tree=cKDTree(roadpoints)
rng=np.random.default_rng(300)
grids=[]
x0,x1,z0,z1=-42000,24500,-40500,-800
def grid(xa,za,xb,zb,step,near,far):
 x,z=np.meshgrid(np.arange(xa,xb,step),np.arange(za,zb,step))
 pts=np.c_[x.ravel(),z.ravel()].astype(float)
 pts+=rng.uniform(-.19*step,.19*step,pts.shape)
 d=tree.query(pts,distance_upper_bound=far)[0]
 x,z=pts.T
 grids.append(pts[(d>=near)&(d<far)&(x>x0)&(x<x1)&(z>z0)&(z<z1-1)])
for step,near,far in [(128,1950,1e5),(64,470,1950),(30,110,470),(12,24,110)]:
 # Only make the finer grids in blocks where the highway crosses.
 size=step*80
 for a in range(x0,x1,size):
  for b in range(z0,z1,size):
   if tree.query([a+size/2,b+size/2])[0]<far+size*.708:
    grid(a,b,min(a+size,x1),min(b+size,z1),step,near,far)
 print(step,sum(map(len,grids)),flush=True)
for roadData in roads:
 pts=np.array(roadData['points']);vec=np.gradient(pts,axis=0)
 lat=np.c_[-vec[:,1],vec[:,0]]/np.maximum(1e-6,np.linalg.norm(vec,axis=1))[:,None]
 w=roadData['w']*.5
 for offset in [0,w+1.4,-w-1.4,w+3.4,-w-3.4,12,-12,23,-23]:
  xy=(pts+offset*lat)[::(1 if abs(offset)<8 else 2 if abs(offset)<15 else 3)]
  grids.append(xy[xy[:,1]<-800.2])
grids.append(np.array([[x,-800] for x in np.r_[np.arange(x0,-800,24),np.arange(-800,769,2),np.arange(784,x1,24),x1]]))
grids.append(np.array([[x,z0] for x in np.arange(x0,x1,100)] + [[x,z] for x in [x0,x1] for z in np.arange(z0,z1,100)]))
grid(-2300,-2400,2300,-800,10,110,20000)
grid(-4200,-4500,4000,-800,23,470,20000)
# Trim back the land to the shore hinge of the three linkspans.
slips=[]
for dest in destinations:
 if dest['name'] not in ('Rutledal','Sløvåg','Ytre Oppedal'):continue
 origin=np.array([dest['x'],dest['z']])
 for road in roads:
  pts=np.asarray(road['points'])
  if np.linalg.norm(pts[0]-origin)<1:pts=pts[::-1]
  if np.linalg.norm(pts[-1]-origin)>1:continue
  direction=origin-pts[-2]
  direction/=np.linalg.norm(direction)
  frame=np.array([[direction[1],-direction[0]],direction])
  slips.append((origin,frame))
  grids.append(origin+np.array([[u,v] for u in (-11,-8,-5,0,5,8,11) for v in (-13,-11,-10,-5,0,4,12,24,32,38)])@frame)
  break
assert len(slips)==3
gridpts=np.unique(np.round(np.vstack(grids)*10),axis=0)*.1
d,i=tree.query(gridpts,workers=8);x,z=gridpts.T
y=dem(x,z); y[y<.18]=-2.2
# Interpolate the road grade on the centreline, including between bridge abutments.
near=np.where(d<23)[0];ix=i[near];length=d[near];grade=ry[ix];flags=rf[ix]
for j in [ix,np.maximum(ix-1,0)]:
 end=np.minimum(j+1,len(ry)-1)
 delta=roadpoints[end]-roadpoints[j];v=gridpts[near]-roadpoints[j]
 t=np.clip((v*delta).sum(1)/np.maximum(1e-8,(delta*delta).sum(1)),0,1)
 dist=np.linalg.norm(v-t[:,None]*delta,axis=1)
 use=(rf[j]>=0)&(dist<=length)
 length=np.where(use,dist,length);flags=np.where(use,rf[j],flags)
 grade=np.where(use,ry[j]+t*(ry[end]-ry[j]),grade)
blend=np.clip((length-rw[ix]-1.4)/7,0,1);blend=blend*blend*(3-2*blend)
bed=np.where(flags==2,np.minimum(y[near],grade-.40),grade-.19)
y[near]=blend*y[near]+(1-blend)*bed
for origin,frame in slips:
 u,v=((gridpts-origin)@frame.T).T
 sea=(v>=-10.1)&(v<33)&(np.abs(u)<8.1)
 y[sea]=np.minimum(y[sea],-2.2)
print(len(y),'Delaunay',flush=True)
tri=Delaunay(gridpts).simplices[:,::-1]
pos=np.c_[x,y,z]
centres=gridpts[tri].mean(axis=1)
key=np.floor((centres[:,0]-x0)/2048)+64*np.floor((centres[:,1]-z0)/2048)
order=np.argsort(key,kind='stable')
tri=tri[order]
starts=np.r_[0,1+np.where(np.diff(key[order]))[0]]
lo=np.minimum.reduceat(pos[tri].min(axis=1),starts)
hi=np.maximum.reduceat(pos[tri].max(axis=1),starts)
tiles=[[int(a*3),int(b*3),*np.rint(c).astype(int).tolist(),int(r)+4] for a,b,c,r in zip(starts,np.r_[starts[1:],len(tri)],(hi+lo)/2,np.linalg.norm(hi-lo,axis=1)/2)]
def encode(a):
 d=np.diff(a,axis=0,prepend=0).astype('<i4')
 return base64.b64encode(zlib.compress(d.tobytes(),5)).decode()
print(len(tri),len(tiles),flush=True)
data=dict(source=stage['source'],roads=roads,destinations=destinations,delta=True,tiles=tiles,xyz=encode(np.rint(pos*100)),index=encode(tri.astype(int)))
Path('wide.json').write_text(json.dumps(data,separators=(',',':')))
