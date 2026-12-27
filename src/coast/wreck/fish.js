import * as T from '../../../vendor/three/three.module.js'

const {atan2,cos,exp,hypot,max,min,PI,sin}=Math
const {clamp,smoothstep}=T.MathUtils
const rest={speed:1,yaw:0,pitch:0,roll:0,lift:0,beat:1,bend:1,fin:1}

// The open-channel planner intentionally avoids this whole patch. Fit short
// routes in ship coordinates instead and use the coast's normal fish batches.
export function wreckFish(matrix,floor){
 return ({ctx,add,swim,rand})=>{
  const fish=[],direction=new T.Vector3(),probe=new T.Vector3(),motion={}
  const world=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(matrix)
  const bed=(x,h,z)=>[x,floor(x,z)+h,z]
  function resident(id,scale,[x,y,z],bearing,long,short,angle){
   const home=world(x,y,z),a=add(id,home.x,home.y,home.z,scale)
   const eel=id==='conger',phase=2*PI*rand()
   // Eels face along their cover. Follow the slope to keep both the
   // extended head and the withdrawn tail above the silt.
   function axis(u,v){
    const dx=u*cos(bearing)-v*sin(bearing),dz=u*sin(bearing)+v*cos(bearing)
    const dy=eel?floor(x+dx,z+dz)-floor(x,z):0
    return world(x+dx,y+dy,z+dz).sub(home)
   }
   a.shade=.14*(rand()-.5)
   a.tint=.05*(rand()-.5)
   a.fear=a.speed=0
   fish.push({a,home,eel,u:axis(long,0),v:axis(0,short),long,short,angle,
    phase,seed:rand(),alt:a.profile.bottom,hunt:0,reach:0,beat:phase,
    wait:0,interest:0,check:0,clear:false})
  }
  function den(scale,x,z,bearing){
   resident('conger',scale,bed(x,.39,z),bearing,1,0,0)
  }

  // Port bow, forward hatch and the gap between the two fallen spars.
  resident('ling',1.12,[2.69,3.14,3.19],.34,1.37,.76,-1.43)
  resident('tusk',1.07,[4.88,1.54,3.23],.31,.77,.42,1.08)
  resident('tusk',.83,[4.57,4.17,.18],.1,.62,.41,-2.24)
  den(.96,7.25,5.73,-.04)

  // The broken starboard windows, the top of the bridge and the hull
  // below the open gangway. Leave the line of sight to the helm open.
  resident('ling',.92,[13.19,5.57,-1.45],-.32,1.02,.72,4.05)
  resident('tusk',.87,[16.36,6.24,-1.26],.06,.64,.37,1.65)
  den(.84,14.52,3.79,2.92)

  // A conger lies alongside the fallen funnel. A smaller fish works the
  // lip while a ling passes over the crushed upper surface.
  resident('ling',1.03,bed(22.67,1.92,-6.7),-.14,1.54,.82,1.34)
  resident('tusk',1.12,bed(26.02,.54,-6.52),1.36,.65,.42,.83)
  den(1.07,24.07,-8.65,-.12)

  // Aft engine casing, stern counter and the lee of the rudder.
  resident('tusk',.95,[26.87,4.33,2.05],.02,.61,.35,2.22)
  resident('ling',.98,[33.3,1.76,-3.98],-.3,1.29,.66,-.74)
  den(.92,36.73,.85,.22)

  function advance(b,t,dt,visitor,hull,rush){
   const {a,eel,home,u,v}=b,p=a.profile
   const distance=visitor?a.pos.distanceTo(visitor):Infinity
   const gap=distance-hull
   // Only check sight lines near a visitor. A diver on the other side
   // of a bulkhead should have no effect on a resting fish.
   b.check-=dt
   if(gap>2*p.alert)b.check=0
   else if(b.check<=0){
    b.check=.2
    b.clear=true
    const n=Math.ceil(distance/.16)
    for(let i=1;i<n;i++){
     probe.lerpVectors(a.pos,visitor,i/n)
     if(ctx.wreck.contains(probe.x,probe.y,probe.z,.04)){b.clear=false;break}
    }
   }
   const watch=b.clear?1-smoothstep(gap,p.alert,2*p.alert):0
   if(watch&&gap<p.alert*(.66+.53*rush))b.wait=eel?3.8:1.1
   else b.wait=max(0,b.wait-dt)
   a.fear+=((b.wait?1:0)-a.fear)*(1-exp(-dt*(b.wait?7:1.6)))
   b.interest+=(watch*(1-rush)*(1-a.fear)-b.interest)*(1-exp(-dt*1.7))
   b.t=t
   b.fear=a.fear
   p.act(b,Object.assign(motion,rest))
   let stroke=motion.bend,beat=motion.beat
   if(eel){
    const peek=(.5+.5*cos(b.phase+.31*t))**3
    const target=a.length*(b.wait?-.28:.09*peek+.15*b.interest)
    const step=clamp((target-b.reach)*(1-exp(-dt*(b.wait?5:1.3))),-p.burst*dt,p.cruise*dt)
    b.reach+=step
    a.speed=dt?Math.abs(step)/dt:0
    a.pos.copy(home).addScaledVector(u,b.reach)
    direction.copy(u)
    const effort=min(1,a.speed/p.cruise)
    stroke*=.17+.78*effort
    beat*=.24+(step<0?-1.62:1.03)*effort
    a.sheltering=!!b.wait
    a.activity=b.wait?'Sheltering':b.interest>.3?'Peering out':'Watching from shelter'
   }else{
    // Convert cruise speed to angular travel. The local radius of
    // curvature limits speed through the tight turns at either end.
    const tangent=hypot(b.long*sin(b.angle),b.short*cos(b.angle))
    const radius=tangent**3/(b.long*b.short)
    const pace=p.cruise*motion.speed*(1-.36*b.interest)+.65*p.burst*a.fear
    a.speed=min(pace,p.turn*(1+a.fear)*radius)
    b.angle=(b.angle+dt*a.speed/tangent)%(2*PI)
    const c=cos(b.angle),s=sin(b.angle)
    a.pos.copy(home).addScaledVector(u,c).addScaledVector(v,s)
    a.pos.y+=.64*motion.lift
    direction.copy(v).multiplyScalar(c).addScaledVector(u,-s)
    stroke*=1+.3*a.fear
    beat*=1+1.25*a.fear
    a.activity=b.wait?'Evading':b.interest>.3?'Watching the approach':
     a.speed<.46*p.cruise?'Hovering':'Patrolling'
   }
   const yaw=atan2(direction.z,direction.x)
   const pitch=atan2(direction.y,hypot(direction.x,direction.z))
   const side=watch?((visitor.z-a.pos.z)*cos(yaw)-(visitor.x-a.pos.x)*sin(yaw))/max(.1,distance):0
   const glance=.22*motion.yaw+.19*b.interest*side
   b.beat=(b.beat+2*PI*dt*p.beat*beat)%(10*PI)
   swim(a,a.pos.x,a.pos.y,a.pos.z,yaw+glance,pitch+.58*motion.pitch+.06*b.interest,
    motion.roll,b.beat,stroke)
   a.pose[3]=motion.fin
  }

  for(const b of fish)advance(b,0,0,null,0,0)
  return ({camera,clock,dt,paused,diving,air,sub,focus,diverSpeed=0,fullRange=camera.userData?.fullRange})=>{
   if(paused||!(dt>0))return
   const visitor=sub?.pos??(diving&&!air?camera.position:null)
   const rush=sub?1:smoothstep(diverSpeed,.25,1.15)
   for(const b of fish){
    const {a}=b
    if(a.absent||a.dead||a.alive===false)continue
    if(!fullRange&&focus!==a&&camera.position.distanceToSquared(a.pos)>54**2)continue
    advance(b,clock,dt,visitor,sub?.radius??0,rush)
   }
  }
 }
}
