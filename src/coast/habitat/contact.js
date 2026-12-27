import * as T from '../../../vendor/three/three.module.js'

const {min,max,ceil,sqrt}=Math
const zeroSq=1e-16,margin=.0005

// Each boulder is a separate closed solid. Split its faces along the longest
// axis of each box, keeping the render indices intact for shading and batching.
function solid(g){
 const v=g.attributes.position.array
 const f=new Uint32Array(g.index?.count??g.attributes.position.count)
 for(let i=0;i<f.length;i++)f[i]=3*(g.index?g.index.array[i]:i)
 function split(start,end){
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
  for(let i=start;i<end;i++){
   const k=f[i],x=v[k],y=v[k+1],z=v[k+2]
   x0=min(x0,x);x1=max(x1,x)
   y0=min(y0,y);y1=max(y1,y)
   z0=min(z0,z);z1=max(z1,z)
  }
  const node={x0,x1,y0,y1,z0,z1,start,end,left:null,right:null}
  if(end-start<=24)return node
  const w=x1-x0,h=y1-y0,d=z1-z0
  const axis=w>=h&&w>=d?0:h>=d?1:2
  // Compare sums of vertex coordinates to three times the midpoint.
  const mid=1.5*(axis===0?x0+x1:axis===1?y0+y1:z0+z1)
  let cut=start
  for(let i=start;i<end;i+=3){
   if(v[f[i]+axis]+v[f[i+1]+axis]+v[f[i+2]+axis]>=mid)continue
   for(let j=0;j<3;j++){
    const a=f[i+j]
    f[i+j]=f[cut+j]
    f[cut+j]=a
   }
   cut+=3
  }
  if(cut!==start&&cut!==end){
   node.left=split(start,cut)
   node.right=split(cut,end)
  }
  return node
 }
 return {v,f,root:split(0,f.length)}
}

function distanceSq(b,p){
 const x=max(0,b.x0-p.x,p.x-b.x1)
 const y=max(0,b.y0-p.y,p.y-b.y1)
 const z=max(0,b.z0-p.z,p.z-b.z1)
 return x*x+y*y+z*z
}

// A vertical ray through a shared edge must count just one incident face.
// Resolve exact ties as if the ray moved infinitesimally east, then south.
function edge(a,b){
 return (a.z-b.z)||(b.x-a.x)
}

export function contact(geometries,floor){
 const rocks=geometries.map(solid)
 const face=new T.Triangle(),{a,b,c}=face
 const q=new T.Vector3(),near=new T.Vector3(),normal=new T.Vector3()
 let highest,hits,best
 function load({v,f},i){
  a.fromArray(v,f[i])
  b.fromArray(v,f[i+1])
  c.fromArray(v,f[i+2])
 }
 // Count upward crossings per rock for placement in the voids beneath
 // overhangs. Only the submarine needs the highest point of the whole stack.
 function vertical(rock,node,x,z,y){
  const probe=y===-Infinity
  if(x<node.x0||x>node.x1||z<node.z0||z>node.z1||node.y1<(probe?highest:y))return
  if(node.left){
   vertical(rock,node.left,x,z,y)
   vertical(rock,node.right,x,z,y)
   return
  }
  for(let i=node.start;i<node.end;i+=3){
   load(rock,i)
   const ax=a.x-x,az=a.z-z,bx=b.x-x,bz=b.z-z,cx=c.x-x,cz=c.z-z
   const u=bx*cz-bz*cx,v=cx*az-cz*ax,w=ax*bz-az*bx
   const area=u+v+w
   if(!area||u*area<0||v*area<0||w*area<0)continue
   const h=a.y+(v*(b.y-a.y)+w*(c.y-a.y))/area
   if(probe)highest=max(highest,h)
   else if(h>=y&&(u||edge(b,c))*area>0&&(v||edge(c,a))*area>0&&(w||edge(a,b))*area>0)hits++
  }
 }
 function roof(x,z){
  highest=-Infinity
  for(const rock of rocks)vertical(rock,rock.root,x,z,-Infinity)
  return highest
 }
 function inside(rock,p){
  if(distanceSq(rock.root,p)>0)return false
  hits=0
  vertical(rock,rock.root,p.x,p.z,p.y)
  return (hits&1)!==0
 }
 function nearest(rock,node,p,first){
  if(distanceSq(node,p)>=best)return false
  if(node.left){
   const hit=nearest(rock,node.left,p,first)
   if(hit&&first)return true
   return nearest(rock,node.right,p,first)||hit
  }
  let hit=false
  for(let i=node.start;i<node.end;i+=3){
   load(rock,i)
   face.closestPointToPoint(p,q)
   const d=q.distanceToSquared(p)
   if(d>=best)continue
   if(first)return true
   hit=true
   best=d
   near.copy(q)
   if(d<zeroSq)face.getNormal(normal)
  }
  return hit
 }
 function open(p,r){
  best=max(r*r,zeroSq)
  for(const rock of rocks){
   if(distanceSq(rock.root,p)>=best)continue
   if(nearest(rock,rock.root,p,true)||inside(rock,p))return false
  }
  return true
 }
 function clear(p,r=0){
  return p.y>=floor(p.x,p.z)+r&&open(p,r)
 }

 const before=new T.Vector3(),step=new T.Vector3()
 function slide(p,r,bed){
  const limit=max(r*r,zeroSq)
  for(let pass=0;pass<8;pass++){
   let moved=false
   for(const rock of rocks){
    if(distanceSq(rock.root,p)>=limit)continue
    const buried=inside(rock,p)
    best=buried?Infinity:limit
    if(!nearest(rock,rock.root,p,false))continue
    if(best>=zeroSq)normal.subVectors(p,near).multiplyScalar((buried?-1:1)/sqrt(best))
    p.copy(near).addScaledVector(normal,r+margin)
    moved=true
   }
   const base=bed(p.x,p.z)+r
   if(p.y<base){p.y=base;moved=true}
   if(!moved)return pass>0
  }
  // A pinch between two facets or the seabed may be too tight to enter.
  // Stay on the approach side. Recover a buried spawn above local solids.
  if(!open(p,r)){
   if(before.y>=bed(before.x,before.z)+r&&open(before,r))p.copy(before)
   else for(const {root:b} of rocks)
    if(p.x>=b.x0-r&&p.x<=b.x1+r&&p.z>=b.z0-r&&p.z<=b.z1+r)p.y=max(p.y,b.y1+r+margin)
  }
  return true
 }
 function constrain(p,old,r=.21,bed=floor){
  // Nav normally advances by <=14 cm. Subdivide further at inspection
  // scale so a step from clear water cannot cross even a thin lip.
  before.copy(old??p)
  const n=max(1,ceil(step.subVectors(p,before).length()/max(.03,r)))
  step.divideScalar(n)
  let hit=false
  for(let i=0;i<n;i++){
   if(n>1)p.addVectors(before,step)
   if(slide(p,r,bed))hit=true
   before.copy(p)
  }
  return hit
 }
 return {constrain,roof,clear}
}
