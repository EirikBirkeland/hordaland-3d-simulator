import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,abs,PI}=Math
const ramp=T.MathUtils.smoothstep
const mica=new T.Color(0x302f33),quartz=new T.Color(0xd0c7b3)
const rust=new T.Color(0x894937),film=new T.Color(0x6b713a)

// Sweep a *single* broken section along strike. The face doubles back
// under the top bed, around the blind end of the joint and out again.
// Local +Z points out of the opening. The middle of the sill is a plane,
// shared by the mesh, the shrimp's feet and the paths under the overhang.
export function cleft(origin,yaw,rand){
 const frame=new T.Matrix4().makeRotationY(yaw).setPosition(origin)
 const world=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(frame)
 const jitter=()=>rand()-.5
 const half=.56+.105*rand(),phase=rand()*2*PI
 const pitch=.16*jitter(),dip=.34*jitter(),slip=.19*jitter()
 const sill=.224+.036*rand(),rise=.126+.064*rand()
 const level=(x,z)=>sill+x*dip+z*pitch
 const opening=x=>.13+slip*x+.018*sin(17*x+phase)+.009*cos(38*x-phase)
 const ground=(x,z)=>world(x,level(x,z),z)
 const base=new T.Color(0x525655).lerp(new T.Color(0x8b7767),rand())
 const vertices=[],colors=[],indices=[],growth=[]
 let prev
 const count=22
 for(let i=0;i<=count;i++){
  const u=(i+.51*jitter())*2/count-1,x=u*half
  const edge=ramp(abs(u),.47,1.09),roll=.019*sin(9*u+phase)+.021*jitter()
  const split=.5+.5*cos(5*u-phase)
  const rim=opening(x),front=.348+.012*sin(9*u-phase)+.035*jitter()
  const back=-.266+.026*split+.02*jitter()
  const gap=.071+.01*split+.009*jitter()
  const high=gap+Math.max(.115,rise+roll+.028*cos(4*u+phase))
  const vein=.5+.5*sin(7*u+phase)
  const seam=high*.44+gap*.56+.011*sin(8*u+phase)
  const offset=.016*jitter()
  const row=[]
  function point(z,h,light,paint=mica,weight=0){
   // Pinch both ends into the sand, shifting the opposing lips together.
   const d=z*(1-.56*edge)+edge*roll
   const y=level(x,d)+h*(1-.66*edge)-.313*edge
   const p=world(x,y,d),color=base.clone().lerp(paint,weight)
   color.lerp(rust,.39*ramp(sin(7*x+phase)+cos(24*h+7*x),.64,1.65))
   color.lerp(film,.41*ramp(h,.06,.26)*ramp(cos(12*x-7*z),-.24,.76))
   color.multiplyScalar(light*(.98+.26*jitter())*(1-.54*edge))
   row.push(vertices.length)
   vertices.push(p)
   colors.push(color)
  }
  point(.30,-.53,.28)
  point(front+.025,-.163,.57)
  point(front+.012,-.092+offset,.69,mica,.46)
  point(front+.022,-.071+offset,.83)
  point(front+.014,-.024,.91,quartz,.24*split)
  point(front,0,.95)
  point(rim+.04,0,.73)
  point(rim-.03,0,.32)
  point(back+.04,0,.065)
  point(back,.009,.035)
  point(back-.023,.045,.03)
  point(back+.012,gap,.055)
  point(rim-.069,gap-.004,.105)
  point(rim-.017,gap,.24,mica,.69)
  point(rim,gap+.016,.55,mica,.52)
  point(rim+.006,seam-.008,.91)
  point(rim+.012,seam,.89,quartz,.15+.60*vein)
  point(rim+.014,seam+.006+.008*vein,.94,quartz,.12+.67*vein)
  point(rim+.006,seam+.024,.76,mica,.52)
  point(rim-.015,high-.025,1)
  point(rim-.066,high,1.05)
  point(-.085+roll,high+.014*split,1)
  point(-.255+roll,high-.032,.85)
  point(-.322+roll,.09,.68,mica,.41)
  point(-.366+roll,-.063,.67)
  point(-.29,-.53,.33)

  if(prev)for(let j=0;j<row.length;j++){
   const k=(j+1)%row.length
   const a=prev[j],b=row[j],c=prev[k],d=row[k]
   indices.push(a,b,c,c,b,d)
   // Sample only external facets, leaving the entire retreat channel free.
   if(abs(u)>.79||![2,3,14,19,20,21].includes(j))continue
   const kind=j===14&&abs(u)>.44?3:j===19?2:j>=20&&u>0?0:1
   if(kind===1&&abs(u)<.48||rand()>(kind===0?.72:kind===1?.28:.44))continue
   const p=vertices[a].clone().lerp(vertices[b],.42).lerp(vertices[c],.36)
   const n=T.Triangle.getNormal(vertices[a],vertices[b],vertices[c],new T.Vector3())
   const size=[.054,.029,.08,.056][kind]*(.78+.45*rand())
   growth.push({kind,p,n,size})
   // Little recruits cluster around the adult bed. Keep their byssus
   // on the same facet even when the seam breaks across a sharp angle.
   if(kind===0&&vein>.27){
    const small=vertices[c].clone().lerp(vertices[b],.14).lerp(vertices[a],.08)
    growth.push({kind,p:small,n,size:size*(.36+.23*vein)})
   }
  }
  if(i===0||i===count){
   // Each terminal fan narrows to a point below the substrate.
   const end=vertices.length
   vertices.push(world(x+(i?.043:-.043),-.21,0))
   colors.push(base.clone().multiplyScalar(.24))
   for(let j=0;j<row.length;j++){
    const a=row[j],b=row[(j+1)%row.length]
    if(i)indices.push(b,a,end)
    else indices.push(a,b,end)
   }
  }
  prev=row
 }
 const g=new T.BufferGeometry()
 g.name='Split gneiss'
 g.setAttribute('position',new T.Float32BufferAttribute(vertices.flatMap(p=>p.toArray()),3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors.flatMap(c=>c.toArray()),3))
 g.setIndex(indices)
 g.computeVertexNormals()
 g.computeBoundingSphere()

 const routes=[]
 const normal=new T.Vector3(-dip,1,-pitch).transformDirection(frame)
 for(const side of [-1,0,1]){
  const x=side*.134+.018*jitter(),skew=side*.042+.036*jitter()
  const lip=opening(x),size=(side?.074:.098)+rand()*.011
  const reach=.091+.02*rand()
  const perch=ground(x+skew,lip+reach)
  const hide=ground(x-skew,lip-.24)
  // Eyes are 0.286 lengths ahead of the centre. Stop with the eyes just
  // beyond the bevel, with the abdomen and fan still under stone.
  const peek=(reach+.18*size)/(reach+.24)
  routes.push({perch,hide,normal,peek,size})
 }
 return {geometry:g,routes,growth,eye:world(.65,.92,1.135),target:ground(0,.17)}
}
