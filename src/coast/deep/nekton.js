import {Vector3,MathUtils} from '../../../vendor/three/three.module.js'
import {family} from '../../library.js'
import {profiles} from '../../species/index.js'
import {current} from '../../fjord/current.js'
import {flock} from '../../fjord/flock.js'
import {feeding} from '../../fjord/feeding.js'
import {appetite} from '../../fjord/ecology/diet.js'
import {schooling} from '../../fjord/ecology/schooling.js'

const {sin,cos,atan2,exp,hypot,max,min,PI,sqrt}=Math
const {smoothstep}=MathUtils
const tau=2*PI
const limit=(v,r)=>max(-r,min(r,v))
const angle=v=>atan2(sin(v),cos(v))
const idle={speed:1,yaw:0,pitch:0,roll:0,lift:0,beat:1,bend:1,fin:1}

export function nekton(env,field){
 const {rand,add,valid,swim}=env
 const {center,height,bounds}=field,bed=field.bed??height
 const [west,north,east,south]=bounds
 const fish=[],predators=env.deepPredators=[]

 // Reserve room for a yaw change at the wall. Vertical clearance alone
 // fails on a face where the rock rises four metres in one horizontal metre.
 function clear(x,y,z,r){
  if(x<west+r||x>east-r||z<north+r||z>south-r||!valid(x,y,z,r))return false
  const bottom=bed(x,z)
  if(y>bottom+8)return true
  return y>r+max(bottom,bed(x-r,z-r),bed(x+r,z-r),bed(x-r,z+r),bed(x+r,z+r))
 }
 function spawn(id,x,y,z,scale,yaw,range,school=-1,face=null){
  const p=profiles[id]
  if(!p||!family(id)||!clear(x,y,z,.45))return
  const a=add(id,x,y,z,scale),phase=rand()*tau,seed=rand()
  a.profile=p
  a.seed=seed
  a.schoolId=school
  a.tint=.03*(seed-.5)
  a.shade=.12*(rand()-.5)
  a.speed=p.cruise*.6
  a.vel=new Vector3(cos(yaw),0,sin(yaw)).multiplyScalar(a.speed)
  a.fear=a.hunt=0
  a.activity=school>=0?'Schooling':'Gliding'
  a.state={x,y,z,size:a.length,range,phase,seed,yaw,beat:phase,
   pitch:0,roll:0,t:0,fear:0,hunt:0,flow:0,alt:y-height(x,z),face,detour:0}
  fish.push(a)
  if(p.bottom!=null)predators.push(a)
  swim(a,x,y,z,yaw,0,0,phase,.6)
 }
 const {x,z}=center
 spawn('grenadier',x-1.1,height(x,z)+.74,z-2.15,.76,0,3.3)
 spawn('grenadier',x-22,height(x-22,z+8)+1.4,z+8,.85,-.6,6)
 spawn('velvet-lanternshark',x+26,height(x+26,z-15)+2.3,z-15,.94,-2.6,6)
 for(const [u,v] of [[2128,-1290],[2132,-1291],[2121,-1287]]){
  const n=field.normal(u,v)
  spawn('redfish',u+.91*n.x,height(u,v)+.91*n.y,v+.91*n.z,
   .66+.28*rand(),atan2(n.x,-n.z),1.6,-1,n)
 }

 // Separate daytime layers. Lanternfish pause individually in deeper
 // water. The smaller lightfish close ranks above the basin in daylight.
 function scatter(id,u,y,v,count,width,depth,range,school=-1){
  for(let i=0,n=0;i<4*count&&n<count;i++){
   const bearing=rand()*tau,r=width*sqrt(rand())
   const px=u+r*cos(bearing),py=y+(rand()-.5)*depth,pz=v+r*sin(bearing)
   if(fish.some(a=>(a.pos.x-px)**2+(a.pos.y-py)**2+(a.pos.z-pz)**2<.14**2))continue
   spawn(id,px,py,pz,.71+.24*rand(),school<0?rand()*tau:rand()-.5,range,school)
   n++
  }
 }
 scatter('glacier-lanternfish',x+25,-294,z-15,7,3.2,2.1,2)
 scatter('glacier-lanternfish',x,-263,z,9,5,5,2.7)
 scatter('silvery-lightfish',x-36,-125,z,23,1.1,.9,1.2,0)
 for(const [dx,dy,dz,yaw] of [[-.21,.05,1.18,-.16],[-.77,-.23,.62,-.34],
   [-1.25,.39,-1.15,.32],[-2.2,-.14,-.75,.25],[-2,.2,-2.1,.42]])
  spawn('blue-whiting',x-36+dx,-125+dy,z+dz,.87+.18*rand(),yaw,3.7,1)

 const flow={},o={},n={},active=[]
 const grid=flock(bed),meals=feeding(fish),alarm=schooling(fish)
 function advance(a,frame,h,visitor){
  const {clock,focus}=frame,{profile:p,state:b,pos:c}=a
  current(c.x,c.y,c.z,clock,flow)
  grid.sense(a,n,focus)
  const threat=n.threat?.pos
  const pred=threat?1-smoothstep(c.distanceTo(threat),.2,p.alert):0
  const gap=visitor?c.distanceTo(visitor)-(frame.sub?.radius??0):Infinity
  const human=1-smoothstep(gap,.16,p.alert*(.88+.25*b.seed))
  const danger=pred>human?threat:human?visitor:null
  const fear=max(pred,human,alarm.steer(a,n))
  a.fear+=(fear-a.fear)*(1-exp(-h*(fear>a.fear?10:1.8)))

  // Pursuit is intermittent. Aim ahead of a moving individual, then
  // close the lead to zero at the jaw. Only actual contact counts.
  const prey=n.prey,d=prey?c.distanceTo(prey.pos):Infinity
  const hunger=appetite(a,clock,.5+.5*sin(.31*b.t+b.phase))
  const pursuit=b.t>1.6&&!prey?.dead&&d<4&&hunger>.78&&a.fear<.1
  a.hunt+=(Number(pursuit)-a.hunt)*(1-exp(-5*h))
  b.hunt=pursuit?a.hunt:0
  b.fear=a.fear
  b.flow=hypot(flow.x,flow.z)
  b.alt=c.y-height(c.x,c.z)
  b.t+=h
  p.act(b,Object.assign(o,idle))
  const rush=max(b.hunt,b.fear)
  const course=b.t*p.cruise/b.range+(a.schoolId>=0?.2*b.seed:b.phase)
  const along=b.range*.76*cos(course)
  const dx=b.x-c.x+(b.face?-b.face.z*along:along)
  const dz=b.z-c.z+(b.face?b.face.x*along:b.range*.53*sin(course))
  const pull=1/max(.16,hypot(dx,dz))
  let tx=dx*pull+n.x/p.cruise,tz=dz*pull+n.z/p.cruise
  let lift=.74*(b.y-c.y+o.lift)+n.y
  if(pursuit){
   const lead=min(.45,max(0,d-.43*a.length)/p.burst)
   tx=prey.pos.x+lead*prey.vel.x-c.x
   tz=prey.pos.z+lead*prey.vel.z-c.z
   lift=(prey.pos.y+lead*prey.vel.y-c.y)*p.burst/max(.08,d)
  }else if(danger){
   const k=4.4*fear/max(.05,c.distanceTo(danger))
   tx+=(c.x-danger.x)*k
   tz+=(c.z-danger.z)*k
   lift+=limit((c.y-danger.y)*k,.7)*p.burst
  }
  const pad=.61*a.length+(b.face?.1:.04)
  if(p.bottom!=null){
   const look=.5*a.length+.75*a.speed
   b.detour=max(0,b.detour-h)
   if(!b.detour&&!clear(c.x+look*cos(b.yaw),c.y,c.z+look*sin(b.yaw),pad)){
    // Commit to one open flank for long enough to get past a dropstone.
    const side=clear(c.x-look*sin(b.yaw),c.y,c.z+look*cos(b.yaw),pad)?1:-1
    b.avoid=b.face?atan2(b.face.z,b.face.x):b.yaw+1.83*side
    b.detour=2.2/p.turn
   }
   if(b.detour){
    tx+=5*cos(b.avoid)
    tz+=5*sin(b.avoid)
    lift=max(lift,.18)
   }
  }
  const delta=angle(atan2(tz,tx)+o.yaw-b.yaw)
  const turn=limit(delta*(3+5*b.hunt),p.turn*(1+1.2*rush))
  b.yaw+=h*turn
  const speed=p.cruise*o.speed*(1-rush)+p.burst*rush
  a.speed+=(speed*max(.2,cos(delta))-a.speed)*(1-exp(-h*(3+6*rush)))
  const pitch=limit(o.pitch+atan2(lift,max(.74*p.cruise,a.speed)),.66)
  b.pitch+=(pitch-b.pitch)*(1-exp(-h*(4+7*rush)))
  b.roll+=(limit(o.roll+turn*.08,.4)-b.roll)*(1-exp(-h*4))
  b.beat+=tau*h*p.beat*o.beat*min(2.5,.61+.39*a.speed/p.cruise)
  const v=a.vel
  v.set(cos(b.yaw)*cos(b.pitch),sin(b.pitch),sin(b.yaw)*cos(b.pitch))
  v.multiplyScalar(a.speed).addScaledVector(flow,p.current)
  if(clear(c.x+h*v.x,c.y+h*v.y,c.z+h*v.z,pad))c.addScaledVector(v,h)
  else{v.set(0,0,0);a.speed*=exp(-8*h)}
  swim(a,c.x,c.y,c.z,b.yaw,b.pitch,b.roll,b.beat,o.bend*(1+.3*rush))
  a.pose[3]=o.fin
  a.activity=b.fear>.18?'Evading':a.fedUntil>clock?'Digesting':pursuit?'In pursuit':
   a.schoolId>=0?'Schooling':a.speed<p.cruise*.4?'Hovering':'Gliding'
  if(pursuit)meals.strike(a,prey,clock,focus)
 }

 return frame=>{
  if(frame.paused||frame.air||!(frame.dt>0))return
  const h=min(.1,frame.dt),eye=frame.camera.position
  const visitor=frame.sub?.pos??(frame.diving?eye:null)
  meals.update(frame.clock,visitor)
  active.length=0
  for(const a of fish)if(!a.dead&&!a.absent&&a.alive!==false&&eye.distanceToSquared(a.pos)<58**2)active.push(a)
  if(!active.length)return
  grid.index(active,frame.clock)
  alarm.update(frame.clock,h)
  for(const a of active)if(!a.dead)advance(a,frame,h,visitor)
 }
}
