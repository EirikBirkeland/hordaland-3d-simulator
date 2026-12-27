import * as T from '../../../vendor/three/three.module.js'
import {current} from '../../fjord/current.js'

const {sin,cos,PI,min,max,exp}=Math
const {smoothstep}=T.MathUtils
const tau=2*PI
// Local radii, heights and pose keys for the three guide models.
const forms=[
 {id:'plumose',foot:.068,r:.13,h:.145,kind:10,flex:.62,rate:1.13},
 {id:'dead-mans-fingers',foot:.039,r:.105,h:.115,kind:16,flex:.15,rate:.16},
 {id:'dahlia-anemone',foot:.047,r:.073,h:.08,kind:10,flex:.22,rate:.81}
]
const budgets={arch:[33,14,0],gallery:[17,8,14],wall:[19,35,0],sill:[26,16,0],rift:[23,10,9]}

// Favour surfaces facing the passage. Retain some groups farther from
// the route for divers exploring the back of the formation.
function banks(site,anchors,rand){
 const points=[site.eye,...(site.route??[site.target])].filter(Boolean).map(p=>new T.Vector3(...p))
 const path=points.slice(1).map((p,i)=>new T.Line3(points[i],p)).filter(line=>line.distanceSq()>0)
 const v=new T.Vector3(),eye=points[0]
 const look=site.target&&eye?new T.Vector3(...site.target).sub(eye).normalize():null
 return anchors.map(a=>{
  let d=10
  for(const line of path){
   line.closestPointToPoint(a.p,true,v).sub(a.p)
   d=min(d,v.length()-.95*v.normalize().dot(a.n))
  }
  if(look){
   const distance=v.subVectors(a.p,eye).length()
   const front=smoothstep(v.normalize().dot(look),.64,.91)
   d-=3.5*front*(1-smoothstep(distance,7,14))*smoothstep(-a.n.dot(v),-.2,.55)
  }
  return {a,score:d+rand()*4-7*min(.24,a.inradius??0)}
 }).sort((l,r)=>l.score-r.score)
}

export function plumes({site,anchors,add,rand,select,clear}){
 const animals=[],surfaces=banks(site,anchors,rand)
 const up=new T.Vector3(0,1,0),spin=new T.Quaternion(),q=new T.Quaternion()
 const probe=new T.Vector3(),scale=new T.Vector3(),offset=new T.Vector3()
 function supported(a,root,r){
  const {n,q}=a
  if(clear(probe.copy(root).addScaledVector(n,-.001),0)||
    !clear(probe.copy(root).addScaledVector(n,.001),0))return false
  for(let k=0;k<8;k++){
   const t=k*tau/8
   probe.set(r*cos(t),-.002,r*sin(t)).applyQuaternion(q).add(root)
   if(clear(probe,0)||!clear(probe.addScaledVector(n,.004),0))return false
  }
  return true
 }
 for(const [i,form] of forms.entries()){
  let remaining=budgets[site.id][i]
  const plume=i===0,coral=i===1
  for(const {a} of surfaces){
   if(!remaining)break
   const {p,n,inradius,shade}=a
   if(plume&&n.y>.48)continue
   if(coral&&Math.abs(n.y)>.67)continue
   if(!plume&&!coral&&(p.y< -18||n.y<-.12))continue
   const s=.86+.43*rand()
   if(inradius<form.foot*s||!clear(probe.copy(p).addScaledVector(n,form.h*s),form.r*s))continue
   const count=min(remaining,plume?4+Math.floor(rand()*3):coral?2+Math.floor(rand()*3):1)
   const radius=count===1?form.r*s:.45*s
   if(!select(1,x=>x===a,radius).length)continue
   const tint=.17*(rand()-.5),start=tau*rand()
   const group=[]
   function attach(root,size){
    const b=add(form.id,root.x,root.y,root.z,size)
    q.copy(a.q).multiply(spin.setFromAxisAngle(up,tau*rand()))
    b.mat.compose(b.pos,q,scale.setScalar(size))
    b.shade=.68*(shade-1)+.12*(rand()-.5)
    b.tint=tint+.04*(rand()-.5)
    b.pose[0]=tau*rand()
    b.pose[2]=-form.kind
    b.activity=coral?'Filter feeding':'Extended'
    group.push(b)
    animals.push({b,n,size,form,phase:b.pose[0],rate:form.rate*(.91+.18*rand()),closed:0})
    remaining--
   }
   attach(p,s)
   // Clones settle in broken rings on the same plane. Beyond the
   // inscribed disk, test both sides of the foot for a continuation
   // of that face. Reject a lip even when its outer side is clear.
   for(let k=0;k<count*3&&group.length<count;k++){
    const angle=start+2.4*k+.6*rand(),size=s*(.48+.38*rand())
    const d=(form.r*(1+size/s)+.014+.075*rand())*s
    offset.set(d*cos(angle),0,d*sin(angle)).applyQuaternion(a.q).add(p)
    if(group.some(b=>b.pos.distanceToSquared(offset)<(form.r*(size+b.scale))**2))continue
    const margin=form.foot*size
    if(d+margin>inradius&&!supported(a,offset,margin))continue
    if(!clear(probe.copy(offset).addScaledVector(n,form.h*size),form.r*size))continue
    attach(offset,size)
   }
  }
 }

 const flow=new T.Vector3()
 let last
 return ({camera,clock,dt,paused,air,diving,diverSpeed=0})=>{
  if(paused||air||!(dt>0))return
  const eye=camera.position
  const pulse=diving?smoothstep(diverSpeed,.08,1.1):0
  const elapsed=last==null?dt:max(0,clock-last)
  last=clock
  for(const m of animals){
   const {b,n,size,form,rate,phase}=m
   if(b.pilot||b.dead||b.absent||b.alive===false)continue
   const p=b.pos,d2=p.distanceToSquared(eye),coral=form.kind===16
   // Reopen slowly, even while outside the close-up animation range.
   if(m.closed>0)m.closed*=exp(-elapsed*(coral ? .063 : .11))
   if(d2>22*22)continue
   const pose=b.pose
   let wash=0
   if(pulse&&d2<.64&&probe.subVectors(eye,p).dot(n)>0&&
      clear(probe.lerpVectors(p,eye,.5),.012)){
    wash=pulse*(1-smoothstep(d2,.09,.64))
    m.closed+=(1-m.closed)*(1-exp(-dt*wash*(coral?1.6:6)))
   }
   current(p.x,p.y,p.z,clock,flow)
   flow.addScaledVector(n,-flow.dot(n))
   pose[0]=(phase+clock*rate)%tau
   pose[1]=(.24+min(.48,flow.length()*3))*(1-m.closed)
   pose[3]=coral ? .06+.045*sin(pose[0])+.46*m.closed : .87*m.closed
   if(wash>.03)b.activity=coral?'Contracting':'Retracting'
   else if(m.closed>.1)b.activity='Extending'
   else b.activity=coral?'Filter feeding':'Extended'
   // Shear along the local Y axis only. The entire pedal disc stays
   // fixed to the face as water bends the column and ruffles the crown.
   flow.multiplyScalar(form.flex*(1-m.closed)).add(n).multiplyScalar(size)
   flow.toArray(b.mat.elements,4)
  }
 }
}
