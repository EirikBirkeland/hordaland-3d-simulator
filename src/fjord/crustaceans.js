import * as T from '../../vendor/three/three.module.js'
import {random} from '../sites.js'
import {current} from './current.js'
import {coverMap} from './crust/cover.js'
import {dens} from './crust/dens.js'
import {denMotion,againstWall} from './crust/retreat.js'
import {pilotCrust} from './crust/pilot.js'
import {engage} from './crust/defence.js'
import {approach,lobsterRecall,lobsterRisk} from './crust/recall.js'
import {lobster} from './crust/lobster.js'
import {crab} from './crust/crab.js'
import {spider} from './crust/spider.js'
import {prawn} from './crust/prawn.js'
import {clawsGLSL} from './crust/claws.js'
import {pincersGLSL} from './crust/pincers.js'
import {spindlesGLSL} from './crust/spindles.js'
import {feelersGLSL} from './crust/feelers.js'
import {footbedGLSL} from './crust/footbed.js'
import {sensorsGLSL} from './crust/sensors.js'
import {gaitGLSL} from './crust/gait.js'
import {tailGLSL} from './crust/tail.js'
import {exploreGLSL} from './crust/explore.js'

const {atan2,cos,sin,max,min,abs,PI,exp}=Math
const {clamp,smoothstep}=T.MathUtils
const modes=new Map([
 ['lobster',11],['langoustine',12],['spiny-squat-lobster',13],['rugose-squat-lobster',13],
 ['shore-crab',14],['edible-crab',14],['harbour-crab',14],['great-spider-crab',15],
 ['long-legged-spider-crab',15],['toad-crab',15],['troll-crab',15],['hermit-crab',16],
 ['prideaux-hermit-crab',16],['northern-shrimp',17],['brown-shrimp',18],
 ['striped-shrimp',18],['rockpool-prawn',18],['long-clawed-porcelain-crab',19]
])
export const crustMode=id=>modes.get(id)??0

// The pose carries distance along the stride cycle, gait intensity, a local
// time and the balance between feeding (positive) and defence (negative).
export const crustGLSL=`
${footbedGLSL}
${tailGLSL}
${sensorsGLSL}
${gaitGLSL}
${exploreGLSL}
${clawsGLSL}
${pincersGLSL}
${spindlesGLSL}
${feelersGLSL}
vec3 crustMove(vec3 p,float kind,float scale,vec4 a){
 vec3 q=p/scale;
 if(kind<13.5){
  vec3 posed=crustClaws(q,kind,a);
  a.y=min(1.,a.y);
  return scale*crustExplore(q,posed,kind,a,scale);
 }
 if(kind<14.5||kind>18.5){
  float variant=abs(scale-.051)<.0001?14.25:abs(scale-.18)<.0001?14.05:kind;
  return scale*crustExplore(q,crustPincers(q,variant,a),variant,a,scale);
 }
 if(kind<16.5)return scale*crustSpindles(q,kind,a);
 return scale*crustFeelers(q,kind,a);
}
`

function activity(c){
 const s=c.state
 if(c.swimmer&&s.hide>0)return c.action<0?'Flicking its tail':c.speed?'Seeking cover':'Settling'
 if(s.task==='hide')return c.mode===16?'Sheltering in its shell':c.speed?'Backing away':'Keeping still'
 switch(s.phase??s.task){
  case 'parry':return 'Parrying'
  case 'yield':return 'Withdrawing'
  case 'feed':case 'pick':return c.mode===19?'Fanning for food':'Feeding'
  case 'dash':return 'Scuttling away'
  case 'brace':case 'guard':return 'On guard'
  case 'flip':return 'Flicking its tail'
  case 'shelter':return 'Sheltering in its den'
  case 'emerge':return 'Leaving its den'
  case 'back':return c.den?'Backing into its den':'Backing away'
  case 'return':return c.mode===12?'Returning to its burrow':'Returning to shelter'
  case 'watch':return 'Watching'
  case 'walk':return c.lateral?'Sidestepping':'Foraging'
  case 'explore':return 'Exploring'
  case 'swim':return 'Swimming'
  case 'hover':return 'Hovering'
  default:return 'Resting'
 }
}

function sense(c,h,diver,vehicleRadius){
 const pos=c.a.pos
 c.scan-=h
 if(c.scan<=0){
  c.scan+=.2
  const previous=c.predator
  c.predator=null
  let d=4
  for(const f of c.hunters){
   const r=pos.distanceToSquared(f.pos)
   if(r<d&&!f.dead&&!f.absent&&f.alive!==false){d=r;c.predator=f}
  }
  if(c.predator!==previous)c.fishPeak=0
 }
 const radius=.68+min(1.7,c.L*5)
 // A sub's centre can stay several body lengths beyond its nearest surface.
 if(c.vehicle!==(vehicleRadius>0)){c.vehicle=vehicleRadius>0;c.visitorPeak=0}
 const visit=diver?1-smoothstep(pos.distanceTo(diver)-vehicleRadius,.25*radius,radius):0
 const f=c.predator
 const fish=f&&!f.absent&&!f.dead&&f.alive!==false?
  1-smoothstep(pos.distanceTo(f.pos),.16,min(2,.39+(f.length??f.size??0))):0
 const visitorAlarm=approach(c,'visitorPeak',visit),fishAlarm=approach(c,'fishPeak',fish)
 const cue=max(visitorAlarm,fishAlarm)
 const alarm=c.mode===11?lobsterRisk(c,h,max(visit,fish),cue):cue
 c.threat*=exp(-.8*h)
 if(alarm>c.threat){
  const danger=fishAlarm>visitorAlarm?f.pos:diver
  c.threat=alarm
  c.dangerYaw=atan2(danger.z-pos.z,pos.x-danger.x)
 }
}

export function crustaceans(site,ground,animals,rand,scavengers,water){
 const settle=coverMap(site,ground),{floor}=site,{bed}=ground
 const list=[],prey=[],hunters=new Map()
 const front=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
 const flow={},empty={prey:[],predators:[]}

 // Fit a contact plane to the animal's footprint. A small shell and a large
 // carapace straddling the same crease should sit at different angles.
 function place(c,h){
  const {a,x,z,L,yaw}=c,n=c.n
  // A resting animal can keep moving its limbs and rotate on the same
  // patch. The static support only changes after a horizontal step.
  if(c.support===undefined||x!==a.pos.x||z!==a.pos.z){
   const span=c.span
   const w=floor(x-span,z),e=floor(x+span,z),s=floor(x,z+span),b=floor(x,z-span)
   const level=floor(x,z)
   const rise=clamp(.5*max(w+e,s+b)-level,0,.08*L)
   n.set(w-e,2*span,b-s).normalize()
   c.support=max(level+rise,(c.den?bed:ground.bed)(x,z))+L*(c.mode===17 ? .235 : .003)
  }
  if(c.den)a.shade=c.den.inside(c)?-.42*(1-smoothstep(c.den.along(c),-.14,1.1)):0
  c.height=min(c.height,max(0,-.075-c.support))
  const suspended=smoothstep(c.height/L,.06,.88)
  up.copy(n)
  up.y+=suspended*2
  up.normalize()
  const dx=cos(yaw),dz=-sin(yaw)
  if(c.lateral){
   right.set(-dz,(up.x*dz-up.z*dx)/up.y,dx).normalize()
   front.crossVectors(up,right)
  }else{
   front.set(dx,-(up.x*dx+up.z*dz)/up.y,dz).normalize()
   right.crossVectors(front,up)
  }
  const y=c.support+c.height
  if(h)a.vel.set(x-a.pos.x,y-a.pos.y,z-a.pos.z).multiplyScalar(1/h)
  a.pos.set(x,y,z)
  a.mat.makeBasis(front,up,right).scale(c.scale).setPosition(a.pos)
 }

 let slot=0
 for(const a of animals){
  const mode=crustMode(a.id)
  if(!mode)continue
  const lateral=mode===14||mode===19,swimmer=mode===17||mode===18
  const L=a.size*a.scale,yaw=atan2(-a.mat.elements[2],a.mat.elements[0])
  const seed=2*PI*rand(),{x,z}=a.pos
  if(!hunters.has(a.id))hunters.set(a.id,[])
  const c={a,id:a.id,mode,L,x,z,yaw,seed,lateral,swimmer,
   act:lateral?crab:swimmer?prawn:mode<=13?lobster:spider,
   span:(mode===15 ? 1.1 : lateral ? .63 : .36)*L,n:new T.Vector3(),scale:new T.Vector3().setScalar(a.scale),
   stride:mode<=13||swimmer ? .24 : .32,rand:random(Math.floor(rand()*4294967296)),
   speed:0,v:0,gait:0,action:0,lift:0,turn:0,response:0,blocked:false,goal:yaw,
   height:mode===17?clamp(a.pos.y-bed(x,z)-.235*L,0,.45):0,
   state:{},threat:0,visitorPeak:0,fishPeak:0,dangerYaw:0,scan:rand()*.2,hunters:hunters.get(a.id)}
  if(mode===11){
   if(!a.guest)c.memoryKey='lobster/'+slot++
   c.recall=lobsterRecall(c.memoryKey&&site.memories?.[c.memoryKey])
  }
  settle(c)
  list.push(c)
  prey.push(a)
 }

 dens(site,ground,animals,list,water)
 for(const c of list){
  const {a,L,seed}=c
  c.homeX=c.x;c.homeZ=c.z
  a.awake=true
  a.length=L
  a.vel=new T.Vector3()
  a.profile=empty
  a.pose=[seed,0,seed,0]
  a.activity=activity(c)
  place(c,0)
 }

 // Fish may receive their profiles later in the scene's startup sequence.
 function update(t,h,diver,armed=false,vehicleRadius=0){
  if(!(h>0))return
  if(hunters.size){
   for(const a of animals)for(const id of a.profile?.prey??[])hunters.get(id)?.push(a)
   hunters.clear()
  }
  for(const c of list){
   const {a,L,n}=c,p=a.pose
   a.memoryNote=null
   if(a.absent||a.dead||a.alive===false){
    scavengers?.steer(c,t,h)
    continue
   }
   // A recruited shrimp has no memory of the previous occupant's attacker.
   if(c.swimmer&&c.arrivedAt!==a.arrivedAt){
    c.arrivedAt=a.arrivedAt
    c.state={}
    c.threat=c.visitorPeak=c.fishPeak=c.scan=0
    c.predator=null
   }
   sense(c,h,diver,vehicleRadius)
   if(c.mode===11)c.tool=armed?diver:null
   if(a.pilot)pilotCrust(c,t,h,a.pilot)
   else c.act(c,t,h)
   const scavenging=scavengers?.steer(c,t,h)
   if(c.den)denMotion(c,scavenging)
   else c.scent=!!scavenging
   if(!a.pilot&&!scavenging&&c.threat<.12&&c.state.patchNote)a.memoryNote=c.state.patchNote
   const diff=c.goal-c.yaw
   const turning=clamp(atan2(sin(diff),cos(diff)),-h*c.turn,h*c.turn)
   c.yaw+=turning
   c.v+=(c.speed-c.v)*(1-exp(-h*c.response))
   if(abs(c.v)<.001*L)c.v=0
   c.expression??=0
   c.expression+=(c.action-c.expression)*(1-exp(-h*(c.swimmer?23:10)))
   // Opening the crusher takes at least as long as the return half of
   // a snap, even if control changes or the key is released mid-stroke.
   const expression=c.expression-(c.counter??0)
   p[3]=c.mode===11?min(expression,p[3]+PI*h/.41):expression
   const lift=c.swimmer?max(c.lift,-.35*L*p[3]):c.lift
   c.height+=(lift-c.height)*(1-exp(-h*(lift>c.height?c.response:6)))
   const angle=c.yaw-(c.lateral?PI/2:0),fx=cos(angle),fz=-sin(angle)
   const slope=(fx*n.x+fz*n.z)/n.y
   const step=h*c.v/Math.sqrt(1+slope*slope)
   let dx=fx*step,dz=fz*step
   if(c.swimmer&&c.height>.12*L){
    current(c.x,a.pos.y,c.z,t,flow)
    const drift=h*.22*min(1,c.height/L)
    dx+=drift*flow.x;dz+=drift*flow.z
   }
   c.blocked=false
   if(dx||dz){
    const x=c.x+dx,z=c.z+dz
    const nose=(step<0 ? -.42 : .42)*L,u=x+fx*nose,v=z+fz*nose
    const tunnel=c.den?.inside(c)
    // While backing in, the tail reaches the opening before the body.
    const tailFirst=c.den&&step<0&&c.den.inside({x:u,z:v})
    const lead=tunnel||tailFirst?bed:ground.bed
    c.blocked=abs(x)>49.9||abs(z)>49.9||floor(x,z)>-.2||
     tunnel&&againstWall(c,x,z)||
     lead(u,v)-floor(u,v)>c.height+.035*L||(tunnel?bed:ground.bed)(x,z)-floor(x,z)>.04*L
    if(c.blocked)c.v=0
    else{c.x=x;c.z=z}
   }
   // Drive the feet by distance. A pivot also takes short steps.
   const travel=c.v*h/L
   const pivot=.18*turning*(1-smoothstep(abs(c.v)/L,.02,.1))
   p[0]+=2*PI*(travel+pivot)/c.stride
   c.gait+=(min(1,(abs(c.v)/L+.18*abs(turning)/h)*10)-c.gait)*(1-exp(-h*13))
   place(c,h)
   // Only lobsters use the upper range for the abdominal flip. Drive
   // this from actual height so that a blocked escape uncurls smoothly.
   p[1]=c.mode<=13&&c.height>.01*L?1+3.8*c.height/L:c.gait
   p[2]=t+c.seed
   a.activity=a.pilot?.activity??scavenging??activity(c)
  }
 }
 function challenge(animal,eye,t){
  if(!animal||animal.dead||animal.absent||animal.alive===false)return null
  const c=list.find(c=>c.mode===11&&c.a===animal)
  return c?engage(c,eye,t):null
 }
 function save(){
  const records={}
  for(const c of list){
   if(!c.memoryKey||c.a.dead||c.a.alive===false)continue
   const m=lobsterRecall(c.recall)
   if(m.encounters||m.caution||m.reach)records[c.memoryKey]=m
  }
  return records
 }
 return {prey,update,challenge,save,dispose(){prey.length=list.length=0;hunters.clear()}}
}
