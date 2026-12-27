import {Vector3,MathUtils} from '../../../vendor/three/three.module.js'

const {smoothstep}=MathUtils
const {min,max,exp,sqrt}=Math
const active=a=>!a.absent&&!a.dead&&a.alive!==false&&a.awake!==false&&a.visibility!==0&&!a.pilot
const learnedNote='Turning early after a similar attack.'
const lossNote='Scattering after a schoolmate was caught.'

// Local alignment, separation and individual flight still come from flock
// and pelagic. A closing pack or a confirmed catch starts a travelling alarm.
export function schooling(fish,population=fish){
 const routes=new Map(),membership=new Map(),line=new Vector3()
 for(const a of fish){
  if(!(a.schoolId>=0&&a.profile?.school>=.6))continue
  const key=a.id+'/'+a.schoolId
  if(!routes.has(key))routes.set(key,{
   members:[],center:new Vector3(),origin:new Vector3(),axis:new Vector3(),
   away:new Vector3(),last:-Infinity,start:-Infinity,intensity:0,count:0,
   bearing:new Vector3(),learnedAt:-Infinity,strength:0,recall:0,loss:-Infinity
  })
  const group=routes.get(key)
  group.members.push(a)
  membership.set(a,group)
 }
 const groups=[...routes.values()]
 let time=0
 function update(t,h){
  if(!(h>0))return
  time=t
  for(const group of groups){
   // Remember the incoming direction of a close pass once it has ended.
   // A distant probe gets no reinforcement, even on a familiar bearing.
   if(t-group.last>1.2){
    group.intensity=0
    if(group.strength){
     group.bearing.copy(group.axis).multiplyScalar(group.strength)
     group.learnedAt=group.last
     group.strength=0
    }
   }
   group.vigilance=1-smoothstep(t-group.learnedAt,6,36)
   // Feeding records the impact before the vacant slot moves on. A lone
   // hunter can trigger this too. Never replay old catches after culling.
   const stock=group.members[0].shoal
   if(stock?.lastKill>group.loss&&t>=stock.lastKill&&t-stock.lastKill<.6){
    group.start=group.loss=stock.lastKill
    group.origin.set(stock.killX,stock.killY,stock.killZ)
    line.set(stock.hunterX,stock.hunterY,stock.hunterZ)
    group.axis.subVectors(group.origin,line).normalize()
    group.recall=0
   }
   const shock=1-smoothstep(t-group.loss,.2,.6)
   group.peak=group.total=shock
   group.away.copy(group.axis).multiplyScalar(shock)
   if(shock)group.last=t
  }
  // Snapshot the approaches before moving any fish. Opposing hunters
  // cancel the forward escape but leave a path across the line of attack.
  for(const hunter of population){
   const hunt=hunter.groupHunt,prey=hunt?.prey
   if(!prey||!(hunt.drive>0)||!active(hunter)||!active(prey))continue
   const group=membership.get(prey)
   if(!group)continue
   line.subVectors(prey.pos,hunter.pos)
   const distance=line.length(),base=1.25*prey.profile.alert+.5*hunter.length
   if(distance>=1.28*base||distance<.001)continue
   line.multiplyScalar(1/distance)
   const recall=group.vigilance*max(0,line.dot(group.bearing))
   const reach=base*(1+.28*recall)
   const pressure=(.4+.6*hunt.drive)*(1-smoothstep(distance,.42*reach,reach))
   if(pressure<.025)continue
   group.away.addScaledVector(line,pressure)
   group.total+=pressure
   if(pressure>group.peak){
    group.peak=pressure
    if(t-group.last>1.2){
     group.start=t
     group.origin.copy(prey.pos)
     group.axis.copy(line)
     group.recall=recall
    }
   }
  }
  for(const group of groups){
   if(group.total){
    group.away.multiplyScalar(1/group.total)
    group.last=t
   }
   group.count=0
   if(t-group.last>=8)continue
   group.intensity+=(group.peak-group.intensity)*(1-exp(-h*(group.peak?9:4)))
   // Only swimmers still in the water can pull the school back together.
   group.center.set(0,0,0)
   for(const a of group.members)if(active(a)){
    group.center.add(a.pos)
    group.count++
   }
   if(group.count<2)continue
   group.center.multiplyScalar(1/group.count)
   group.span=Math.cbrt(group.count)
   if(group.peak>.45)group.strength=max(group.strength,group.peak)
  }
 }

 function steer(a,n){
  if(a.memoryNote===learnedNote||a.memoryNote===lossNote)a.memoryNote=undefined
  const group=membership.get(a)
  if(!group||!active(a))return 0
  const {center,axis,origin,away,recall}=group,p=a.profile,c=a.pos
  const quiet=time-group.last,threat=n.threat
  let fear=0
  // On a solo pursuit only the fish that see the hunter closing turn
  // early. Do not raise another school-wide alarm or refresh the memory.
  if(quiet>1.2&&group.vigilance&&threat?.hunt>.2&&!threat.groupHunt&&
     threat.vel&&active(threat)&&!(threat.fedUntil>time)){
   line.subVectors(c,threat.pos)
   const d=line.length()
   if(d>.001&&d<1.35*p.alert&&line.dot(threat.vel)>.1*d){
    line.multiplyScalar(1/d)
    const match=smoothstep(line.dot(group.bearing),.3,1)
    fear=.35*group.vigilance*match*(1-smoothstep(d,.72*p.alert,1.35*p.alert))
    const k=2.4*p.cruise*fear
    n.x+=k*line.x;n.y+=.5*k*line.y;n.z+=k*line.z
    if(fear>.04)a.memoryNote=learnedNote
   }
  }
  if(group.count<2)return fear
  if(quiet<1){
   // Let the alarm pass from the attacked flank to the far edge. Each
   // fish peels to its own side, then eases off even if the chase persists.
   const dx=c.x-origin.x,dy=c.y-origin.y,dz=c.z-origin.z
   const d=sqrt(dx*dx+dy*dy+dz*dz)
   const age=time-group.start-(d/(4+6*p.cruise)+.08*a.seed)*(1-.42*recall)
   const pulse=smoothstep(age,0,.19)*(1-.72*smoothstep(age,.65,1.65))
   const signal=group.intensity*pulse*(1-smoothstep(d,1.5*p.alert,2.6*p.alert))
   const side=(axis.x*dz-axis.z*dx)/max(.15,a.length)
   const peel=max(-1,min(1,side+.35*(a.seed-.5)))*(1+.45*recall)
   const k=p.cruise*signal
   n.x+=k*(2.1*away.x-1.6*axis.z*peel)
   n.z+=k*(2.1*away.z+1.6*axis.x*peel)
   n.y+=k*.6*away.y
   fear=.77*signal
   if(fear>.04){
    if(time-group.loss<1)a.memoryNote=lossNote
    else if(recall>.25)a.memoryNote=learnedNote
   }
  }
  // Reacquire schoolmates beyond the local neighbour cells. Taper the
  // pull inside the shoal so the separation force can preserve spacing.
  if(quiet>.3){
   const dx=center.x-c.x,dy=center.y-c.y,dz=center.z-c.z
   const d=sqrt(dx*dx+dy*dy+dz*dz),radius=max(.35,a.length*group.span)
   const gather=smoothstep(quiet,.3,1.35)*(1-smoothstep(quiet,5,8))
   const k=1.65*p.cruise*gather*smoothstep(d,.56*radius,1.7*radius)/max(.1,d)
   n.x+=k*dx;n.y+=.66*k*dy;n.z+=k*dz
  }
  return fear
 }
 return {update,steer}
}
