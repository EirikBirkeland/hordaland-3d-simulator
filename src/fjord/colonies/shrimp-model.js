import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,PI,abs}=Math
const pearl=0xffedd9,glass=0xb3c2cc,rose=0xd58879,ink=0x9e231f,red=0xd44b2f
const smoke=0x89717d,belly=0xe3baaa

// Blomsterreke. Same proportions and animation anchors as models/prawns.js,
// in thousandths of body length. Each section specifies the colour from
// the dorsal ridge down to the belly. Stagger the broken red strokes across
// the high back, then carry a loop around the gills just behind the eye.
const shell=[
 // x, centre, height and width radii, sweep, colours
 [-370, 59,20,18, 2, rose, ink,glass, rose,smoke],
 [-305, 75,26,22, 6,glass, red,pearl,  ink,belly],
 [-262, 92,28,26,12,  ink,rose,  ink,glass,smoke],
 [-214,120,35,31,15,pearl, ink,glass,  red,belly],
 [-188,136,36,33,13,  red,rose,  red,smoke,smoke],
 [-147,170,48,43,11,glass, ink,pearl, rose,belly],
 [-104,184,58,47, 3, rose, red,glass,  ink,belly],
 [ -72,179,58,48, 0,  ink,rose,  ink,glass,smoke],
 [ -24,166,62,52,-7,pearl, ink,glass,  red,belly],
 [  35,155,65,51,-8, rose, red,pearl, rose,smoke],
 [  82,154,72,57, 7,glass, ink,  ink,glass,belly],
 [ 148,158,70,54, 5,  red,rose,pearl,  ink,smoke],
 [ 212,163,60,46,-4, rose, ink,  ink, rose,belly],
 [ 258,161,39,32,-7,glass,rose,pearl,glass,smoke]
]

export function shrimpModel(rand,capacity=0){
 const pos=[],rgb=[],idx=[],c=new T.Color()
 const pigment=.11*rand(),blush=new T.Color(rose)
 function vertex(x,y,z,colour,light=1){
  c.set(colour)
  if(colour===red||colour===ink)c.lerp(blush,pigment)
  pos.push(x*.001,y*.001,z*.001)
  rgb.push(c.r*light,c.g*light,c.b*light)
  return pos.length/3-1
 }

 // A single vertex closes either end. The same sweep makes the slender
 // three-sided limbs and the much wider, eight-sided carapace.
 function join(a,b){
  const n=Math.max(a.length,b.length)
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   if(a.length>1)idx.push(a[i],a[j],b[i]??b[0])
   if(b.length>1)idx.push(a[j]??a[0],b[j],b[i])
  }
 }
 let last=[vertex(-377,59,0,smoke)]
 for(const [x,y,h,w,sweep,...colours] of shell){
  const ring=Array.from({length:8},(_,i)=>{
   const d=cos(i*PI/4),s=sin(i*PI/4)
   const skirt=d<-.5&&abs(s)>.5
   return vertex(x+d*sweep-(skirt?6:0),y+h*d-(skirt?7:0),
    s*(w+(skirt?10:0)),colours[Math.min(i,8-i)],.83+.09*d+.08*rand())
  })
  join(last,ring)
  last=ring
 }
 join(last,[vertex(269,157,0,rose)])

 // The central telson sits above two overlapping pairs of uropods.
 for(let k=-2;k<=2;k++){
  const y=abs(k)===2?39:k?43:51,z=26*k
  const a=vertex(-359,60,7*k,smoke),b=vertex(-435,y,z-18,glass)
  const r=vertex(-451,y+7,z,red),d=vertex(-435,y,z+18,rose)
  const tip=vertex(-500+6*k*k,25-4*abs(k),33*k,pearl)
  idx.push(a,b,r,a,r,d,r,b,tip,r,tip,d)
 }

 function limb(path){
  let prev
  const points=path.map(([x,y,z])=>new T.Vector3(x,y,z))
  for(const [i,p] of points.entries()){
   const [x,y,z,r,colour]=path[i]
   let ring
   if(!r)ring=[vertex(x,y,z,colour)]
   else{
    const tangent=points[i+1].clone().sub(points[i-1]).normalize()
    const v=new T.Vector3().crossVectors(tangent,new T.Vector3(0,1,0)).normalize()
    const u=new T.Vector3().crossVectors(v,tangent)
    ring=[0,1,2].map(j=>{
     const a=j*2*PI/3
     const q=p.clone().addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a))
     return vertex(q.x,q.y,q.z,colour,j?.78:1)
    })
   }
   if(prev)join(prev,ring)
   prev=ring
  }
 }

 limb([[167,210,0,0,rose],[266,204,0,12,ink],[388,217,0,7,red],[500,255,0,0,pearl]])
 for(let i=0;i<6;i++){
  const x=239+24*i,y=208+1.6*i
  idx.push(vertex(x,y,0,ink),vertex(x+11,y,0,red),vertex(x+17,y+16,0,pearl))
 }

 for(const s of [-1,1]){
  // A faceted black cornea with a warm reflection above the pupil.
  limb([[219,173,17*s,0,rose],[261,184,41*s,19,belly],[286,192,53*s,0,ink]])
  const eye=0x180f17
  let row=[vertex(286,169,53*s,eye)]
  for(const h of [-1,1]){
   const next=Array.from({length:5},(_,i)=>{
    const a=(i+(h>0?.5:0))*2*PI/5
    return vertex(286+21*cos(a),192+h*10,53*s-21*sin(a),
     h>0&&sin(a)*s<-.79?0xab8354:eye)
   })
   join(row,next)
   row=next
  }
  join(row,[vertex(286,215,53*s,0x78593d)])

  // The two long flagella sweep at different heights. Their shorter
  // inner forks rise more steeply from the antennular sockets.
  limb([[223,147,16*s,0,smoke],[325,148,54*s,10,red],[590,259+15*s,207*s,5,pearl],
   [915,337+33*s,326*s,4,rose],[1153,327+47*s,351*s,3,belly],[1350+28*s,265+49*s,343*s,0,pearl]])
  limb([[237,163,9*s,0,ink],[370,181,23*s,8,pearl],[735,345+29*s,58*s,0,red]])

  // Two pairs of feeding arms, then three pairs of walking legs. The
  // second left arm reaches farther. Stagger the six tips on the rock.
  for(let k=0;k<5;k++){
   const x=212-36*k
   const reach=[142,s<0?307:224,128,-21,-158][k]+s*(k%2?13:-14)
   const z=s*[79,111,215,228,199][k]
   const y=k<2?68+9*s:119+7*s
   limb([[x,118,22*s,0,ink],[x+.33*reach,y,.65*z,10,belly],
    [x+.74*reach,y*.64,.9*z,7,red],[x+reach,k<2?38-15*k+6*s:0,z,0,pearl]])
  }
  // Paired swimmerets under the first five abdominal plates.
  for(const [x,y] of [[8,109],[-54,120],[-115,133],[-165,116],[-221,90]]){
   const a=vertex(x,y,17*s,smoke),b=vertex(x-12,y-39,35*s,rose)
   const d=vertex(x-33,y-35,30*s,belly),tip=vertex(x-61,y-67,43*s,glass)
   idx.push(a,b,d,d,b,tip)
  }
 }

 const g=new T.BufferGeometry()
 g.name='Striped shrimp'
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 g.computeBoundingSphere()
 if(capacity){
  const pose=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  g.setAttribute('pose',pose.setUsage(T.DynamicDrawUsage))
  g.setAttribute('presence',new T.InstancedBufferAttribute(new Float32Array(capacity).fill(1),1))
 }
 return g
}
