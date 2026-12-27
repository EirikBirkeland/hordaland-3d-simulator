import {asset} from '../../library.js'
import {profiles} from '../../species/index.js'
import {current} from '../../fjord/current.js'

const {abs,atan2,cos,exp,hypot,max,min,PI,sin}=Math
const tau=2*PI
const limit=(v,r)=>max(-r,min(r,v))
const neutral={speed:1,yaw:0,pitch:0,roll:0,lift:0,beat:1,bend:1,fin:1}

// Reserve tusk and golden redfish for the deep basin. Haddock probe
// gentler ground while wolffish favour steeper outcrops.
function species(y,grade,r){
 if(y< -102){
  if(r<.15)return 'redfish'
  if(r<.39)return 'tusk'
  if(r<.57)return 'ling'
 }
 if(y< -75&&r>.74&&grade<.43)return 'haddock'
 if(y< -50&&r<.23)return 'ling'
 if(grade>.35&&r>.79)return 'wolffish'
 if(y>=-100&&r>.52)return 'pollack'
 return 'cod'
}

export function channels({ctx,add,swim,valid,near,rand,height}){
 const patches=[],flow={},o={}
 function clear(x,y,z,yaw,pitch,L){
  const d=.49*L*cos(pitch),u=d*cos(yaw),v=d*sin(yaw),rise=.49*L*sin(pitch)
  return valid(x,y,z,.21*L)&&valid(x+u,y+rise,z+v,.16*L)&&valid(x-u,y-rise,z-v,.16*L)
 }
 // Reserve a turning circle at pilings and chart edges. The pitched
 // body itself may pass closer to the bottom than this radius.
 function room(x,y,z,L,floor){
  const pad=.68*L
  return valid(x,max(y,floor+pad+.01),z,pad)
 }
 function resident(patch,id,x,z,yaw,scale,reach,altitude=profiles[id].bottom){
  const p=profiles[id],L=asset(id,'low').size*scale
  const dx=.5*L*cos(yaw),dz=.5*L*sin(yaw),floor=height(x,z)
  const head=height(x+dx,z+dz),tail=height(x-dx,z-dz)
  const pitch=limit(atan2(head-tail,L),.38)
  const rise=.49*L*sin(pitch)
  const y=max(floor+altitude,max(floor,head-rise,tail+rise)+.24*L)
  if(!room(x,y,z,L,floor)||!clear(x,y,z,yaw,pitch,L))return
  const a=add(id,x,y,z,scale),phase=rand()*tau
  a.tint=(rand()-.5)*.07
  a.shade=(rand()-.5)*.18
  a.speed=p.cruise
  a.fear=0
  a.activity='Patrolling'
  swim(a,x,y,z,yaw,pitch,0,phase,.7)
  patch.fish.push({a,p,x,z,yaw,pitch,reach,altitude,u:cos(yaw),v:sin(yaw),roll:0,
   phase,beat:phase,seed:rand(),age:min(1,scale),size:L,hunt:0,avoid:0,
   origin:a.pos.clone(),refuge:a.pos.clone(),wait:0,retrace:0,caution:0,avoidYaw:yaw})
 }

 // A view across the contour, from the downhill side of the ledge.
 const ledge={x:-111,z:88,fish:[]}
 resident(ledge,'wolffish',-111.09,88,-.37,1.12,.41)
 resident(ledge,'tusk',-109.9,88.8,2.78,.96,.56)
 resident(ledge,'redfish',-112.28,88.7,-.46,1.04,.27,.74)
 patches.push(ledge)
 ctx.spots.push({id:'deep-ledge',name:'Deep ledge',x:-111,y:-120.02,z:86.35,heading:180,tilt:-16})

 // The open habitat pool stops above the deepest basin. Sample each
 // strip of the full chart, including the narrow northern channel.
 const [west,north,east,south]=ctx.terrain.bounds
 const step=33
 for(let i=west;i<east;i+=step)for(let j=north;j<south;j+=step){
  for(let k=0;k<6;k++){
   const x=i+step*rand(),z=j+step*rand(),y=height(x,z)
   if(y> -25||max(abs(x),abs(z))<59||(x+80)**2+(z+75.5)**2<32**2||!valid(x,y+1,z,.84))continue
   if(patches.some(g=>(g.x-x)**2+(g.z-z)**2<18**2))continue
   const dx=height(x+.5,z)-height(x-.5,z),dz=height(x,z+.5)-height(x,z-.5)
   const grade=hypot(dx,dz)
   if(grade>.96)continue
   const yaw=atan2(-dx,dz)+(rand()<.5?PI:0)
   const id=species(y,grade,rand())
   const pair=id==='redfish'||(id==='pollack'&&rand()<.46)
   const count=id==='haddock'?2+Math.floor(rand()*2):pair?2:1
   const g={x,z,fish:[]}
   for(let n=0;n<count;n++){
    const along=-1.32*n,across=n?(n===1?1:-1)*(.53+.6*rand()):0
    const u=x+along*cos(yaw)-across*sin(yaw),v=z+along*sin(yaw)+across*cos(yaw)
    const reach=(id==='tusk'||id==='wolffish') ? .86 : 1.7+1.75*rand()
    const scale=(id==='ling'&&y> -102 ? .48 : y> -40 ? .63 : .79)+.29*rand()
    resident(g,id,u,v,yaw,scale,reach)
   }
   if(g.fish.length){patches.push(g);break}
  }
 }

 // Commit to one clear end of the contour until the visitor follows
 // the fish there. This also gives it a course under an overhead pass.
 function retreat(b,eye,hull){
  const r=max(b.reach,b.p.alert)+hull+.4*b.size
  let best=-Infinity
  b.refuge.set(b.x,height(b.x,b.z)+b.altitude,b.z)
  for(let i=-1;i<=1;i+=2){
   const x=b.x+i*r*b.u,z=b.z+i*r*b.v,floor=height(x,z)
   const y=floor+b.altitude
   if(!room(x,y,z,b.size,floor))continue
   const score=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2
   if(score>best){best=score;b.refuge.set(x,y,z)}
  }
 }

 function advance(b,g,t,h,eye,hull){
  const {a,p,size:L,phase,reach}=b,c=a.pos
  const distance=eye?c.distanceTo(eye):Infinity
  const range=p.alert*(1+.35*b.caution)
  let alarm=max(0,1-max(0,distance-hull)/range)
  // A close pass widens this individual's flight distance for a while.
  // Only a direct approach can reinforce it, never another fish's alarm.
  b.caution=max(0,b.caution-h/42,1-max(0,distance-hull)/p.alert)
  let sx=0,sz=0
  for(const other of g.fish){
   if(other===b||other.a.absent||other.a.dead)continue
   const q=other.a.pos,gap=.7*(L+other.size),d=c.distanceToSquared(q)
   if(d<gap*gap){
    const k=3*(gap*gap/max(.001,d)-1)
    sx+=k*(c.x-q.x);sz+=k*(c.z-q.z)
   }
   if(other.p!==p||d>16)continue
   // Nearby companions respond to the same startle without an alarm
   // feeding back between them. Regroup when both are calm.
   if(eye)alarm=max(alarm,.48*(1-max(0,q.distanceTo(eye)-hull)/p.alert))
   if(d>2.25&&!b.retrace&&!other.retrace){
    sx+=p.school*(q.x-c.x);sz+=p.school*(q.z-c.z)
   }
  }
  if(alarm>.1){
   if(!b.retrace)b.origin.copy(c)
   if(!b.wait||b.refuge.distanceToSquared(eye)<(.7*p.alert+hull)**2){
    retreat(b,eye,hull)
    // Allow for the turn and transit, but give up on blocked routes.
    b.retrace=8+b.origin.distanceTo(b.refuge)/p.cruise
   }
   b.wait=2.5+b.seed+3*b.caution
  }else if(b.retrace){
   const occupied=eye&&b.origin.distanceToSquared(eye)<(range+hull)**2
   b.wait=max(occupied?1:0,b.wait-h)
   if(!b.wait)b.retrace=(c.x-b.origin.x)**2+(c.z-b.origin.z)**2<(.2+.18*L)**2?0:max(0,b.retrace-h)
  }
  a.fear+=(alarm-a.fear)*(1-exp(-h*(alarm>a.fear?10:1.7)))
  const rush=min(1,2*a.fear)
  current(c.x,c.y,c.z,t,flow)
  b.flow=hypot(flow.x,flow.z)
  b.alt=c.y-height(c.x,c.z)
  b.t=t;b.fear=a.fear
  p.act(b,Object.assign(o,neutral))

  // Search farther along a contour than across it. Smaller excursions
  // keep the slow bottom residents beside their particular shelter.
  const course=t*p.cruise/reach+phase
  const along=reach*cos(course),across=.37*reach*sin(course*1.6)
  let dx=b.x-c.x+along*b.u-across*b.v,dz=b.z-c.z+along*b.v+across*b.u
  if(b.retrace){
   const spot=b.wait?b.refuge:b.origin
   dx=spot.x-c.x;dz=spot.z-c.z
   // Ease to a stop well clear of the visitor. Swim steadily on the
   // return leg even if a resting cycle would otherwise stall the fish.
   o.speed=b.wait?min(1.25,2*hypot(dx,dz)):1
   o.yaw*=.15
   const stroke=max(rush,min(1,o.speed))
   o.beat=.44+.56*stroke
   o.bend=.22+.78*stroke
  }
  if(alarm>0){
   const k=6*rush/max(.01,distance)
   dx+=k*(c.x-eye.x);dz+=k*(c.z-eye.z)
  }
  dx+=sx;dz+=sz
  b.avoid=max(0,b.avoid-h)
  const diff=(b.avoid?b.avoidYaw:atan2(dz,dx)+o.yaw)-b.yaw
  const turn=limit(3*atan2(sin(diff),cos(diff)),p.turn*(1+1.25*rush))
  const yaw=b.yaw+h*turn,u=cos(yaw),v=sin(yaw)
  const pace=p.cruise*o.speed*(1-rush)+p.burst*rush
  a.speed+=(pace*max(.08,cos(diff))-a.speed)*(1-exp(-h*(4+5*rush)))
  const step=h*a.speed*cos(b.pitch)
  const x=c.x+u*step+h*flow.x*p.current,z=c.z+v*step+h*flow.z*p.current
  const floor=height(x,z),span=.5*L
  const head=height(x+u*span,z+v*span),tail=height(x-u*span,z-v*span)
  const slope=atan2(head-tail,L)
  const pitch=b.pitch+(limit(slope+o.pitch,.62)-b.pitch)*(1-exp(-h*5))
  const rise=span*sin(pitch),support=max(floor,head-rise,tail+rise)+.22*L
  const target=floor+b.altitude+o.lift+.52*rush+min(.25,L*.27)*sin(phase+.75*t)
  const y=c.y+h*limit((max(target,support)-c.y)*4,.29+a.speed)
  if(room(x,y,z,L,floor)&&clear(x,y,z,yaw,pitch,L)){
   c.set(x,y,z)
   b.yaw=yaw;b.pitch=pitch
  }else{
   // Make room for a turn on steep sections without snapping to the bed.
   if(!b.avoid)b.avoidYaw=atan2(b.z-c.z,b.x-c.x)
   b.avoid=1.5
   a.speed*=.54
   if(b.alt<L&&clear(c.x,c.y+.26*h,c.z,b.yaw,b.pitch,L))c.y+=.26*h
   if(clear(c.x,c.y,c.z,yaw,pitch,L)){b.yaw=yaw;b.pitch=pitch}
   else{
    // A pivot beside a vertical face can clip the snout or tail.
    // Scull in the opposite direction until the turn will fit.
    const d=.49*L*cos(pitch)
    const headFree=valid(c.x+d*u,c.y+.49*L*sin(pitch),c.z+d*v,.16*L)
    b.avoidYaw=headFree?yaw:yaw+PI
    const x=c.x+.24*h*cos(b.avoidYaw),z=c.z+.24*h*sin(b.avoidYaw)
    if(room(x,c.y,z,L,height(x,z))&&clear(x,c.y,z,b.yaw,b.pitch,L))c.set(x,c.y,z)
   }
  }
  b.roll+=(o.roll+.095*turn-b.roll)*(1-exp(-h*5))
  b.beat=(b.beat+tau*h*p.beat*o.beat*min(2.35,.57+.43*a.speed/p.cruise))%tau
  swim(a,c.x,c.y,c.z,b.yaw,b.pitch,b.roll,b.beat,o.bend*(1+.4*rush))
  a.pose[3]=o.fin
  a.activity=rush>.15?'Evading':b.wait?'Keeping clear':b.retrace?'Returning':
   a.speed<p.cruise*.35?'Hovering':o.pitch<-.12?'Foraging':'Patrolling'
  a.memoryNote=b.wait?'Keeping away from a recent disturbance.':
   b.retrace?'Returning to the spot it left.':null
 }
 return ({camera,clock,dt,paused,diving,focus,sub})=>{
  if(paused||!(dt>0))return
  const eye=camera.position,visitor=sub?.pos??(diving?eye:null)
  for(const g of patches){
   if(!near(g.x,g.z,64)&&!focus)continue
   for(const b of g.fish){
    if(b.a.absent||b.a.dead||b.a!==focus&&eye.distanceToSquared(b.a.pos)>54**2)continue
    advance(b,g,clock,dt,visitor,sub?.radius??0)
   }
  }
 }
}
