import {current} from '../current.js'

const {abs,cos,exp,hypot,max,min,PI,sin}=Math
const unit=x=>max(0,min(1,x))
const wrasse=new Set(['goldsinny','ballan-wrasse','cuckoo-wrasse','red-wrasse','corkwing','rock-cook'])
const eels=new Set(['conger','eel'])
const residents=new Set([...wrasse,...eels,'tusk','wolffish','lumpsucker','black-goby','two-spotted-goby','shanny','butterfish'])
const changeNote='Trying a different spot after repeated scares.'
const distance2=(p,q)=>(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2

function choose(r,p){
 Object.assign(r,p)
 r.aim.x=p.x
 r.aim.y=p.y
 r.aim.z=p.z
 r.lee=0
}

// Memory stores only millimetre-rounded coordinates. Recover the normal
// and cover type from the same clearance-tested pocket on a later dive.
export function recallShelter(r,x,y,z,ground){
 if(!(y>ground.bed(x,z)+.025))return false
 if(!r.options)return hypot(r.x-x,r.z-z)<2
 const pocket=r.options.find(p=>hypot(p.x-x,p.y-y,p.z-z)<.001)
 if(!pocket)return false
 choose(r,pocket)
 r.aim.y=y
 return true
}

// Keep the best resting place facing each direction as an alternative.
// The same expanded rock footprints and bed samples constrain free swimming.
function findHome(a,site,ground,claimed){
 const {bed,rocks=[]}=ground,{home,length:L}=a
 const shoal=a.profile?.style==='shoal'
 const reach=shoal?1.3:min(4,max(1.8,.92*a.homeRange,2.1*L))
 const level=site.floor(home.x,home.z)
 const flow=current(home.x,home.y,home.z,0,{})
 const options=[]
 function consider(i,x,z,nx,nz,rock){
  const d=hypot(x-home.x,z-home.z)
  if(d>reach||max(abs(x),abs(z))>47-L)return
  const base=bed(x,z),span=.47*L
  const rise=max(bed(x+span,z),bed(x-span,z),bed(x,z+span),bed(x,z-span),base)-base
  const y=base+rise+max(.09,.23*L)
  // A pocket several metres up a sheer wall may be nearby in plan only.
  if(y-home.y>max(.45,L)+.7*d||shoal&&hypot(d,y-home.y)>reach)return
  if(rise>.12+.32*L||y>-.4||rock&&rock.y+rock.h*1.08<y)return
  const lee=rock?(flow.x*nx+flow.z*nz)/(.01+hypot(flow.x,flow.z)):0
  let cost=d+.46*abs(base-level)+2*rise-.19*reach*lee
  if(options[i]&&cost>=options[i].cost)return
  for(const other of claimed){
   if((x-other.x)**2+(z-other.z)**2<(.58*(L+other.size))**2)cost+=reach
  }
  if(!options[i]||cost<options[i].cost)options[i]={x,y,z,nx,nz,size:L,cover:!!rock,cost}
 }
 for(const rock of rocks){
  const radius=rock.r*1.18+.56*L+.12
  if((rock.x-home.x)**2+(rock.z-home.z)**2>(reach+radius)**2)continue
  for(let i=0;i<12;i++){
   const angle=i*PI/6+a.phase,nx=cos(angle),nz=sin(angle)
   consider(i,rock.x+radius*nx,rock.z+radius*nz,nx,nz,rock)
  }
 }
 // On open sediment use the nearest level resting patch. Don't advertise
 // a crevice where the seafloor has no rock high enough to screen a fish.
 if(!options.length&&!shoal){
  consider(0,home.x,home.z,0,0)
  for(let i=0;i<16;i++){
   const r=(i<8?.33:.68)*reach,angle=i*PI/4+a.phase
   consider(i+1,home.x+r*cos(angle),home.z+r*sin(angle),0,0)
  }
 }
 if(!options.length)return
 const ranked=options.filter(Boolean).sort((a,b)=>a.cost-b.cost)
 return {options:ranked,shoal,aim:{}}
}

// Keep the new pocket on a reachable ledge. Avoid crossing the last
// observed threat position or displacing a neighbouring resident.
function relocate(a,danger,claimed){
 const {pos:c,refuge:r,length:L}=a,{alert}=a.profile
 const gap=max(.65*alert,.9*L),clearance=min((.45*alert)**2,.81*distance2(c,danger))
 let best=Infinity,spot
 for(const p of r.options){
  if(distance2(r,p)<gap*gap||distance2(danger,p)<gap*gap)continue
  if(abs(p.y-r.y)>max(.45,L)+.7*hypot(p.x-r.x,p.z-r.z))continue
  const dx=p.x-c.x,dy=p.y-c.y,dz=p.z-c.z
  const along=unit(((danger.x-c.x)*dx+(danger.y-c.y)*dy+(danger.z-c.z)*dz)/max(.001,distance2(c,p)))
  if((c.x+dx*along-danger.x)**2+(c.y+dy*along-danger.y)**2+(c.z+dz*along-danger.z)**2<clearance)continue
  const cost=.5*p.cost+hypot(dx,dy,dz)-.65*min(2*alert,Math.sqrt(distance2(p,danger)))
  if(cost>=best||claimed.some(q=>q!==r&&distance2(p,q)<(.58*(L+q.size))**2))continue
  best=cost
  spot=p
 }
 if(!spot)return false
 choose(r,spot)
 r.changed=true
 a.territory=null
 // Only a settled, successful stay can establish a new saved refuge.
 if(a.memory){a.memory.hiding=null;a.memory.rest=0}
 return true
}

function reset(a,r){
 choose(r,r.options[0])
 r.phase='out'
 r.left=4+27*a.seed
 r.alarm=r.changed=false
 r.lastScare=r.quietAfter=-Infinity
 r.aim.weight=r.aim.hold=0
}

export function shelter(site,ground,fish){
 const claimed=[]
 for(const a of fish){
  if(!residents.has(a.id))continue
  const r=findHome(a,site,ground,claimed)
  if(!r)continue
  claimed.push(r)
  a.refuge=r
  a.sheltering=false
  reset(a,r)
 }

 // Steering only. Turn limits, collisions, shoal separation and depth
 // clearance still belong to the shared swimming integrator.
 return function steer(a,t,h,day,flow,danger,o){
  const r=a.refuge
  if(!r||!(h>0))return null
  const {pos:c,length:L}=a,{aim}=r
  if(a.memoryNote===changeNote)a.memoryNote=null
  a.sheltering=false
  if(a.dead){
   if(!r.vacant)reset(a,r)
   r.vacant=true
   return null
  }
  r.vacant=false
  if(a.absent||a.pilot||a.alive===false)return null
  const dx=r.x-c.x,dz=r.z-c.z,dy=r.y-c.y,d=hypot(dx,dz)
  // A flight response wins immediately. Remember the disturbance until
  // it is safe to double back, including when a threat guards the refuge.
  const displaced=r.phase==='rest'&&(d>.17+.75*L||abs(dy)>.26+.42*L)
  const range2=danger?distance2(danger,r):Infinity
  const guarded=range2<(.4*a.profile.alert)**2
  const scared=a.fear>.2||guarded&&(r.phase!=='out'||r.alarm)
  if(scared||displaced){
   // A long chase counts once. Two separate alarms at the same spot
   // within a minute can dislodge its owner. Distant scares don't count.
   if(scared&&t>=r.quietAfter&&range2<a.profile.alert**2){
    const moved=t-r.lastScare<60&&relocate(a,danger,claimed)
    r.lastScare=moved?-Infinity:t
   }
   r.alarm=true
   r.phase='out'
   r.left=0
   aim.weight=aim.hold=0
  }
  if(a.fear>.15||guarded){
   if(scared||t<r.quietAfter)r.quietAfter=t+1.2
   return null
  }
  // Shoaling gobies only break away for a brief dash to nearby cover.
  if(r.shoal&&r.phase==='out'&&(!r.alarm||hypot(d,dy)>1.3)){
   r.alarm=r.changed=false
   return null
  }

  // Filter out the short surface surge. A lee pocket gains value under
  // sustained flow, while a reversal shortens the stay. Day is local light.
  r.lee+=(flow.x*r.nx+flow.z*r.nz-r.lee)*(1-exp(-h*.32))
  const light=eels.has(a.id)?unit((day-.3)/.45):wrasse.has(a.id)?unit((.65-day)/.35):.38
  const rest=light+.5*unit(r.lee/.075)
  if(r.phase==='out'){
   r.left-=h*(.82+rest)
   if(!r.alarm&&(a.hunt>.2||r.left>0&&d<1.8*a.homeRange+1))return null
   r.phase='return'
   r.left=r.shoal?12:12+2.6*hypot(d,dy)/a.profile.cruise
  }
  if(r.phase==='return'&&d<.028+.4*L&&abs(dy)<.06+.26*L){
   r.phase='rest'
   r.left=r.shoal?1.55+a.seed:4+4*a.seed+9*rest+(r.alarm?3:0)
   r.alarm=r.changed=false
  }
  r.left-=h*(r.phase==='rest'?1+unit(-r.lee/.065):1)
  // A blocked approach mustn't trap an animal in a permanent turn.
  if(r.left<=0){
   r.phase='out'
   r.left=24+24*a.seed
   r.alarm=r.changed=false
   aim.weight=aim.hold=0
   return null
  }

  const resting=r.phase==='rest'
  a.sheltering=true
  if(r.changed)a.memoryNote=changeNote
  a.activity=resting?(r.cover?'Sheltering':'Resting'):(r.cover?'Returning to shelter':'Returning home')
  aim.weight=min(1,aim.weight+2.5*h)
  aim.hold=resting?min(1,aim.hold+3*h):0
  // Brake and face out of the gap, with small pectoral strokes while the
  // tail quiets. Only the requested heading changes, never the position.
  aim.x=resting?c.x+.5*L*(r.cover?r.nx:cos(a.heading)):r.x
  aim.z=resting?c.z+.5*L*(r.cover?r.nz:-sin(a.heading)):r.z
  const approach=unit(hypot(d,dy)/(.3+.8*L))
  o.speed=resting?0:.46+approach*(r.alarm?1.33:.78)
  o.beat=1+.26*approach-.72*aim.hold
  o.bend=1-.83*aim.hold
  o.fin=1+aim.hold*(.24+.14*sin(t*3+a.phase))
  o.yaw*=1-aim.weight
  o.pitch*=1-aim.weight
  o.roll*=1-aim.weight
  return aim
 }
}
