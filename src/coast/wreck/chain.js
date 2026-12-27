import * as T from '../../../vendor/three/three.module.js'
import {breadth,random} from './common.js'

const {sin,cos,PI}=Math, V=T.Vector3

// Interpretive stud-link cable at the starboard hawse. The catenary is
// parameterised by arc length so the links stay together at touchdown.
export function chain(w){
 const rand=random(231944)
 const x=1.1,y=2.99,z=-breadth(x,y)-.08
 const mouth=new V(x,y,z-.081)
 const gravity=w.gravity
 const along=new V(-.8,0,-.6).projectOnPlane(gravity).normalize()
 const side=new V().crossVectors(gravity,along)
 const a=.51
 let span=1.6,h=5.4,drop
 const touch=new V()
 for(let i=0;i<6;i++){
  touch.copy(mouth).addScaledVector(along,span).addScaledVector(gravity,h)
  h=Math.max(.01,(w.floor(touch.x,touch.z)+.016-y-span*along.y)/gravity.y)
  drop=Math.sqrt(h*(h+2*a))
  span=a*Math.asinh(drop/a)
 }
 touch.copy(mouth).addScaledVector(along,span).addScaledVector(gravity,h)
 // Measure the loose run over the actual bottom. A side-to-side bend
 // or a change of slope must not stretch individual links.
 const run=[touch], lengths=[0]
 for(let i=1;i<=24;i++){
  const t=2.18*i/24
  const p=touch.clone().addScaledVector(along,t).addScaledVector(side,.119*(1-cos(2.63*t)))
  p.y=w.floor(p.x,p.z)+.016-.12*Math.max(0,1+(t-2.18)/.56)**2
  run.push(p)
  lengths.push(lengths[i-1]+p.distanceTo(run[i-1]))
 }
 function point(s){
  const t=s-drop
  if(t<0){
   return touch.clone().addScaledVector(along,a*Math.asinh(t/a)).addScaledVector(gravity,a-Math.hypot(a,t))
  }
  let i=1
  while(i<lengths.length-1&&lengths[i]<t)i++
  return run[i-1].clone().lerp(run[i],(t-lengths[i-1])/(lengths[i]-lengths[i-1]))
 }

 // The rolled rim and dark sleeve cover the original hawse fitting.
 w.tube([x,y,z+.22],mouth.toArray(),.173,0x493e36,false,16)
 w.tube([x,y,z-.08],[x,y,z-.09],.127,0x221e1b,false,16)
 w.add(new T.TorusGeometry(.154,.031,6,20).translate(x,y,z-.079),0x806349,true)
 for(let i=0;i<8;i++){
  const u=x+.155*cos(i*PI/4),v=y+.155*sin(i*PI/4)
  w.tube([u,v,z-.104],[u,v,z-.121],.014,0x927251,true,6)
 }

 const length=drop+lengths[lengths.length-1]
 const links=Math.min(60,Math.ceil(length/.14))
 const pitch=length/links
 const d=pitch/4, radius=d*1.32
 const xyz=[],normals=[],colors=[],idx=[]
 const iron=new T.Color(0x57493e),rust=new T.Color(0x95643d)
 for(let i=0;i<links;i++){
  const s=(i+.38)*pitch,p=point(s)
  const axis=point(s+pitch*.49).sub(point(s-pitch*.49)).normalize()
  // Let the cable unwind and settle flatter on the mud.
  const angle=(i%2)*PI/2+.44*sin(i*.157)*Math.min(1,Math.max(0,drop-s))+(rand()-.5)*.12
  const width=side.clone().addScaledVector(axis,-side.dot(axis)).normalize().applyAxisAngle(axis,angle)
  const face=axis.clone().crossVectors(axis,width)
  const colour=iron.clone().lerp(rust,rand()*.79)
  const start=xyz.length/3
  for(let j=0;j<8;j++){
   const u=cos(j*PI/4),v=sin(j*PI/4)
   const end=Math.abs(u)<.1?0:Math.sign(u)*(d*2.5-radius)
   const c=p.clone().addScaledVector(axis,u*radius+end).addScaledVector(width,v*radius)
   const out=axis.clone().multiplyScalar(u).addScaledVector(width,v)
   const size=d*(.51+rand()*.058)
   for(let k=0;k<4;k++){
    const n=out.clone().multiplyScalar(cos(k*PI/2)).addScaledVector(face,sin(k*PI/2))
    xyz.push(...c.clone().addScaledVector(n,size).toArray())
    normals.push(...n.toArray())
    const ao=(k===2?.47:.85)+rand()*.34
    colors.push(colour.r*ao,colour.g*ao,colour.b*ao)
    const l=start+j*4,m=start+((j+1)%8)*4,q=(k+1)%4
    idx.push(l+k,m+k,l+q,m+k,m+q,l+q)
   }
   // Isolated concretions, in small colonies along the outside of a link.
   if(j%2===1&&rand()<.17){
    const n=2+Math.floor(rand()*4)
    for(let h=0;h<n;h++){
     const r=.007+.013*rand()
     const centre=c.clone().addScaledVector(out,.011+.01*rand()).addScaledVector(face,(rand()-.5)*.024)
     const g=new T.IcosahedronGeometry(r).scale(1,.75+rand()*.65,.87)
     w.add(g.translate(...centre.toArray()),rand()<.19?0xb09672:0x805438,true)
    }
   }
  }
  const end=q=>p.clone().addScaledVector(width,q*radius).toArray()
  w.tube(end(-1),end(1),d*.416,0x594130,true,6)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(idx)
 w.add(g,null)
}
