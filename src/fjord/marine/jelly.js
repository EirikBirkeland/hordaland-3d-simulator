import * as T from '../../../vendor/three/three.module.js'
import {current} from '../current.js'

const {abs,atan2,cos,exp,max,min,PI,sign,sin,sqrt}=Math
const {clamp,smoothstep}=T.MathUtils
// Art direction in cycles per second, travel and vertical extent in bell
// diameters. Periphylla carries its tentacles forward over the crown.
// https://pmc.ncbi.nlm.nih.gov/articles/PMC6182610/
const species={
 'moon-jelly':  {rate:.43,travel:.24,below:.70,above:.38},
 'lions-mane':  {rate:.29,travel:.22,below:4.29,above:.41,spread:.78},
 'blue-jelly':  {rate:.48,travel:.25,below:4.12,above:.42,spread:.65},
 'helmet-jelly':{rate:.21,travel:.49,below:.81,above:1.41}
}

// The deep helmet closes its skirt faster within its longer cycle.
// Share timing with the mesh and integrate the thrust across each step,
// including steps spanning the resting interval and the next pulse.
const broad={close:.30,open:.76},helmetBell={close:.24,open:.67}
// A small second push follows as the vortex under the refilled bell dissipates.
// https://pmc.ncbi.nlm.nih.gov/articles/PMC3816424/
function cumulativeImpulse(phase,bell){
 return .81*smoothstep(phase,.025,bell.close+.025)+.19*smoothstep(phase,bell.open-.06,.97)
}

export function helmetLift(phase,diameter){
 return species['helmet-jelly'].travel*diameter*(cumulativeImpulse(phase,helmetBell)-phase)
}

export function jellies(site,ground,animals,rand){
 const up=new T.Vector3(0,1,0),axis=new T.Vector3(),scale=new T.Vector3()
 const tilt=new T.Quaternion(),spin=new T.Quaternion()
 const flow=new T.Vector3(),tip=new T.Vector3(),medusae=[]
 const {caverns}=ground,previous=new T.Vector3()
 // A vault has both a roof and a floor. Use only the floor for deciding
 // how high to carry the tentacles. Test the bell against the roof itself.
 const seabed=ground.swimBed??(caverns?(x,z)=>max(site.floor(x,z),caverns.bed(x,z)):ground.bed)
 for(const a of animals){
  const p=species[a.id]
  if(!p)continue
  const diameter=a.size*a.scale,helmet=a.id==='helmet-jelly'
  const phase=rand(),seed=rand()*2*PI
  a.awake=true
  a.vel=current(a.pos.x,a.pos.y,a.pos.z,0,new T.Vector3())
  a.pose=[phase,0,helmet?-2:-1,0]
  medusae.push({
   a,p,seed,diameter,home:a.pos.y,below:.08+p.below*diameter,
   bell:helmet?helmetBell:broad,trail:new T.Vector3(0,helmet?1:-1,0),
   reach:(helmet?p.above:-p.below)*a.size,spread:(p.spread||0)*diameter,
   top:-.18-p.above*diameter,edge:49-max(diameter,p.below*diameter*.6),
   rate:p.rate*(.9+.2*rand())/sqrt(a.scale),drag:1.15/sqrt(diameter),
   yaw:atan2(-a.mat.elements[2],a.mat.elements[0]),x:0,z:0,vx:0,vz:0
  })
 }

 function update(t,h){
  for(const s of medusae){
   const {a,p,diameter,seed,below,top,edge,bell,trail}=s
   if(a.absent||a.dead||a.alive===false)continue
   const {pos:c,vel:v,pose}=a
   current(c.x,c.y,c.z,t,flow)
   const dx=sign(c.x)*smoothstep(abs(c.x),edge-3,edge)
   const dz=sign(c.z)*smoothstep(abs(c.z),edge-3,edge)
   // Check ahead of the skirt as well as directly below the animal.
   const ahead=seabed(c.x+4*v.x,c.z+4*v.z)+below
   const bottom=seabed(c.x,c.z)+below
   const level=max(ahead,bottom)+.33
   const target=min(top-.22,max(level,s.home+.52*sin(seed+.059*t)))
   const effort=clamp((target-c.y)*1.8,-.8,.9)
   let rate=s.rate*(1+.58*effort+.08*sin(.33*t+seed))
   const u=a.pilot,drive=u?.drive||0,rise=u?.rise||0
   const swimming=max(abs(drive),max(0,rise))
   if(u){
    u.label='Pulse'
    s.yaw-=h*(u.turn||0)*1.77
    // Increase pulse frequency without restarting halfway through a stroke.
    // Small bells can refill more quickly. Holding C lets the animal sink.
    const power=max(swimming*(u.fast?1:.64),u.act?1:0)
    rate=s.rate*(1+power)+(u.act?.62:.32*power)
    if(rise<0&&!drive&&!u.act)rate*=.33
    s.home=c.y
   }
   const step=h*rate,end=pose[0]+step,phase=end%1
   const jet=step>0?(Math.floor(end)+cumulativeImpulse(phase,bell)-cumulativeImpulse(pose[0],bell))/step:0
   const travel=p.travel*diameter
   const mean=u?rate*diameter*(p.travel+.42*swimming+(u.act?.49:0)):0
   const thrust=u?mean*jet:travel*rate*jet*(1+.38*effort)
   pose[0]=phase
   a.activity=phase<bell.close+.03?'Pulsing':phase<bell.open?'Refilling the bell':'Drifting with the current'

   // A damped spring tilts the bell axis into the slip relative to the
   // water. Both the visual pose and thrust use this same axis.
   const lean=drive*(rise>0?.91:2.05)
   const tx=(u?lean*cos(s.yaw):.14*sin(.38*t+seed)+1.8*(flow.x-v.x))-.29*dx
   const tz=(u?-lean*sin(s.yaw):.13*cos(.29*t+seed)+1.8*(flow.z-v.z))-.29*dz
   const spring=u?16:4,damper=u?7.2:3.2
   s.vx+=h*(spring*(tx-s.x)-damper*s.vx)
   s.vz+=h*(spring*(tz-s.z)-damper*s.vz)
   s.x+=s.vx*h
   s.z+=s.vz*h
   axis.set(s.x,1,s.z).normalize()
   // Linear drag on water-relative velocity, with a slow passive sink.
   const blend=1-exp(-s.drag*h)
   v.x+=blend*(flow.x+axis.x*thrust-.19*dx-v.x)
   v.z+=blend*(flow.z+axis.z*thrust-.19*dz-v.z)
   // Let the pulses carry the bell. Neutral buoyancy here is the average
   // impulse over a beat, so even a straight traverse rises and falls.
   const sink=u?axis.y*mean*(1-max(0,rise,u.act?.48:0))+
    max(0,-rise)*diameter*(u.fast?.68:.38):travel*s.rate*.98
   v.y+=blend*(flow.y+axis.y*thrust-sink-v.y)
   const oldY=c.y
   if(caverns)previous.copy(c)
   c.addScaledVector(v,h)
   c.x=clamp(c.x,-edge,edge)
   c.z=clamp(c.z,-edge,edge)
   if(!u)s.yaw+=h*(.024*sin(seed+.18*t)+.31*(flow.z-flow.x))
   a.heading=s.yaw
   if(u)u.heading=a.heading
   tilt.setFromUnitVectors(up,axis).multiply(spin.setFromAxisAngle(up,s.yaw))
   a.mat.compose(c,tilt,scale.setScalar(a.scale))
   const e=a.mat.elements
   // The ends keep their world direction as the bell turns. Reproject
   // into the new local frame before sampling the current and seabed.
   trail.applyQuaternion(spin.copy(tilt).conjugate())
   const sx=clamp(trail.x,-.31,.31),sz=clamp(trail.z,-.31,.31)
   const x=c.x+s.reach*e[4]+abs(s.reach)*(e[0]*sx+e[8]*sz)
   const z=c.z+s.reach*e[6]+abs(s.reach)*(e[2]*sx+e[10]*sz)
   const floor=seabed(c.x,c.z)
   let bed=floor+below
   // Long Cyanea tentacles can reach a rock well off the bell axis.
   const r=s.spread
   if(r)bed=max(bed,below+max(seabed(x,z),seabed(x-r,z),
    seabed(x+r,z),seabed(x,z-r),seabed(x,z+r)))
   if(u||s.recovering){
    // A turn can sweep a long train across a rock several metres from
    // the bell. Let the flexible tips trail over the stone while the
    // animal lifts gradually. Keep full clearance for the bell itself.
    const lift=oldY+h*(.17+.92*diameter)
    s.recovering=lift<bed&&lift<top
    bed=max(floor+.08+.41*diameter,min(bed,lift))
   }
   if(c.y<bed){c.y=bed;v.y=max(0,v.y)}
   if(c.y>top){c.y=top;v.y=min(0,v.y)}
   if(caverns&&h>0){
    const x=c.x,y=c.y,z=c.z
    caverns.constrain(c,previous,.54*diameter,seabed)
    if(x!==c.x||y!==c.y||z!==c.z){
     const speed=v.length()
     v.subVectors(c,previous).multiplyScalar(1/h).clampLength(0,speed)
     if(u)s.home=c.y
    }
   }
   a.mat.setPosition(c)

   // Flow at the free ends projected into bell space. Filter its effect
   // over a longer interval for a long train of filaments.
   const y=c.y+s.reach*e[5]+abs(s.reach)*(e[1]*sx+e[9]*sz)
   current(x,y,z,t,tip).sub(v)
   const lag=1-exp(-h/(.28+.47*below))
   const k=3.8/a.scale
   pose[1]=sx+lag*(clamp(k*(e[0]*tip.x+e[1]*tip.y+e[2]*tip.z),-.31,.31)-sx)
   pose[3]=sz+lag*(clamp(k*(e[8]*tip.x+e[9]*tip.y+e[10]*tip.z),-.31,.31)-sz)
   trail.set(pose[1],sign(s.reach),pose[3]).applyQuaternion(tilt)
  }
 }
 update(0,0)
 return update
}

// Pose holds the stroke phase, two components of local shear and a pose
// code. Periphylla uses -2 for fishing and -3 for the trailing train.
export const jellyGLSL=`
#ifdef CROWN_ARMS
attribute vec4 splayed,trailing;
vec3 armNormal;
// Quadratic through raised, splayed and streaming positions. The tips
// change course after the roots, at slightly different times on each arm.
vec3 fishingArm(vec3 q,vec4 pose,float stroke){
 float t=splayed.w,az=trailing.w;
 float lag=.21*t+.048*sin(3.*az+.4);
 float u=smoothstep(.02+lag,.76+lag,clamp(-pose.z-2.,0.,1.));
 vec3 weight=vec3((1.-u)*(1.-2.*u),4.*u*(1.-u),u*(2.*u-1.));
 q=weight.x*q+weight.y*splayed.xyz+weight.z*trailing.xyz;
 float bend=dot(uv,weight.yz);
 vec3 axis=vec3(-sin(az),0.,cos(az));
 armNormal=normal*cos(bend)+cross(axis,normal)*sin(bend)+axis*dot(axis,normal)*(1.-cos(bend));
 float wave=6.2831853*pose.x-6.8*t+az+.51*sin(4.*az);
 float flex=smoothstep(0.,.62,t);
 vec2 drift=pose.yw*(1.+u*t)+vec2(sin(wave),cos(1.8*az-wave))*(.059+.071*t);
 q.xz*=1.-.167*stroke*(1.-smoothstep(.01,.29,t));
 q.xz+=flex*drift;
 q.y+=.073*flex*cos(wave+az)*(1.-u)-.084*stroke*(1.-flex);
 return q;
}
#endif
vec3 jellyMove(vec3 p,float size,vec4 pose){
 vec3 q=p*(2.0/size);
 float r=length(q.xz);
 bool helmet=pose.z < -1.5;
 float rim=smoothstep(.28,1.02,r);
 // The margin follows the crown, flares just past its resting radius
 // during refill, then settles before the next contraction.
 float phase=fract(pose.x-rim*(.042+.014*q.z));
 float closed=helmet?${helmetBell.close}:${broad.close};
 float filled=helmet?${helmetBell.open}:${broad.open};
 float stroke=smoothstep(0.,closed,phase)-smoothstep(closed,filled,phase);
 float flare=smoothstep(filled-.17,filled,phase)-smoothstep(filled,.96,phase);
 stroke-=.105*rim*flare;
 float angle=6.2831853*pose.x;
 if(helmet){
  #ifdef CROWN_ARMS
  q=fishingArm(q,pose,stroke);
  #else
  float skirt=1.-smoothstep(-.90,.22,q.y);
  q.xz*=1.-stroke*(.026+.16*skirt);
  q.y-=.09*stroke*skirt;
  #endif
 }else{
  float depth=max(0.,-q.y);
  float bell=1.-smoothstep(.4,1.45,depth);
  q.xz*=1.-stroke*bell*(.032+.18*rim);
  q.y+=stroke*bell*(.065-.21*rim);
  float flex=smoothstep(.36,1.65,depth);
  float loose=depth*flex;
  // The modelled long strands curve towards -X. Ease that bias out as
  // they pick up local shear, then carry the pulse wave down the train.
  q.x+=loose*(.074+.024*depth);
  // The pulse gathers each bundle inward in turn. The travelling
  // ripple attenuates along a filament while current deflection grows.
  float wave=angle-1.11*depth;
  float gather=sin(wave-.65+.37*q.z);
  vec2 ripple=vec2(sin(wave+.68*q.z),cos(wave+.7*q.x));
  vec2 bend=pose.yw+(.069/(1.+.15*depth))*ripple;
  q.xz*=1.-.073*flex*gather;
  q.xz+=loose*bend;
  q.y+=.5*loose*dot(bend,bend)-.042*flex*gather;
 }
 return q*(size*.5);
}
`
