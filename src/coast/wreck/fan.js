import * as T from '../../../vendor/three/three.module.js'
import {random} from './common.js'

const {PI,sin,cos,atan2,min,max,floor}=Math
const V=T.Vector3

export function seaFan(seed,pale=false){
 const rand=random(seed),jitter=r=>(rand()*2-1)*r
 const phase=rand()*2*PI,lean=jitter(.14),fold=jitter(.1)
 const branches=[],veins=[],sprigs=[]
 // Lay out the skeleton in the plane of the colony. Bend the entire
 // sheet together below, so neighbouring veins can grow into one another.
 function limb(path,radius,sides){
  const branch={path,radius,sides}
  branches.push(branch)
  return branch
 }
 function leader(start,controls,n,radius){
  const curve=new T.CatmullRomCurve3([start,...controls.map(([x,y])=>
   new V(x+jitter(.046),y+jitter(.045),jitter(.024)))])
  const path=curve.getSpacedPoints(n)
  path[0]=start
  return limb(path,radius,6)
 }
 const stem=leader(new V(0,.01,0),[[0,.16],[-.03,.36],[.028,.63],[-.01,.9]],18,.024)
 stem.path.unshift(new V(0,-.028,0))
 const arms=[stem]
 for(const side of [-1,1]){
  const low=side<0?3:4
  const arm=leader(stem.path[low],[[side*.18,.23],[side*.42,.34],[side*.59,.61]],14,.016)
  const high=rand()<.54?arm.path[3]:stem.path[low+3]
  const arch=leader(high,[[side*.22,.42],[side*.25,.61],[side*.34,.83]],12,.014)
  arms.push(arm,arch)
 }

 // An oblique takeoff, then a gradual turn toward the light. Individual
 // shoots may curl past vertical or keep reaching sideways.
 function shoot(parent,i,side,length,n,r,sides){
  const p=parent.path
  const axis=p[i+1].clone().sub(p[i-1])
  const angle=atan2(axis.x,axis.y)
  const start=max(-1.66,min(1.66,angle+side*(.65+jitter(.19))))
  const end=.22*angle+.10*side+jitter(.32)
  const path=[p[i]],depth=jitter(.24)
  for(let k=1;k<=n;k++){
   const a=end+(start-end)*((n-k)/(n-1))**1.35+jitter(.093)
   path.push(new V(sin(a),cos(a),depth+jitter(.15)).multiplyScalar(length/n).add(path[k-1]))
  }
  return limb(path,r,sides)
 }
 for(const arm of arms){
  const n=arm.path.length-1
  let side=rand()>.5?1:-1
  for(let i=arm===stem?6:3;i<n;i+=2){
   const length=(.39-.185*i/n)*(1+jitter(.28))
   veins.push(shoot(arm,i,side,length,6,.0075+jitter(.0016),4))
   side=-side
  }
 }
 // Some pinnules bridge to an adjacent vein. Only join nearby points,
 // and continue the incoming curve smoothly into the junction.
 const targets=branches.flatMap(b=>b.path.slice(2))
 let joins=0
 for(const vein of veins){
  let side=rand()>.5?1:-1
  for(let i=1;i<6;i++){
   if(rand()<.26)continue
   const twig=shoot(vein,i,side,.128+jitter(.057),3,.0048+jitter(.001),4)
   const p=twig.path
   side=-side
   let destination,dist=.045
   if(joins<11)for(const q of targets){
    const d=p[3].distanceTo(q)
    if(d<dist&&q.distanceTo(p[0])>.067&&!vein.path.includes(q)){
     destination=q
     dist=d
    }
   }
   if(destination){
    p[2].addScaledVector(destination.clone().sub(p[3]),.45)
    p[3]=destination
    twig.joined=true
    joins++
   }else sprigs.push(twig)
  }
 }
 for(const twig of sprigs){
  if(rand()<.63)shoot(twig,rand()<.5?1:2,rand()<.5?1:-1,.06+jitter(.025),2,.0031,3)
 }

 // A broad undulation in depth and finer ripples across the fans.
 const points=new Set(branches.flatMap(b=>b.path))
 for(const p of points){
  const {x,y}=p
  p.z+=fold*x+.044*sin(8*x+3*y+phase)*y+.017*sin(14*x-9*y+phase)*y
  p.x+=lean*y+.019*sin(9*y+4*x+phase)*y
  p.y+=.041*sin(8*x+phase)*y+.010*sin(17*x+6*y)*y
 }
 const box=new T.Box3().setFromPoints([...points])
 const width=1.38+jitter(.18)
 for(const p of points){
  p.x*=width/(box.max.x-box.min.x)
  p.y*=.991/box.max.y
  p.z*=.69
 }

 const xyz=[],rgb=[],glow=[],index=[]
 const root=new T.Color(0x9e3029),red=new T.Color(0xf4482c)
 const orange=new T.Color(0xff9e36).lerp(new T.Color(0xff7346),rand())
 const peach=new T.Color(0xffc27a),cream=new T.Color(0xffedbb)
 if(pale){
  root.setHex(0x341739)
  red.setHex(0x985078)
  orange.setHex(0xffb596)
  peach.setHex(0xffe5ce)
  cream.setHex(0xfff6db)
 }
 function vertex(p,c,ao,g){
  xyz.push(p.x,p.y,p.z)
  rgb.push(c.r*ao,c.g*ao,c.b*ao)
  glow.push(g)
  return glow.length-1
 }
 // Small raised calyces along the living tissue. A warm lip picks up
 // light above the more deeply coloured stalk.
 function polyp(p,axis,out,r,c){
  const side=out.clone().cross(axis)
  const size=.0073+jitter(.0021)
  const mid=p.clone().addScaledVector(out,r+size*.53)
  const foot=vertex(p,c,.78,.03)
  const tip=vertex(mid.clone().addScaledVector(out,size*1.23),cream,1,pale?.69:.54)
  const lip=peach.clone().lerp(orange,rand()*.63)
  for(let i=0;i<3;i++){
   const a=i*PI*2/3
   vertex(mid.clone().addScaledVector(axis,size*cos(a)).addScaledVector(side,size*sin(a)),lip,.98,.28)
   const j=tip+1+i,k=tip+1+(i+1)%3
   index.push(foot,k,j,tip,j,k)
  }
 }
 // Distribute the available polyps across the whole fan, even on seeds
 // with enough small branches to approach the triangle budget.
 let rings=0,skin=0
 for(const {path,sides,joined} of branches){
  rings+=path.length-1
  skin+=(2*(path.length-1)+(joined?0:1))*sides
 }
 let buds=min(floor(.79*rings),floor((9850-skin)/6))
 const thickness=new Map()
 for(const branch of branches){
  const {path,radius,sides,joined}=branch
  const n=path.length-1,spin=rand()*2*PI,shade=.93+jitter(.07)
  let previous
  for(let i=0;i<=n;i++){
   const p=path[i],t=i/n
   const axis=path[min(i+1,n)].clone().sub(path[max(i-1,0)]).normalize()
   const across=new V(axis.y,-axis.x,0).normalize(),front=axis.clone().cross(across)
   let r=(branch===stem&&i<2?.043:radius*(1-t)**1.39+.0045)*(1+jitter(.08))*(pale?1.48:1.16)
   // Bury the first ring inside the supporting vein and the last
   // ring inside the receiving vein at a fusion.
   if(thickness.has(p))r=min(r,thickness.get(p)*.72)
   else thickness.set(p,r)
   const warm=min(1,.55*max(0,p.y)+.69*t)
   const c=root.clone().lerp(red,min(1,max(0,p.y*3))).lerp(orange,warm*warm)
   if(!joined)c.lerp(peach,.7*t**6)
   const ring=glow.length,ao=shade*(i===0?.66:i===1?.86:1)
   function radial(a){
    return across.clone().multiplyScalar(cos(a)).addScaledVector(front,sin(a))
   }
   for(let j=0;j<sides;j++){
    const normal=radial(spin+j*2*PI/sides)
    vertex(p.clone().addScaledVector(normal,r),c,ao*(.94+.06*normal.y),.14*warm)
    const k=(j+1)%sides
    if(i)index.push(previous+j,previous+k,ring+j,previous+k,ring+k,ring+j)
   }
   previous=ring
   if(i&&rand()*rings--<buds){
    polyp(p,axis,radial(spin+2.4*i+jitter(.38)),r,c)
    buds--
   }
   if(i===n&&!joined){
    const tip=vertex(p.clone().addScaledVector(axis,r),peach,1,.42)
    for(let j=0;j<sides;j++)index.push(ring+j,ring+(j+1)%sides,tip)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(index)
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('glow',new T.Float32BufferAttribute(glow,1))
 g.computeVertexNormals()
 return g
}
