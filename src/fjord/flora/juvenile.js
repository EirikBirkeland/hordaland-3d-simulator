import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {bladeOutline} from './outline.js'

const {sin,cos,PI}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z)
const smooth=T.MathUtils.smoothstep

// A pair of young sugar kelps sharing a small patch of rock.
export function juvenile(seed){
 const rand=random(seed),between=(a,b)=>a+(b-a)*rand()
 const positions=[],colors=[],indices=[],uv=[]
 const foot=new T.Color(0x58311b),straw=new T.Color(0xb59544)
 const amber=new T.Color(0xc89932),russet=new T.Color(0x693d16)
 function vertex(p,c,x=0,t=0){
  positions.push(p.x,p.y,p.z)
  colors.push(c.r,c.g,c.b)
  uv.push(x,t)
 }
 function quad(a,b,n){
  indices.push(a,b,a+n,b,b+n,a+n)
 }

 // Tapering haptera and stipes. Orient the rings along each bend.
 function stalk(path,radii,n,axis,top){
  for(let i=0;i<path.length;i++){
   const d=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize()
   const b=v().crossVectors(d,axis).normalize(),a=v().crossVectors(b,d)
   const start=positions.length/3
   const tint=foot.clone().lerp(top,i/(path.length-1))
   for(let j=0;j<n;j++){
    const angle=j*2*PI/n
    vertex(path[i].clone().addScaledVector(a,radii[i]*cos(angle)).addScaledVector(b,radii[i]*sin(angle)),tint)
    if(i)quad(start-n+j,start-n+(j+1)%n,n)
   }
  }
 }
 for(let i=0;i<8;i++){
  const a=i*PI/4+between(-.2,.2),r=between(.024,.043)
  const root=(s,h,turn)=>v(r*s*cos(a+turn),h,r*s*sin(a+turn))
  stalk([v(0,.012,0),root(.55,between(.004,.012),between(-.35,.35)),root(1,0,0)],
   [.006,.004,.0014],3,v(-sin(a),0,cos(a)),russet)
 }

 function blade(side,rows,height,breadth){
  const start=v(.034*side,between(.072,.095),.021*side)
  const reach=side*between(.108,.13),curl=side*between(.15,.202)
  const curve=new T.CubicBezierCurve3(start,v(reach,height*.43,.094*side),
   v(reach,height-.018,-.018*side),v(reach+between(-.04,.04),height,curl))
  stalk([v(0,0,0),v(.004*side,.023,.002*side),start.clone().multiplyScalar(.66),start],
   [.008,.006,.004,.005],5,v(1,0,0),straw)

  const olive=new T.Color(0x686321).lerp(new T.Color(0x99671d),rand())
  const phase=between(0,2*PI),twist=between(-.74,.74),rate=between(1.4,1.87)*rows
  const outline=bladeOutline(phase,height>.55?.52:.23)
  // Carry the transverse direction around the bend before adding the twist.
  const frame=v(1,0,0)
  for(let i=0;i<=rows;i++){
   const t=i/rows,p=curve.getPoint(t),d=curve.getTangent(t)
   const roll=twist*t+.37*sin(phase+6*t)
   const across=frame.projectOnPlane(d).normalize().clone().applyAxisAngle(d,roll)
   const face=v().crossVectors(across,d)
   const span=breadth*sin(PI*t)**.58*(1-.26*t**5)
   const tint=straw.clone().lerp(olive,smooth(t,0,.39)).lerp(russet,.81*smooth(t,.58,1))
   const previous=positions.length/3-7
   for(let j=0;j<=6;j++){
    const u=(j-3)/3,edge=u**4
    // Offset the two scalloped margins in phase. Puckers fade into the rolled edges.
    const wave=rate*t+phase+1.7*u+.58*sin(8*t+u)
    const fold=sin(23*t+phase+u)*cos(8*u+3*t)
    const shape=outline(t,u)
    const width=.005+.009*t+.005*t**5+span*(1+.095*edge*cos(wave)+.045*sin(11*t+u))
    const depth=span*(.14*u*u+.245*edge*sin(wave)+.073*(1-edge)*fold)
    const point=p.clone().addScaledVector(across,width*u*shape.span).addScaledVector(face,depth)
    point.addScaledVector(d,-.004*u*u*t**6-height*shape.retreat)
    const c=tint.clone().lerp(amber,edge*(.34+.09*sin(wave)))
    c.multiplyScalar(1+.12*fold+.07*cos(7*t+3*u)+between(-.05,.05))
    vertex(point,c,(side<0?4:8)+u,t)
    if(i&&j)quad(previous+j-1,previous+j,7)
   }
  }
 }
 const side=rand()<.5?1:-1
 blade(side,32,between(.61,.66),between(.088,.11))
 blade(-side,23,between(.405,.50),between(.064,.09))

 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}
