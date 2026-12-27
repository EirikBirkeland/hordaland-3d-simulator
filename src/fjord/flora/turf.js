import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {sin,cos,PI}=Math

export function turf(seed){
 const rand=random(Math.imul(seed,0x9e3779b1)),jitter=()=>rand()-.5
 const p=[],rgb=[],idx=[],uv=[]
 const foot=new T.Color(0x352a18)
 const olive=new T.Color(0x58722f),umber=new T.Color(0x855128)
 const bleach=new T.Color(0xb7ad55)
 const phase=2*PI*rand(),warmth=.12+.7*rand()

 // Millimetres. The basal felt covers the roots of the seven outer blades.
 function point(x,y,z,c,u=0,t=0){
  rgb.push(c.r,c.g,c.b)
  uv.push(u,t)
  return p.push(.001*x,.001*y,.001*z)/3-1
 }
 point(0,3,0,foot)
 for(let i=0;i<7;i++){
  const a=phase+i*2*PI/7,r=9+2*jitter()
  point(r*cos(a),0,r*sin(a),foot)
  idx.push(0,1+(i+1)%7,1+i)
 }

 // Three taller shoots rise through the low, splayed fringe.
 for(let i=0;i<10;i++){
  const outer=i<7
  const a=phase+(outer?i*2*PI/7:(i-7)*2*PI/3+.5)+.48*jitter()
  const h=outer?46+22*jitter():66+13*jitter()
  const root=outer?5:1.6,reach=outer?53+10*jitter():18+18*jitter()
  const w=1.5+rand(),roll=1.5*jitter(),twist=.8*jitter()
  const hook=14*jitter(),curl=10*jitter()
  const pigment=olive.clone().lerp(umber,.65*warmth+.35*rand())
   .multiplyScalar(1+.36*jitter())
  const tip=pigment.clone().lerp(bleach,.22+.22*rand())

  // Loosen the tips into a common sweep, with an individual sideways curl.
  function edge(t,side,c){
   const r=root+(reach-root)*t*(.28+.72*t)
   const lateral=hook*t+curl*sin(t*2*PI)
   const theta=a+roll+twist*t
   const x=r*cos(a)-lateral*sin(a)+6*cos(phase)*t*t
   const z=r*sin(a)+lateral*cos(a)+6*sin(phase)*t*t
   return point(x-side*w*sin(theta),h*t,z+side*w*cos(theta),c,4*(i+1)+side,t)
  }
  const b=edge(0,-.65,foot)
  edge(0,.65,foot)
  edge(.36,-1,pigment)
  edge(.36,1,pigment)
  edge(.73,-.71,tip)
  edge(.73,.71,tip)
  edge(1,0,tip)
  for(let j=b;j<b+4;j+=2)idx.push(j,j+1,j+2,j+2,j+1,j+3)
  idx.push(b+4,b+5,b+6)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx)
 g.computeVertexNormals()
 return g
}
