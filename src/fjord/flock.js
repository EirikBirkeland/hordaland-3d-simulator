import {Vector3} from '../../vendor/three/three.module.js'
import {inDiet,fitsMouth,underCover,preyPreference} from './ecology/diet.js'
import {mouthPoint} from './feeding.js'

// Sparse cells in world metres. Pack signed coordinates with ample room
// either side of the fjord. Adjacent cells differ by 1, 512 or 512².
const key=(x,y,z)=>x+512*(z+512*y)
const offsets=[]
for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++)offsets.push(key(x,y,z))
const cell=(p,width)=>key(Math.floor(p.x/width),Math.floor(p.y/width),Math.floor(p.z/width))
const local=2.5, sight=10
const jaw=new Vector3()

// Reuse the buckets. The wider grid groups animals by species so a large
// shoal can be skipped in one step when looking for a predator or prey.
function grid(width,bySpecies){
  const bins=new Map(), pool=[]
  let used=0
  function clear(){
    bins.clear()
    for(let i=0;i<used;i++)pool[i].items.length=0
    used=0
  }
  function add(a){
    const k=cell(a.pos,width)
    const first=bins.get(k)
    let b=first
    if(bySpecies)while(b && b.id!==a.id)b=b.next
    if(!b){
      b=pool[used]??={items:[]}
      used++
      b.id=a.id
      b.next=first
      bins.set(k,b)
    }
    b.items.push(a)
  }
  return {bins,clear,add}
}

// Test the two most promising approaches against the seabed. Even a whole
// school behind a ledge costs at most two short sight lines per hunter.
function shortlist(){
  let best,next,first,second
  function clear(){
    best=next=null
    first=second=Infinity
  }
  function offer(fish,cost){
    if(cost>=second)return
    if(cost<first){
      next=best;second=first
      best=fish;first=cost
    }else{
      next=fish;second=cost
    }
  }
  function pick(p,bed){
    if(!best || clearSight(p,best.pos,bed))return best
    return next && clearSight(p,next.pos,bed)?next:null
  }
  return {clear,offer,pick}
}

export function clearSight(p,q,bed){
  if(!bed)return true
  const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,span=x*x+z*z
  const steps=span>16?6:span>2.25?4:2
  for(let i=1;i<steps;i++){
    const f=i/steps
    if(bed(p.x+f*x,p.z+f*z)>=p.y+f*y)return false
  }
  return true
}

function targets(a,bins,out,scan,skipPrey){
  const {t,bed,tracked,threat,prey}=scan
  const p=a.pos, k=cell(p,sight), track=tracked.get(a)
  // A coastal shoal can sleep between visits. Don't resume an old chase
  // after a gap in sightings, even when the same animals are nearby.
  const prior=track&&t<=track.time+.35?track.prey:null
  const searching=!a.dead&&!a.pilot&&!a.sheltering&&!a.cleaning&&!(a.fedUntil>t)&&
    (a.arrivedAt==null||t>=a.arrivedAt+2)
  const burst=Math.max(.3,a.profile.burst??0),close=(.2*(a.length??a.size))**2
  if(searching)mouthPoint(a,jaw)
  threat.clear()
  prey.clear()
  for(let i=0;i<offsets.length;i++){
    for(let b=bins.get(k+offsets[i]);b;b=b.next){
      const other=b.items[0]
      const hunted=inDiet(other,a), hunting=searching&&inDiet(a,other)
      if(!hunted && !hunting)continue
      for(let j=0;j<b.items.length;j++){
        const fish=b.items[j]
        if(fish===a || fish.absent || fish.dead || fish.alive===false || underCover(fish))continue
        const q=fish.pos, x=q.x-p.x, y=q.y-p.y, z=q.z-p.z
        const d=x*x+y*y+z*z
        if(d>=sight*sight)continue
        const v=fish.vel
        if(hunted && fitsMouth(fish,a)){
          // Use the swimmer's alarm radius. A larger, closing predator
          // may pose more danger than a near one already turning away.
          const reach=Math.max(1.5,a.profile.alert??0,2.5*(fish.length??fish.size))
          if(d<reach*reach){
            const radial=v?x*(v.x-a.vel.x)+y*(v.y-a.vel.y)+z*(v.z-a.vel.z):0
            threat.offer(fish,(d+Math.max(-.35*d,Math.min(.35*d,.4*radial)))/(reach*reach))
          }
        }
        if(hunting && fish!==skipPrey && !fish.pilot && !fish.guest && fitsMouth(a,fish)){
          // Anything at the jaws takes precedence over a predicted intercept.
          // Outside that envelope favour level, closing passes and resist
          // switching between two nearly equally accessible schoolmates.
          const gap=jaw.distanceToSquared(q)
          if(gap<=close){prey.offer(fish,gap);continue}
          const lead=v?Math.min(.5,Math.sqrt(gap)/burst):0
          const dx=q.x-jaw.x+(v?v.x*lead:0)
          const dy=q.y-jaw.y+(v?v.y*lead:0)
          const dz=q.z-jaw.z+(v?v.z*lead:0)
          let cost=.5*(gap+dx*dx+1.8*dy*dy+dz*dz)
          if(x*(jaw.x-p.x)+y*(jaw.y-p.y)+z*(jaw.z-p.z)<0)cost*=1.8
          if(fish===prior)cost*=.72
          if(a.meal)cost/=preyPreference(a,fish,t)
          prey.offer(fish,close+cost)
        }
      }
    }
  }
  out.threat=threat.pick(p,bed)
  out.prey=prey.pick(p,bed)
  if(track){track.prey=out.prey;track.time=t}
  else if(out.prey)tracked.set(a,{prey:out.prey,time:t})
}

export function flock(bed){
  const near=grid(local,false), far=grid(sight,true)
  const scan={bed,t:0,tracked:new WeakMap(),threat:shortlist(),prey:shortlist()}
  function index(fish,t=Infinity){
    scan.t=t
    near.clear()
    far.clear()
    for(const a of fish){
      if(a.absent || a.dead || a.alive===false || a.awake===false || a.visibility===0){
        scan.tracked.delete(a)
        continue
      }
      near.add(a)
      // Recruits can rejoin formation before their two-second fade ends.
      if(a.arrivedAt==null || t>=a.arrivedAt+2)far.add(a)
    }
  }
  function sense(a,out,skipPrey){
    targets(a,far.bins,out,scan,skipPrey)
    const p=a.pos, v=a.vel, k=cell(p,local)
    const {cruise}=a.profile, school=a.schoolId>=0?a.profile.school:0
    const length=a.length??a.size
    const radius=Math.min(local,1.3+4*length)
    let sx=0,sy=0,sz=0,cx=0,cy=0,cz=0,vx=0,vy=0,vz=0,total=0
    for(let i=0;i<offsets.length;i++){
      const bucket=near.bins.get(k+offsets[i])
      if(!bucket)continue
      // Bound the steering work in dense bait balls. A stable offset gives
      // each fish its own neighbours without re-rolling a sample every tick.
      const items=bucket.items, n=items.length, count=Math.min(n,32)
      let j=n>count?Math.floor(a.seed*n)%n:0
      for(let m=0;m<count;m++){
        const b=items[j]
        if(++j===n)j=0
        if(a===b || b.absent || b.dead || b.alive===false)continue
        const x=b.pos.x-p.x, y=b.pos.y-p.y, z=b.pos.z-p.z
        const d2=x*x+y*y+z*z
        if(d2>=local*local)continue
        // Shallower bodies allow tighter vertical spacing than fore-aft.
        const space=Math.min(local,.045+.46*(length+(b.length??b.size)))
        const ellipsoid=d2+2*y*y
        if(ellipsoid<space*space){
          if(!ellipsoid){
            const angle=6.283185307*a.seed
            sx+=Math.cos(angle)
            sz+=Math.sin(angle)
          }else{
            const push=1/Math.sqrt(ellipsoid)-1/space
            sx-=x*push
            sy-=1.7*y*push
            sz-=z*push
          }
        }
        if(!school || a.schoolId!==b.schoolId || a.id!==b.id || d2>=radius*radius)continue
        const fade=1-d2/(radius*radius), w=fade*fade
        total+=w
        cx+=x*w;cy+=y*w;cz+=z*w
        vx+=b.vel.x*w;vy+=b.vel.y*w;vz+=b.vel.z*w
      }
    }
    // Close spacing takes priority. Limit its magnitude independently so
    // a sudden compression cannot propel a fish at the sum of all forces.
    const repel=cruise*1.65/Math.max(.58,Math.sqrt(sx*sx+sy*sy+sz*sz))
    const weight=school/Math.max(.6,total)
    const gather=weight*1.65*cruise/radius
    const align=weight*.82
    out.x=sx*repel+cx*gather+(vx-v.x*total)*align
    out.y=sy*repel+cy*gather+(vy-v.y*total)*align
    out.z=sz*repel+cz*gather+(vz-v.z*total)*align
    return out
  }
  return {index,sense}
}
