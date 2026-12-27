import * as T from '../../vendor/three/three.module.js'
import {random} from '../sites.js'
import {helm} from './marine/helm.js'
import {current} from './current.js'
import {mammals} from './marine/profiles.js'
import {forage} from './marine/hunt.js'
import {pod} from './marine/pod.js'
import {mammalGLSL} from './marine/body.js'
import {jellies,jellyGLSL} from './marine/jelly.js'

export const marineGLSL=`
${mammalGLSL}
${jellyGLSL}
vec3 marineMove(vec3 p,float mode,float size,vec4 pose){
 if(pose.z==0.)return p;
 if(mode==2.)return mammalMove(p,size,pose);
 return jellyMove(p,size,pose);
}
`

const {sin,cos,atan2,abs,min,max,sign,exp,hypot,PI}=Math
const {clamp,smoothstep}=T.MathUtils
const tau=2*PI
const rot=new T.Quaternion(),angles=new T.Euler(),scale=new T.Vector3()
const flow={},steer={}

function init(a,p,bed,rand){
 a.awake=true
 a.profile=p
 a.seed=rand()
 a.phase=a.seed*tau
 a.schoolId??=-1
 a.length=a.size*a.scale
 a.heading=atan2(-a.mat.elements[2],a.mat.elements[0])
 a.pitch=a.bank=a.yaw=a.fear=a.hunt=0
 a.speed=p.cruise*(.88+.19*rand())
 a.vel=new T.Vector3(cos(a.heading)*a.speed,0,-sin(a.heading)*a.speed)
 a.pose=[a.phase,p.amplitude,p.style,0]
 const limit=49.86-a.length*.56
 const c=a.pos,contact=a.length*(p.breathe+(p.style<0?.1:0))
 c.x=clamp(c.x,-limit,limit)
 c.z=clamp(c.z,-limit,limit)
 c.y=min(-contact,max(c.y,clearance(a,bed,c.x,c.z,cos(a.heading),-sin(a.heading))))
 a.home=c.clone()
 a.mat.setPosition(c)
 // Schoolmates leave the surface in loose succession, with individual
 // stroke clocks and progressively less synchrony on longer excursions.
 const route=a.schoolId<0?a.phase:a.schoolId*2.4
 a.dive={
  route,limit,contact,range:clamp((a.routeRadius||9)*1.45,10,29),
  remaining:p.dive*(.45+.27*sin(route)+.2*a.seed),
  depth:max(-c.y,a.length*.35),returning:false,air:0,
  search:{x:0,y:0,z:0,ready:0,until:0,caught:false}
 }
 a.activity='Cruising'
}

// During pursuit, project the fish's last observed course a few metres.
// After a catch, revisit the strike location once digestion is over.
function recall(a,t){
 const s=a.dive.search,f=a.prey,p=a.profile
 if(a.lastMeal===t&&a.meal){
  s.x=a.meal.x;s.y=a.meal.y;s.z=a.meal.z
  s.caught=true
  s.ready=a.fedUntil
  s.until=s.ready+14+2/p.turn
 }else if(f&&a.hunt>.22){
  const lead=min(2.2,4/max(.1,f.vel.length()))
  s.x=f.pos.x+lead*f.vel.x
  s.y=f.pos.y+lead*f.vel.y
  s.z=f.pos.z+lead*f.vel.z
  s.caught=false
  s.ready=t+.65
  s.until=t+4.5+1/p.turn
 }
 if(f||a.hunt>.2||a.dive.returning||a.fear>.12||t<=s.ready||t>=s.until)return 0
 const c=a.pos
 if(hypot(s.x-c.x,s.y-c.y,s.z-c.z)<.85+.39*a.length){
  s.until=0
  return 0
 }
 return smoothstep(t-s.ready,0,.7)*smoothstep(s.until-t,0,1.2)
}

// Reserve an ascent separately from the search time. Only start the
// recovery clock once the nose or blowhole has reached the waterline.
function cycle(a,h,rand){
 const d=a.dive,p=a.profile
 if(d.air>0){
  d.air=max(0,d.air-h)
  if(!d.air){
   d.returning=false
   d.remaining=p.dive*(.74+rand()*.52)
   d.depth=max(a.length*.38,p.depth*(.48+.68*rand()))
  }
 }else{
  d.remaining-=h
  if(d.remaining<=0)d.returning=true
  if(d.returning && -a.pos.y<=d.contact+.009*a.length){
   d.air=p.air*(.84+.32*rand())
  }
 }
}

// Body envelope at the new pitch. Sample both ends, the trunk, and
// the lateral sweep of the flippers over an uneven ledge.
function clearance(a,bed,x,z,fx,fz){
 const l=a.length,r=.49*l*cos(a.pitch),dy=.49*l*sin(a.pitch)
 const longFins=a.profile.style===4,w=l*(longFins?.31:.18)
 const dx=fx*r,dz=fz*r
 return max(bed(x,z),bed(x+dx,z+dz)-dy,bed(x-dx,z-dz)+dy,
            bed(x+dx*.5,z+dz*.5)-dy*.5,bed(x-dx*.5,z-dz*.5)+dy*.5,
            bed(x+fz*w,z-fx*w),bed(x-fz*w,z+fx*w))+.09+l*(longFins?.29:.21)
}

function animate(a,t,h,effort,near,roll=0){
 const p=a.profile,v=a.speed/p.cruise,pose=a.pose
 const stroke=clamp(.48+.52*v,.4,1.6)*(.54+.46*effort)
 pose[0]=(pose[0]+tau*h*p.beat*stroke)%tau
 pose[1]+=((1-.42*near)*min(.16,p.amplitude*effort)-pose[1])*(1-exp(-h*4))
 pose[3]=clamp(a.yaw*a.length/max(.3,a.speed),-1,1)
 const bank=-pose[3]*(p.style<0?.62:.43)+.045*sin(t*.87+a.phase)
 a.bank+=clamp(((bank+roll)*(1-near)-a.bank)*(1-exp(-h*2.7)),-h*2.75,h*2.75)
 // Bottling seals raise the muzzle as they slow down to rest.
 const trim=p.style<0?.21*near:.1*pose[1]*sin(pose[0]+.6)*(1-near)
 rot.setFromEuler(angles.set(a.bank,a.heading,a.pitch+trim,'YZX'))
 a.mat.compose(a.pos,rot,scale.setScalar(a.scale))
}

export function marine(site,ground,animals,rand,bite){
 const predators=[],bed=ground.bed
 for(const a of animals){
  const p=mammals[a.id]
  if(!p)continue
  if(a.guest)a.breathRand=random((site.seed??1580)^(a.id==='fin-whale'?512759:77681))
  init(a,p,bed,a.breathRand??rand)
  predators.push(a)
 }
 let drift=jellies(site,ground,animals,rand)
 let hunt=forage(animals,predators,bite)

 function advance(a,t,h,diver,vehicleRadius){
  const c=a.pos,p=a.profile,d=a.dive,l=a.length
  a.memoryNote=undefined
  if(a.pilot){
   d.search.until=0
   const near=1-smoothstep(-c.y-d.contact,.01*l,.42*l)
   const oldHeading=a.heading,oldPitch=a.pitch
   const {effort,roll,heave}=helm(a,h,bed,near)
   travel(a,t,h,near,oldHeading,oldPitch,heave)
   a.pilot.heading=a.heading
   animate(a,t,h,effort,near,roll)
   return
  }
  if(d.strokeTime)d.strokeTime=0
  cycle(a,h,a.breathRand??rand)
  pod(a,predators,diver,steer,vehicleRadius)
  a.fear+=(steer.fear-a.fear)*(1-exp(-h*(steer.fear>a.fear?5:1.5)))
  hunt(a,t,h,!d.returning && a.fear<.2 && !(a.fedUntil>t))
  const search=recall(a,t)*(1-smoothstep(steer.fear,0,.2))
  const chase=d.returning?0:a.hunt
  const near=1-smoothstep(-c.y-d.contact,.01*l,.42*l)
  const glide=(1-smoothstep(abs(sin(.34*t+a.phase)),.12,.55))*(1-near)
  const drive=max(chase,a.fear)
  const speed=p.cruise*(.98+.096*sin(.51*t+a.phase)-.2*glide)
  const slow=d.returning?near*(p.style<0?.89:.27):0
  a.speed+=((speed+(p.burst-speed)*drive)*(1-slow)-a.speed)*(1-exp(-h*(.82+drive)))
  const ux=cos(a.heading),uz=-sin(a.heading)
  // Search arcs are shared by the group. Pursuits pull individuals off
  // course, then the home range and pod gradually bring them back.
  const q=d.route+t*p.cruise/d.range*.88
  const dx=a.home.x-c.x+d.range*(.78*cos(q)+.25*sin(1.74*q+a.phase))
  const dz=a.home.z-c.z+d.range*(.66*sin(q)+.28*cos(2.23*q+a.phase))
  const weight=(1-.9*chase)*(1-search)/d.range
  let x=ux*.7+dx*weight+steer.x,z=uz*.7+dz*weight+steer.z
  let y=-d.depth+min(.24*d.depth,1.5)*sin(t*.29+a.phase)
  if(search){
   const s=d.search,rx=s.x-c.x,rz=s.z-c.z
   const k=1.75*search/max(1,hypot(rx,rz))
   x+=rx*k
   z+=rz*k
   y+=(s.y-y)*search
   if(search>.12)a.memoryNote=s.caught?'Returning to the site of a catch.':'Checking where the fish was heading.'
  }
  y+=steer.y
  if(chase>.001){
   const tx=a.target.x-c.x,tz=a.target.z-c.z
   const k=chase*3.2/max(.2,hypot(tx,tz))
   x+=tx*k
   z+=tz*k
   y+=(a.target.y-y)*chase
  }
  // Start a turn a little more than one turning radius from a boundary.
  const limit=d.limit
  const margin=clamp(2+a.speed*(1.6/p.turn+.6),4,23)
  x-=sign(c.x)*6*smoothstep(abs(c.x),limit-margin,limit)
  z-=sign(c.z)*6*smoothstep(abs(c.z),limit-margin,limit)
  // Look ahead at the seabed before pitching down. When the way is
  // blocked, turn toward deeper water while climbing over the obstacle.
  const look=l*.51+max(1.2,a.speed*1.65)
  const bx=c.x+ux*look,bz=c.z+uz*look
  // During a tight turn the tail can sweep across a shelf behind the
  // animal. Check the projected whole body as well as its course.
  const head=a.heading+a.yaw*1.08,step=a.speed*1.08
  const sweep=clearance(a,bed,c.x+step*ux,c.z+step*uz,cos(head),-sin(head))
  const ahead=max(bed(bx,bz)+l*.23+.48,sweep+.32+.06*l)
  const pressure=smoothstep(ahead-c.y,-.48,1.15)
  if(pressure){
   const side=bed(bx+uz,bz-ux)<bed(bx-uz,bz+ux)?1:-1
   x+=pressure*(side*uz*1.6-ux*.85)
   z+=pressure*(-side*ux*1.6-uz*.85)
  }
  const angle=atan2(uz*x-ux*z,ux*x+uz*z)
  const turn=clamp(angle*1.95,-p.turn,p.turn)
  const oldHeading=a.heading,oldPitch=a.pitch
  a.yaw+=(turn-a.yaw)*(1-exp(-h*3.1))
  a.heading+=h*a.yaw
  y=d.returning?-d.contact:min(-l*.23,max(y,ahead,bed(c.x,c.z)+.26*l+.3))
  const pitch=clamp(atan2((y-c.y)*.78,max(.3,a.speed)),-.86,.88)
  a.pitch+=(pitch-a.pitch)*(1-exp(-h*3))
  travel(a,t,h,near,oldHeading,oldPitch)
  const effort=(1-.85*glide)*(1-drive)+1.34*drive
  animate(a,t,h,effort*(1-slow),near)
  a.activity=d.air>0?'Breathing at the surface':d.returning?'Surfacing':
   a.fear>.35?'Turning away':t-a.lastMeal<.65?'Feeding':chase>.35?'Pursuing prey':
   search>.12?'Searching for prey':a.pitch<-.43?'Diving':
   glide>.68?'Gliding':'Cruising'
 }

 // Both manual and autonomous movement use the same swept envelope.
 function travel(a,t,h,near,oldHeading,oldPitch,heave=0){
  const c=a.pos,d=a.dive,limit=d.limit
  const fx=cos(a.heading),fz=-sin(a.heading),vx=cos(a.pitch)*a.speed
  current(c.x,c.y,c.z,t,flow)
  let nx=clamp(c.x+(fx*vx+flow.x)*h,-limit,limit)
  let nz=clamp(c.z+(fz*vx+flow.z)*h,-limit,limit)
  let low=clearance(a,bed,nx,nz,fx,fz)
  // Shorten a blocked step to climb a near-vertical rock gradually.
  // Scaling the change in attitude protects both ends of a long animal.
  const ceiling=min(-d.contact,c.y+.82*a.speed*h)
  const climbing=low>ceiling
  for(let i=0;low>ceiling && i<7;i++){
   const f=i===6?0:.5
   nx=c.x+f*(nx-c.x)
   nz=c.z+f*(nz-c.z)
   a.pitch=oldPitch+f*(a.pitch-oldPitch)
   a.heading=oldHeading+f*(a.heading-oldHeading)
   low=clearance(a,bed,nx,nz,cos(a.heading),-sin(a.heading))
  }
  const ny=climbing?ceiling:min(ceiling,max(low,c.y+((sin(a.pitch)+heave)*a.speed+flow.y*(1-near))*h))
  a.vel.set((nx-c.x)/h,(ny-c.y)/h,(nz-c.z)/h)
  c.set(nx,ny,nz)
 }

 return {predators,update(t,h,diver,vehicleRadius=0){
  if(h<=0||!drift)return
  drift(t,h)
  for(const a of predators){
   if(!a.absent && !a.dead && a.alive!==false)advance(a,t,h,diver,vehicleRadius)
   else if(a.memoryNote)a.memoryNote=undefined
  }
 },dispose(){
  for(const a of predators)a.prey=null
  predators.length=0
  drift=hunt=null
 }}
}
