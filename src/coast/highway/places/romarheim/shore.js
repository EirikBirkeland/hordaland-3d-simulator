import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'
import {lakes} from './lakes.js'

// Surveyed water edges drive the placement. Look up distance to the open
// road once per clump, independent of polyline sampling density.
function highwayDistance(road){
 const cells=new Map(),key=(x,z)=>x+65536*z
 for(let i=1;i<road.points.length;i++){
  if(road.flags?.[i-1]===1)continue
  const [a,b]=road.points[i-1],[c,d]=road.points[i]
  const dx=c-a,dz=d-b,seg={a,b,dx,dz,inv:1/(dx*dx+dz*dz||1)}
  for(let j=Math.floor(Math.min(b,d)/128)-1;j<=Math.floor(Math.max(b,d)/128)+1;j++){
   for(let k=Math.floor(Math.min(a,c)/128)-1;k<=Math.floor(Math.max(a,c)/128)+1;k++){
    const id=key(k,j)
    if(!cells.has(id))cells.set(id,[])
    cells.get(id).push(seg)
   }
  }
 }
 return (x,z)=>{
  const nearby=cells.get(key(Math.floor(x/128),Math.floor(z/128)))
  let best=128*128
  if(nearby)for(const {a,b,dx,dz,inv} of nearby){
   const u=x-a,v=z-b,t=Math.max(0,Math.min(1,(u*dx+v*dz)*inv))
   best=Math.min(best,(u-t*dx)**2+(v-t*dz)**2)
  }
  return Math.sqrt(best)
 }
}

const granite=[0x777e7b,0x8d8c81,0xa09c8e,0x767474,0x717773,0x878480,0x626966]
const sedge=[0x9c964c,0x777c3d,0xb0a766,0x908a4d,0x707840]

// Broken, nearly parallel planes of gneiss with a darker splash zone.
// Set the foot of every face into the actual bank or below the water.
function rock(g,height,rand,x,z,y,water,r,yaw,flat,scale=1){
 // Shrinking a rock in a local clearing must leave the seeded sequence
 // for the rest of the lake intact.
 const original=r
 r*=scale
 const f=g.near(r>1.3?1550:r>.43?520:r>.18?180:80).local(x,y,z,yaw)
 const color=granite[Math.floor(rand()*granite.length)]
 const stone=r>.4?{layer:concrete,color}:color
 const breadth=r*(.39+rand()*.46),rise=r*(flat?.23+.22*rand():.52+.47*rand())
 const tilt=.3*(rand()-.5),n=original>1?7:5
 const base=[],rim=[],damp=[]
 for(let j=0;j<n;j++){
  const t=(j+rand()*.34)*2*Math.PI/n
  const u=r*Math.cos(t)*(.83+.23*rand()),v=breadth*Math.sin(t)
  const ground=height(x+u*f.c+v*f.s,z-u*f.s+v*f.c)-y
  const low=Math.min(-.12*r,ground-.07),high=rise*(.6+.3*rand())+u*tilt
  const q=.62+.28*rand()
  base.push([u,low,v]);rim.push([q*u,high,q*v])
  const h=Math.min(high,Math.max(low,water-y+.04+.06*rand()))
  const scale=1+(q-1)*(h-low)/(high-low)
  damp.push([scale*u,h,scale*v])
 }
 const top=[.12*r,rise,-.09*breadth]
 const lichen=flat&&y+rise/scale>water+.4&&rand()<.38
 const cap=lichen?{layer:concrete,color:rand()<.5?0x868761:0x737757}:stone
 for(let j=0;j<n;j++){
  const k=(j+1)%n
  if(r>.6){
   f.quad(base[j],damp[j],damp[k],base[k],stone,[.21,.48,.48,.21])
   f.quad(damp[j],rim[j],rim[k],damp[k],stone,[.62,.96,.96,.62])
  }else f.quad(base[j],rim[j],rim[k],base[k],stone,[.32,.87,.87,.32])
  f.tri(rim[j],top,rim[k],cap,[.96,1.13,.96])
 }
}

function rushes(g,rand,x,y,z){
 const clump=g.near(180).local(x,y-.07,z)
 const h=.37+.44*rand()
 for(let j=0;j<15;j++){
  const a=2.4*j,r=.045*Math.sqrt(j)
  const u=r*Math.cos(a),v=r*Math.sin(a),w=.016+.012*rand()
  const top=[2.1*u+.07,h*(.74+.5*rand())-r,2*v]
  const shade=sedge[Math.floor(rand()*sedge.length)]
  clump.tri([u-w,0,v],[u+w,0,v+.026],top,shade,[.29,.48,1.35])
  if(j<2){
   const [X,Y,Z]=top
   clump.near(80).tri([X-.009,Y-.06,Z],[X+.022,Y-.055,Z],[X+.021,Y+.06,Z],0x855d34)
  }
 }
}

// A patch repeats the local strike while the cut height and fractures
// vary. Keep low coves grassy and the steeper shores predominantly stone.
function bank(g,height,roadDistance,lake,points,rand){
 if(points.length<3)return
 const water=lake.y,store=lake.name==='Storevatnet'
 let next=rand()*3
 for(let i=0;i<points.length;i++){
  const [a,b]=points[i],[c,d]=points[(i+1)%points.length]
  const len=Math.hypot(c-a,d-b)
  if(len<.01)continue
  const dx=(c-a)/len,dz=(d-b)/len
  for(;next<len;next+=(store?2.4:5.7)*(.6+rand())){
   let x=a+next*dx,z=b+next*dz
   const distance=roadDistance(x,z)
   if(distance<11||distance>=128&&rand()>(store?.26:.14))continue
   const facing=height(x+3*dz,z-3*dx)>height(x-3*dz,z+3*dx)?1:-1
   const nx=dz*facing,nz=-dx*facing
   // Move to the true waterline where a DEM triangle cuts the mapped edge.
   let lo=-4,hi=4
   if(height(x+lo*nx,z+lo*nz)<=water&&height(x+hi*nx,z+hi*nz)>water){
    for(let k=0;k<5;k++){
     const m=(lo+hi)*.5
     if(height(x+m*nx,z+m*nz)>water)hi=m
     else lo=m
    }
    x+=nx*hi;z+=nz*hi
   }
   const land=height(x+nx*2,z+nz*2)-water
   const detail=distance<90||store&&distance<128
   const wind=Math.sin(x*.098+z*.071)+Math.cos(z*.044-x*.021)
   if(land<.78&&land>-.12&&wind<-.24&&detail){
    for(let k=0;k<(store?13:7);k++){
     const t=(rand()-.5)*4,r=rand()*1.85-.62
     const X=x+t*dx+r*nx,Z=z+t*dz+r*nz,h=height(X,Z)
     if(h>water-.21&&h<water+.38)rushes(g,rand,X,h,Z)
    }
    continue
   }
   if(wind<-.75||land<-.5||distance<16&&land>2)continue
   const scale=Math.min((distance-9)*.34,1.1+rand()**2*3.6)
   const yaw=Math.atan2(-dz,dx)+.52*Math.sin(x*.016-z*.035)
   const shelf=wind>.23||land>1.3
   const count=detail?(store?13:7):3
   for(let j=0;j<count;j++){
    const r=j===0?scale:j<3?scale*(.18+.47*rand()):.09+.42*rand()**2
    const along=(rand()-.5)*scale*2.6,across=(rand()-.3)*(j<3?scale:1.7)
    const X=x+dx*along+nx*across,Z=z+dz*along+nz*across,Y=height(X,Z)
    if(Y<water-.31*r||Y>water+2.2||distance<24&&roadDistance(X,Z)<7.7+r)continue
    // Leave the feeding run and its low, wet perches clear of generic slabs.
    const run=store&&Math.abs(X-15571)<9+r&&Math.abs(Z+3169)<8+r
    const meadow=store&&Math.abs(X-16384)<15&&Math.abs(Z+3346)<26
    rock(g,height,rand,X,Z,Y,water,r,yaw+(rand()-.5)*(j<3?.55:2.4),shelf&&j<3,
     run?Math.min(.24/r,.35):meadow?Math.min(.65/r,1):1)
   }
  }
  next-=len
 }
}

export function shore({g,network,height}){
 const road=network.find(r=>r.id===661)
 if(!road)return
 const distance=highwayDistance(road)
 for(const lake of lakes){
  const [x,z]=lake.points[0]??[]
  if(!Number.isFinite(x)||!Number.isFinite(lake.y))continue
  const rand=random(Math.floor(x*41+z*113))
  bank(g,height,distance,lake,lake.points,rand)
  for(const island of lake.holes??[]){
   if(lake===lakes[0]&&island===lake.holes[2])continue // detailed gneiss shelves
   bank(g,height,distance,lake,island,rand)
  }
 }
}
