import {experience} from './ecology/experience.js'
import {cleaning} from './ecology/cleaning.js'
import {appetite} from './ecology/diet.js'
import {feeding,mouthFraction,mouthPoint} from './feeding.js'
import {swim} from './helm/fish.js'
// Free-swimming animals. Positions and velocities persist across LOD changes.
import * as T from '../../vendor/three/three.module.js'
import {current} from './current.js'
import {flock} from './flock.js'
import {groupHunt} from './ecology/group-hunt.js'
import {schooling} from './ecology/schooling.js'
import {shelter} from './ecology/shelter.js'
import {territories} from './ecology/territory.js'
const {sin,cos,min,max,hypot,atan2,exp,PI}=Math
const {clamp,smoothstep}=T.MathUtils
const effect={},flow={},steer={},rot=new T.Quaternion(),angles=new T.Euler(),scl=new T.Vector3(),lead=new T.Vector3()
const reset={speed:1,yaw:0,pitch:0,roll:0,lift:0,beat:1,bend:1,fin:1}

// A lone hunter can abandon one escaping fish without losing sight of
// the rest of the shoal. Measure progress at the jaws, so banking back
// toward a fish passing the tail also buys the hunter a little time.
function pursue(a,prey,t,h,hunger){
 const p=a.profile,L=a.length
 const range=a.pos.distanceTo(prey.pos)
 const drive=(1-smoothstep(range,.4,4+L*2))*hunger
 if(drive<.045)return 0
 const chase=a.chase??={velocity:new T.Vector3()}
 const gap=mouthPoint(a,lead).distanceTo(prey.pos),v=prey.vel
 if(chase.prey!==prey){
  chase.prey=prey
  chase.best=gap
  chase.until=t+1.1+1.35/p.turn+.45*a.seed
  if(v)chase.velocity.copy(v)
 }else if(gap<chase.best-.03-.045*L){
  chase.best=gap
  chase.until=t+1.1+.8/p.turn+.45*a.seed
 }else if(t>=chase.until){
  chase.avoid=prey
  chase.lost=t
  chase.retry=t+2.5+2*a.seed
  return 0
 }

 // Shorten the prediction when the prey changes course. Closing speed
 // accounts for a head-on pass, and the lead vanishes at mouth contact.
 lead.subVectors(prey.pos,a.pos)
 const reach=mouthFraction(a)*L
 if(v&&range>reach){
  const turn=chase.velocity.distanceTo(v)
  const horizon=.24+(.62+.36*a.seed)/(1+5*turn)
  const closing=max(.38,max(a.speed,.73*p.burst)-lead.dot(v)/range)
  const time=min(horizon,(range-reach)/closing)
  lead.addScaledVector(v,time)
  chase.velocity.lerp(v,1-exp(-h*3))
 }
 // Ease off during a tight turn and launch once the nose lines up.
 // Hovering hunters can hold back longer than continuous swimmers.
 const m=a.mat.elements
 const facing=(lead.x*m[0]+lead.y*m[1]+lead.z*m[2])/max(.001,a.scale*lead.length())
 chase.surge=.15+.69*smoothstep(facing,p.style==='hover' ? .38 : -.15,.86)
 lead.add(a.pos)
 return drive
}

// The eels' tail wave sweeps off the centreline even while hovering.
// Reserve its whole arc so braking at a rock cannot leave the next
// stroke inside it. Sample the inclined, banked body in model space.
function tailBed(bed,x,z,a){
 const L=a.length,dx=cos(a.heading),dz=-sin(a.heading)
 const cp=cos(a.pitch),sp=sin(a.pitch),cb=cos(a.bank),sb=sin(a.bank)
 const sx=dx*sp*sb-dz*cb,sz=dz*sp*sb+dx*cb
 let top=-Infinity
 for(let i=1;i<=4;i++){
  const along=.123*i*L,side=(.085+.023*i)*L
  const u=x-along*cp*dx,v=z-along*cp*dz
  for(let j=-2;j<=2;j++){
   const across=.5*j*side
   top=max(top,bed(u+across*sx,v+across*sz)+along*sp+across*cp*sb)
  }
 }
 return top
}

export function individual(a,profile,rand){
 const seed=rand(),age=rand(),base=a.size
 a.profile=profile
 a.age=age;a.seed=seed;a.phase=seed*PI*2
 if(a.kind!=='mercury')a.scale*=.85+age*.26
 a.mat.scale(scl.setScalar(a.scale/a.mat.getMaxScaleOnAxis()))
 a.length=base*a.scale
 a.shade=(rand()-.5)*.26
 a.tint=(rand()-.5)*.16
 a.home=a.pos.clone()
 a.fear=a.hunt=0
 a.pose=[a.phase,profile.amplitude,profile.wavelength,1]
 a.vel=new T.Vector3()
 a.awake=true
 a.state={seed,phase:a.phase,age,size:a.length}
}
export function pelagic(site,ground,fish,others=[],opts={}){
 const grid=flock(ground.bed),population=fish.concat(others)
 const encounters=opts.meals??feeding(fish)
 const {bed}=ground
 for(const a of fish){
  const p=a.profile
  a.heading=atan2(-a.mat.elements[2],a.mat.elements[0])
  a.pitch=a.bank=0
  const extent=.44*a.length,c=a.pos
  const fx=extent*cos(a.heading),fz=-extent*sin(a.heading)
  c.y=max(c.y,max(bed(c.x,c.z),bed(c.x+fx,c.z+fz),bed(c.x-fx,c.z-fz))+max(.065,.19*a.length))
  if(a.id==='eel'||a.id==='conger')c.y=max(c.y,tailBed(bed,c.x,c.z,a)+.185*a.length)
  a.home.copy(c);a.mat.setPosition(c)
  a.dodge=0
  a.speed=p.cruise*(.84+.29*a.age)
  a.vel.set(cos(a.heading)*a.speed,0,-sin(a.heading)*a.speed)
  a.schoolId??=-1
  a.state.alt=a.pos.y-site.floor(a.pos.x,a.pos.z)
  a.anchorHeight=a.state.alt
  a.personal=.74+a.seed*.54
  a.perception={x:0,y:0,z:0,next:0}
  a.homeRange=clamp((a.routeRadius??4)*1.6,1,15)
 }
 const schools=schooling(fish,population),pack=groupHunt(fish,bed)
 const refuge=shelter(site,ground,fish)
 const stations=cleaning(site,ground,fish)
 const memory=experience(fish,ground,site.memories)
 const turf=territories(fish,ground)
 ground.saveResidents=memory.save
 function advance(a,t,h,diver,focus,radius){
  if(a.tacticNote){
   if(a.memoryNote===a.tacticNote)a.memoryNote=undefined
   a.tacticNote=null
  }
  if(a.absent||a.dead||a.pilot)a.chase=null
  if(a.absent)return
  const p=a.profile,c=a.pos,v=a.vel,s=a.state,L=a.length
  const d=diver?c.distanceTo(diver):Infinity
  const n=steer,prior=a.perception
  if(a.chase?.avoid&&t>=a.chase.retry)a.chase.avoid=null
  // Stagger routine scans across the school. Retain only the undisturbed
  // formation vector for a few hundredths of a second. A live chase, flight
  // or nearby diver needs fresh neighbours on every movement step.
  if(t<prior.next&&a.fear<.02&&d>radius+p.alert&&!a.pilot&&!a.dead&&!a.groupHunt){
   n.x=prior.x;n.y=prior.y;n.z=prior.z
   n.threat=n.prey=null
  }else{
   grid.sense(a,n,a.chase?.avoid)
   prior.next=n.threat||n.prey||a.dead||a.pilot?t:t+.052+.029*a.seed
   prior.x=n.x;prior.y=n.y;prior.z=n.z
  }
  const threat=n.threat
  const pred=threat?1-smoothstep(threat.pos.distanceTo(c),.45,max(1.5,threat.length*2.5,p.alert)):0
  const watching=memory.inspect(a,t,diver,d,radius,pred)
  const human=diver&&!watching?1-smoothstep(max(0,d-radius),.22*p.alert,p.alert*a.personal*(a.memory?.alertFactor??1)):0
  const fear=max(human,pred,schools.steer(a,n))
  const canHunt=!watching&&!a.cleaning&&!a.dead&&!a.pilot&&!a.sheltering&&!(a.fedUntil>t)
  const tactic=canHunt?pack.plan(a,t,fear):null
  const hungry=canHunt&&n.prey&&!tactic&&fear<.1&&a.fear<.15
  const hunger=hungry?appetite(a,t,.5+.5*sin(t*.18+a.phase)):0
  const hunt=tactic?.drive??(hunger>.36?pursue(a,n.prey,t,h,hunger):0)
  const prey=tactic?.prey??(hunt?n.prey:null)
  if(a.chase&&(!hunt||tactic))a.chase.prey=null
  a.fear+=(fear-a.fear)*(1-exp(-h*(fear>a.fear?8:1.35)))
  a.hunt+=(hunt-a.hunt)*(1-exp(-h*2))
  const danger=pred>human?threat.pos:human>0?diver:null
  const floor=site.floor(c.x,c.z)
  a.activity=a.fear>.2?'Evading':a.fedUntil>t?'Digesting':prey&&a.hunt>.18?tactic?.role??'In pursuit':
   !prey&&a.chase?.lost>t-.85?'Breaking off':
   p.school>.65&&a.schoolId>=0?'Schooling':p.bottom!=null&&c.y-floor<1.4?'Foraging':p.style==='hover'?'Hovering':'Cruising'
  current(c.x,c.y,c.z,t,flow)
  s.t=t;s.depth=-c.y;s.dist=d;s.fear=a.fear;s.hunt=a.hunt;s.flow=hypot(flow.x,flow.z);s.alt=c.y-floor;s.speed=a.speed
  const o=Object.assign(effect,reset)
  p.act?.(s,o)
  if(a.pilot){
   a.memoryNote=undefined
   if(a.sheltering)a.sheltering=false
   return swim(a,h,bed,flow,o,n)
  }
  if(a.swimHelm){
   a.swimHelm=null
   a.pose[2]=p.wavelength
  }
  // Light here follows the fish's depth. Camera uniforms depend on the observer.
  const cleaningAim=stations.steer(a,t,h,o,danger)
  const rest=cleaningAim??(!watching&&a.refuge?refuge(a,t,h,exp(.026*c.y),flow,danger,o):null)
  if(!cleaningAim&&!watching)turf.steer(a,t,n,o)
  const cover=rest??memory.steer(a,t,h,diver,radius,o)
  const hold=cover?.hold??0,weight=cover?.weight??0
  const g=a.fear,b=prey&&!a.cleaning&&!a.sheltering?a.hunt*(1-g):0
  const track=min(1,1.7*b),burst=g+(tactic ? .96 : a.chase?.surge??0)*b
  const speed=max(.012*(1-hold),p.cruise*(.83+.29*a.age)*o.speed*(1-burst)+burst*p.burst)
  a.speed+=(speed-a.speed)*(1-exp(-h*(1.7+g*5+1.8*track)))
  // A moving target common to the shoal, with a loose home range.
  const r=a.homeRange, q=(a.schoolId>=0?a.schoolId*.73:a.phase)
  const path=t*p.cruise/r*.78+q
  const tx=a.home.x+r*(.72*cos(path)+.23*sin(path*2.3+q))
  const tz=a.home.z+r*(.68*sin(path)+.18*cos(path*1.8))
  const dx=tx-c.x,dz=tz-c.z,delta=hypot(dx,dz)
  let targetY=p.bottom==null?a.home.y:floor+p.bottom
  targetY+=o.lift+min(.25,L*.27)*sin(a.phase+t*.75)
  const follow=clamp((delta/r-.28)*1.02,.13,1.4)
  let x=cos(a.heading)+follow*dx/(delta+.001),z=-sin(a.heading)+follow*dz/(delta+.001)
  const inv=1/max(.17,p.cruise)
  x+=n.x*inv;z+=n.z*inv
  let close=0
  if(cover){
   const rx=cover.x-c.x,rz=cover.z-c.z,range=hypot(rx,rz)
   close=max(hold,weight*(1-smoothstep(range,.5*L+.25,1.5*L+.7)))
   if(range>.01){
    x+=(rx/range-x)*weight
    z+=(rz/range-z)*weight
   }
   targetY+=(cover.y-targetY)*weight
  }
  if(b>.03){
   const aim=tactic?.aim??lead
   const k=track*3.9/(c.distanceTo(aim)+.1)
   x=x*(1-.8*track)+k*(aim.x-c.x)
   z=z*(1-.8*track)+k*(aim.z-c.z)
   // A bottom-relative route can be tens of metres below the shoal.
   // Release it early, then pitch into the intercept as the gap closes.
   const slope=(aim.y-c.y)/max(.25,hypot(aim.x-c.x,aim.z-c.z))
   const intercept=c.y+slope*max(.18,a.speed)/.71
   targetY+=(intercept-targetY)*min(1,3*track)
  }
  if(g>.02&&danger){
   const k=g*5.7/(.05+c.distanceTo(danger))
   x+=k*(c.x-danger.x);z+=k*(c.z-danger.z)
   targetY+=clamp((c.y-danger.y)*k,-.9,1.6)
  }
  const limit=48-min(5,L)
  x-=Math.sign(c.x)*max(0,Math.abs(c.x)-limit)*2
  z-=Math.sign(c.z)*max(0,Math.abs(c.z)-limit)*2
  // Approach a refuge with a short lookahead. The full body clearance
  // check below still applies even when a fish is holding in cover.
  const step=.58*L+.3+a.speed*.9, ux=cos(a.heading),uz=-sin(a.heading)
  const above=Math.max(.06,L*.185)
  const look=step+close*(.5*L+.05-step),margin=.15-.12*close
  const ahead=bed(c.x+look*ux,c.z+look*uz)+above
  if(c.y<ahead+margin){
   const side=bed(c.x+step*uz,c.z-step*ux)<bed(c.x-step*uz,c.z+step*ux)?1:-1
   const pressure=clamp(ahead+margin-c.y,0,2)
   x+=(side*uz-ux*.6)*pressure;z+=(-side*ux-uz*.6)*pressure
   targetY=max(targetY,ahead+margin+.01)
  }
  if(a.dodge){
   x+=a.dodge*uz*2.5;z-=a.dodge*ux*2.5
   targetY=max(targetY,c.y+.25)
   a.dodge*=exp(-h*3)
   if(Math.abs(a.dodge)<.005)a.dodge=0
  }
  const oldHeading=a.heading,oldPitch=a.pitch,oldBank=a.bank
  const diff=atan2(-z,x)+(o.yaw+.16*(1-weight)*sin(.4*t+a.phase))*(1-track)-a.heading
  const yaw=clamp(atan2(sin(diff),cos(diff))*(2.4+2*track),-p.turn,p.turn)
  a.heading+=h*yaw*(1+g*.74)
  a.bank+=(o.roll-.19*yaw-a.bank)*(1-exp(-3*h))
  const pitch=clamp(atan2((targetY-c.y)*.71+n.y*(1-weight)*(1-track),max(.18,a.speed))+o.pitch*(1-track),-.63,.72)
  a.pitch+=(pitch-a.pitch)*(1-exp(-h*(3.4+2*track)))
  const drift=p.current*(1-hold)
  v.set(cos(a.heading)*cos(a.pitch)*a.speed+flow.x*drift,sin(a.pitch)*a.speed+flow.y*drift,-sin(a.heading)*cos(a.pitch)*a.speed+flow.z*drift)
  const priorX=c.x,priorY=c.y,priorZ=c.z
  c.addScaledVector(v,h)
  c.x=clamp(c.x,-49,49);c.z=clamp(c.z,-49,49)
  const span=.44*L*cos(a.pitch),fx=span*cos(a.heading),fz=-span*sin(a.heading),fy=.44*L*sin(a.pitch)
  const eel=a.id==='eel'||a.id==='conger'
  const y=max(bed(c.x,c.z),bed(c.x+fx,c.z+fz)-fy,bed(c.x-fx,c.z-fz)+fy,
   eel?tailBed(bed,c.x,c.z,a):-Infinity)
  // At a sheer face, a vertical snap to the upper surface would be
  // metres per frame. Brake, turn into the clear side and ascend gently.
  const climb=h*max(.19,.92*a.speed)
  if(y+above>priorY+climb){
   // Reject just the translation when a safe turn is still possible.
   // A tail swinging into the wall also requires undoing the turn.
   if(max(bed(priorX+fx,priorZ+fz)-fy,bed(priorX-fx,priorZ-fz)+fy,
    eel?tailBed(bed,priorX,priorZ,a):-Infinity)+above>priorY+climb){
    a.heading=oldHeading
    a.pitch=oldPitch
    if(eel)a.bank=oldBank
   }
   if(Math.abs(a.dodge)<.1){
    const r=.52*L+.23
    a.dodge=bed(priorX+r*uz,priorZ-r*ux)<bed(priorX-r*uz,priorZ+r*ux)?1:-1
   }else a.dodge=Math.sign(a.dodge)
   c.set(priorX,priorY+climb,priorZ)
   v.set(0,climb/h,0)
   a.speed*=exp(-2.5*h)
  }else c.y=max(c.y,y+above)
  c.y=min(c.y,-max(.24,.18*L))
  const pose=a.pose
  pose[0]+=h*2*PI*p.beat*o.beat*clamp(.55+.47*a.speed/max(.04,p.cruise),.48,2.55)
  pose[1]=p.amplitude*o.bend*(1+.36*g);pose[3]=o.fin
  rot.setFromEuler(angles.set(a.bank,a.heading,a.pitch,'YZX'))
  a.mat.compose(c,rot,scl.setScalar(a.scale))
  if(prey&&!prey.pilot&&!a.sheltering&&!a.cleaning)encounters.strike(a,prey,t,focus)
  if(a.chase&&(a.fedUntil>t||a.sheltering||a.cleaning))a.chase.prey=null
  if(tactic?.note&&a.activity===tactic.role)a.memoryNote=a.tacticNote=tactic.note
  else if(a.chase?.avoid&&a.activity==='In pursuit')
   a.memoryNote=a.tacticNote='Switching targets after losing the last fish.'
 }
 return (t,h,diver,focus,radius=0,frameDt=h)=>{
  if(!(h>0))return
  if(!opts.meals)encounters.update(t,diver)
  grid.index(population,t)
  pack.update(t,h)
  schools.update(t,h)
  stations.update(t,h,diver,radius)
  memory.update(t,h,diver,radius,frameDt)
  turf.update(t,h)
  for(const a of fish)advance(a,t,h,diver,focus,radius)
 }
}
