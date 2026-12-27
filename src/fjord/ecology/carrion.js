import {MathUtils} from '../../../vendor/three/three.module.js'
import {current} from '../current.js'
import {carcassArt} from './carcass-art.js'

const {min,max,sin,cos,abs}=Math
const {clamp}=MathUtils
const capacity=8

// A dive can begin midway through the recycling of an earlier catch.
// Look for open sediment reachable from a crab, without moving any of
// the live population. Further remains come only from actual strikes.
function previousCatch(site,ground,fish,crust){
 const deep=site.index>=2
 const source=fish.find(a=>a.id===(deep?'redfish':'herring')&&!a.guest)
 const spot=site.spots?.[site.id==='trench'?1:0]
 if(!source||!spot)return
 const [_,x,z]=spot
 let crab,best=Infinity
 for(const a of crust){
  if(a.guest||a.id!==(deep?'troll-crab':'edible-crab'))continue
  const d=(x-a.pos.x)**2+(z-a.pos.z)**2
  if(d<best){best=d;crab=a}
 }
 if(!crab)return
 const {floor}=site,{bed}=ground
 const length=clamp(source.length,.21,.46),seed=source.seed
 const pos=crab.pos.clone()
 let heading,score=Infinity
 for(let i=0;i<32;i++){
  const theta=seed*6.28+2.399963*i,r=.45+.12*(i%5)
  const dx=r*cos(theta),dz=r*sin(theta)
  const u=crab.pos.x+dx,v=crab.pos.z+dz,y=floor(u,v)
  if(max(abs(u),abs(v))>49||y>-.4)continue
  let relief=0
  for(let j=0;j<=8;j++){
   const px=u-j*dx/8,pz=v-j*dz/8
   relief=max(relief,bed(px,pz)-floor(px,pz))
  }
  if(relief>.008)continue
  const yaw=1.57-theta,w=length*.48*cos(yaw),q=-length*.48*sin(yaw)
  const roughness=max(abs(bed(u+w,v+q)-y),abs(bed(u-w,v-q)-y))
  const cost=roughness+.08*abs(r-.68)+.18*abs(y-crab.pos.y)
  if(cost>=score)continue
  score=cost
  pos.set(u,bed(u,v)+.055*length,v)
  heading=yaw
 }
 if(score<Infinity)return {id:source.id,pos,length,heading,seed,settled:true,remaining:.77,landed:0}
}

export function carrion(ground,water){
 const art=carcassArt(ground,water),remains=[],flow={}
 function seedBed(site,fish,crust){
  const body=previousCatch(site,ground,fish,crust)
  if(body&&!remains.length)remains.push(body)
 }
 function discard(prey,predator,t){
  if(remains.length>=capacity)return
  const {id,length}=prey,seed=prey.seed??.5
  const body={id,pos:prey.pos.clone(),length,seed,heading:prey.heading??0,
   remaining:.64+.18*seed,settled:false,born:t}
  remains.push(body)
  return body
 }
 function update(t,h){
  if(!(h>0))return
  for(let i=remains.length-1;i>=0;i--){
   const a=remains[i]
   if(!a.settled){
    // Advection and the fall speed depend only on the water and the
    // size of the remains. Even deep-water falls keep their full path.
    const p=a.pos,L=a.length
    current(p.x,p.y,p.z,t,flow)
    p.x=clamp(p.x+h*flow.x,-49.5,49.5)
    p.z=clamp(p.z+h*flow.z,-49.5,49.5)
    const bottom=ground.bed(p.x,p.z)+.055*L
    const sink=(.21+.38*L)*min(1,.3+2*(t-a.born))
    p.y=max(bottom,p.y+h*(flow.y-sink))
    a.heading+=h*(.13*sin(.75*t+6.28*a.seed)+.04)
    if(p.y===bottom){a.landed=t;a.settled=true}
   }else if(t-a.landed>22){
    // Even a body that attracts no scavengers eventually breaks down.
    a.remaining=max(0,a.remaining-h/(99+62*a.seed))
   }
   if(a.remaining<=0)remains.splice(i,1)
  }
 }
 return {remains,seedBed,discard,update,draw(t){art.update(remains,t)},
  dispose(){remains.length=0;art.dispose()}}
}
