import {Vector3,MathUtils} from '../../../vendor/three/three.module.js'
import {canHunt,inDiet,fitsMouth} from './diet.js'
import {mouthPoint} from '../feeding.js'
import {clearSight} from '../flock.js'

const hunters=new Set(['saithe','pollack','spurdog','mackerel','whiting'])
const jaw=new Vector3()
const {min,max,cos,sin,hypot}=Math
const available=(a,t)=>!a.dead&&!a.absent&&!a.pilot&&!a.guest&&a.alive!==false&&a.awake!==false&&
 (a.visibility??1)>0&&(a.arrivedAt==null||t>=a.arrivedAt+2)
const ready=(a,t)=>available(a,t)&&!a.sheltering&&!a.buried&&!a.cleaning&&!a.memory?.interest&&
 !(a.fedUntil>t)&&!(a.fear>.14)
const target=(a,f,t)=>available(f,t)&&canHunt(a,f)

// An isolated hunter can still chase alone via flock. Don't let that
// nearer fish monopolise the choice of driver for the rest of the pack.
function supported(members,a,t){
 for(const b of members)
  if(b!==a&&a.pos.distanceToSquared(b.pos)<=16&&ready(b,t))return true
 return false
}

// A single pass has a fixed axis. Recomputing left and right around a
// turning fish would send both flankers across the driver's path.
function start(g,t){
 let driver,edge,school,best=Infinity
 // Give a productive shoal a small advantage over a slightly closer
 // one. Learn each route separately and forget it after a short absence.
 for(const shoal of g.schools){
  shoal.recall=1-MathUtils.smoothstep(t-shoal.last,12,55)
  shoal.cost=1-shoal.recall*shoal.result*.22
 }
 for(const a of g.members){
  if(!ready(a,t)||!supported(g.members,a,t))continue
  const radius=5.5+2*a.length,ux=cos(a.heading),uz=-sin(a.heading)
  for(const shoal of g.schools){
   let blocked=0
   for(const f of shoal.fish){
    const d2=a.pos.distanceToSquared(f.pos)
    if(d2>radius*radius||d2*shoal.cost>=best||!target(a,f,t))continue
    const x=f.pos.x-a.pos.x,z=f.pos.z-a.pos.z,y=f.pos.y-a.pos.y
    // Give a clear, level approach priority over a tight reversal.
    const score=shoal.cost*(d2+1.5*y*y+max(0,-(ux*x+uz*z))*3)
    if(score>=best)continue
    // Bound terrain lookups even when a whole shoal is behind a ledge.
    if(!clearSight(a.pos,f.pos,g.bed)){
     if(++blocked===3)break
     continue
    }
    best=score;driver=a;edge=f;school=shoal
   }
  }
 }
 if(!driver)return
 const dx=edge.pos.x-driver.pos.x,dz=edge.pos.z-driver.pos.z,d=hypot(dx,dz)
 g.x=d>.05?dx/d:cos(driver.heading)
 g.z=d>.05?dz/d:-sin(driver.heading)
 g.school=school
 g.start=t
 g.checkAt=t+.18
 g.end=t+5.2+1.8*driver.seed
 g.nearMiss=false
 g.adjust=school.recall*school.adjust
 g.note=school.recall<.25?null:school.result>0?'Returning to a shoal where the group fed.':
  g.adjust<0?'Closing in earlier after a near miss.':'Aiming farther ahead after the shoal got away.'
 assign(g,driver,edge,0,'Driving the shoal')

 // Recruit neighbours already on the appropriate side. Each pursues
 // a separate edible fish on the same local patch of the shoal.
 for(let i=1;i<g.slots.length;i++){
  let partner,prey,flank
  best=Infinity
  for(const a of g.members){
   if(a.groupHunt||!ready(a,t)||a.pos.distanceToSquared(driver.pos)>16)continue
   const lateral=g.x*(a.pos.z-driver.pos.z)-g.z*(a.pos.x-driver.pos.x)
   const side=i===3?0:i===2?-g.slots[1].side:Math.sign(lateral)||1
   const cross=max(0,-side*lateral)
   let blocked=0
   for(const f of school.fish){
    const d2=a.pos.distanceToSquared(f.pos)
    if(d2>64||d2>=best||f.pos.distanceToSquared(edge.pos)>10||
       g.targets.has(f)||!target(a,f,t))continue
    const offset=g.x*(f.pos.z-edge.pos.z)-g.z*(f.pos.x-edge.pos.x)
    const score=d2+3*cross*cross+2*(offset-side*.9)**2
    if(score>=best)continue
    if(!clearSight(a.pos,f.pos,g.bed)){
     if(++blocked===3)break
     continue
    }
    best=score;partner=a;prey=f;flank=side
   }
  }
  if(!partner)break
  assign(g,partner,prey,flank,flank?'Flanking the shoal':'Intercepting')
 }
}

function assign(g,a,prey,side,role){
 const tactic=g.slots[g.team.length]
 tactic.side=side
 tactic.prey=prey
 tactic.role=role
 tactic.note=g.note
 a.groupHunt=tactic
 g.targets.add(prey)
 g.team.push(a)
}

function steer(g,a,i,t){
 const {prey,aim,side}=a.groupHunt
 const d=a.pos.distanceTo(prey.pos)
 // A fish slipping past the tail never came close to a bite.
 if(!g.nearMiss&&d<a.length)
  g.nearMiss=mouthPoint(a,jaw).distanceToSquared(prey.pos)<(.36*a.length)**2
 const lead=max(0,(d-.44*a.length)/max(.5,a.profile.burst))
 // One fish drives straight through, two fan out and a fourth cuts
 // across the escape route. Fold in for real mouth contact at the end.
 const early=max(0,-g.adjust),ahead=max(0,g.adjust)
 const open=MathUtils.smoothstep(d,(.65+.48*early)*a.length,1.2+1.5*a.length+.8*early)*
            MathUtils.smoothstep(g.end-t,.4,2)
 const horizon=(i===0?.42:side?.82:1.32)+.47*ahead
 aim.copy(prey.pos).addScaledVector(prey.vel,min(lead,horizon)*(1-.38*early))
 const across=side*(.6+a.length)*open,along=i===0?0:open*(side?.28:1.1)
 aim.x+=g.x*along-g.z*across
 aim.z+=g.z*along+g.x*across
 aim.y+=open*a.length*(i===0?-.28:side?.16:.45)
 a.groupHunt.drive=1-open*(i===0?.18:.1)
}

function learn(g,t,fed){
 const school=g.school
 school.last=t
 school.result=fed?1:-1
 // Keep a successful setup. If the group reached striking range but
 // overshot, fold in earlier. If it never caught up, extend its lead.
 school.adjust=fed?g.adjust:.33*g.adjust+(g.nearMiss?-.67:.67)
}

function pursue(g,t){
 const team=g.team,driver=team[0]
 const check=t>=g.checkAt
 if(check)g.checkAt=t+.18
 let escaped=false
 for(let i=team.length-1;i>=0;i--){
  const a=team[i],f=a.groupHunt.prey
  if(f.dead&&a.lastMeal>=g.start){
   learn(g,t,true)
   return false
  }
  if(ready(a,t)&&target(a,f,t)&&(!check||clearSight(a.pos,f.pos,g.bed))){
   if(a.pos.distanceToSquared(f.pos)<81)continue
   escaped=true
  }
  a.groupHunt=null
  team.splice(i,1)
 }
 // A disturbance or a pilot taking control says nothing about whether
 // the approach worked. Count only a full pass or a real escape.
 if(team.length<2||t>=g.end){
  if(team.length>=2||escaped)learn(g,t,false)
  return false
 }
 if(driver!==team[0]){
  // Prefer a central interceptor to pulling a hunter across the shoal.
  const i=team.findIndex(a=>!a.groupHunt.side)
  if(i>0){
   const leader=team[i]
   team[i]=team[0]
   team[0]=leader
  }
  const tactic=team[0].groupHunt
  tactic.side=0
  tactic.role='Driving the shoal'
  tactic.note='Taking over the lead as a partner breaks away.'
 }
 for(let i=team.length-1;i>0;i--){
  if(team[i].pos.distanceToSquared(team[0].pos)<36)continue
  team[i].groupHunt=null
  team.splice(i,1)
 }
 if(team.length<2)return false
 for(let i=0;i<team.length;i++)steer(g,team[i],i,t)
 return true
}

function release(g){
 for(const a of g.team)a.groupHunt=null
 g.team.length=0
 g.targets.clear()
}

export function groupHunt(fish,bed){
 const routes=new Map(),packs=[]
 for(const a of fish){
  if(!(a.schoolId>=0))continue
  const key=a.id+'/'+a.schoolId
  if(!routes.has(key))routes.set(key,[])
  routes.get(key).push(a)
 }
 for(const members of routes.values()){
  if(members.length<2||!hunters.has(members[0].id))continue
  const schools=[]
  // Body lengths stay fixed for a dive. Skip whole routes whose fish
  // cannot be taken even by the largest member of this group.
  const largest=members.reduce((a,b)=>a.length>b.length?a:b)
  for(const group of routes.values()){
   if(group.length<2||!inDiet(largest,group[0]))continue
   const edible=group.filter(f=>fitsMouth(largest,f))
   if(edible.length>=2)schools.push({fish:edible,last:-Infinity,result:0,adjust:0})
  }
  const slots=Array.from({length:4},()=>({aim:new Vector3()}))
  if(schools.length)packs.push({members,schools,slots,bed,team:[],targets:new Set(),next:0})
 }
 function update(t,h){
  if(!(h>0))return
  for(const g of packs){
   const team=g.team
   if(!team.length){
    if(t<g.next)continue
    g.next=t+.3+.17*g.members[0].seed
    start(g,t)
    if(!team.length)continue
   }
   const driver=team[0],formed=team.length>=2
   if(!formed||!pursue(g,t)){
    if(formed)g.next=t+3+2*driver.seed
    release(g)
   }
  }
 }
 function plan(a,t,fear){
  const tactic=a.groupHunt
  return tactic&&fear<.1&&ready(a,t)&&target(a,tactic.prey,t)?tactic:null
 }
 // A culled coastal group must not emit a stale alarm or mistake time
 // spent asleep for a chase. Earlier outcomes still fade by the clock.
 function suspend(){
  for(const g of packs)if(g.team.length)release(g)
 }
 return {update,plan,suspend}
}
