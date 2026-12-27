import {profiles} from '../../species/index.js'
import {asset,family} from '../../library.js'
import {territories} from '../../fjord/ecology/territory.js'
import {current} from '../../fjord/current.js'

const {min,max,sin,cos,atan2,exp,hypot,abs,PI}=Math
const clamp=(x,r)=>min(r,max(-r,x))
const unit=x=>min(1,max(0,x))
const distance2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2+(a.y-b.y)**2

// Small feeding grounds rather than one shoal. Each has its own contest
// ledger, so an inactive part of the coast never enters a neighbour scan.
export function reef(env,grounds=[
 [env.shellBeds,10,true],[env.sites.wreck,12],[env.sites.pier,18],
 [env.sites.shore,46],[env.sites.reef,32]
]){
 const {rand,height,valid,swim,near,add}=env
 const occupied=env.reefBeds??=[]
 const patches=[],ground={bed:height}
 const flow={},steer={},o={},reset={speed:1,yaw:0,pitch:0,roll:0,lift:0,beat:1,bend:1,fin:1}
 // Keep the resident pair and named groups together. Use the existing
 // extra visitor slots for the two smaller wrasses on shallow ledges.
 function visitor(y){
  const r=rand()
  if(y>=-12&&r<.22){
   const id=r<.11?'corkwing':'rock-cook'
   if(profiles[id]&&family(id))return id
  }
  return r<.68?'goldsinny':'red-wrasse'
 }
 function seed(pool,count,shell=false){
  if(!pool?.length)return
  const first=Math.floor(rand()*pool.length)
  for(let i=0;i<pool.length&&count;i++){
   const patch=pool[(first+i)%pool.length]
   const {x,z,y,residents}=patch
   if(y< -30||y> -1.5||occupied.some(q=>(q.x-x)**2+(q.z-z)**2<25))continue
   const fish=[],size=residents?.length??(2+Math.floor(rand()*4))
   const owner=residents?.[0]??(shell?'ballan-wrasse':
    rand()<(y< -9?.67:.22)?'cuckoo-wrasse':rand()<.55?'ballan-wrasse':'goldsinny')
   const orient=patch.orient??rand()*2*PI
   for(let j=0;j<size;j++){
    const id=residents?.[j]??(!j?owner:j===1&&owner==='cuckoo-wrasse'?'red-wrasse':
     j===1?owner:visitor(y))
    const profile=profiles[id]
    const scale=(id==='pollack' ? .31 : j ? .72 : .93)+rand()*.22
    const L=asset(id,'low').size*scale
    const phase=rand()*2*PI
    // Offset shelters around the patch, favouring dips in the bed.
    let home,best=Infinity
    for(let k=0;k<6;k++){
     const angle=orient+j*2.4+k*.38
     const r=j ? .52+rand()*.86 : .18+rand()*.32
     const u=x+r*cos(angle),v=z+r*sin(angle),base=height(u,v)
     if(abs(base-y)>1.4||base> -1.25||fish.some(a=>(a.pos.x-u)**2+(a.pos.z-v)**2<.24))continue
     const top=max(base,height(u+.5*L,v),height(u-.5*L,v),height(u,v+.5*L),height(u,v-.5*L))
     const h=top+max(.07,.28*L), cost=.26*(base-y)+top-base
     if(cost>=best||!valid(u,h,v,.22*L)||!clear(u,h+profile.bottom,v,L,angle+PI,0))continue
     best=cost
     home={x:u,y:h,z:v}
    }
    if(!home)continue
    const a=add(id,home.x,home.y+profile.bottom,home.z,scale)
    const yaw=atan2(z-home.z,x-home.x)
    Object.assign(a,{home,profile,phase,seed:rand(),length:L,heading:-yaw,
     pitch:0,roll:0,beat:phase,speed:profile.cruise,fear:0,hunt:0,state:{phase,seed:rand(),hunt:0},
     shade:(rand()-.5)*.23,tint:(rand()-.5)*.13,activity:'Foraging',memory:{wins:0,caution:0},
     alarm:0,refuge:null,dodge:0,blocked:0})
    swim(a,a.pos.x,a.pos.y,a.pos.z,yaw,0,0,phase,.65)
    fish.push(a)
   }
   if(!fish.length)continue
   occupied.push(patch)
   patches.push({x,y,z,fish,shell,turf:territories(fish,ground),threats:[]})
   count--
  }
 }
 for(const group of grounds)seed(...group)

 // Full-length clearance, including both ends of the pitched body.
 function clear(x,y,z,L,yaw,pitch){
  const span=.48*L*cos(pitch),dx=span*cos(yaw),dz=span*sin(yaw),dy=.48*L*sin(pitch)
  return valid(x,y,z,.22*L)&&valid(x+dx,y+dy,z+dz,.092*L)&&valid(x-dx,y-dy,z-dz,.13*L)
 }

 function advance(a,q,t,h,eye,sub,speedInWater){
  const {home,pos:c,profile:p,length:L,phase,state,memory}=a
  const floor=height(c.x,c.z)
  let danger=null,d=Infinity
  for(const other of q.threats){
   const d2=distance2(c,other.pos)
   if(d2<d){d=d2;danger=other.pos}
  }
  // Learn from the diver only. Quiet encounters shrink the flight distance,
  // sudden approaches expand it. Time away from this patch fades both.
  a.memoryNote=null
  if(memory.caution)memory.caution*=unit(1-(t-state.t)/90)
  let proximity=Math.sqrt(d)/p.alert,clearance=p.alert
  const hull=sub?.radius??0
  const range2=eye?distance2(c,eye):Infinity
  if(range2<(2.3*p.alert+hull)**2){
   const gap=(Math.sqrt(range2)-hull)/p.alert
   const rush=unit((speedInWater-.28)/1.1)
   if(!sub&&proximity>1.25){
    if(gap<.52||gap<1.24&&rush>.35)memory.caution=min(1,memory.caution+h*(1+2*rush))
    else if(gap>.9&&speedInWater<.18&&a.fear<.08)memory.caution=max(-1,memory.caution-h*(.11+.06*a.seed))
   }
   const response=1+.32*rush+(sub?0:.26*memory.caution)
   const approach=gap/response
   if(approach<proximity){
    proximity=approach
    clearance=p.alert*response+hull
    danger=eye
    if(!sub&&gap<1.5){
     if(memory.caution>.27)a.memoryNote='Keeping more distance after a scare.'
     if(memory.caution<-.3&&!rush&&approach>.9)a.memoryNote='Growing used to a quiet diver.'
    }
   }
  }
  const fear=unit(1.55*(1-proximity))
  a.fear+=(fear-a.fear)*(1-exp(-h*(fear>a.fear?10:2.2)))
  if(fear>.14){
   // Reserve one route per alarm. If the threat cuts it off, break
   // away into open water and use the original home ledge afterwards.
   if(t>=a.alarm)a.refuge=env.kelpRefuge?.(a,danger,clear,q.fish)??null
   const r=a.refuge
   if(r&&(r.x-c.x)*(danger.x-c.x)+(r.y-c.y)*(danger.y-c.y)+(r.z-c.z)*(danger.z-c.z)>.06)a.refuge=null
   a.alarm=t+5+3*a.seed
  }
  const escaping=fear>.14||a.fear>.12&&proximity<1.2
  const rest=!escaping&&a.alarm>t
  if(!rest&&!escaping)a.refuge=null
  a.sheltering=rest
  current(c.x,c.y,c.z,t,flow)
  state.t=t
  state.alt=c.y-floor
  state.fear=a.fear
  state.flow=hypot(flow.x,flow.z)
  Object.assign(o,reset)
  p.act(state,o)
  a.activity='Foraging'
  const angle=phase+t*(.19+.16*a.seed)
  const radius=.14+1.8*L
  // Loops alternate between the home ledge and a shared food source.
  const visit=(.5+.5*cos(phase+.28*t))**2
  let dx=home.x-c.x+(1-visit)*radius*cos(angle)+visit*(q.x-home.x)
  let dz=home.z-c.z+(1-visit)*radius*sin(angle*1.34)+visit*(q.z-home.z)
  const inv=1/max(.06,hypot(dx,dz))
  steer.x=steer.y=steer.z=0
  if(!escaping&&!rest)q.turf.steer(a,t,steer,o)
  dx=dx*inv+steer.x/p.cruise
  dz=dz*inv+steer.z/p.cruise
  let alt=p.bottom+o.lift
  if(escaping){
   const k=1/max(.01,Math.sqrt(distance2(c,danger)))
   dx=(c.x-danger.x)*k
   dz=(c.z-danger.z)*k
   alt=min(.62,state.alt+.12)
   if(a.refuge){
    const rx=a.refuge.x-c.x,rz=a.refuge.z-c.z
    const weight=1.4/max(.25,hypot(rx,rz))
    dx+=weight*rx
    dz+=weight*rz
    alt=a.refuge.y-floor
   }
   a.activity='Evading'
  }else if(rest){
   const shelter=a.refuge??home
   // Don't keep swimming back into a diver hovering over the ledge.
   // Stop low and face the obstruction until it is safe to return.
   const wait=danger&&distance2(shelter,danger)<(.96*clearance)**2
   const aim=wait?danger:shelter
   dx=aim.x-c.x
   dz=aim.z-c.z
   const hold=wait?1:unit(1-hypot(dx,dz)/(.16+.66*L))
   alt=wait ? .5*L : shelter.y-floor
   o.speed=(1-hold)*1.65
   o.yaw=o.pitch=o.roll=0
   o.bend=1-.78*hold
   o.fin=1.3
   o.beat=1-.68*hold
   if(wait){
    a.alarm=max(a.alarm,t+3)
    a.activity='Watching from a distance'
   }else if(a.refuge)a.activity=hold>.52?'Sheltering in kelp':'Seeking kelp cover'
   else a.activity=hold>.52?'Sheltering':'Returning to shelter'
  }else if(a.activity==='Foraging'&&q.shell&&p.prey?.includes('mussel')&&visit>.68&&hypot(c.x-q.x,c.z-q.z)<.38){
   a.activity='Inspecting mussels'
   alt-=.23*L
  }
  for(const b of q.fish){
   if(a===b||b.dead||b.absent||b.alive===false)continue
   const gap=.67*(L+b.length)
   const d2=distance2(c,b.pos)
   if(d2>gap*gap)continue
   const s=2.7*(1-Math.sqrt(d2)/gap)/max(.01,Math.sqrt(d2))
   dx+=(c.x-b.pos.x)*s
   dz+=(c.z-b.pos.z)*s
  }
  const delta=atan2(dz,dx)+o.yaw+a.heading+a.dodge
  const turn=clamp(3.6*atan2(sin(delta),cos(delta)),p.turn*(1+.72*a.fear))
  const yaw=-a.heading+turn*h
  const speed=escaping?p.burst*(.48+.52*a.fear):p.cruise*o.speed
  a.speed+=(speed*(.19+.81*max(0,cos(delta)))-a.speed)*(1-exp(-h*(escaping?9:4)))
  const look=.47*L+.65*a.speed
  const rise=height(c.x+cos(yaw)*look,c.z+sin(yaw)*look)-floor
  // A stipe can be several body lengths downslope. Follow the bottom
  // until directly over the cover instead of diving into the ledge.
  const lift=max(alt+clamp(rise,.18)+steer.y,.22*L+rise,a.refuge ? .5*L : 0)
  const pitch=clamp(o.pitch+atan2(lift-state.alt,max(.17,a.speed)),.64)
  const tilt=a.pitch+(pitch-a.pitch)*(1-exp(-h*6))
  const drift=p.current*(rest?0:1)
  const step=a.speed*cos(tilt)*h
  const x=c.x+step*cos(yaw)+flow.x*h*drift,z=c.z+step*sin(yaw)+flow.z*h*drift
  const y=c.y+h*clamp((lift-state.alt)*1.82,.13+.68*a.speed)
  if(clear(x,y,z,L,yaw,tilt)){
   a.heading=-yaw;a.pitch=tilt
   c.set(x,y,z)
   a.dodge*=exp(-h*3)
   a.blocked=0
  }else{
   // Lift gradually and pivot in place instead of teleporting up a wall.
   const level=c.y+.16*h
   if(clear(c.x,level,c.z,L,yaw,tilt)){
    c.y=level;a.heading=-yaw;a.pitch=tilt
   }else if(clear(c.x,level,c.z,L,-a.heading,a.pitch))c.y=level
   a.speed*=.52
   a.blocked+=h
   if(a.blocked>1||!a.dodge){
    a.dodge=height(c.x-.32*sin(yaw),c.z+.32*cos(yaw))<height(c.x+.32*sin(yaw),c.z-.32*cos(yaw))?1.9:-1.9
    a.blocked=0
   }
  }
  a.roll+=(o.roll+.094*turn-a.roll)*(1-exp(-h*4))
  a.beat=(a.beat+h*2*PI*p.beat*o.beat*min(2.5,.58+.43*a.speed/p.cruise))%(2*PI)
  swim(a,c.x,c.y,c.z,-a.heading,a.pitch,a.roll,a.beat,o.bend*(1+.46*a.fear))
  a.pose[3]=o.fin
  if(a.activity==='Inspecting mussels'&&a.pitch<-.27&&state.alt<.57*L&&t-(a.lastMeal??-2)>1.4)a.lastMeal=t
 }

 return ({paused,camera,clock,dt,diving,sub,diverSpeed=0})=>{
  if(paused||!(dt>0))return
  const h=min(.066,dt)
  const eye=sub?.pos??(diving?camera.position:null)
  for(const q of patches){
   if(!near(q.x,q.z,54)||abs(q.y-camera.position.y)>50)continue
   q.threats.length=0
   if(env.bottomPredators)for(const b of env.bottomPredators){
    if(!b.dead&&!b.absent&&b.alive!==false&&distance2(q,b.pos)<36)q.threats.push(b)
   }
   if(env.seals)for(const b of env.seals){
    if(!b.dead&&!b.absent&&b.alive!==false&&distance2(q,b.pos)<36)q.threats.push(b)
   }
   q.turf.update(clock,h)
   for(const a of q.fish)if(!a.dead&&!a.absent&&a.alive!==false&&!a.pilot)
    advance(a,q,clock,h,eye,sub,diverSpeed)
  }
 }
}
