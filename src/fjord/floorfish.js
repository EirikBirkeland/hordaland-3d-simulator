// Benthic fish share the local current, species parameters and instancing
// pipeline with the schools. Their rest points are fixed to the terrain.
import * as T from '../../vendor/three/three.module.js'
import {current} from './current.js'
import {wingsGLSL} from './bottom/wings.js'
import {lureGLSL} from './bottom/lure.js'
import {flatRippleGLSL} from './marine/flatripple.js'
import {updateBurial} from './marine/burial.js'
import {fitsMouth,preyPreference,underCover} from './ecology/diet.js'
import {mouthPoint} from './feeding.js'

export const floorGLSL=wingsGLSL+lureGLSL+flatRippleGLSL+`
// Keep the cover independent of the tail stroke. A fish can still
// throw sand with its fins while beginning the first escape stroke.
float flatCover(vec4 pose){
 return pose.z>2.?2.*fract(.5*pose.z):0.;
}
vec3 bottomMove(vec3 p,float mode,float size,vec4 pose){
 if(mode==9.){
  if(pose.z>2.)pose.z=.01*floor(.5*pose.z);
  return flatRipple(p,size,pose);
 }
 if(mode==10.)return anglerMove(p,size,pose);
 return skateMove(p,size,pose);
}
`

const {abs,atan,atan2,cos,exp,hypot,max,min,PI,sin}=Math
const {clamp,smoothstep,lerp}=T.MathUtils
const tau=2*PI
const ease=(h,rate)=>1-exp(-h*rate)
const angle=x=>atan2(sin(x),cos(x))
const strikeStroke=t=>t>0?smoothstep(.76-t,0,.14)*smoothstep(t,0,.62):0
const defaults={speed:1,yaw:0,pitch:0,roll:0,lift:0,beat:1,bend:1,fin:1}
const still={flat:'Concealed',angler:'Luring',ray:'Resting'}
// Flatfish wavelengths are authored to hundredths of a body length.
// Reserve the fractional part of a pair of integers for sediment cover,
// keeping the shared four-float pose buffer across all instance LODs.
const coverWave=(wave,cover)=>cover>0?2*Math.round(100*wave)+cover:wave

// Belly depth, shoulder width and shoulder position in local body lengths.
// Skates are modelled from the sole, flatfish and monkfish from the midline.
const proportions={
 plaice:[.033,.22,.07],dab:[.029,.21,.07],flounder:[.032,.20,.07],
 halibut:[.04,.16,.05],anglerfish:[.06,.26,.035],
 'thornback-ray':[.002,.335,.225],'arctic-skate':[.002,.394,.132]
}
function footprint(a){
 const [belly,width,shoulder]=proportions[a.id]??[.033,.22,.07]
 const points=[[.47,0],[-.46,0]]
 for(const sign of [-1,1]){
  points.push([shoulder,width*sign],[.34,width*.57*sign])
  if(a.profile.style!=='ray')points.push([-.18,width*.86*sign])
 }
 return {points,belly}
}

export function floorfish(site,ground,list,dust,rand,swimmers=[],bite){
 const {floor}=site,{bed}=ground
 const flow={},o={},euler=new T.Euler(),scale=new T.Vector3()
 const jaw=new T.Vector3(),pass=new T.Vector3(),intercept=new T.Vector3()
 const population=list.concat(swimmers)
 const agents=[]

 // Fit the tangent to a body-sized patch. Pitch follows local +X. A
 // positive roll lowers the +Z wing after the yaw and pitch rotations.
 function tangent(b,x,z){
  const d=b.a.length*.285,u=cos(b.a.heading),v=-sin(b.a.heading)
  const along=(floor(x+d*u,z+d*v)-floor(x-d*u,z-d*v))/(2*d)
  const across=(floor(x-d*v,z+d*u)-floor(x+d*v,z-d*u))/(2*d)
  b.pitch=atan(along)
  b.bank=-atan(across*cos(b.pitch))
 }

 // Score the whole landing area, including the wingtips and tail. Prefer
 // nearby sediment to perching on the convex tops of boulders.
 function roughness(b,x,z,yaw){
  const L=b.a.length,u=cos(yaw),v=-sin(yaw),y=floor(x,z)
  const d=.28*L,gx=(floor(x+d,z)-floor(x-d,z))/(2*d)
  const gz=(floor(x,z+d)-floor(x,z-d))/(2*d)
  let rough=bed(x,z)-y
  for(const [i,j] of b.points){
   const dx=L*(i*u-j*v),dz=L*(i*v+j*u)
   rough=max(rough,abs(bed(x+dx,z+dz)-y-gx*dx-gz*dz))
  }
  // Leave enough room to turn on the next departure.
  for(let i=0;i<8;i++){
   const px=x+.51*L*cos(i*PI/4),pz=z+.51*L*sin(i*PI/4)
   rough=max(rough,.75*(bed(px,pz)-floor(px,pz)))
  }
  return rough/L+max(0,hypot(gx,gz)-.57)
 }

 function patch(b,bearing,reach){
  const {a,limit}=b,L=a.length,c=a.pos
  let best=Infinity
  for(let i=0;i<(reach?36:78);i++){
   const yaw=i===0?bearing:bearing+i*2.399963
   const r=reach?reach*(1-.48*(i%5)/4):i*(.055+.032*L)
   const x=clamp(c.x+cos(yaw)*r,-limit,limit),z=clamp(c.z-sin(yaw)*r,-limit,limit)
   const distance=hypot(x-c.x,z-c.z)
   if(reach && distance<reach*.4)continue
   const rough=roughness(b,x,z,reach?yaw:a.heading)
   let score=rough*42
   if(reach){
    // Check intermediate heights as well as the endpoint. A short detour
    // around a boulder is cheaper than swimming up its near-vertical side.
    const y=floor(c.x,c.z)
    let previous=y
    const sx=.31*L*(z-c.z)/distance,sz=-.31*L*(x-c.x)/distance
    for(let j=1;j<6;j++){
     const px=lerp(c.x,x,j/6),pz=lerp(c.z,z,j/6),h=bed(px,pz)
     score+=4*max(0,bed(px+sx,pz+sz)-h,bed(px-sx,pz-sz)-h)
     score+=max(0,abs(h-previous)-distance*.11)*3
     previous=h
    }
    score+=1-cos(yaw-bearing)+.28*(1-cos(yaw-a.heading))+.55*(1-distance/reach)
    score+=max(0,hypot(x-a.home.x,z-a.home.z)-3-2*L)*.38
   }else score+=distance*.32
   for(const n of agents){
    if(n===b)continue
    const margin=.57*(n.a.length+L)
    score+=max(0,margin-hypot(x-n.x,z-n.z))*5
   }
   if(score<best){best=score;b.x=x;b.z=z}
   if(!reach&&score<.17)break
  }
 }

 function compose(a){
  a.mat.makeRotationFromEuler(euler.set(a.bank,a.heading,a.pitch,'YZX'))
  a.mat.scale(scale.setScalar(a.scale)).setPosition(a.pos)
 }

 for(const a of list){
  const p=a.profile,c=a.pos,m=a.mat.elements
  const b={a,...footprint(a),limit:49.8-.54*a.length,x:c.x,z:c.z,
   idle:1.1,elapsed:0,run:null,rest:0,stir:0,strike:0,snap:0,cooldown:0,
   cover:a.id==='plaice'?.006:.013+.007*a.seed,
   flushedAt:-Infinity,wary:false,revisit:0,
   alert:p.alert*(.93+.14*(a.guest ? .5 : rand())),predators:[],prey:[]}
  for(const n of population){
   if(n===a)continue
   if(p.predators.includes(n.id)||n.profile?.prey?.includes(a.id))b.predators.push(n)
   if(p.prey.includes(n.id))b.prey.push(n)
  }
  a.heading=atan2(-m[2],m[0])
  patch(b,a.heading,0)
  c.x=b.x;c.z=b.z
  tangent(b,c.x,c.z)
  a.pitch=b.pitch;a.bank=b.bank;a.speed=0
  a.buried=p.style==='flat'&&bed(c.x,c.z)-floor(c.x,c.z)<.012
  a.sandCover=a.buried?1:0
  a.ambushing=p.style==='angler'
  a.activity=p.style==='flat'&&!a.buried?'On rock':still[p.style]
  const offset=a.buried?.001:b.belly
  c.y=bed(c.x,c.z)+a.length*offset/(cos(a.pitch)*cos(a.bank))
  a.state.alt=c.y-floor(c.x,c.z)
  a.home.copy(c)
  a.pose[1]=a.buried?-b.cover:0;a.pose[3]=.12
  if(a.buried)a.pose[2]=coverWave(p.wavelength,1)
  compose(a)
  const restSeed=a.guest ? .5 : rand()
  b.rest=b.idle+(p.style==='ray'?1.2+restSeed*4:9+restSeed*28)
  agents.push(b)
 }

 function nearest(c,candidates,range,t,b){
  const hunter=b?.a,L=hunter?.length??0,style=hunter?.profile.style
  const angler=style==='angler',high=style==='flat'&&L>.7
  const height=angler?.44*L:high?.78*L:.21*L+.04
  let best=Infinity,result=null
  if(hunter)mouthPoint(hunter,jaw)
  for(const n of candidates){
   // Match the shoal's short grace period for an arriving fish.
   if(n.absent||n.dead||n.alive===false||n.awake===false||n.visibility===0||
      underCover(n)||(n.arrivedAt!=null&&t-n.arrivedAt<2))continue
   let d=c.distanceToSquared(n.pos)
   if(d>=range*range)continue
   if(hunter){
    if(abs(n.pos.y-c.y)>height||!fitsMouth(hunter,n))continue
    // Compare food at the jaws, so a shrimp near the tail can't mask
    // another passing the lure. Lead the prey only before launching.
    pass.copy(n.pos)
    if(!b.run&&!b.strike){
     const lead=angler?.14:clamp((Math.sqrt(d)-.43*L)/hunter.profile.burst,0,.4)
     if(n.vel)pass.addScaledVector(n.vel,lead)
     const dx=pass.x-c.x,dz=pass.z-c.z,r=hypot(dx,dz)
     if(r<.25*L||abs(pass.y-c.y)>height)continue
     if(angler?r>.72*L+.19*(n.length??n.size):
        dx*cos(hunter.heading)-dz*sin(hunter.heading)<.15*r)continue
    }
    d=jaw.distanceToSquared(pass)/preyPreference(hunter,n,t)
   }
   if(d<best){
    best=d;result=n
    if(hunter)intercept.copy(pass)
   }
  }
  return result
 }

 function puff(b,back,side,power){
  const a=b.a,c=a.pos,L=a.length
  const u=cos(a.heading),v=-sin(a.heading)
  const x=c.x+L*(back*u-side*v),z=c.z+L*(back*v+side*u)
  const y=floor(x,z)
  if(bed(x,z)-y<.012)dust?.emit(x,y+.003,z,power)
 }

 function depart(b,run,bearing,distance){
  const {a}=b
  patch(b,bearing,distance)
  b.distance=max(.01,hypot(b.x-a.pos.x,b.z-a.pos.z))
  b.run=run;b.elapsed=0;b.strike=0;b.idle=0
  a.buried=false
  if(run==='Escaping'&&a.state.dist<11&&a.state.alt<.17*a.length){
   b.stir=3
   puff(b,.09,0,min(.94,.28+a.length))
  }
 }

 // A short series of front-to-back pulses stirs the bed on takeoff.
 // During burial the posterior fin margins flick the suspended sand back.
 // Motion reference https://pubmed.ncbi.nlm.nih.gov/26763759/
 function sediment(b,h,dig){
  if(b.stir>0&&b.elapsed>=(4-b.stir)*.085){
   puff(b,-.13*(4-b.stir),b.stir===2?.12:-.12,.16+.16*b.stir)
   b.stir--
  }
  if(!dig)return
  const time=b.burialState.time
  if(time>=.22&&time-h<.22)puff(b,-.18,.14,.23)
  if(time>=.43&&time-h<.43)puff(b,-.24,-.14,.18)
  if(time>=.71&&time-h<.71)puff(b,-.28,.11,.10)
 }

 // Use the existing belly, fin and silt model under player control. Surge
 // is signed, while the species' muscle cycle only depends on its magnitude.
 function steer(b,h){
  const {a}=b,{pilot:k,profile:p,length:L,pos:c}=a
  const flat=p.style==='flat',ray=p.style==='ray'
  const drive=clamp(k.drive||0,-1,1),turn=clamp(k.turn||0,-1,1),rise=clamp(k.rise||0,-1,1)
  k.label=flat?'Bury':ray?'Wing beat':'Snap'
  if(!b.helm){
   b.helm={surge:a.speed,turn:0,heave:0,beat:0,flight:0,burrow:a.buried||!!b.burialState?.dig,
    lift:max(0,c.y-bed(c.x,c.z)-b.belly*L),delay:0}
   b.run=null;b.strike=0;b.elapsed=0
   b.revisit=0
   b.idle=a.buried?1.1:0
  }
  const m=b.helm
  b.elapsed+=h
  m.delay-=h
  if(flat&&k.act)m.burrow=true
  if(!flat&&k.act&&m.delay<=0){
   if(ray)m.beat=.94
   else{b.strike=.76;b.snap=.32}
   m.delay=ray?.94:1.14
  }
  if(flat&&!k.act&&(drive||turn||rise>0))m.burrow=false
  const pushing=m.burrow?0:drive
  const pulse=sin(PI*m.beat/.94)**2
  m.beat=max(0,m.beat-h)
  const pace=k.fast?p.burst:max(.34*p.burst,p.cruise)
  const speed=pushing*pace*(pushing<0?.46:1)
  const snap=strikeStroke(b.strike)
  const kick=ray?pulse*.56*p.burst:snap*.9*p.burst
  m.surge=lerp(m.surge,clamp(speed+kick,-pace,p.burst),ease(h,snap?23:m.burrow?9:5))
  const yaw=m.burrow?0:-turn*p.turn*(k.fast?1.2:1)
  m.turn=lerp(m.turn,yaw,ease(h,11))
  a.heading=angle(a.heading+h*m.turn)
  a.speed=abs(m.surge)
  // Space and C change the held clearance above the bottom. Submerge
  // the fin margins when braking into the sediment, never into a rock.
  const climb=m.burrow?-1:rise
  const rate=(k.fast?.8:.44)*p.burst
  m.heave=lerp(m.heave,rate*climb,ease(h,8))
  const room=max(0,-bed(c.x,c.z)-.47*L)
  m.lift=clamp(m.lift+h*m.heave,0,room)
  if((m.lift<=0&&m.heave<0)||(m.lift>=room&&m.heave>0))m.heave=0
  const effort=max(smoothstep(a.speed,0,.29*p.burst),.54*abs(m.turn)/p.turn,
   .68*abs(m.heave)/rate,pulse)
  m.flight=lerp(m.flight,m.burrow?0:effort,ease(h,6))
  const step=h*m.surge
  c.x=clamp(c.x+step*cos(a.heading)+h*m.flight*flow.x*p.current,-b.limit,b.limit)
  c.z=clamp(c.z-step*sin(a.heading)+h*m.flight*flow.z*p.current,-b.limit,b.limit)
  tangent(b,c.x,c.z)
  const grounded=c.y-bed(c.x,c.z)<(.091+b.belly)*L
  const soil=bed(c.x,c.z)-floor(c.x,c.z)<.012
  if(a.buried&&!m.burrow){
   b.elapsed=0;b.stir=3
   puff(b,.08,0,.4)
  }
  b.idle=m.burrow&&grounded&&soil?b.idle+h:0
  m.pulse=pulse
  m.boost=max(smoothstep(a.speed,.42*p.burst,p.burst),pulse,snap)
  m.label=snap?'Striking':m.beat?'Wing beat':m.burrow&&!soil?'On rock':
   m.burrow&&!grounded?'Settling':abs(m.heave)>.15*rate?(m.heave>0?'Rising':'Descending'):
   a.speed>.03?(m.surge<0?'Backing':m.boost>.5?'Darting':'Gliding'):
   abs(m.turn)>.08?'Turning':m.lift>.04*L?'Hovering':flat?'Resting':still[p.style]
  return m
 }

 function advance(b,t,h,diver,vehicleRadius){
  const {a}=b,p=a.profile,L=a.length,c=a.pos,s=a.state
  if(a.absent||a.dead||a.alive===false)return
  const flat=p.style==='flat',ray=p.style==='ray',angler=p.style==='angler'
  const oldX=c.x,oldY=c.y,oldZ=c.z
  const d=diver?max(0,c.distanceTo(diver)-vehicleRadius):Infinity
  const predator=nearest(c,b.predators,max(.7,.82*b.alert),t)
  // Learn from a close approach on the next encounter, without
  // doubling the current escape merely because the buffer grew.
  const caution=b.run==='Escaping'?0:1-smoothstep(t-b.flushedAt,5,40)
  const danger=d<b.alert*(1+.36*caution)?diver:predator?.pos
  const attacking=b.strike>0||b.run==='Hunting'||b.run==='Foraging'
  const ready=!danger&&!a.pilot&&!(a.fedUntil>t)&&(attacking||(!b.run&&b.cooldown<=0))
  const prey=ready&&b.prey.length?nearest(c,b.prey,angler?.9*L:1.85*L+.18,t,b):null
  a.fear+=((danger?1:0)-a.fear)*ease(h,danger?10:1.8)
  a.hunt+=((prey?1:0)-a.hunt)*ease(h,4)
  current(c.x,c.y,c.z,t,flow)
  s.t=t;s.speed=a.speed;s.alt=c.y-floor(c.x,c.z);s.depth=-c.y
  s.fear=a.fear;s.hunt=a.hunt;s.dist=d;s.flow=hypot(flow.x,flow.z)
  Object.assign(o,defaults)
  p.act?.(s,o)
  b.cooldown-=h
  if(!a.pilot&&b.helm){
   // Land where control ended instead of returning to an old route marker.
   b.helm=null;b.strike=0;b.stir=0
   b.x=c.x;b.z=c.z
   a.home.copy(c)
   if(a.speed>.04||s.alt>.27*L)depart(b,'Gliding',a.heading,.55*L+.64*a.speed)
   else a.speed=0
  }
  const helm=a.pilot?steer(b,h):null
  let aiming=false
  if(!helm&&danger&&(b.run!=='Escaping'||b.elapsed>1.7)){
   const bearing=atan2(danger.z-c.z,c.x-danger.x)
   b.wary=danger===diver&&d>=b.alert
   if(danger===diver)b.flushedAt=t
   if(a.meal)b.revisit=max(t+12,a.meal.until)
   depart(b,'Escaping',bearing,p.burst*(1.62+.6*a.seed)+.55*L+(danger===diver?vehicleRadius:0))
  }else if(!helm&&!b.run&&!b.strike){
   b.idle+=h
   // Casting and a rapid upward snap depend on prey position.
   // https://doi.org/10.1111/j.0022-1112.2004.00496.x
   if(prey&&b.idle>1.2){
    const dx=intercept.x-c.x,dz=intercept.z-c.z
    const aim=atan2(-dz,dx),turn=angle(aim-a.heading)
    if(angler){
     // Brace and turn in place before committing the jaw stroke.
     if(abs(turn)>.06){
      const step=h*p.turn*.52
      a.heading=angle(a.heading+clamp(turn,-step,step))
      tangent(b,c.x,c.z)
      o.fin+=.36
      aiming=true
     }
     const forward=dx*cos(a.heading)-dz*sin(a.heading)
     const side=dx*sin(a.heading)+dz*cos(a.heading)
     const reach=.093*L+.19*(prey.length??prey.size)
     if(forward>.4*L-reach&&forward<.60*L+reach&&abs(side)<reach+.035*L){
      b.strike=.76;b.cooldown=5
      b.snap=clamp(atan2(intercept.y-c.y,forward)-b.pitch,.1,.49)
     }
    }else if(abs(turn)<1.42){
     const low=ray||L<=.7||intercept.y-c.y<.16*L
     depart(b,low?'Foraging':'Hunting',aim,max(L*(low?.15:.5),hypot(dx,dz)-.32*L))
     b.cooldown=6
    }
   }
   // After a disturbance, revisit a productive patch once the danger
   // and digestion have passed. Never follow an old prey slot.
   if(!b.run&&!b.strike&&!prey&&b.revisit&&t>=b.revisit&&b.idle>3){
    b.revisit=0
    const meal=a.meal
    if(meal&&t<meal.until+60){
     const dx=meal.x-c.x,dz=meal.z-c.z,r=hypot(dx,dz)
     if(diver&&jaw.copy(meal).distanceTo(diver)<b.alert*1.36+vehicleRadius)b.revisit=t+2
     else if(r>L&&r<6+L)depart(b,'Returning',atan2(-dz,dx),r-.46*L)
    }
   }
   if(!b.run&&!angler&&b.idle>b.rest){
    const home=hypot(c.x-a.home.x,c.z-a.home.z)
    const aim=home>1.5+L?atan2(c.z-a.home.z,a.home.x-c.x):a.heading+(rand()-.5)*2.8
    const punt=ray&&rand()<.69
    depart(b,punt?'Punting':'Gliding',aim,p.cruise*(punt?3.2:5.4)+.32*L)
   }
  }

  let flight=0,bank=0,boost=0,approach=0
  if(helm){
   flight=helm.flight
   boost=helm.boost
   bank=clamp(o.roll-.16*helm.turn,-.43,.43)
  }else if(b.run){
   b.elapsed+=h
   const dx=b.x-c.x,dz=b.z-c.z,r=hypot(dx,dz)
   const escaping=b.run==='Escaping',punt=b.run==='Punting'||b.run==='Foraging'
   boost=escaping?smoothstep(r/b.distance,.055,.74):b.run==='Hunting'?.78:0
   approach=smoothstep(r,.008*L,.47*L+.16)
   const rise=smoothstep(b.elapsed,0,escaping?.32:.67)
   flight=min(approach,rise)*(punt?.055:.38+.62*smoothstep(a.speed,0,.7*p.cruise))
   const diff=angle(atan2(-dz,dx)-a.heading+o.yaw*approach)
   const turn=p.turn*(1+boost*2.4)
   const yaw=r>.008*L?clamp(5*diff,-turn,turn):0
   a.heading=angle(a.heading+yaw*h)
   bank=clamp(o.roll-.09*yaw,-.43,.43)
   const glide=p.cruise*o.speed*(.84+.29*a.age)
   const drive=lerp(escaping?max(glide,.32*p.burst):glide,p.burst,boost)
   const speed=min(drive*max(0,cos(diff)),r*4+.028)
   a.speed+=(speed-a.speed)*ease(h,boost>0?9:5)
   const u=cos(a.heading),v=-sin(a.heading)
   const step=min(r,a.speed*h)
   c.x=clamp(c.x+step*u+h*flight*flow.x*p.current,-b.limit,b.limit)
   c.z=clamp(c.z+step*v+h*flight*flow.z*p.current,-b.limit,b.limit)
   tangent(b,c.x,c.z)
   if(r<.009*L){
    c.x=b.x;c.z=b.z
    b.run=null;b.idle=0;b.rest=(ray?3:13)*(1+rand()*1.8)
    a.speed=0;boost=flight=0
   }
  }

  const soil=flat&&bed(c.x,c.z)-floor(c.x,c.z)<.012
  const {dig,burial,shuffle,emerging}=updateBurial(b,h,helm,soil)
  const snap=strikeStroke(b.strike)
  b.strike=max(0,b.strike-h)
  if(!helm&&snap>0){
   c.x=b.x+.135*L*snap*cos(a.heading)
   c.z=b.z-.135*L*snap*sin(a.heading)
  }else if(!helm&&!b.run){c.x=b.x;c.z=b.z}
  a.buried=burial>.74&&!emerging
  a.sandCover=burial
  a.activity=helm?(dig?'Burying':a.buried?'Concealed':helm.label):
   b.run?(approach<.62&&b.elapsed>.32?'Settling':b.run):
   dig?'Burying':snap>0?'Striking':aiming?'Lining up':flat&&!a.buried?(soil?'Settling':'On rock'):still[p.style]
  a.memoryNote=b.run==='Returning'?'It caught prey here earlier.':
   b.run==='Escaping'&&b.wary?'Leaving sooner after a close approach.':undefined
  a.ambushing=angler&&!b.run&&!snap&&(!helm||a.activity==='Luring')
  if(helm||d<11)sediment(b,h,dig)
  else b.stir=0

  // Over a steep ledge an animal holding position in open water should
  // level its body even after the last forward stroke.
  const suspended=helm?smoothstep(helm.lift,.09*L,.38*L):0
  const pitch=(1-suspended)*lerp(b.pitch,clamp(b.pitch*.68,-.57,.57),flight)+o.pitch+
   .021*burial+b.snap*snap+(helm ? .66*helm.heave/p.burst : .23*boost*(1-smoothstep(b.elapsed,.18,.72)))
  a.pitch+=(pitch-a.pitch)*ease(h,snap>0?22:10)
  a.bank+=(lerp(b.bank+o.roll,bank,max(flight,suspended))-a.bank)*ease(h,8)
  compose(a)
  const m=a.mat.elements,y=bed(c.x,c.z)
  // Compare the rotated body footprint against the actual height field,
  // including rocks. Only soft sediment can hide the flanks.
  let support=y
  for(const [i,j] of b.points){
   const x=c.x+a.size*(i*m[0]+j*m[8]),z=c.z+a.size*(i*m[2]+j*m[10])
   const level=bed(x,z)-a.size*(i*m[1]+j*m[9])
   support=max(support,level-.013*L*burial)
  }
  const clearance=L*lerp(b.belly,.001,burial)/max(.4,m[5]/a.scale)
  let target=support+clearance
  if(b.run||helm){
   const ahead=(.45*L+.45*a.speed)*(helm?.surge<0?-1:1),u=cos(a.heading),v=-sin(a.heading)
   const x=c.x+u*ahead,z=c.z+v*ahead,side=L*.24
   const obstacle=max(bed(x,z),bed(x+side*v,z-side*u),bed(x-side*v,z+side*u))
   const lift=max(.17*L,.24*L+.052+(p.bottom??0)+o.lift+.19*boost)
   const headroom=max(0,-target-(angler?.29:.19)*L)
   const heldLift=helm?helm.lift+.12*L*helm.pulse:0
   target+=min(headroom,max(heldLift,flight*max(lift,min(p.burst,obstacle-support+.12*L))))
  }
  // A cliff can put the side of a boulder's clearance volume well above
  // its downhill foot. If it blocks our centre, climb first, then advance.
  const rise=h*(.25+p.burst*(1.05+.45*boost))
  if((y>oldY+rise&&b.run)||(helm&&support>oldY+rise)){c.x=oldX;c.z=oldZ}
  c.y=clamp(max(support,lerp(oldY,target,ease(h,boost>0?10:6))),oldY-rise,oldY+rise)
  a.mat.setPosition(c)
  a.vel.set((c.x-oldX)/h,(c.y-oldY)/h,(c.z-oldZ)/h)
  s.alt=c.y-floor(c.x,c.z)
  if(prey&&(snap>0||b.run==='Hunting'||b.run==='Foraging')&&bite?.(a,prey,t)){
   b.revisit=0
   if(b.run)b.run=b.run==='Foraging'&&ray?'Punting':'Gliding'
  }

  const pose=a.pose,punt=b.run==='Punting'
  const active=b.run||helm?max(flight,(punt?.17:.7)*smoothstep(a.speed,0,p.cruise)):0
  const beat=lerp(max(.28,p.beat*o.beat),p.beat*o.beat*(1+.85*boost),active)
  pose[0]+=h*tau*lerp(beat,4.9-.8*L,shuffle)
  const amplitude=p.amplitude*o.bend*(active*(1+.32*boost)+.022+.26*shuffle)
  pose[1]+=ease(h,13)*(min(.19,amplitude)-b.cover*burial*burial-pose[1])
  if(flat)pose[2]=coverWave(p.wavelength,burial)
  const fin=angler?o.fin:lerp(o.fin*lerp(.46,1,active),1.83,shuffle)+(helm?.pulse??0)
  const stroke=snap>0?-snap:clamp(fin,0,punt?.36:2)
  pose[3]=lerp(pose[3],stroke,ease(h,angler?29:20))
 }
 return {
  update(t,h,diver,vehicleRadius=0){
   if(h>0)for(const b of agents)advance(b,t,h,diver,vehicleRadius)
  },
  dispose(){agents.length=0}
 }
}
