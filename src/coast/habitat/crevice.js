import * as T from '../../../vendor/three/three.module.js'
import {asset} from '../../library.js'

const {abs,ceil,exp,max,min,PI,sin}=Math
const {clamp,smoothstep}=T.MathUtils

function sight(from,to,probe,clear){
 const steps=ceil(from.distanceTo(to)/.11)
 for(let i=1;i<steps;i++)if(!clear(probe.lerpVectors(from,to,i/steps),.012))return false
 return true
}

// Look along the route for sheltered surfaces the diver can inspect.
// The little squat lobsters can cling to the steep sides of a fissure.
function shelves({site,anchors,rand}){
 const route=(site.route??[]).map(p=>new T.Vector3(...p))
 if(site.eye&&route.length){
  const eye=new T.Vector3(...site.eye)
  if(!route[0].equals(eye))route.unshift(eye)
 }
 const path=route.slice(1).map((p,i)=>new T.Line3(route[i],p))
 const target=new T.Vector3(...(site.target??[site.x,site.top,site.z]))
 const probe=new T.Vector3(),list=[]
 for(const anchor of anchors){
  const {p,n,shade}=anchor
  if(n.y<-.47||p.y> -2)continue
  let d2=Infinity
  const view=target.clone()
  for(const leg of path){
   leg.closestPointToPoint(p,true,probe)
   const d=p.distanceToSquared(probe)
   if(d<d2){d2=d;view.copy(probe)}
  }
  const front=view.clone().sub(p),d=front.length()
  if(d<.2||front.dot(n)<-.2*d)continue
  front.projectOnPlane(n)
  if(front.lengthSq()<.001)continue
  front.normalize().applyAxisAngle(n,.86*(rand()-.5))
  const side=new T.Vector3().crossVectors(front,n)
  list.push({anchor,front,side,view,cost:d+4*shade+rand()*.55})
 }
 return list.sort((a,b)=>a.cost-b.cost)
}

// Distances in body lengths. Probe both rows of feet through a short
// tail-first retreat, leaving a wider sweep for the claws and feelers.
function fit({anchor,front,side},L,squat,probe,clear){
 const {p,n}=anchor
 function open(x,y,z,r){
  probe.copy(p).addScaledVector(front,x*L).addScaledVector(n,y*L).addScaledVector(side,z*L)
  return clear(probe,r*L)
 }
 const feet=squat ? .63 : .35
 for(const sign of [-1,1]){
  for(const x of [-.54,0,.4]){
   if(!open(x,.083,sign*feet,.078)||open(x,-.04,sign*feet,0))return false
  }
  const claw=sign*(squat ? .4 : .24)
  if(!open(.59,.15,claw,.14)||!open(squat?1.12:.87,.15,claw,.14))return false
  if(!open(squat?1.34:1.18,.41,sign*(squat ? .93 : .43),.31))return false
 }
 for(let i=-3;i<=2;i++)if(!open(.219*i,.19,0,.185))return false
 return true
}

export function crevice(env){
 const {add,clear,select,rand}=env
 const candidates=shelves(env),list=[]
 const probe=new T.Vector3(),head=new T.Vector3()
 function populate(id,count){
  const squat=id==='spiny-squat-lobster',size=asset(id,'low').size
  const options=[]
  for(const place of candidates){
   const {anchor,front,side}=place,{p,n,shade}=anchor
   if(!squat&&(n.y<.76||p.y< -40||p.y> -4))continue
   const scale=.72+rand()*.31,L=size*scale
   // Reward nearby walls, especially a low roof or a stone behind the tail.
   const wall=(x,y,z)=>!clear(probe.copy(p).addScaledVector(front,x*L)
    .addScaledVector(n,y*L).addScaledVector(side,z*L),.49*L)
   const cover=wall(-.3,1.31,0)||wall(-1.51,.77,0)?4:
    wall(-1,.74,1.35)||wall(-1,.74,-1.35)?2.7:wall(-2.3,.72,0)?1.8:0
   if(!cover&&shade>.79)continue
   options.push({...place,scale,L,cost:place.cost-cover})
   if(options.length>=76)break
  }
  options.sort((a,b)=>a.cost-b.cost)
  for(const place of options){
   const {anchor,front,side,scale,L,view}=place
   if(!fit(place,L,squat,probe,clear))continue
   head.copy(anchor.p).addScaledVector(anchor.n,.24*L).addScaledVector(front,.35*L)
   if(!sight(head,view,probe,clear))continue
   if(!select(1,a=>a===anchor,1.6*L).length)continue
   const home=anchor.p.clone().addScaledVector(anchor.n,.006*L)
   const a=add(id,home.x,home.y,home.z,scale)
   a.mat.makeBasis(front,anchor.n,side).scale(new T.Vector3().setScalar(scale)).setPosition(home)
   a.tint=(rand()-.5)*.052
   a.shade=(anchor.shade-1)*.56
   a.activity='Watching from shelter'
   a.pose[0]=a.pose[2]=2*PI*rand()
   list.push({a,L,home,front,n:anchor.n,squat,pace:.84+.32*rand(),reach:0,alarm:0,peak:0,scan:0})
   if(--count===0)break
  }
 }
 populate('lobster',1)
 populate('spiny-squat-lobster',2+Math.floor(4*rand()))

 return ({paused,dt,diving,air,sub,camera,diverSpeed=0})=>{
  if(paused||air||!(dt>0))return
  const visitor=sub?.pos??(diving?camera.position:null)
  for(const c of list){
   const {a,L,home,front,n,squat}=c
   if(a.dead||a.absent||a.alive===false||camera.position.distanceToSquared(home)>50**2)continue
   // Sense from the same point through a retreat. Otherwise the animal's
   // own movement can look like a fresh approach by a stationary diver.
   head.copy(home).addScaledVector(front,.35*L).addScaledVector(n,.24*L)
   const range=(squat ? .68 : 1.42)+.17*min(2,diverSpeed)
   const gap=visitor?head.distanceTo(visitor)-(sub?.radius??0):Infinity
   c.scan-=dt
   if(gap>range){
    c.scan=c.peak=0
    c.seen=false
   }else if(c.scan<=0){
    c.scan=.15
    c.seen=sight(head,visitor,probe,clear)
   }
   const risk=c.seen?1-smoothstep(gap,.14,range):0
   c.alarm*=exp(-dt*.57)
   if(risk>c.peak+.035)c.peak=c.alarm=risk
   const guard=max(c.alarm,.44*risk*risk)
   const pose=a.pose
   pose[2]+=dt*c.pace
   const feed=smoothstep(sin(.59*pose[2]+.51*sin(.27*pose[2])),.45,.94)
   const lift=guard>.12?-guard:feed*(.46+.19*sin(4.1*pose[2]))
   pose[3]+=(lift-pose[3])*(1-exp(-dt*10))
   const target=-.24*smoothstep(guard,.1,.68)
   const step=clamp((target-c.reach)*(1-exp(-dt*7)),-dt*(squat?1.3:.73),dt*.105)
   c.reach+=step
   a.pos.copy(home).addScaledVector(front,c.reach*L)
   a.mat.setPosition(a.pos)
   pose[0]+=2*PI*step/.24
   pose[1]+=(min(1,abs(step)*8/dt)-pose[1])*(1-exp(-dt*14))
   a.activity=step<-.06*dt?'Backing into shelter':guard>.12?'On guard':
    step>.025*dt?'Peering out':pose[3]>.2?'Feeding':'Watching from shelter'
  }
 }
}
