import * as T from '../../../vendor/three/three.module.js'
import {current} from '../../fjord/current.js'

const {min,max,sin,cos,PI}=Math
const tau=2*PI
// Guide model radius (including spines or arm tips), pose key, rate,
// effort and local abundance limits in arch, gallery, wall, sill, rift.
const forms=[
 ['sea-cucumber',.134,6,.32,.39,[1,0,0,5,0],a=>a.p.y<-22&&a.n.y>.91],
 ['sunstar',.154,3,.16,.21,[3,0,5,3,1],a=>a.n.y>-.28&&a.n.y<.75],
 ['starfish',.134,3,.21,.25,[0,6,1,0,4],a=>a.n.y>.28&&a.p.y>-18],
 ['feather-star',.098,4,.69,.35,[7,0,6,9,0],a=>a.p.y<-20&&a.n.y>-.35],
 ['green-urchin',.053,5,1.51,.41,[0,9,0,0,6],a=>a.p.y>-11&&a.n.y>.1&&a.shade>.65],
 ['edible-urchin',.078,5,1.22,.36,[5,6,9,3,7],a=>a.p.y>-40&&a.n.y>-.15&&a.shade>.52],
 ['red-cushion-star',.063,3,.19,.17,[6,4,4,3,7],a=>a.n.y<.65],
 ['brittle-star',.085,3,1.18,.51,[8,4,5,7,8],a=>a.shade<.82],
 ['violet-slug',.015,9,.58,.34,[1,0,1,0,0],a=>a.p.y<-10&&a.p.y>-26&&a.n.y>-.3&&a.shade>.46]
]

// Prefer inspectable faces along the swim, leaving some animals further
// into the recesses. Each species can find its own depth and inclination.
function banks(site,anchors,rand){
 const route=[site.eye,...(site.route??[site.target])].filter(Boolean).map(p=>new T.Vector3(...p))
 const path=route.slice(1).map((p,i)=>new T.Line3(route[i],p)).filter(l=>l.distanceSq()>0)
 const delta=new T.Vector3()
 return anchors.map(anchor=>{
  let cost=12
  for(const leg of path){
   leg.closestPointToPoint(anchor.p,true,delta).sub(anchor.p)
   cost=min(cost,delta.length()-2*delta.normalize().dot(anchor.n))
  }
  return {anchor,cost:cost+rand()*6}
 }).sort((a,b)=>a.cost-b.cost)
}

export function grazers({site,anchors,rand,select,clear,add}){
 const zone=['arch','gallery','wall','sill','rift'].indexOf(site.id)
 const surfaces=banks(site,anchors,rand),animals=[]
 const probe=new T.Vector3(),scale=new T.Vector3()
 // A single triangle supports the full footprint. Test for encroaching
 // neighbours at the rim too, especially where slabs intersect.
 function fits({p,q,inradius},r){
  if(!(r<=inradius)||p.y>-.4)return false
  for(let j=0;j<8;j++){
   const angle=tau*j/8
   probe.set(r*cos(angle),.04,r*sin(angle)).applyQuaternion(q).add(p)
   if(!clear(probe,.0399))return false
  }
  return true
 }
 const flow=new T.Vector3()
 for(const [id,radius,type,rate,effort,limits,suitable] of forms){
  let count=limits[zone]
  const grazer=type===5,filter=type===4||id==='brittle-star'
  for(const {anchor} of surfaces){
   if(!count)break
   if(!suitable(anchor))continue
   const {p,n,q,shade}=anchor
   // The same upstream faces used by the branched hydroids.
   if(type===9){
    current(p.x,p.y,p.z,0,flow).normalize()
    if(n.dot(flow)>=-.32||!clear(probe.copy(p).addScaledVector(flow,-.34),.09))continue
   }
   const size=.71+.4*rand(),r=radius*size
   const roam=grazer?max(0,min(.038,anchor.inradius-r)):0
   if(!fits(anchor,r+roam))continue
   if(!select(1,a=>a===anchor,r+roam+.02).length)continue
   const home=p.clone().addScaledVector(n,.00012)
   const a=add(id,home.x,home.y,home.z,size)
   a.mat.compose(a.pos,q,scale.setScalar(size))
   a.tint=.15*(rand()-.5)
   a.shade=.64*(shade-1)+.09*(rand()-.5)
   a.pose[0]=tau*rand()
   a.pose[1]=effort
   a.pose[2]=-type
   a.activity=grazer?'Grazing':filter?'Suspension feeding':type===6?'Deposit feeding':'Exploring'
   animals.push({a,home,q,n,roam,filter,phase:a.pose[0],rate:rate*(.81+.38*rand()),effort})
   count--
  }
 }

 return ({clock,paused,air,camera})=>{
  if(air||paused)return
  for(const {a,home,n,q,roam,filter,phase,rate,effort} of animals){
   if(a.pilot||a.dead||a.absent||a.alive===false||camera.position.distanceToSquared(home)>20**2)continue
   const t=clock*rate
   a.pose[0]=(phase+t)%tau
   if(filter){
    // Only flow across the rock reaches the feeding fan side-on.
    current(home.x,home.y,home.z,clock,flow)
    flow.addScaledVector(n,-flow.dot(n))
    a.pose[1]=effort*(.49+min(.92,flow.length()*8))
   }else if(roam>0){
    // Tube-foot movement stays within a few centimetres of the anchor,
    // slow enough to see a change between two passes through the cave.
    const x=.76*roam*sin(.024*t),z=.61*roam*sin(.037*t+phase)*sin(.017*t)
    a.pos.set(x,0,z).applyQuaternion(q).add(home)
    a.mat.setPosition(a.pos)
   }
  }
 }
}
