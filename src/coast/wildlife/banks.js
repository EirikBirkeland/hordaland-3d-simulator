import * as T from '../../../vendor/three/three.module.js'

const {abs,atan2,cos,exp,floor,max,min,PI,sin,sqrt}=Math
const {smoothstep}=T.MathUtils
const tau=2*PI
// Radius at the widest detail level, benthic shader pose, phase rate,
// effort and the reach of a passing disturbance in the simulation.
const forms={
 scallop:[.078,2,.49,.23,.98],
 'horse-mussel':[.07,14,.28,0,.58],
 'brittle-star':[.084,3,1.13,.52,.47],
 'feather-star':[.097,4,.71,.27,.52],
 'red-cushion-star':[.061,3,.23,.14,.29],
 'seven-armed-starfish':[.208,3,.24,.16,.4],
 'sea-cucumber':[.122,6,.36,.48,.38],
 'edible-urchin':[.074,5,1.25,.38,.34],
 starfish:[.131,3,.18,.22,.33],
 sunstar:[.151,3,.16,.18,.36]
}

function respond(m,visitorGap,animalGap,clock,dt,away){
 const {a,phase,rate}=m,p=a.pose
 const [,type,,effort,reach]=forms[a.id]
 const shell=type===2||type===14
 const release=(shell?.32:.64)*(1+.2*cos(phase))
 // A quick approach stands out against the recent background. A diver
 // hovering still can see the valves reopen. Let old reactions subside
 // when the patch has been outside the active radius.
 if(away>.001){
  m.background*=exp(-away)
  m.flex*=exp(-away*release)
 }
 // A passing fish still registers beside a stationary diver.
 const pressure=2-smoothstep(visitorGap,reach*.38,reach)-smoothstep(animalGap,reach*.38,reach)
 const pulse=smoothstep(pressure-m.background,.06,.46)
 m.background+=(pressure-m.background)*(1-exp(-dt))
 const onset=type===2?16:type===14?9:type===6?2:4
 m.flex+=(pulse-m.flex)*(1-exp(-dt*(pulse>m.flex?onset:release)))
 const flex=m.flex,active=flex>.12
 const cycle=(phase+rate*clock)%tau
 p[0]=cycle
 if(shell){
  if(type===2){
   // In the scallop shader effort opens the upper valve. Keep a
   // slight feeding gape between passes and take it down on alarm.
   p[0]=1.5*PI+.86*sin(cycle)
   p[1]=effort*(1-flex)
  }else p[3]=.24*max(0,sin(cycle))**6*(1-flex)+.84*flex
  a.activity=flex>.8?'Valves drawn together':!active?'Filter feeding':
   pulse>flex?'Closing valves':'Opening valves'
 }else if(type===6){
  p[1]=effort*(1-flex)
  p[3]=.46*flex
  a.activity=active?'Contracted':'Feeding'
 }else if(type===5){
  p[3]=.28*flex
  a.activity=active?'Fanning spines':'Grazing'
 }else if(type===4||a.id==='brittle-star'){
  p[3]=(type===4?.59:.22)*flex
  a.activity=active?'Flexing arms':type===4?'Filter feeding':'Moving arms'
 }else{
  p[1]=effort*(1-.9*flex)
  a.activity=active?'Holding still':'Moving arms'
 }
}

// The chart gives no grain sizes. Treat gentle shoulders as gravel and
// the deepest flats as sediment traps. A steeper flank suggests exposed
// stone. The last entry in each group is a solitary visitor at its edge.
function residents(depth,flat,r){
 if(flat>.91){
  if(depth<36)return ['scallop','brittle-star',r<.6?'starfish':'seven-armed-starfish']
  if(depth>63||r<.55)return ['sea-cucumber','sea-cucumber',r<.5?'sunstar':'seven-armed-starfish']
  return ['brittle-star','scallop','seven-armed-starfish']
 }
 if(depth<39&&r<.5)return ['edible-urchin','red-cushion-star','starfish']
 if(depth<68&&flat>.81)return ['horse-mussel','brittle-star','sunstar']
 return [r<.42?'feather-star':'brittle-star','red-cushion-star','sunstar']
}

export function banks({ctx,height,valid,rand,add,items=[],crustaceans=[],bottomPredators=[]}){
 const {bounds,isClear}=ctx.terrain
 const [west,north,east,south]=bounds
 const patches=[]
 // Leave the existing shell beds and the deepest kelp holdfasts alone.
 const occupied=items.filter(a=>a.static&&a.pos.y< -10)
 const up=new T.Vector3(0,1,0),normal=new T.Vector3(),scale=new T.Vector3()
 const tilt=new T.Quaternion(),spin=new T.Quaternion()
 function plane(x,z,r){
  return normal.set(height(x-r,z)-height(x+r,z),2*r,height(x,z-r)-height(x,z+r)).normalize()
 }

 function place(p,id,x,z,size,yaw){
  const [radius,type,rate,effort]=forms[id],r=size*radius,y=height(x,z)
  if(y> -14||y< -175||!valid(x,y+r+.01,z,r)||!valid(x,y,z,0))return false
  if(p.members.some(m=>(m.a.pos.x-x)**2+(m.a.pos.z-z)**2<(m.r+r)**2))return false
  plane(x,z,r)
  if(normal.y<.71||normal.y<.9&&(id==='scallop'||id==='sea-cucumber'))return false
  // A chart triangle is much larger than a shell. Reject footprints
  // crossing a crease if the local plane misses the bed by over 0.1 mm.
  for(const dx of [-r,r])for(const dz of [-r,r]){
   const gap=(height(x+dx,z+dz)-y)*normal.y+dx*normal.x+dz*normal.z
   if(abs(gap)>.0001)return false
  }
  tilt.setFromUnitVectors(up,normal).multiply(spin.setFromAxisAngle(up,yaw))
  const a=add(id,x,y,z,size)
  a.static=true
  a.mat.compose(a.pos,tilt,scale.setScalar(size))
  a.shade=p.shade+.15*(rand()-.5)
  a.tint=.13*(rand()-.5)
  a.pose[1]=effort
  a.pose[2]=-type
  const m={a,r,phase:tau*rand(),rate:rate*(.74+.53*rand()),background:0,flex:0}
  // A paused start should show the same feeding pose as the first tick.
  respond(m,Infinity,Infinity,0,0,0)
  p.members.push(m)
  return true
 }

 function patch(x,z,stop=false){
  const y=height(x,z)
  if(!isClear(x,z,3.5)||!valid(x,y+.65,z,.5))return false
  if(patches.some(p=>(p.x-x)**2+(p.z-z)**2<13**2))return false
  if(occupied.some(a=>(a.pos.x-x)**2+(a.pos.z-z)**2<3.5**2))return false
  const n=plane(x,z,.65)
  if(n.y<.74)return false
  const [main,other,visitor]=residents(-y,n.y,rand())
  const angle=atan2(n.x,-n.z)+.46*(rand()-.5),c=cos(angle),s=sin(angle)
  const p={x,y,z,members:[],shade:-.1+.19*rand()}
  // Face the open lip of a king scallop on the shelf east of the reef.
  if(stop){
   if(!place(p,'scallop',x,z,1.12,-1.97))return false
   ctx.spots.push({id:'scallop-bank',name:'Scallop bank',x:x-.29,y:y+.4,z:z+.65,heading:24,tilt:-28})
  }
  // Two unequal knots follow the contour, with a few smaller recruits
  // near one end. Cucumbers spread out on much wider feeding grounds.
  const mussels=main==='horse-mussel',wide=main==='sea-cucumber'
  const count=stop?15:floor((mussels?10:wide?4:6)+rand()*7)
  const spread=stop?.58:(mussels?.48:wide?1.45:.8)*(.72+.51*rand())
  for(let j=0;j<count;j++){
   const edge=j===count-1,recruit=j>count*.68&&!edge
   const id=edge?visitor:rand()<.72?main:other
   const size=(recruit?.61:.8)+.32*rand()
   for(let k=0;k<7;k++){
    const a=tau*rand(),r=spread*sqrt(rand())*(edge?1.42:1)
    const u=r*cos(a)+spread*(recruit?.61:-.25),v=r*sin(a)*.58
    if(place(p,id,x+c*u-s*v,z+s*u+c*v,size,tau*rand()))break
   }
  }
  if(!p.members.length)return false
  patches.push(p)
  return true
 }
 patch(111.3,16.5,true)
 // Sample the full chart independently of the coastal fish habitat grid,
 // whose deep samples stop at 111 metres.
 const remaining=[56,80,64]
 for(let i=0;i<4000&&remaining.some(Boolean);i++){
  const x=west+rand()*(east-west),z=north+rand()*(south-north),d=-height(x,z)
  const band=d<36?0:d<88?1:2
  if(d>=14&&d<=175&&remaining[band]&&patch(x,z))remaining[band]--
 }
 const passers=crustaceans.concat(bottomPredators),nearby=[]
 return ({camera,clock,dt,air,paused,diving,sub})=>{
  if(air||paused||!(dt>0))return
  const eye=camera.position,visitor=sub?.pos??(diving?eye:null)
  for(const p of patches){
   if(eye.distanceToSquared(p)>18**2)continue
   const away=clock-(p.last??clock)-dt
   p.last=clock
   nearby.length=0
   for(const b of passers){
    if(!b.dead&&!b.absent&&b.alive!==false&&b.pos.distanceToSquared(p)<25)nearby.push(b)
   }
   for(const m of p.members){
    const a=m.a
    if(a.pilot||a.dead||a.absent||a.alive===false)continue
    const visitorGap=visitor?a.pos.distanceTo(visitor)-(sub?.radius??0):Infinity
    // A small passing crab has a much more local effect than a hull.
    let animalGap=Infinity
    for(const b of nearby){
     const length=b.length??.16
     animalGap=min(animalGap,(a.pos.distanceTo(b.pos)-.45*length)/min(1,length+.12))
    }
    respond(m,visitorGap,animalGap,clock,dt,away)
   }
  }
 }
}
