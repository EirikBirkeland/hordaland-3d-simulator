import {recallShelter} from './shelter.js'

// The same coastal resident occupies a stable species slot each visit.
// A recruit inherits the route but starts with no experience.
const curious=new Set(['cod','pollack','cuckoo-wrasse','ballan-wrasse','red-wrasse','goldsinny','lumpsucker','corkwing','rock-cook'])
const residents=new Set([...curious,'eel','wolffish','tusk','conger','ling','gurnard','haddock','shanny','butterfish','black-goby','two-spotted-goby'])
const {min,max,hypot,cos,sin,atan2}=Math
const point=p=>[p.x,p.y,p.z].map(x=>Math.round(1000*x)/1000)
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&Math.abs(p[0])<49&&Math.abs(p[2])<49&&p[1]<-.1&&p[1]>-400
const winCount=x=>Number.isFinite(x)?min(20,max(0,Math.trunc(x))):0
const trustScore=x=>Number.isInteger(x)&&x>=-3&&x<=4?x:0
const alertFactor=trust=>1-trust*(trust<0 ? .11 : .06)
const wary='Keeping clear after a diver rushed past.'
const familiar='Approaching after a quiet encounter.'
const returning='It caught prey here earlier.'

export function experience(fish,ground,saved={}){
 const counts=new Map(),watched=[],prior={x:0,y:0,z:0}
 let moving=0,seen=false,scan=0,step=0,vx=0,vy=0,vz=0,hull=0,jumped=false
 for(const a of fish){
  if(!residents.has(a.id)||a.guest||a.station)continue
  const i=counts.get(a.id)||0
  counts.set(a.id,i+1)
  const id=a.id+'/'+i,old=saved?.[id],r=a.refuge
  const trust=trustScore(old?.trust)
  const e=a.memory={id,patch:valid(old?.patch)?old.patch.slice():null,wins:winCount(old?.wins),rest:0,
   trust,alertFactor:alertFactor(trust),quiet:0,learnAfter:0,startledUntil:0,look:0,clear:false,
   feeding:0,seek:14+a.seed*19,ready:0,interest:null,seenMeal:0,aim:{weight:.84,hold:0}}
  if(r&&valid(old?.hiding)){
   const [x,y,z]=old.hiding
   if(recallShelter(r,x,y,z,ground)){
    Object.assign(r,{x,y,z,alarm:false,left:3+8*a.seed})
    e.hiding=old.hiding.slice()
   }
  }
  e.curiosity=curious.has(a.id)&&(i===0||a.seed>.54)
  watched.push(a)
 }
 function update(t,h,diver,radius=0,frameDt=h){
  step=h
  if(!(h>0))return
  if(hull!==radius){seen=false;moving=0;hull=radius}
  if(diver){
   // All physics substeps share a single visitor sample per rendered
   // frame. A jump to a different viewpoint is not a swimming approach.
   const rate=seen&&frameDt>0?1/frameDt:0
   vx=(diver.x-prior.x)*rate
   vy=(diver.y-prior.y)*rate
   vz=(diver.z-prior.z)*rate
   const speed=hypot(vx,vy,vz)
   jumped=speed>10
   moving=jumped?0:max(speed,moving*Math.exp(-h*3))
   prior.x=diver.x;prior.y=diver.y;prior.z=diver.z
  }else moving=0
  seen=!!diver
  if(scan>t)return
  scan=t+.25
  for(const a of watched){
   const e=a.memory
   if(a.dead){
    e.hiding=e.patch=e.interest=null;e.wins=e.rest=e.feeding=0
    e.trust=e.quiet=e.learnAfter=e.startledUntil=e.ready=e.seenMeal=e.look=0
    e.alertFactor=1
    continue
   }
   if(a.absent||a.pilot||a.alive===false||a.fear>.12)continue
   if(a.refuge?.phase==='rest'&&a.sheltering){
    if(++e.rest>=6&&!e.hiding)e.hiding=point(a.refuge)
   }else e.rest=0
   // Successful captures override a favourite foraging ground.
   if(a.fedUntil>t&&a.fedUntil!==e.seenMeal){
    const bite=a.meal?.until===a.fedUntil?point(a.meal):null
    e.patch=valid(bite)?bite:point(a.pos);e.seenMeal=a.fedUntil;e.seek=a.fedUntil+1
   }else if(a.activity==='Foraging'&&!e.patch&&++e.feeding>=7){
    e.patch=point(a.pos)
   }
  }
 }
 function save(){
  const records={}
  for(const a of watched){
   const {id,patch,hiding,wins,trust}=a.memory
   if(a.dead||!(patch||hiding||wins||trust))continue
   const record=records[id]={patch:valid(patch)?patch.slice():null,hiding:valid(hiding)?hiding.slice():undefined,wins:winCount(wins)}
   if(trustScore(trust))record.trust=trust
  }
  return records
 }
 // Project only the diver's velocity towards this individual. A fish
 // swimming up to a stationary diver must never startle itself.
 function encounter(a,e,t,diver,d,pred,gap){
  const c=a.pos,alert=a.profile?.alert??gap
  const closing=(c.x-diver.x)*vx+(c.y-diver.y)*vy+(c.z-diver.z)*vz
  if(d<alert+.2&&closing>d*.95&&t>=e.startledUntil){
   e.trust=max(-3,min(0,e.trust)-1)
   e.startledUntil=t+5
   e.learnAfter=t+8
  }
  // Allow time between safe encounters. A fleeting glimpse, a chase
  // or a predator's approach interrupts the observation.
  if(t<e.learnAfter||moving>.24||pred>.02||a.fear>.12||a.hunt>.15||a.sheltering||a.cleaning||
    d<gap*.8||d>max(gap+1.4,alert+1.6))e.quiet=0
  else if((e.quiet+=step)>=4+2*a.seed){
   e.trust=min(4,e.trust+1)
   e.quiet=0;e.learnAfter=t+15
  }
  if(e.trust<0&&d<alert*alertFactor(e.trust))a.memoryNote=wary
 }
 // Observe at a stand-off range. A moving human, predator or close
 // approach always overrides curiosity. No camera-only input is used.
 function inspect(a,t,diver,d,radius=0,pred=0){
  const e=a.memory
  if(!e||!(step>0))return false
  if(a.memoryNote===wary||a.memoryNote===familiar||a.memoryNote===returning)a.memoryNote=''
  const gap=radius+1.12+.69*a.length
  const nearby=diver&&!jumped&&diver.y<0&&d<=gap+4&&!a.pilot&&!a.dead&&!a.absent&&a.alive!==false&&a.awake!==false
  if(!nearby)e.look=0
  else if(t>=e.look){
   const c=a.pos
   e.clear=ground.bed((c.x+diver.x)*.5,(c.z+diver.z)*.5)<(c.y+diver.y)*.5
   e.look=t+.25
  }
  const visible=nearby&&e.clear
  if(visible&&!radius)encounter(a,e,t,diver,d,pred,gap)
  else e.quiet=0
  e.alertFactor=radius?1:alertFactor(e.trust)
  if(!e.curiosity)return false
  let s=e.interest
  if(!visible||(!radius&&e.trust<0)||moving>.76||a.cleaning||a.sheltering||pred>.02||a.fear>.21||a.hunt>.16||d<gap*.74){
   if(s){e.ready=t+8;e.interest=null}
   if(moving>.76)e.ready=max(e.ready,t+1.4)
   return false
  }
  if(!s){
   if(t<e.ready||d>gap+4||d<gap*.89||Math.abs(a.pos.y-diver.y)>2.8)return false
   s=e.interest={start:t,angle:atan2(a.pos.z-diver.z,a.pos.x-diver.x),arc:0}
  }
  if(t-s.start>10+4*a.seed){e.ready=t+22;e.interest=null;return false}
  if(d<gap+.64&&!s.arc)s.arc=t
  return true
 }
 function steer(a,t,h,diver,radius,o){
  const e=a.memory
  if(!e||a.pilot||a.dead||a.sheltering||a.cleaning||a.hunt>.15||a.fear>.18||
    a.activity==='Defending territory'||a.activity==='Yielding ground')return null
  const {aim,interest:s}=e
  if(s&&diver){
   const elapsed=s.arc?t-s.arc:0,leaving=elapsed>3.5||t-s.start>8
   const reach=radius+(1.12+.69*a.length)*max(.84,e.alertFactor)
   const angle=s.angle+(a.seed<.5?-1:1)*min(1.65,elapsed*.31+(s.arc ? .38 : 0))
   const r=leaving?reach+3.2:reach
   aim.x=diver.x+cos(angle)*r;aim.z=diver.z+sin(angle)*r
   aim.y=min(-.39,max(diver.y+.25*sin(angle),ground.bed(aim.x,aim.z)+.34*a.length))
   aim.weight=.95;aim.hold=0
   o.speed=leaving?1.39:s.arc ? .83 : 1.18
   o.yaw=0;o.fin=1.2
   a.activity=leaving?'Turning away':s.arc?'Circling':'Investigating'
   if(!leaving&&!radius&&e.trust>0)a.memoryNote=familiar
   return aim
  }
  if(!e.patch||t<e.seek||a.fedUntil>t)return null
  const [x,y,z]=e.patch
  if(t-e.seek>10||hypot(x-a.pos.x,z-a.pos.z)<.3+a.length*.46){
   e.seek=t+17+15*a.seed;return null
  }
  aim.x=x;aim.y=y;aim.z=z;aim.weight=.76;aim.hold=0
  a.activity='Returning to feeding ground'
  if(e.seenMeal)a.memoryNote=returning
  return aim
 }
 return {update,inspect,steer,save}
}
