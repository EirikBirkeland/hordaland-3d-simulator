import * as T from '../../../vendor/three/three.module.js'
import {asset} from '../../library.js'
import {current} from '../../fjord/current.js'
import {footprints} from '../../fjord/flora/patches.js'
import {random} from '../../sites.js'

const {abs,atan2,cos,floor,max,min,PI,sin,sqrt}=Math

// Index actual stipes, including those in sparse stands. A bed centre may
// be a long way from cover, particularly in the open swimming lane.
function refuges(height,valid){
 const cells=new Map()
 function record(plant){
  const {x,z}=plant.pos,key=1024*floor(x/3)+floor(z/3)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(plant)
 }

 function claimed(fish,a,x,y,z){
  if(!fish)return false
  for(const other of fish){
   const q=other.refuge
   if(!q||other===a||other.absent||other.dead||other.alive===false)continue
   if((q.x-x)**2+(q.y-y)**2+(q.z-z)**2<(.67*(other.length+a.length))**2)return true
  }
  return false
 }

 function openRoute(pos,dx,dy,dz,L){
  const steps=max(2,Math.ceil(sqrt(dx*dx+dy*dy+dz*dz)/.25))
  for(let k=1;k<steps;k++){
   const t=k/steps
   if(!valid(pos.x+t*dx,pos.y+t*dy,pos.z+t*dz,.22*L))return false
  }
  return true
 }

 function select(a,danger,clear,fish){
  const {home,pos,length:L,seed}=a
  const i=floor(home.x/3),j=floor(home.z/3)
  const source=danger??pos,offset=.065+.5*L
  let best=Infinity,bx,by,bz
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
   const plants=cells.get(1024*u+v)
   if(!plants)continue
   for(const plant of plants){
    const p=plant.pos
    if(plant.absent||plant.dead||plant.alive===false||abs(p.y-home.y)>1.35)continue
    // Tuck in just beyond the stem, with a different bias for each fish.
    const angle=atan2(p.z-source.z,p.x-source.x)+.8*(seed-.5)
    const x=p.x+offset*cos(angle),z=p.z+offset*sin(angle)
    const back=(x-home.x)**2+(z-home.z)**2
    const dx=x-pos.x,dz=z-pos.z,travel=dx*dx+dz*dz
    if(back>2.5**2||travel>2.5**2)continue
    const y=max(p.y+.09,height(x,z)+max(.1,.5*L)),dy=y-pos.y
    if(y>p.y+.6*plant.length)continue
    // The approach must not initially close the gap to the threat.
    if(danger&&dx*(pos.x-danger.x)+dz*(pos.z-danger.z)+dy*(pos.y-danger.y)<0)continue
    // Prefer a short dash, then a taller canopy close to home.
    const cost=travel+.23*back+.6*dy*dy-.08*min(2.5,plant.length)
    if(cost>=best||claimed(fish,a,x,y,z))continue
    if(!valid(x,y,z,.24*L)||!openRoute(pos,dx,dy,dz,L))continue
    if(clear&&!clear(x,y,z,L,atan2(dz,dx),0))continue
    best=cost;bx=x;by=y;bz=z
   }
  }
  return best<Infinity?{x:bx,y:by,z:bz}:null
 }
 return {record,select}
}

export function kelp(env){
 const {ctx,height,valid,add,rand,sites}=env
 const {normal,isClear}=ctx.terrain
 const beds=env.kelpBeds=[]
 const cover=refuges(height,valid)
 env.kelpRefuge=cover.select
 const {reserve,occupied}=footprints(),groves=footprints()
 const up=new T.Vector3(0,1,0),scale=new T.Vector3(),flow={}
 const lean=new T.Quaternion(),spin=new T.Quaternion()
 for(const bed of env.shellBeds??[])reserve(bed.x,bed.z,.84)

 function root(id,x,z,s,yaw){
  if(max(abs(x),abs(z))<53||occupied(x,z))return false
  const y=height(x,z)
  if(y> -2.5||y< -18)return false
  const size=asset(id,'low').size,red=size<1
  // Leave room for a lifted blade tip in the trough of a wave.
  s=min(s,(-y-.58)/(1.22*size))
  const r=(red ? .12 : .34)*s
  if(isClear?.(x,z,r)===false||ctx.green?.isClear?.(x,z,r)===false)return false
  if(!valid(x,y+r+.03,z,r)||!valid(x,y+.72*size*s,z,r))return false
  const n=normal(x,z)
  if(n.y<(red ? .47 : .67))return false
  // Short fans hug the rock while long buoyant stipes stand upright.
  n.lerp(up,red ? .21 : .76).normalize()
  lean.setFromUnitVectors(up,n).multiply(spin.setFromAxisAngle(up,yaw))
  const a=add(id,x,y,z,s)
  a.mat.compose(a.pos,lean,scale.setScalar(s))
  a.shade=.12+.1*sin(x*1.2+z*.3)+.11*cos(z*1.5+x*.9)+.08*sin(z*71+x*57)
  a.tint=.1*sin(x*12+z*15)
  if(!red)cover.record(a)
  reserve(x,z,red ? .29 : .35+.27*s)
  return true
 }

 // Irregular ribbons follow the contours. The older canopy is broken up
 // by younger plants on the margins and little colonies of red algae.
 function stand(cx,cz,dominant,rng,length,width,attempts){
  const h=height(cx,cz),n=normal(cx,cz)
  const angle=atan2(n.z,n.x)+.34*(rng()-.5),c=cos(angle),d=sin(angle)
  current(cx,h,cz,0,flow)
  const yaw=atan2(flow.x,flow.z),bend=rng()-.5
  let count=0
  for(let i=0;i<attempts;i++){
   const theta=rng()*2*PI,edge=sqrt(rng())
   const u=edge*cos(theta),v=edge*sin(theta)+bend*u*u
   const x=cx-d*u*length+c*v*width,z=cz+c*u*length+d*v*width
   const depth=-height(x,z),light=min(1,(18-depth)/6)
   if(depth<2.5||rng()>light)continue
   const id=rng()>.16+.35*edge*edge ? dominant :
    depth<6&&rng()<.6 ? 'winged-kelp' : rng()<.6 ? 'sugar-kelp' : 'oarweed'
   const s=(.87+.54*rng())*(1-.37*edge*edge)*(.72+.28*light)
   if(!root(id,x,z,s,yaw+.52*u+1.9*(rng()-.5)))continue
   count++
   if(rng()>.22)continue
   const side=rng()*2*PI,red=depth<7&&rng()<.48 ? 'irish-moss' : 'dulse'
   for(let j=0;j<3;j++){
    const a=side+j*.55,r=.68+.29*rng()
    root(red,x+r*cos(a),z+r*sin(a),.65+.72*rng(),a)
   }
  }
  if(count)groves.reserve(cx,cz,length+3)
  return count
 }

 // A swim lane between two stands just below the eiders' feeding shelf.
 const x=73.5,z=-237,y=height(x,z)+1.18
 if(valid(x,y,z,.8)){
  const rng=random(77148)
  reserve(x,z,2.2)
  for(let i=0;i<=7;i++)reserve(x+i,z+i*.1,1.34)
  const left=stand(79,-239,'forest-kelp',rng,6,1.65,48)
  const right=stand(79,-234.55,'forest-kelp',rng,6,1.55,48)
  if(left&&right)beds.push({x:78,y:height(78,-236.5),z:-236.5,lane:true})
  stand(86,-236,'sugar-kelp',rng,4,2.4,32)
  for(let i=0;i<18;i++){
   const side=i%2 ? -1 : 1
   root('dulse',x+2.12+1.65*rng(),z+.26+side*(1.4+.63*rng()),.75+.59*rng(),2*PI*rng())
  }
  ctx.spots?.push({id:'kelp-forest',name:'Kelp forest',x,y,z,heading:96,tilt:-4})
 }

 function scatter(pool,quota){
  for(const {x,y,z} of pool){
   if(!quota)break
   if(y> -3||y< -16||groves.occupied(x,z))continue
   const n=normal(x,z)
   if(n.y<.68||n.y>.996||rand()>min(1,(18+y)/7))continue
   const id=rand()<.57 ? 'forest-kelp' : y> -6 ? 'oarweed' : 'sugar-kelp'
   const length=2.6+rand()*4.8
   const count=stand(x,z,id,rand,length,1+rand()*1.8,Math.floor(4.7*length))
   if(count>=5)beds.push({x,y,z})
   if(count)quota--
  }
 }
 scatter(sites.shore,84)
 scatter(sites.reef,64)
}
