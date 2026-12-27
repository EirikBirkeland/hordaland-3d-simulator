import * as T from '../../../vendor/three/three.module.js'
import {asset} from '../../library.js'
import {profiles} from '../../species/index.js'

const {atan2,cos,exp,hypot,max,min,PI,sin}=Math
const {clamp,smoothstep}=T.MathUtils

function openView(a,b,probe,clear){
 const steps=Math.ceil(a.distanceTo(b)/.17)
 for(let i=1;i<steps;i++){
  if(!clear(probe.lerpVectors(a,b,i/steps),.055))return false
 }
 return true
}

// Look for a shelf below the swim route, facing the water the diver passes
// through. Score the shade at the body, not just the darkness of the roof.
function den({anchors,clear,select,site},L,eel){
 const route=(site.route??[]).map(p=>new T.Vector3().fromArray(p))
 const target=site.target?new T.Vector3().fromArray(site.target):null
 if(!route.length&&target)route.push(target)
 if(site.eye){
  const eye=new T.Vector3().fromArray(site.eye)
  if(!route[0]?.equals(eye))route.unshift(eye)
 }
 const legs=route.slice(1).map((end,i)=>new T.Line3(route[i],end))
 const probe=new T.Vector3(),toward=new T.Vector3()
 const shelves=[]
 for(const anchor of anchors){
  const {p,n,shade}=anchor
  if(n.y<.72||p.y> -2)continue
  if(target)toward.copy(target)
  else toward.set(site.x,p.y+.85,site.z)
  let d2=Infinity
  for(const leg of legs){
   leg.closestPointToPoint(p,true,probe)
   const d=p.distanceToSquared(probe)
   if(d<d2){d2=d;toward.copy(probe)}
  }
  const dx=toward.x-p.x,dz=toward.z-p.z,xz=hypot(dx,dz)
  if(xz<1.25*L)continue
  const cost=shade*4+.25*Math.abs(xz-2.6)+.43*Math.abs(toward.y-p.y-.8)+1-n.y
  shelves.push({anchor,cost,yaw:atan2(dz,dx),view:toward.clone()})
 }
 shelves.sort((a,b)=>a.cost-b.cost)

 // Validate an overlapping chain of spheres from the fully withdrawn
 // tail to the extended snout. Include room for a head turn, the spread
 // pectorals and the travelling wave. No per-frame body collision scans.
 const radius=(eel ? .193 : .26)*L
 const options=[]
 for(const {anchor,cost,yaw:bearing,view} of shelves.slice(0,40)){
  const {p,n}=anchor
  const home=p.clone().addScaledVector(n,radius+.018*L)
  // In narrow cracks, lying diagonally along the shelf keeps the head
  // out of the diver's passage even if the tail is up against a wall.
  const yaw=bearing+(p.distanceToSquared(view)<(2.1*L)**2 ? .83 : 0)
  const u=cos(yaw),v=sin(yaw)
  const pitch=clamp(atan2(-u*n.x-v*n.z,n.y),-.27,.27)
  const axis=new T.Vector3(u*cos(pitch),sin(pitch),v*cos(pitch))
  // Slide the body forward by up to three quarters of a body length
  // if the back of the shelf cuts into the tail's resting position.
  let room=0
  for(let i=-6;i<=12;i++){
   probe.copy(home).addScaledVector(axis,.125*i*L)
   room=clear(probe,radius)?room+1:0
   if(room===13)break
   if(room+(12-i)<13)break
  }
  if(room<13)continue
  home.copy(probe).addScaledVector(axis,-.75*L)
  probe.copy(home)
  probe.y-=radius
  if(clear(probe,.18*L))continue
  probe.copy(home).addScaledVector(axis,1.15*L)
  if(!clear(probe,.19*L))continue
  // A lip above the shoulders or a pocket behind the tail gives real
  // cover. Leave the front open, so the snout is visible from the route.
  probe.copy(home)
  probe.y+=.48*L
  const roof=!clear(probe,.29*L)||site.roof?.(home.x,home.z)>home.y
  probe.copy(home).addScaledVector(axis,-1.16*L)
  probe.y+=.12*L
  const back=!clear(probe,.22*L)
  const head=home.clone().addScaledVector(axis,.52*L)
  const hidden=!openView(head,view,probe,clear)
  const distance=head.distanceTo(view)
  if(distance<.84)continue
  options.push({anchor,home,axis,pitch,yaw,cost:cost-(roof?1.6:0)-(back ? .85 : 0)+(hidden?4:0)+.45*distance})
  if(options.length>=6)break
 }
 options.sort((a,b)=>a.cost-b.cost)
 return options.find(o=>select(1,a=>a===o.anchor,.68*L+o.home.distanceTo(o.anchor.p)).length)
}

export function residents(env){
 const {site,rand,add,swim,clear}=env
 const eel=site.id==='gallery'||site.id==='rift'
 const id=eel?'conger':'wolffish',profile=profiles[id]
 const scale=(eel ? .74 : .89)+rand()*.18,L=asset(id,'low').size*scale
 const shelter=den(env,L,eel)
 if(!shelter)return
 const {anchor,home,axis,pitch,yaw}=shelter
 const a=add(id,home.x,home.y,home.z,scale)
 const phase=rand()*2*PI,tempo=.24+rand()*.13
 const head=new T.Vector3(),probe=new T.Vector3()
 let reach=.09*L,turn=0,lift=.076,beat=phase,wait=0,check=0,visible=false,settled=0
 a.shade=(anchor.shade-1)*.56
 a.tint=(rand()-.5)*.065
 a.fear=a.speed=0
 a.activity='Watching from shelter'
 function pose(effort){
  a.pos.copy(home).addScaledVector(axis,reach)
  swim(a,a.pos.x,a.pos.y,a.pos.z,yaw+turn,pitch+lift,.06*turn,beat,.08+.64*effort)
  a.pose[3]=.55+.13*sin(beat*1.4)+.54*effort
 }
 pose(0)

 return ({dt,clock,paused,diving,air,sub,camera,focus,diverSpeed=0})=>{
  if(paused||!(dt>0)||a.dead||a.absent||a.alive===false)return
  if(a!==focus&&a.pos.distanceToSquared(camera.position)>53**2)return
  const eye=sub?.pos??(diving&&!air?camera.position:null)
  head.copy(a.pos).addScaledVector(axis,.44*L)
  const dist=eye?head.distanceTo(eye):Infinity
  const gap=dist-(sub?.radius??0)
  const alert=profile.alert
  // A nearby diver behind a wall should not spook the fish.
  check-=dt
  if(!eye||gap>2*alert||probe.subVectors(eye,head).dot(axis)<-.28*dist){
   visible=false
   check=0
  }else if(check<=0){
   check=.22
   visible=openView(head,eye,probe,clear)
  }
  const watch=visible?1-smoothstep(gap,alert,2*alert):0
  // A still visitor gives the fish time to venture a little closer.
  // A fast approach provokes an earlier, longer retreat.
  const rush=watch*(sub?1:smoothstep(diverSpeed,.28,1.25))
  const quiet=watch*(1-rush)
  settled+=(quiet-settled)*(1-exp(-dt*(rush?3:.18)))
  if(watch&&gap<alert*(.86+.48*rush-.19*settled))wait=(eel?4.6:2.8)+rush*1.3
  else wait=max(0,wait-dt)
  a.fear+=((wait?1:0)-a.fear)*(1-exp(-dt*(wait?6:1.25)))
  const cycle=phase+clock*tempo
  const peek=(.5+.5*cos(cycle+.36*sin(.47*cycle)))**3
  const goal=wait?-.22*L:L*(.045+.13*peek+.045*settled)
  const pace=wait?profile.burst*.8:profile.cruise*.72
  const move=clamp((goal-reach)*(1-exp(-dt*(wait?4:.96))),-pace*dt,pace*dt)
  reach+=move
  a.speed=Math.abs(move)/dt
  const effort=min(1,a.speed/(wait?profile.burst*.6:profile.cruise*.56))
  const side=watch?((eye.z-head.z)*cos(yaw)-(eye.x-head.x)*sin(yaw))/max(.1,dist):0
  const glance=(1-watch)*.65*sin(2.23*cycle)+watch*side
  turn+=(.103*glance*(1-a.fear)-turn)*(1-exp(-dt*3.5))
  lift+=((.038+.044*peek+.028*watch)*(1-a.fear)-lift)*(1-exp(-dt*2.8))
  // Five beats keep the shader's slower 0.6x fin cycle continuous on wrap.
  beat=(beat+dt*2*PI*profile.beat*(.19+(move<0?-1.41:1.08)*effort))%(10*PI)
  pose(effort)
  a.sheltering=wait>0
  a.activity=wait?(a.speed>.045?'Backing into shelter':'Sheltering'):
   watch>.25?'Watching the approach':reach<0||peek>.4?'Peering out':'Watching from shelter'
 }
}
