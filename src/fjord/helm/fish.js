// The player's inputs replace route following. The species profile still sets
// swimming performance and the body/fin cues that go to the vertex shader.
import * as T from '../../../vendor/three/three.module.js'
const {abs,min,max,sin,cos,exp,PI}=Math
const {clamp}=T.MathUtils
const labels={shoal:'Flash flank',eel:'Coil',hover:'Fan fins',cruise:'Dart',shark:'Bank'}
const approach=(from,to,rate,h)=>from+(to-from)*(1-exp(-h*rate))
const rotation=new T.Quaternion(),angles=new T.Euler(),scale=new T.Vector3()

// Check the belly along the inclined body, including both shoulders. An
// ascending fish needs clearance beneath the tail, a diving one at the nose.
function clearance(bed,x,z,yaw,pitch,L){
 const fx=cos(yaw),fz=-sin(yaw),axis=.44*L*cos(pitch),lift=.4*L*sin(pitch)
 const up=max(.06,.185*L),width=.093*L
 let bottom=bed(x,z)+up
 for(const sign of [-1,1]){
  const dx=axis*sign*fx,dz=axis*sign*fz
  bottom=max(bottom,
   bed(x+dx,z+dz)+up-sign*lift,
   bed(x+dx*.5,z+dz*.5)+up-.5*sign*lift,
   bed(x+fz*width*sign,z-fx*width*sign)+up*.86)
 }
 return bottom
}

export function swim(a,h,bed,flow,o,school){
 const u=a.pilot,p=a.profile,L=a.length,v=a.vel,c=a.pos,pose=a.pose
 const hover=p.style==='hover',shoal=p.style==='shoal',eel=p.style==='eel',shark=p.style==='shark'
 const turn=clamp(u.turn||0,-1,1),drive=clamp(u.drive||0,-1,1),rise=clamp(u.rise||0,-1,1)
 u.label=labels[p.style]
 // Initialise from the moving body. Re-entry after release picks up the
 // latest water-relative velocity rather than a cached steering command.
 const helm=a.swimHelm??={forward:a.speed,lift:v.y,turn:0,action:0,side:1,age:0}
 if(u.act&&!helm.age)helm.side=Math.sign(turn)||Math.sign(a.bank)||1
 helm.action=approach(helm.action,u.act?1:0,u.act?10:6,h)
 helm.age=u.act?helm.age+h:0
 const power=helm.action
 const dart=p.style==='cruise'&&u.act?power*exp(-2*helm.age):0
 const coil=eel?power:0,fan=hover?power:0,flash=shoal?power:0,bank=shark?power:0
 // Short reverse strokes scull with the fins. A full tail stroke drives the
 // animal forward, even during a bank. The E manoeuvres have no feeding hook.
 const cruise=p.cruise*.62+p.burst*.38
 const requested=drive>0?drive*(u.fast?p.burst:cruise):drive*cruise*(hover?.52:.35)
 const impulse=dart>0?max(requested,dart*p.burst*1.6):requested
 const target=impulse*(1-.45*coil-.24*fan)
 const accel=drive||dart?7:shark||shoal?1.75:3.4
 helm.forward=approach(helm.forward,target,accel,h)
 const speed=abs(helm.forward),effort=clamp(speed/p.burst,0,1)
 const steer=turn||helm.side*(.48*coil+.6*bank)
 const limit=p.turn*(1-.29*effort)*(1+.28*coil+.2*bank)
 helm.turn=approach(helm.turn,-steer*limit,9,h)
 const yaw=a.heading+h*helm.turn
 const roll=clamp(-.21*helm.turn+.26*o.roll+helm.side*(.58*flash+.37*bank),-.83,.83)
 a.bank=approach(a.bank,roll,5.3,h)

 const climb=rise*(u.fast?.78:.46)*p.burst
 helm.lift=approach(helm.lift,climb,6,h)
 // The rabbitfish's broad fins reach above the back when it banks.
 // Leave room for the full upstroke before the player starts fanning.
 const surface=a.id==='rabbitfish'?.31:.18
 const headroom=clamp((-c.y/L-surface)/.72,0,1)
 const pitchAim=(.83*rise*(helm.forward<-.018?-1:1)+.12*fan+.13*o.pitch)*headroom
 const pitch=approach(a.pitch,pitchAim,5.7,h)
 const f=helm.forward*cos(pitch)
 // A small separation response keeps neighbours from sticking together.
 // Limit school influence so even a lone herring can leave the shoal.
 const pull=.095*p.cruise
 const dx=f*cos(yaw)+flow.x*p.current+clamp(.06*school.x,-pull,pull)
 const dz=-f*sin(yaw)+flow.z*p.current+clamp(.06*school.z,-pull,pull)
 const dy=helm.lift+flow.y*p.current
 const x=clamp(c.x+h*dx,-49,49),z=clamp(c.z+h*dz,-49,49)
 const top=-max(.24,L*(surface+.44*abs(sin(pitch))))
 const floor=clearance(bed,x,z,yaw,pitch,L)
 const step=h*max(.22,.92*p.burst)
 v.copy(c)
 if(floor>c.y+step||floor>top){
  // The nose or the rotating tail met rock. Ease upward instead of popping
  // through the ledge, retaining the last safe heading and contact plane.
  c.y=min(-max(.24,L*(surface+.44*abs(sin(a.pitch)))),c.y+step)
  helm.forward*=exp(-5*h)
  helm.lift=max(0,helm.lift)
 }else{
  c.set(x,clamp(c.y+h*dy,floor,max(c.y-step,top)),z)
  a.heading=yaw;a.pitch=pitch
 }
 v.subVectors(c,v).divideScalar(h)
 a.speed=v.length()
 a.dodge=0
 const stroke=clamp(effort+.45*abs(helm.lift)/p.burst+.25*abs(steer)+.23*power,0,1)
 const beat=(.52+1.65*stroke)*(.68+.32*o.beat)
 pose[0]+=h*2*PI*p.beat*beat
 pose[1]=approach(pose[1],p.amplitude*(.34+.24*o.bend+.79*stroke+.39*coil),8,h)
 pose[2]=approach(pose[2],p.wavelength*(1-.29*coil),6,h)
 pose[3]=approach(pose[3],min(2,.55*o.fin+.41+.28*stroke+fan+.34*flash),9,h)
 rotation.setFromEuler(angles.set(a.bank,a.heading,a.pitch,'YZX'))
 a.mat.compose(c,rotation,scale.setScalar(a.scale))
 a.activity=u.act?(hover?'Fanning':eel?'Coiling':shark?'Banking':shoal?'Flashing':'Darting'):
  rise>0?'Ascending':rise<0?'Descending':drive<0?'Backing':drive?u.fast?'Bursting':'Swimming':
  turn?'Turning':speed>.09?'Gliding':hover?'Hovering':'Drifting'
}
