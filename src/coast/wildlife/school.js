import {Vector3,MathUtils} from '../../../vendor/three/three.module.js'
import {profiles} from '../../species/index.js'
import {current} from '../../fjord/current.js'
import {flock} from '../../fjord/flock.js'
import {feeding,mouthFraction} from '../../fjord/feeding.js'
import {appetite} from '../../fjord/ecology/diet.js'
import {groupHunt} from '../../fjord/ecology/group-hunt.js'
import {schooling} from '../../fjord/ecology/schooling.js'
import {passage} from './passage.js'

const {cos,sin,sqrt,min,max,atan2,exp,PI}=Math
const {clamp,smoothstep}=MathUtils
const tau=2*PI
const neutral={speed:1,yaw:0,pitch:0,roll:0,lift:0,beat:1,bend:1,fin:1}

// A lone hunter watches which way prey veer on a close pass, even one
// ending in a catch. Keep the original sight line as the hunter turns.
function intercept(a,prey,aim,t,dx,dz){
 const p=prey.pos,L=a.length,d=a.pos.distanceTo(p),jaw=mouthFraction(a)*L
 aim.copy(p).addScaledVector(prey.vel,clamp((d-jaw)/a.profile.burst,0,.42))
 const m=a.approach??={}
 const x=p.x-a.pos.x,z=p.z-a.pos.z,ahead=dx*x+dz*z
 // A recruit taking over a vacant slot has never seen this shoal.
 const familiar=m.school===prey.schoolId&&!(a.arrivedAt>m.seen)
 const recall=familiar?m.side*(1-smoothstep(t-m.seen,28,72)):0
 if(a.dodge||a.hunt<.32||d>3*L)m.target=null
 else if(m.target!==prey.seed||t-m.start>2.5){
  m.target=null
  if(ahead>.8*L&&d>1.3*L){
   m.target=prey.seed;m.start=t
   m.x=p.x;m.z=p.z;m.dx=x/d;m.dz=z/d
  }
 }else if(d<L){
  const move=m.dx*(p.z-m.z)-m.dz*(p.x-m.x)
  m.school=prey.schoolId
  m.side=.4*recall+.6*clamp(move/(.4*L),-1,1)
  m.seen=t
  m.target=null
 }
 // Cut across that flank on the next approach to this same shoal.
 // Taper the offset before contact so a straight bite remains possible.
 const offset=.7*L*recall*smoothstep(ahead,.65*L,1.8*L)
 if(!offset||a.dodge)return
 aim.x-=z*offset/d
 aim.z+=x*offset/d
 if(Math.abs(offset)>.1*L)return 'Anticipating the shoal’s turn.'
}

export function school(env){
 const {sites,add,valid,near,rand,swim}=env
 const groups=env.shoals=[],stock=[]
 // A pass above the foredeck and another past the beam follow the
 // reconstructed wreck on the seabed, well below the surface feeders.
 const passes=[[-76.8,-77.95,-89],[-69.1,-83.5,-71]]
 // Favour a few tightly packed, mixed-age herring shoals and looser groups
 // of young saithe. Pollack wait below the bait around piers and the wreck.
 function populate(habitat,quota,spacing){
  const pool=sites[habitat],start=groups.length
  if(!pool?.length)return
  for(let i=0;i<quota*12&&groups.length<start+quota&&stock.length<1570;i++){
   const pass=habitat==='wreck'&&passes[i]
   const site=pass?{x:pass[0],z:pass[2],y:env.height(pass[0],pass[2])}:pool[Math.floor(rand()*pool.length)]
   const {x,z}=site
   if(site.y>-3||groups.some(g=>(g.x-x)**2+(g.z-z)**2<spacing*spacing))continue
   const open=habitat==='open',wreck=habitat==='wreck',pier=habitat==='pier'
   const depth=pass?-pass[1]:open?3+rand()*15:pier?2+rand()*7:3+rand()*(wreck?27:10)
   const y=min(-1.65,max(site.y+1.5+rand()*1.5,-depth))
   if(!valid(x,y,z,.95))continue
   const first=groups.length===start+(wreck?passes.length:0),r=rand()
   const id=pass?'saithe':first||r<.49?'herring':r<.76||pier||wreck?'saithe':'mackerel'
   const bait=id==='herring'
   const count=Math.floor((bait?23+rand()*12:13+rand()*7)*(pier ? .61 : pass ? .83 : 1))
   seedSchool({x,y,z,id,count,habitat,first,pass,rand,radius:open?6.6:pass?2.4:pier?2.8:4.2})
  }
 }
 function seedSchool({x,y,z,id,count,habitat,first,pass,rand,radius,size}){
  const bait=id==='herring',juvenile=id==='saithe',roving=habitat==='passage'
  const phase=rand()*tau,dx=cos(phase),dz=sin(phase)
  const home=new Vector3(x,y,z),fish=[]
  const spanBody=pass||(roving&&juvenile) ? .36 : .24
  const gap2=bait ? .067 : roving&&juvenile ? .32 : .14
  const [along,across,lift]=roving?[2.45,1.38,.83]:[1.74,1.16,.66]
  const route=groups.length*2
  function member(name,scale,along,across,lift,hunter){
   const u=x+along*dx-across*dz,v=z+along*dz+across*dx,w=y+lift
   const span=hunter ? .52 : spanBody
   if(!valid(u,w,v,span+.15)||!valid(u+span*dx,w,v+span*dz,.2)||!valid(u-span*dx,w,v-span*dz,.2))return
   const minGap2=hunter ? .4 : gap2
   for(const {pos} of fish)if((u-pos.x)**2+(w-pos.y)**2+(v-pos.z)**2<minGap2)return
   const a=add(name,u,w,v,scale)
   a.profile=profiles[name]
   a.length=a.size*scale
   a.awake=true
   a.hunter=hunter
   a.schoolId=route+Number(hunter)
   a.seed=rand()
   a.shade=(rand()-.5)*.17
   a.tint=(rand()-.5)*.085
   a.state={seed:a.seed,phase:rand()*tau,age:rand(),size:a.length}
   a.vel=new Vector3(dx,0,dz).multiplyScalar(a.profile.cruise)
   a.heading=-phase
   a.pitch=a.bank=a.fear=a.hunt=a.dodge=a.brake=0
   a.speed=a.profile.cruise
   a.beat=a.state.phase
   a.sense={x:0,y:0,z:0}
   a.activity=hunter?'Cruising':'Schooling'
   swim(a,u,w,v,phase,0,0,a.beat)
   fish.push(a)
   stock.push(a)
  }
  const scale=size??(pass ? .76 : bait ? .57+rand()*.35 : juvenile ? .34+rand()*.22 : .79+rand()*.14)
  for(let k=0;k<count*5&&fish.length<count;k++){
   const u=rand()*2-1,v=rand()*2-1,w=rand()*2-1
   if(u*u+v*v+w*w>1)continue
   member(id,scale*(.84+rand()*.29),u*along,v*across,w*lift,false)
  }
  if(!fish.length)return
  if(!roving&&bait&&(first||rand()<.68)){
   const pollack=habitat!=='open'&&rand()<.68
   const n=pollack?1:2
   for(let k=0;k<n;k++)member(pollack?'pollack':'saithe',.98+rand()*.26,-2.75,k?-.84:.84,-.7,true)
  }
  const g={x,y,z,home,fish,habitat,phase,radius,
   pack:groupHunt(fish,env.height),alarm:schooling(fish),flow:{},target:new Vector3(),active:false}
  groups.push(g)
  return g
 }
 populate('wreck',5,13)
 populate('pier',10,16)
 populate('reef',18,26)
 populate('open',max(30,64-groups.length),35)
 if(groups.length<56)populate('reef',58-groups.length,16)

 const watch=passage({...env,seedSchool})
 const meals=feeding(stock),grid=flock(env.height),active=[]
 env.strike=meals.strike
 const effect={},aim=new Vector3()
 function clear(x,y,z,dx,dy,dz,pad){
  return valid(x,y,z,pad)&&valid(x+dx,y+dy,z+dz,pad)&&valid(x-dx,y-dy,z-dz,pad)
 }
 function advance(g,a,t,h,diver,hull,focus){
  const p=a.profile,c=a.pos,n=a.sense,s=a.state,L=a.length
  const danger=n.threat&&!n.threat.dead?n.threat:null
  const predator=danger?1-smoothstep(c.distanceTo(danger.pos),.42,p.alert):0
  const human=diver?1-smoothstep(c.distanceTo(diver)-hull,.58,p.alert*(.84+.4*a.seed)):0
  const source=predator>human?danger?.pos:human?diver:null
  const fear=max(human,predator,n.alarm)
  a.fear+=(fear-a.fear)*(1-exp(-h*(fear>a.fear?9:1.45)))
  const tactic=g.pack.plan(a,t,a.fear)
  const prey=tactic?.prey??n.prey
  const chase=prey&&!prey.dead&&!a.dead&&a.fear<.14&&!(a.fedUntil>t)&&
   (tactic||appetite(a,t,.5+.5*sin(.31*t+s.phase))>.375)&&c.distanceToSquared(prey.pos)<42
  a.hunt+=((chase?1:0)-a.hunt)*(1-exp(-4*h))
  const drive=chase?a.hunt:0
  const rush=max(drive,a.fear)
  s.t=t+g.phase;s.flow=g.speed;s.hunt=drive;s.fear=a.fear
  const o=Object.assign(effect,neutral)
  p.act(s,o)
  const dx=cos(a.heading),dz=-sin(a.heading)
  const q=g.target
  const tx=q.x-c.x,tz=q.z-c.z,distance=sqrt(tx*tx+tz*tz)
  const weight=min(1.9,.34+distance*.19)/max(1,distance)
  let x=.59*dx+tx*weight+n.x/p.cruise,z=.59*dz+tz*weight+n.z/p.cruise
  let lift=.61*(q.y-c.y+o.lift+(s.age-.5)*.52-(a.hunter?1:0))+n.y
  let huntNote
  if(a.approach&&(!chase||tactic))a.approach.target=null
  if(chase){
   if(tactic){
    aim.copy(tactic.aim)
    huntNote=tactic.note
   }else huntNote=intercept(a,prey,aim,t,dx,dz)
   const k=3/max(.12,c.distanceTo(aim))
   x=.08*x+(aim.x-c.x)*k;z=.08*z+(aim.z-c.z)*k
   lift=(aim.y-c.y)*k/3*p.burst
  }else if(source){
   const k=5.8*fear/max(.1,c.distanceTo(source))
   x+=(c.x-source.x)*k;z+=(c.z-source.z)*k
   lift+=clamp((c.y-source.y)*k,-1.4,1.4)
  }
  // Look ahead of the snout. Remember which flank had clearance so an
  // approach to a piling produces one turn instead of alternating turns.
  const look=.53*L+.38+.82*a.speed
  a.brake=max(0,a.brake-h)
  if(a.brake||!valid(c.x+dx*look,c.y+sin(a.pitch)*look,c.z+dz*look,.29)){
   if(!a.dodge)a.dodge=valid(c.x+dz*look,c.y,c.z-dx*look,.29)?1:-1
   x+=dz*4*a.dodge-dx*2;z-=dx*4*a.dodge+dz*2
   lift+=c.y<-1.2 ? .55 : -.55
  }else a.dodge=0
  const speed=p.cruise*o.speed*(.86+.25*s.age)
  a.speed+=(speed+(p.burst-speed)*rush-a.speed)*(1-exp(-h*(2+5*rush)))
  const diff=atan2(-z,x)+o.yaw*(1-rush)-a.heading,turn=p.turn*(1+.55*rush)
  const rate=clamp(atan2(sin(diff),cos(diff))*(3.1+5*drive),-turn,turn)
  const heading=a.heading+h*rate
  const pitch=a.pitch+(clamp(atan2(lift,max(.22,a.speed))+o.pitch,-.69,.69)-a.pitch)*(1-exp(-h*(3.4+7*drive)))
  const ux=cos(heading)*cos(pitch),uz=-sin(heading)*cos(pitch),uy=sin(pitch)
  const v=a.vel.set(ux,uy,uz).multiplyScalar(a.speed).addScaledVector(g.flow,p.current)
  const px=c.x+h*v.x,py=c.y+h*v.y,pz=c.z+h*v.z,span=.49*L,pad=max(.16,.17*L+.045)
  if(clear(px,py,pz,ux*span,uy*span,uz*span,pad)){
   c.set(px,py,pz)
   a.pitch=pitch
   a.heading=heading
  }else{
   v.set(0,0,0)
   a.speed*=exp(-h*9)
   a.dodge||=a.seed<.5?1:-1
   a.brake=.48
   // A fish pinned against a steep bed can turn on its pectorals even
   // while forward motion is blocked. Make room for a trailing tail if
   // turning in place would clip the rock, using its previous attitude.
   if(clear(c.x,c.y,c.z,ux*span,uy*span,uz*span,pad)){
    a.heading=heading
    a.pitch=pitch
   }else{
    const m=a.mat.elements,f=.49*a.size
    const vx=-.13*dx,vy=c.y<-1 ? .31 : -.31,vz=-.13*dz
    if(clear(c.x+h*vx,c.y+h*vy,c.z+h*vz,m[0]*f,m[1]*f,m[2]*f,pad)){
     v.set(vx,vy,vz)
     c.addScaledVector(v,h)
    }
   }
  }
  a.bank+=(o.roll-.12*rate-a.bank)*(1-exp(-h*5))
  a.beat+=h*tau*p.beat*o.beat*min(2.45,.54+.46*a.speed/p.cruise)
  swim(a,c.x,c.y,c.z,-a.heading,a.pitch,a.bank,a.beat,o.bend*(1+.32*rush))
  a.pose[3]=o.fin
  a.activity=a.fear>.18?'Evading':a.fedUntil>t?'Digesting':chase?tactic?.role??'In pursuit':
   a.hunter?'Cruising':'Schooling'
  if(chase&&meals.strike(a,prey,t,focus))huntNote=undefined
  // Preserve an alarm note supplied by schooling when a hunt breaks off.
  if(huntNote)a.memoryNote=n.huntNote=huntNote
  else if(n.huntNote){
   if(a.memoryNote===n.huntNote)a.memoryNote=undefined
   n.huntNote=undefined
  }
  // Plankton feeding ripples through the school. A short gape travels
  // with each fish and is visible on the articulated close-up model.
  if(a.id==='herring'&&a.fear<.08&&sin(.86*t+g.phase+.8*a.seed)>.94){
   if(!(a.lastMeal>t-1.35))a.lastMeal=t
   a.activity='Foraging'
  }
 }

 let perception=0
 return frame=>{
  if(frame.paused||!(frame.dt>0))return
  const t=frame.clock,h=min(.08,frame.dt)
  const diver=frame.sub?.pos??(frame.diving?frame.camera.position:null),hull=frame.sub?.radius??0
  meals.update(t,diver)
  perception-=h
  for(const g of groups){
   const awake=(near(g.x,g.z,70)&&Math.abs(frame.camera.position.y-g.y)<65)||
    (!!frame.focus&&g.fish.includes(frame.focus))
   if(awake!==g.active)perception=0
   if(!awake&&g.active){
    g.pack.suspend()
    for(const a of g.fish)if(a.approach)a.approach.target=null
   }
   g.active=awake
  }
  // Share one spatial index between nearby shoals. Steering, collisions
  // and contact tests still run every frame, including between sightings.
  if(perception<=0){
   perception=1/12
   active.length=0
   for(const g of groups)if(g.active)active.push(...g.fish)
   if(env.seals)active.push(...env.seals)
   grid.index(active,t)
   for(const g of groups)if(g.active){
    g.alarm.update(t,perception)
    for(const a of g.fish){
     grid.sense(a,a.sense)
     a.sense.alarm=g.alarm.steer(a,a.sense)
    }
   }
  }
  for(const g of groups)if(g.active){
   if(g.course)g.course(t)
   else{
    const r=g.radius,angle=g.phase+t*g.fish[0].profile.cruise/r
    g.target.set(g.x+r*cos(angle),g.y+.68*sin(1.72*angle),g.z+.73*r*sin(angle))
   }
   if(!valid(g.target.x,g.target.y,g.target.z,.62))g.target.copy(g.home)
   current(g.x,g.y,g.z,t,g.flow)
   g.speed=sqrt(g.flow.x**2+g.flow.z**2)
   g.pack.update(t,h)
   for(const a of g.fish)advance(g,a,t,h,diver,hull,frame.focus)
  }
  watch?.()
 }
}
