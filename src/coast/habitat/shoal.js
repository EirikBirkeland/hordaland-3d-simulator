import {Vector3, MathUtils} from '../../../vendor/three/three.module.js'
import {profiles} from '../../species/index.js'
import {current} from '../../fjord/current.js'
import {flock} from '../../fjord/flock.js'

const {sin,cos,atan2,exp,sqrt,min,max,PI}=Math
const {clamp,smoothstep}=MathUtils

// Across the mouth of each site, with room for a turn on the seaward side.
// Counts, sizes and patrols are illustrative. Use a separate local flock so
// the shelf's open-water schools cannot pull these fish through a headland.
const groups={
 arch:   ['saithe',13,.47,3.6],
 gallery:['herring',21,.69,2.7],
 wall:   ['herring',24,.85,4.2],
 sill:   ['pollack',5,.93,2.4],
 rift:   ['saithe',10,.37,2.5]
}
const reset={speed:1,bend:1,beat:1,fin:1,lift:0,yaw:0,pitch:0,roll:0}

export function shoal({site,clear,rand,add,swim}){
 const [id,count,scale,radius]=groups[site.id]
 const p=profiles[id],bait=id==='herring',patrol=id==='pollack'
 const eye=new Vector3().fromArray(site.eye)
 const face=new Vector3().fromArray(site.target).sub(eye)
 const range=clamp(.54*face.length(),5,8.5)
 face.normalize()
 const side=new Vector3(face.z,0,-face.x).normalize().multiplyScalar(rand()<.5?-1:1)
 const out=new Vector3(-face.x,0,-face.z).normalize()
 const home=new Vector3(),probe=new Vector3(),goal=new Vector3()
 const open=(q,r)=>q.y<-.65-r&&clear(q,r)
 function course(q,span,arc){
  return q.copy(home).addScaledVector(side,span*sin(arc))
   .addScaledVector(out,.42*span*(1-cos(arc)))
 }
 // Test the crossing at several heights. A narrow entrance can shorten
 // the run without putting its turning points inside the walls.
 function crossing(){
  for(const d of [range,range*.76,range*1.23,3.25]){
   for(const span of [radius,.68*radius,1.35]){
    if(span>.75*d)continue
    for(const lift of patrol?[-1.2,-.7,0]:[1.25,-1.1,2.15,0]){
     home.copy(eye).addScaledVector(face,d)
     home.y+=lift
     if(!open(home,1.1))continue
     let fits=true
     for(let i=1;i<12;i++){
      if(!open(course(probe,span,i*PI/6),.95)){fits=false;break}
     }
     if(fits)return span
    }
   }
  }
 }
 const span=crossing()
 if(!span)return
 const fish=[],grid=flock(),flow=new Vector3(),tangent=new Vector3(),o={}
 const phase=rand()*2*PI
 const gap=patrol ? .94 : bait ? .235 : .44
 for(let i=0;i<count*30&&fish.length<count;i++){
  const u=2*rand()-1,v=2*rand()-1,w=2*rand()-1
  if(u*u+v*v+w*w>1)continue
  probe.copy(home).addScaledVector(side,patrol?2.1*u:(bait?1.12:1.6)*u-.38*span)
   .addScaledVector(out,(bait ? .62 : 1)*v)
  probe.y+=(bait ? .45 : .68)*w
  if(!open(probe,.55)||fish.some(a=>a.pos.distanceToSquared(probe)<gap*gap))continue
  const age=rand(),seed=rand(),beat=rand()*2*PI
  const a=add(id,probe.x,probe.y,probe.z,scale*(.84+.3*age))
  Object.assign(a,{profile:p,schoolId:site.x+1000,seed,beat,fear:0,speed:p.cruise,
   vel:side.clone().multiplyScalar(p.cruise),heading:-atan2(side.z,side.x),
   pitch:0,bank:0,dodge:0,recover:0,sense:{x:0,y:0,z:0},activity:patrol?'Patrolling':'Schooling',scan:0,
   state:{phase:beat,age,seed,hunt:0,size:a.length},
   shade:.16*(rand()-.5),tint:.08*(rand()-.5)})
  swim(a,probe.x,probe.y,probe.z,-a.heading,0,0,beat)
  fish.push(a)
 }
 if(!fish.length)return

 let time=0,sample=0
 // A passing diver on the opposite side of a rock should not scatter
 // the shoal. Stagger the sight checks, and only trace within alert range.
 function notice(a,threat,distance,hull,pace){
  const range=p.alert*(.8+.2*a.seed+.22*smoothstep(pace,.25,2))
  if(distance-hull>=range){a.scan=0;return 0}
  if(time>=a.scan){
   a.scan=time+.15+.09*a.seed
   a.sees=true
   const steps=Math.ceil(distance/.25)
   for(let i=1;i<steps;i++){
    if(!clear(probe.lerpVectors(a.pos,threat,i/steps),.07)){
     a.sees=false
     break
    }
   }
  }
  return a.sees?1-smoothstep(distance-hull,.55,range):0
 }
 function move(a,h,threat,hull,pace){
  const c=a.pos,s=a.state,n=a.sense
  const distance=threat?c.distanceTo(threat):Infinity
  const danger=notice(a,threat,distance,hull,pace)
  a.fear+=(danger-a.fear)*(1-exp(-h*(danger>a.fear?10:1.6)))
  s.t=time+phase
  s.flow=flow.length()
  s.fear=a.fear
  p.act(s,Object.assign(o,reset))
  const dx=cos(a.heading),dz=-sin(a.heading)
  const tx=goal.x-c.x,tz=goal.z-c.z
  const gap=sqrt(tx*tx+tz*tz)
  // A fish repeatedly driven away from the crossing peels round the
  // pursuer and rejoins the group instead of leaving the site indefinitely.
  const regroup=smoothstep(gap,4,8)
  const pull=min(.85,(2.2+3.5*regroup)/max(1,gap))
  let x=tangent.x+tx*pull+n.x/p.cruise
  let z=tangent.z+tz*pull+n.z/p.cruise
  let y=.78*(goal.y-c.y+.46*o.lift+.42*(s.age-.5))+n.y
  if(danger>0){
   const k=5*danger/max(.1,distance)
   const awayX=c.x-threat.x,awayZ=c.z-threat.z
   const side=regroup*(a.seed>.5?1:-1)*.76
   x+=k*((1-regroup)*awayX-side*awayZ)
   z+=k*((1-regroup)*awayZ+side*awayX)
   y+=clamp(k*(c.y-threat.y),-1.5,1.5)
  }

  // Test a sphere large enough for both ends even when banking. Commit to
  // one side of a blocked path until the snout faces open water again.
  const pad=.63*a.length+.14,look=.35+.75*a.speed
  probe.set(c.x+dx*look,c.y+sin(a.pitch)*look,c.z+dz*look)
  a.recover=max(0,a.recover-h)
  if(a.recover||!open(probe,pad)){
   if(!a.dodge){
    probe.set(c.x-dz*look,c.y,c.z+dx*look)
    a.dodge=open(probe,pad)?1:-1
   }
   x=-dx*.5-dz*a.dodge
   z=dx*a.dodge-dz*.5
   y=clamp(home.y-c.y,-.35,.35)
  }else a.dodge=0
  const angle=atan2(z,x)+a.heading+o.yaw
  const turn=p.turn*(1+.75*a.fear)
  const rate=clamp(4*atan2(sin(angle),cos(angle)),-turn,turn)
  const yaw=-a.heading+h*rate
  const speed=p.cruise*o.speed*clamp(1+.24*(dx*tx+dz*tz),.64,1.45)
  const target=(speed+(p.burst-speed)*a.fear)*(.38+.62*max(0,cos(angle)))
  a.speed+=(target-a.speed)*(1-exp(-h*(3+6*a.fear)))
  a.pitch+=(clamp(atan2(y,max(.23,a.speed))+o.pitch,-.66,.66)-a.pitch)*(1-exp(-h*4))
  a.heading=-yaw
  a.bank+=(o.roll+.11*rate-a.bank)*(1-exp(-h*5))
  a.vel.set(cos(yaw)*cos(a.pitch),sin(a.pitch),sin(yaw)*cos(a.pitch))
   .multiplyScalar(a.speed).addScaledVector(flow,p.current)
  probe.copy(c).addScaledVector(a.vel,h)
  if(open(probe,pad))c.copy(probe)
  else{
   a.vel.set(0,0,0)
   a.speed*=.55
   a.recover=1.35/turn
  }
  a.beat=(a.beat+h*2*PI*p.beat*o.beat*min(2.6,.53+.47*a.speed/p.cruise))%(2*PI)
  swim(a,c.x,c.y,c.z,yaw,a.pitch,a.bank,a.beat,o.bend*(1+.38*a.fear))
  a.pose[3]=o.fin
  a.activity=a.fear>.13?'Evading':patrol?'Patrolling':'Schooling'
 }

 return frame=>{
  if(frame.paused||frame.air||!(frame.dt>0))return
  if(home.distanceToSquared(frame.camera.position)>65**2&&!fish.includes(frame.focus))return
  const h=min(.08,frame.dt)
  const threat=frame.sub?.pos??(frame.diving?frame.camera.position:null)
  time+=h
  const arc=time*p.cruise/span
  course(goal,span,arc)
  goal.y+=.32*sin(1.65*arc+phase)
  tangent.copy(side).multiplyScalar(cos(arc)).addScaledVector(out,.42*sin(arc))
  current(home.x,home.y,home.z,frame.clock,flow)
  sample-=h
  if(sample<=0){
   grid.index(fish,frame.clock)
   for(const a of fish)grid.sense(a,a.sense)
   sample=1/12
  }
  for(const a of fish)if(!a.dead&&!a.absent&&a.alive!==false){
   // Pollack share this lip but turn independently along its length.
   if(patrol){
    const drift=arc*(.75+.42*a.seed)+2*PI*a.seed
    course(goal,span,drift)
    goal.y+=.36*sin(drift*2+phase)
    tangent.copy(side).multiplyScalar(cos(drift)).addScaledVector(out,.42*sin(drift))
   }
   move(a,h,threat,frame.sub?.radius??0,frame.diverSpeed??0)
  }
 }
}
