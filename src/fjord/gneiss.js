import * as T from '../../vendor/three/three.module.js'
import {random} from '../sites.js'

const {sin,cos,PI,max,min,hypot,abs}=Math
const clamp=x=>max(0,min(1,x))
const oxide=new T.Color(0x865449),film=new T.Color(0x737039)
const quartz=new T.Color(0xc9bfa9),mica=new T.Color(0x363638)
const stone=[0x736d61,0x545957,0x746d5c,0x675851,0x7a7064,0x878579,0x998f7d,0x5f574b]
const dip=[.82,1.37,.49,1.15,.67,.97,.33,.75]

// Bound the rock inside the clearance ellipsoid over every possible
// combination of placement yaw, pitch and roll. The bound also contains
// all chords between vertices, so a change of tessellation is safe.
function clearance(v){
 const x=v.x,y=.68*v.y,z=1.02*v.z
 const length=hypot(x,y,z)
 const roll=min(.32,max(0,Math.atan2(x,y)))
 const up=max(y,x*sin(.32)+y*cos(.32),x*sin(roll)+y*cos(roll))
 const pitch=min(PI/2,max(0,Math.acos(min(1,up/length))-.43))
 return length*hypot(sin(pitch)/1.18,cos(pitch)/(.68*1.08))
}

function soften(a,b,r){return min(a,b)-.25*r*clamp(1-abs(a-b)/r)**2}
const band=x=>1/(1+x*x)

// All three meshes sample the very same stone. The cube grid shares
// indices along every edge and corner, including across the underside.
export function gneiss(i,tier=2,coastal=true){
 const small=i>=6,n=(small?[2,4,9]:[3,7,18])[tier]
 const rand=random(1431+i*7919),jitter=()=>rand()-.5
 const grain=new T.Color(coastal?stone[i]:[0x7c716a,0x544947,0x605857,0x887d6e,0x625c5e,0x988c7c,0x736d63,0x555151][i])
 const phase=PI*2*rand(),joint=PI*2*rand(),dipX=cos(dip[i]),dipY=sin(dip[i])
 const cuts=[]
 for(let j=0;j<7;j++){
  const a=PI*2*(j+.58*jitter())/7+phase
  cuts.push([new T.Vector3(cos(a),.84*jitter(),sin(a)).normalize(),.88+.32*jitter()])
 }
 cuts.push([new T.Vector3(.67*jitter(),1,.74*jitter()).normalize(),.78+.24*jitter()])
 const wear=small?.27:.125+.10*rand(),pos=[],rgb=[],indices=[],keys=new Map()
 function point(a,b,c){
  const key=(a*(n+1)+b)*(n+1)+c
  if(keys.has(key))return keys.get(key)
  const v=new T.Vector3(2*a-n,2*b-n,2*c-n).normalize()
  const {x,y,z}=v
  let r=1.03+.04*cos(x*4+phase)*sin(3*z+2*y)
  for(const [axis,d] of cuts)r=soften(r,d/max(.06,v.dot(axis)),wear)
  // Weathering along a folded layer, a second, oblique fracture, and
  // smaller undulations left by differential erosion along the grain.
  const along=x*cos(phase)+z*sin(phase),across=z*cos(phase)-x*sin(phase)
  const fold=dipX*along+dipY*y+.14*sin(4*across+2*y+phase)+.035*sin(10*x+4*z)
  const line=cos(joint)*x+sin(joint)*z+.26*y+.06*sin(7*y+5*z)
  const lens=.55+.45*cos(3.7*along+2*z+phase)
  const fissure=band((line-.13)*16)*clamp(.4+.58*across-.42*y)
  const flake=band((fold+.19)*16)*(.2+.8*lens)
  const seam=band((fold+.09)*22)*(.35+.65*lens)
  const chip=sin(8*along+3*y)*sin(11*across-5*y+joint)
  const pock=sin(21*x+7*z+phase)*cos(16*z+14*y)*cos(17*x-11*y)
  r+=(small?.52:1)*(.028*chip+.012*pock+.019*seam-.068*flake-.119*fissure)
  v.y*=.98
  v.multiplyScalar(soften(r,.999/clearance(v),.055))
  const color=grain.clone().lerp(mica,.63*flake).lerp(quartz,.49*seam)
  const crust=sin(4*v.x+3*v.z+phase)+cos(5*v.y-3*v.x)+.29*pock
  if(coastal)color.lerp(oxide,.53*clamp(-crust-.73)*clamp(1.1-y)).lerp(film,.41*clamp(crust-.21)*clamp(.48+y))
  color.multiplyScalar((.81+.25*y+.06*chip+.09*pock)*(1-.66*fissure-.26*flake))
  const k=pos.length/3
  pos.push(v.x,v.y,v.z);rgb.push(color.r,color.g,color.b)
  keys.set(key,k)
  return k
 }
 for(const axis of [0,1,2])for(const side of [0,n]){
  const at=(u,v)=>axis===0?point(side,u,v):axis===1?point(v,side,u):point(u,v,side)
  for(let u=0;u<n;u++)for(let v=0;v<n;v++){
   const a=at(u,v),b=at(u+1,v),c=at(u+1,v+1),d=at(u,v+1)
   if((u<n/2)===(v<n/2))indices.push(...(side?[a,b,c,a,c,d]:[a,c,b,a,d,c]))
   else indices.push(...(side?[a,b,d,b,c,d]:[a,d,b,b,d,c]))
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 g.name=(small?'Cobble ':'Boulder ')+i+' · '+['far','middle','near'][tier]
 return g
}
