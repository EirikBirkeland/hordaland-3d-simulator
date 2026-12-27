// Animals without an autonomous controller, and anchored flora.
// Speeds are illustrative. The smallest grazers are deliberately sped up.
import * as T from '../../../vendor/three/three.module.js'
import {current} from '../current.js'

const {sin,cos,atan2,hypot,min,max,abs,exp,PI}=Math
const {clamp,smoothstep}=T.MathUtils
const ease=(v,x,k,h)=>v+(x-v)*(1-exp(-h*k))
const up=new T.Vector3(0,1,0),side=new T.Vector3(0,0,1)
const heading=new T.Quaternion(),bank=new T.Quaternion(),rot=new T.Quaternion()
const normal=new T.Vector3(),scale=new T.Vector3(),flow=new T.Vector3()
const pilots=new WeakMap()

// Morph, control name, action, speed (body lengths/second), vertical stroke.
// Zero forward speed denotes an attached specimen. Keep its original matrix
// separately, so a holdfast never creeps when the player leans into the flow.
function kind(a){
 const {id,kind}=a
 if(kind==='kelp'||kind==='wrack')return [15,'Bow with current','Bending',0]
 if(id==='curled-octopus')return [1,'Jet back','Jetting',.55,.76]
 if(id==='scallop'||id==='queen-scallop')return [2,'Clap valves','Clapping',.82,.95]
 if(id==='feather-star')return [4,'Sweep arms','Swimming',.42,.65]
 if(id==='brittle-star')return [3,'Row arms','Rowing',.39]
 if(kind==='stars'||id==='starfish'||id==='sunstar')return [3,'Lift arms','Reaching',.14]
 if(id==='heart-urchin')return [21,'Dig in','Burrowing',.091]
 if(id.endsWith('-urchin'))return [5,'Fan spines','Fanning',.21]
 if(id==='sea-cucumber')return [6,'Contract','Contracting',.15]
 if(id==='limpet')return [8,'Clamp down','Clamped',.17]
 if(kind==='shells')return [7,'Withdraw','Withdrawing',.22]
 if(id==='sea-lemon')return [9,'Tuck gills','Withdrawing',.24]
 if(id==='violet-slug')return [9,'Fold cerata','Withdrawing',.18]
 if(id==='sea-hare')return [20,'Fold flaps','Folding',.17]
 if(id==='plumose'||id==='beadlet'||id==='dahlia-anemone'||id==='dahlia-deep')return [10,'Retract crown','Retracting',0]
 if(id==='burrowing-anemone'||id==='fireworks-anemone')return [18,'Slip into tube','Withdrawing',0]
 if(id==='sea-pen')return [19,'Sink into mud','Contracting',0]
 if(id==='sea-fan')return [22,'Fold polyps','Withdrawing',0]
 if(id==='cup-coral')return [11,'Draw in polyps','Retracting',0]
 if(id==='flat-oyster')return [12,'Close valves','Closing',0]
 if(id.endsWith('-barnacle'))return [13,'Seal opening','Closing',0]
 if(id==='horse-mussel'||id==='mussel')return [14,'Close valves','Closing',0]
 if(id==='dead-mans-fingers')return [16,'Contract lobes','Contracting',0]
 return [17,'Retract polyps','Retracting',0]
}

function begin(a,ground){
 const [type,label,doing,speed,lift]=kind(a)
 const q=new T.Quaternion()
 a.mat.decompose(a.pos,q,scale)
 const s={
  type,label,doing,speed,lift,ground,L:a.size*a.scale,orientation:q,
  yaw:atan2(-a.mat.elements[2],a.mat.elements[0]),v:0,vy:0,lean:0,turn:0,
  phase:0,act:0,effort:0,oldPose:a.pose,oldActivity:a.activity,
  origin:a.mat.clone(),vc:a.vel
 }
 pilots.set(a,s)
 a.pose=[0,0,-type,0]
 a.vel=new T.Vector3()
 return s
}

// Use a plane fitted at a scale comparable with the animal. This keeps
// grazers attached to rock shoulders where the chart grid is much coarser.
function slope(s,x,z,height){
 const r=max(.005,s.L*.33),bed=s.ground.bed
 normal.set(bed(x-r,z)-bed(x+r,z),2*r,bed(x,z-r)-bed(x,z+r))
 normal.y=max(normal.y,hypot(normal.x,normal.z)*.45)
 normal.normalize().lerp(up,smoothstep(height,.006,s.L*.36+.02)).normalize()
 return rot.setFromUnitVectors(up,normal).multiply(heading.setFromAxisAngle(up,s.yaw))
}

function anchored(a,p,s,h){
 const soft=s.type===10||s.type===15||s.type===16||s.type===18||s.type===19
 const amplitude=s.type===15?.29:soft?.1:.013
 s.lean=ease(s.lean,(p.drive||0)*amplitude+(s.type===15?.38*s.act:0),3.7,h)
 s.turn=ease(s.turn,(p.rise||0)*amplitude*.6,3.7,h)
 // Aim a tilt relative to the original foothold, without spinning the base.
 heading.setFromAxisAngle(up,s.yaw)
 rot.copy(s.orientation).premultiply(
  bank.setFromAxisAngle(side,-s.lean).premultiply(heading).multiply(heading.invert())
 )
 rot.multiply(bank.setFromAxisAngle(side,s.turn))
 a.mat.compose(a.pos,rot,scale.setScalar(a.scale))
 a.activity=p.act?s.doing:s.type===15?'Swaying':soft?'Extended':'Attached'
}

function mobile(a,p,s,t,h){
 const {L,type,ground}=s,bed=ground.bed,c=a.pos
 const drive=p.drive||0,rise=p.rise||0
 const altitude=max(0,c.y-bed(c.x,c.z))
 const airborne=s.lift?smoothstep(altitude,.005,.25*L+.03):0
 const stroke=max(0,sin(s.phase))**2
 const retreat=type===1?s.act*stroke:0
 const brace=type===7||type===8||type===6||type===21
 const speed=(drive*s.speed*(p.fast?2:1)*(brace?1-s.act:1)*
   (type===2?.31+1.75*stroke:1)+(type===3&&a.id==='brittle-star'?s.act*.43:0)
   +(type===2||type===4?1.55*s.act*stroke:0)-retreat*3.8)*L
 s.v=ease(s.v,speed,7,h)
 const heave=s.lift?rise*s.lift*L*(p.fast?2:1)+s.act*stroke*1.6*L-.21*L:0
 s.vy=ease(s.vy,heave,5,h)
 current(c.x,c.y,c.z,t,flow)
 const edge=49.95-.54*L
 const x=clamp(c.x+h*(cos(s.yaw)*s.v+airborne*flow.x),-edge,edge)
 const z=clamp(c.z+h*(-sin(s.yaw)*s.v+airborne*flow.z),-edge,edge)
 const floor=bed(x,z)
 const clearance=min(.003,L*.015)
 // A sheer lip stops a crawler. A swimmer can clear it on the next stroke.
 const blocked=floor-c.y>max(.022,.24*L)
 const nx=blocked?c.x:x,nz=blocked?c.z:z
 const support=(blocked?bed(c.x,c.z):floor)+clearance
 const target=max(support,min(-.63*L-.05,c.y+h*s.vy))
 // Some scene anchors predate the rock collision map and are inside its
 // conservative envelope. Ease those onto its surface without teleporting.
 const rate=max(.12,2.5*L)*h
 const ny=clamp(s.lift?target:support,c.y-rate,c.y+rate)
 if(ny<=support||ny>=-.63*L-.05)s.vy=0
 a.vel.set(nx-c.x,ny-c.y,nz-c.z).multiplyScalar(1/h)
 c.set(nx,ny,nz)
 s.orientation.slerp(slope(s,nx,nz,max(0,ny-support)),1-exp(-h*14))
 rot.copy(s.orientation)
 if(s.lift)rot.multiply(bank.setFromAxisAngle(side,airborne*(.12*rise-.19*retreat)))
 a.mat.compose(c,rot,scale.setScalar(a.scale))
 a.activity=p.act?s.doing:blocked&&drive?'At a ledge':airborne>.1?'Gliding':
  abs(s.v)>.02*L?(type===2?'Swimming':type===3||type===5?'Walking':'Crawling'):'Resting'
}

export function pilotInvertebrate(a,t,h,site,ground){
 if(!a.pilot||a.awake)return
 const p=a.pilot,s=pilots.get(a)??begin(a,ground)
 if(s.settle){
  // Re-entering a settling animal continues at the current orientation.
  if(s.speed)a.mat.decompose(a.pos,s.orientation,scale)
  s.act=a.pose[3];s.effort=a.pose[1]
  s.v=s.vy=0
  delete a.move;delete s.settle
 }
 p.label=s.label
 p.fixed=!s.speed
 p.heading=s.yaw
 if(!(h>0))return
 const rate=s.type===1?2.6:s.speed?1.82:1.55
 s.yaw-=(p.turn||0)*rate*h
 p.heading=s.yaw
 s.act=ease(s.act,p.act?1:0,s.speed?10:5,h)
 s.effort=ease(s.effort,min(1,abs(p.drive||0)+abs(p.turn||0)*.45+abs(p.rise||0)*.73),7,h)
 const pulse=s.type===2?10:s.type===1?7:4.3
 s.phase=(s.phase+h*(.91+(pulse-.91)*max(s.act,s.effort)))%(2*PI)
 if(s.speed)mobile(a,p,s,t,h)
 else anchored(a,p,s,h)
 a.pose[0]=s.phase
 a.pose[1]=s.effort
 a.pose[3]=s.act
}

export function releaseInvertebrate(a,t){
 const s=pilots.get(a)
 if(!s||s.settle)return
 // Keep the new footprint. A released swimmer settles under its own weight,
 // then returns to the static render path. Absolute time keeps pause exact.
 const start=a.pos.y,q=new T.Quaternion()
 a.mat.decompose(a.pos,q,scale)
 const bottom=s.speed?s.ground.bed(a.pos.x,a.pos.z)+min(.003,s.L*.015):start
 const duration=max(.56,abs(start-bottom)/max(.15,.91*s.L))
 const end=s.speed?slope(s,a.pos.x,a.pos.z,0).clone():s.orientation
 a.vel.set(0,0,0)
 s.settle=true
 a.move=now=>{
  const u=smoothstep(now-t,0,duration),relax=1-smoothstep(now-t,0,.56)
  a.pos.y=start+u*(bottom-start)
  rot.slerpQuaternions(q,end,u)
  a.mat.compose(a.pos,rot,scale.setScalar(a.scale))
  a.pose[1]=relax*s.effort
  a.pose[3]=relax*s.act
  if(u===1){
   if(!s.speed)a.mat.copy(s.origin)
   a.pose=s.oldPose;a.vel=s.vc;a.activity=s.oldActivity
   delete a.move;pilots.delete(a)
  }
 }
}

// Negative pose.z belongs only to manually controlled benthos. Geometry is
// shared with autonomous neighbours, so an instance never changes their shape.
// Dimensions are fractions of each animal's measured display size.
export const pilotBenthicGLSL=`
vec3 pilotBenthic(vec3 p,float size,vec4 pose){
 vec3 q=p/size;
 float kind=-pose.z,phase=pose.x,walk=pose.y,act=pose.w;
 float r=length(q.xz),angle=atan(q.z,q.x+.000001);
 float wave=sin(phase-9.*r+2.*angle);
 float motion=max(act,walk);
 if(kind==1.){
  // Curl individual arm tips, drawing the web together on a jet.
  float arm=smoothstep(.095,.45,r);
  float reach=sin(phase-8.*r+3.*angle);
  float stroke=max(0.,sin(phase));
  float fold=act*(.41+.59*stroke);
  q.xz+=vec2(-q.z,q.x)*(.16*reach*arm*motion);
  q.xz*=1.-.29*arm*fold;
  q.x+=arm*(.026*walk*reach+.124*fold);
  q.y+=arm*arm*(.05*walk*max(0.,wave)+.14*fold);
  q.y*=1.-.12*stroke*act*(1.-arm);
 }else if(kind==2.||kind==12.){
  // The hinge sits toward -X. The cupped lower valve remains on the bed.
  float upper=smoothstep(.165,.223,q.y);
  float jaw=kind==2.?.5: .369;
  float gape=kind==2.?.129*motion*(.5-.5*sin(phase)):.042*(1.-act);
  float lift=upper*max(0.,q.x+jaw)*gape;
  q.y+=lift;
  q.x-=.5*gape*lift;
 }else if(kind==3.||kind==4.){
  float edge=smoothstep(.06,.46,r);
  float flutter=.5+.5*sin(phase-6.*r+3.*angle);
  if(kind==4.){
   q.xz*=1.-edge*motion*(.08+.24*flutter);
   q.y+=edge*motion*(.235*flutter-.02);
  }else{
   q.xz+=vec2(-q.z,q.x)*edge*wave*(.085*walk+.21*act);
   q.y+=edge*edge*flutter*(.032*walk+.138*act);
  }
 }else if(kind==5.){
  // Preserve the test and pivot the outer spine envelope.
  float rim=smoothstep(.315,.51,length(q-vec3(0.,.34,0.)));
  q.xz+=vec2(-q.z,q.x)*(.18*act+.05*walk)*wave*rim;
 }else if(kind==6.){
  float band=sin(phase+9.*q.x)*walk;
  q.yz*=1.+.21*act+.054*band;
  q.x*=1.-.23*act-.032*band;
 }else if(kind==7.||kind==8.||kind==9.){
  // Foot undulation below the hard shell. The slug's exposed gills
  // and rhinophores can withdraw independently of its sole.
  if(kind==7.){
   float head=smoothstep(.215,.51,q.x)*(1.-smoothstep(.27,.42,q.y));
   q.x-=head*.14*act;
   q.y*=1.-head*.31*act;
  }else if(kind==8.)q.y-=min(.04,q.y)*act;
  else{
   q.y-=max(0.,q.y-.145)*.84*act;
   q.z+=.026*walk*sin(phase+6.*q.x);
  }
  q.x+=.018*sin(phase+11.*q.x)*walk*(1.-smoothstep(.02,.12,q.y));
 }else if(kind==10.||kind==11.){
  float crown=smoothstep(.12,.44,q.y);
  float closeUp=kind==10.?.67:.35;
  q.xz*=1.-closeUp*act*crown;
  q.y*=1.-closeUp*act*smoothstep(.015,.34,q.y);
  q.x+=.027*wave*walk*crown;
 }else if(kind==13.){
  float gate=(1.-smoothstep(.14,.29,r))*smoothstep(.09,.29,q.y);
  q.z*=1.-.74*act*gate;
 }else if(kind==14.){
  q.z*=1.-.082*act*smoothstep(.02,.38,q.y);
 }else if(kind==16.){
  q.y*=1.-.23*act*smoothstep(.04,.56,q.y);
  q.xz*=1.-.058*act;
 }else if(kind==17.){
  // Keep the stony skeleton rigid, drawing in the outermost calyces.
  q.xz*=1.-.021*act*smoothstep(.25,.53,r);
  q.y-=.015*act*smoothstep(.66,.85,q.y);
 }else if(kind==18.){
  // The labial and marginal tentacles trail the descending disc.
  float loose=smoothstep(.06,.47,r);
  float drawn=smoothstep(.0,.78,act);
  q.xz+=vec2(.034*wave,.041*cos(phase*.83-8.*r))*loose*walk;
  q.xz*=1.-.93*drawn*loose;
  q.y+=.09*loose*drawn*(1.-act);
  q.y*=1.-.91*act;
 }else if(kind==19.){
  float vane=smoothstep(.04,.85,q.y);
  q.xz*=1.-.53*act*vane;
  q.x+=.068*wave*walk*vane;
  q.y*=1.-.83*act;
 }else if(kind==20.){
  // Muscular parapodia close over the back. The foot keeps crawling.
  float flap=smoothstep(.08,.29,q.y)*(1.-smoothstep(.18,.34,abs(q.x)));
  q.z*=1.-.42*act*flap;
  q.y+=.04*flap*act;
  q.x+=.018*sin(phase+11.*q.x)*walk*(1.-smoothstep(.02,.12,q.y));
 }else if(kind==21.){
  q.y-=.24*act;
  q.x+=.008*walk*wave*(1.-smoothstep(.05,.21,q.y));
 }else if(kind==22.){
  float branch=smoothstep(.05,.9,q.y);
  q.z+=.041*branch*wave*walk;
  q.xz*=1.-.033*branch*act;
  q.y*=1.-.025*act*branch;
 }
 return q*size;
}
`
