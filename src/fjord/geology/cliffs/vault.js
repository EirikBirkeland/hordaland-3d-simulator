import * as T from '../../../../vendor/three/three.module.js'

const {sin,cos,abs,min,max,PI}=Math
const mix=T.MathUtils.lerp,clamp=x=>min(1,max(0,x))
const schist=new T.Color(0x575659),gneiss=new T.Color(0x8a8173)
const quartz=new T.Color(0xc4b8a1),oxide=new T.Color(0x875449)

// Paired points on the eroded passage and the intact bedrock, starting
// at the left foot. The last column marks breaks between leaning plates.
const profile=[
 [-2.61,0,   -6.05,0,   0],
 [-2.46,1.14,-5.69,1.63,.71],
 [-2.64,2.73,-5.97,3.66,0],
 [-2.26,3.85,-5.63,5.91,1],
 [-1.87,4.37,-5.16,7.53,0],
 [-1.02,4.89,-3.65,8.02,0],
 [ .65,5.26, -.72,8.96, .9],
 [1.63,4.86, 2.21,8.47, 0],
 [2.28,3.96, 4.46,7.15, 0],
 [2.53,3.24, 4.85,5.38, .86],
 [2.45,1.81, 5.7,4.16,  0],
 [2.73,.93,  5.6,2.31,  0],
 [2.57,0,    6.03,0,    0]
]

function section(){
 const arc=[profile[0]]
 for(let i=1;i<profile.length;i++){
  const a=profile[i-1],b=profile[i]
  const steps=b[4]?[.254,.51,.76]:[.31,.69]
  for(const t of steps)arc.push([0,1,2,3].map(k=>mix(a[k],b[k],t)).concat(0))
  arc.push(b)
 }
 return arc
}

export function vault({site,frame,rand}){
 const phase=2*PI*rand(),arc=section()
 const layers=[0,.073,.17,.26,.37,.53,.68,.77,.84,.929,1]
 const bays=[[-6,0]]
 for(let i=1;i<=6;i++){
  const a=bays.at(-1)[0],b=i===6?6:2*i-6+.75*(rand()-.5)
  for(const t of [.1,.26,.46,.72,.9])bays.push([mix(a,b,t),0])
  bays.push([b,i===6?0:.64+.36*rand()])
 }
 const A=arc.length-1,R=layers.length-1,Z=bays.length-1
 const origin=frame(0,0,0)
 const left=frame(1,0,0).sub(origin).cross(frame(0,1,0).sub(origin)).dot(frame(0,0,1).sub(origin))<0
 const points=[],rgb=[],index=[],ids=new Map(),feet=[[],[]]

 // Sweep only the boundary of the bent solid. Both mouths, both skins
 // and the two buried soles share indices, including at the eight corners.
 function point(i,j,k){
  const key=(i*(R+1)+j)*(Z+1)+k
  if(ids.has(key))return ids.get(key)
  const [ix,iy,ox,oy,split]=arc[i],[s,cut]=bays[k],r=layers[j]
  const a=mix(ix,ox,r),b=mix(iy,oy,r)
  // Shear the cross-joints through the mass. Their depth varies along
  // strike so that a split in the roof may die out halfway down a wall.
  const z=s+(1-(s/6)**2)*(.14*a+.13*(b-4)+.19*cos(1.7*b+a+phase))
  const joint=cut*clamp(.56+.42*cos(.87*a-.64*b+phase+s)+.19*sin(2*b+a))
  const crack=split*clamp(.52+.46*sin(z+phase+.76*i)+.16*cos(2*z))
  const fracture=max(joint,crack)
  const lip=clamp((abs(s)-5.44)/.56)
  const radius=r+(1-2*r)*(.059*fracture+.045*lip)
  const u=mix(ix,ox,radius),v=mix(iy,oy,radius)
  const fold=v+.32*u-.19*z+.13*sin(1.54*u+.81*z+phase)
  const seam=1/(1+((fold-4.29)*5.7)**2)
  const flake=.061*sin(4.8*fold+phase)+.038*cos(4*u-2.7*v+4*z)
  const x=u+(.15+.21*r)*sin(.82*z+.43*v+phase)+.12*cos(.73*u+1.69*z)+flake
  const y=v+min(1,v)*((.17+.22*r)*cos(.69*z+.36*u-phase)+flake-.12*seam)
  const face=.24*sin(.72*x+.84*y+phase)+.18*cos(1.23*y-.6*x)
            -.17*crack-.12*seam-.13*max(0,1-6*min(r,1-r))
  const p=frame(x,y,z+(s/6)**3*face)
  if(i===0||i===A)feet[i===0?0:1].push(p)

  const band=.5+.32*cos(2.8*fold)+.15*sin(6.1*fold+phase)
  const stain=clamp(.85*sin(.92*x+.72*y-1.22*z)-.21)
  const shelter=(1-r)**2*clamp((6-abs(z))*.37)
  const c=schist.clone().lerp(gneiss,band).lerp(oxide,.49*stain).lerp(quartz,.67*seam)
  c.multiplyScalar((1-.64*fracture)*(1-.53*shelter)*(.93+flake+.12*rand()))
  const id=points.length
  points.push(p)
  rgb.push(c.r,c.g,c.b)
  ids.set(key,id)
  return id
 }

 function patch(w,h,at,reverse){
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
   const a=at(i,j),c=at(i+1,j+1)
   let b=at(i+1,j),d=at(i,j+1)
   if(left!==reverse)[b,d]=[d,b]
   if(points[a].distanceToSquared(points[c])<points[b].distanceToSquared(points[d]))
    index.push(a,b,c,a,c,d)
   else index.push(a,b,d,b,c,d)
  }
 }
 for(const outer of [false,true]){
  patch(A,Z,(i,k)=>point(i,outer?R:0,k),outer)
  patch(A,R,(i,j)=>point(i,j,outer?Z:0),!outer)
  patch(R,Z,(j,k)=>point(outer?A:0,j,k),!outer)
 }
 // Level each sole beneath its own lowest sounding. Following a steep
 // seabed across the base can fold the underside back into the wall.
 for(const foot of feet){
  const bottom=min(...foot.map(p=>min(p.y,site.floor(p.x,p.z))))-1
  for(const p of foot)p.y=bottom
 }
 // Weight each face equally so the broad slabs don't drown out the
 // short, steep triangles along the lips of the fractures.
 const normals=points.map(()=>new T.Vector3()),n=new T.Vector3()
 for(let k=0;k<index.length;k+=3){
  const a=index[k],b=index[k+1],c=index[k+2]
  T.Triangle.getNormal(points[a],points[b],points[c],n)
  normals[a].add(n);normals[b].add(n);normals[c].add(n)
 }
 const g=new T.BufferGeometry().setFromPoints(points)
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals.flatMap(n=>n.normalize().toArray()),3))
 g.setIndex(index)
 return g
}
