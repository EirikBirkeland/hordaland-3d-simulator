import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,abs,max,min,sqrt,exp,PI}=Math
// Footprint radius in metres, shape key in pilotBenthicGLSL, phase rate
// and effort. Use the same local deformations as the controllable animals.
// A mussel model already contains several adjoining shells.
const forms={
 'mussel':[.057,14,.14,0], 'scallop':[.07,2,.21,.08],
 'starfish':[.128,3,.17,.2], 'sunstar':[.146,3,.13,.2], 'brittle-star':[.077,3,1.16,.38],
 'edible-urchin':[.073,5,1.26,.38], 'green-urchin':[.048,5,1.49,.38],
 'plumose':[.09,10,1.28,.44], 'dahlia-anemone':[.064,10,.92,.44],
 'dead-mans-fingers':[.082,16,.11,0], 'sea-cucumber':[.123,6,.22,.36]
}

// The chart has no substrate layer. Use depth and gradient as proxies.
// Keep starfish around the edges of shallow shell beds and small plumose
// clones close to a larger individual on projecting stone.
function community(depth,flat,pier,r){
 if(depth>33){
  if(flat>.92)return ['sea-cucumber','brittle-star','sea-cucumber','sunstar']
  return r<.5?['brittle-star','brittle-star','sunstar']:['plumose','plumose','brittle-star']
 }
 if(depth<6&&r<(pier ? .6 : .35))return ['mussel','mussel','mussel','starfish']
 if((pier&&r<.87)||flat<.76)return ['plumose','plumose','dead-mans-fingers','sunstar']
 if(flat>.956&&depth>7)return ['scallop','brittle-star','scallop','starfish']
 if(depth<10)return ['green-urchin','dahlia-anemone','edible-urchin','starfish']
 return ['edible-urchin','dead-mans-fingers','plumose','brittle-star']
}

export function sessile(env){
 const {ctx,sites,height,valid,rand,add}=env
 const beds=env.shellBeds=[]
 const up=new T.Vector3(0,1,0),normal=new T.Vector3(),scale=new T.Vector3()
 const spin=new T.Quaternion(),tilt=new T.Quaternion()
 const patches=[]
 function settle(patch,id,x,z,s,yaw){
  const [radius,type,rate,effort]=forms[id],r=s*radius,y=height(x,z)
  if(y>-1.1||max(abs(x),abs(z))<50.3||!valid(x,y+r+.04,z,r))return false
  if(y>-7&&ctx?.green?.isClear?.(x,z,r)===false)return false
  if((id==='mussel'&&y< -6.5)||(id==='green-urchin'&&y< -11))return false
  for(const {a,radius} of patch.members){
   if((a.pos.x-x)**2+(a.pos.z-z)**2+(a.pos.y-y)**2<(radius+r)**2)return false
  }
  // Fit a plane at the animal's own scale. Skip sharp triangle seams
  // where a rigid shell or the tips of a star's arms would hang free.
  const l=height(x-r,z),h=height(x+r,z),n=height(x,z-r),b=height(x,z+r)
  normal.set(l-h,2*r,n-b).normalize()
  if(normal.y<.28||max(abs(l+h-2*y),abs(n+b-2*y))*normal.y>.062*r)return false
  if((id==='scallop'||id==='sea-cucumber')&&normal.y<.91)return false
  tilt.setFromUnitVectors(up,normal).multiply(spin.setFromAxisAngle(up,yaw))
  const a=add(id,x,y,z,s)
  a.mat.compose(a.pos,tilt,scale.setScalar(s))
  a.shade=patch.shade+.14*(rand()-.5)
  a.tint=.13*(rand()-.5)
  a.pose[1]=effort
  a.pose[2]=-type
  patch.members.push({a,radius:r,phase:rand()*2*PI,rate:rate*(.82+.37*rand()),closed:0})
  return true
 }
 function seed(list,quota,pier){
  if(!list?.length)return
  const attempts=quota*2
  for(let i=0;i<attempts&&quota>0;i++){
   const site=list[Math.floor(rand()*list.length)]
   const spread=site.eider&&i===0?0:2.8
   const x=site.x+spread*(rand()-.5),z=site.z+spread*(rand()-.5),y=height(x,z)
   if(y>-1.6||patches.some(p=>(p.x-x)**2+(p.z-z)**2<6))continue
   if(site.eider&&(y<=-6||ctx?.green?.isClear?.(x,z,.18)===false))continue
   normal.set(height(x-.25,z)-height(x+.25,z),.5,height(x,z-.25)-height(x,z+.25)).normalize()
   const pool=community(-y,normal.y,pier,site.eider?0:rand())
   const heading=Math.atan2(normal.x,-normal.z)+.68*(rand()-.5)
   const c=cos(heading),d=sin(heading),patch={x,y,z,members:[],shade:-.14+.2*rand(),last:0}
   // Pick a dominant species from the first three entries. The fourth,
   // if present, appears only in the fringe.
   const main=pool[Math.floor(rand()*3)]
   const shells=main==='mussel',plumes=main==='plumose'
   const count=min(quota,Math.floor((shells?9:4)+rand()*(shells?7:5)))
   // Elliptical patches run along depth contours. Leave a loose fringe
   // of smaller recruits or associated grazers around the core.
   for(let j=0;j<count;j++){
    const fringe=shells&&j===count-1
    const id=j<count*.65 ? main : fringe ? 'starfish' : pool[Math.floor(rand()*pool.length)]
    const s=(.69+.52*rand())*(plumes&&j&&id===main ? .71 : 1)
    for(let k=0;k<5;k++){
     const a=rand()*PI*2,r=(.22+.78*sqrt(rand()))*(shells ? .28 : plumes ? .42 : .86)
     const u=1.25*r*cos(a),v=.65*r*sin(a)
     if(settle(patch,id,x+u*c-v*d,z+u*d+v*c,s,rand()*2*PI))break
    }
   }
   if(patch.members.length){
    patches.push(patch)
    quota-=patch.members.length
    if(shells&&patch.members.filter(m=>m.a.id==='mussel').length>=3)beds.push({x,y,z})
    if(site.eider)return
   }
  }
 }
 // Feeding grounds shared by diving eiders and scavenging shore crabs.
 for(const [x,z] of [[75,-43],[78,-231],[274,99]])seed([{x,z,eider:true}],14,false)
 seed(sites.pier,240,true)
 seed(sites.wreck,140,false)
 seed(sites.shore,480,false)
 seed(sites.reef,590,false)
 seed(sites.open,145,false)
 seed([[-442,-390],[-443,-387],[-448,-396],[-437,-400],[-447,-405],[-434,-378],[-452,-362]].map(([x,z])=>({x,z})),72,false)

 // Disturbance is a brief pulse of water from a passing diver or hull.
 // A probing eider closes only the cluster its bill reached.
 return ({camera,clock,dt,diving,paused,air,sub,diverSpeed=0})=>{
  if(paused||air||!(dt>0))return
  const eye=camera.position
  const visitor=sub?.pos??(diving?eye:null)
  const wave=visitor&&diverSpeed>.12&&diverSpeed<7
  const radius2=(.68+(sub?.radius??0))**2
  for(const patch of patches){
   if((patch.x-eye.x)**2+(patch.z-eye.z)**2+(patch.y-eye.y)**2>18**2)continue
   const elapsed=max(0,clock-patch.last)
   patch.last=clock
   for(const m of patch.members){
    const {a,phase,rate}=m
    if(a.pilot)continue
    const p=a.pose,kind=-p[2]
    p[0]=(clock*rate+phase)%(2*PI)
    if(kind===10||kind===14){
     const probe=kind===14&&clock-a.lastProbe<.4
     const disturbed=probe||wave&&visitor.distanceToSquared(a.pos)<radius2
     m.closed*=exp(-elapsed*.105)
     if(disturbed)m.closed+=(1-m.closed)*(1-exp(-min(dt,.1)*(probe?17:5.2)))
     p[3]=m.closed*.83
     if(kind===10)a.activity=disturbed?'Retracting':m.closed>.1?'Extending':'Extended'
     else a.activity=m.closed>.1?'Closing valves':'Filter feeding'
    }else if(kind===16)p[3]=.06+.045*sin(p[0])
   }
  }
 }
}
