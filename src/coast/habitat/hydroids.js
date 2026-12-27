import * as T from '../../../vendor/three/three.module.js'
import {current} from '../../fjord/current.js'

const {PI,sin,cos}=Math

// Branched antenna sea fir. Each fork grows its own whorls, offset
// between successive nodes so that the crown stays airy from all angles.
function seaFir(rand,drift){
 const pos=[],rgb=[],ix=[]
 const amber=new T.Color(0xb06724).lerp(new T.Color(0xe4af54),rand())
 const straw=amber.clone().lerp(new T.Color(0xffe3a2),.66)
 const pearl=new T.Color(0xffefc8)
 function v(p,c,light=1){
  rgb.push(c.r*light,c.g*light,c.b*light)
  return pos.push(p.x,p.y,p.z)/3-1
 }

 // Each fine side branch tapers to a point. Two pale feeding cups
 // project from its upper edge, with the bases embedded in the blade.
 function filament(p,axis,radial,length){
  const tangent=axis.clone().cross(radial)
  const tip=p.clone().addScaledVector(radial,length).addScaledVector(axis,length*(.64+rand()*.32))
  const shoulder=p.clone().lerp(tip,.56).addScaledVector(axis,-length*.12)
  const edge=axis.clone().addScaledVector(tangent,rand()-.5).multiplyScalar(.00053)
  const a=v(p,amber),b=v(shoulder.clone().sub(edge),straw)
  const c=v(shoulder.clone().add(edge),straw),d=v(tip,pearl)
  ix.push(a,b,c,c,b,d)
  for(const end of [p,tip]){
   const cup=shoulder.clone().lerp(end,.32+.24*rand())
   ix.push(v(cup.clone().addScaledVector(radial,-.00048),straw),
    v(cup.clone().addScaledVector(radial,.00048),straw),
    v(cup.addScaledVector(axis,.0014+.0006*rand()).addScaledVector(tangent,.002*(rand()-.5)),pearl))
  }
 }

 // Small ovoid reproductive capsules clasping the main stem.
 function capsule(p,axis,radial){
  const tangent=axis.clone().cross(radial)
  const center=p.clone().addScaledVector(radial,.0023).addScaledVector(axis,.0019)
  const root=v(p,amber),tip=v(center.clone().addScaledVector(axis,.0028),pearl)
  for(let j=0;j<3;j++){
   const a=j*2*PI/3
   v(center.clone().addScaledVector(radial,.0013*cos(a)).addScaledVector(tangent,.0013*sin(a)),straw)
  }
  for(let j=0;j<3;j++){
   const a=tip+1+j,b=tip+1+(j+1)%3
   ix.push(root,b,a,tip,a,b)
  }
 }

 const height=.088+.046*rand(),length=.010+.005*rand()
 const fertile=rand()<.52
 function stem(root,lean,span,count,main){
  const nodes=[],curve=main ? .27 : .43+.21*rand()
  let prev,phase=rand()*2*PI
  for(let i=0;i<=count;i++){
   const jitter=i>1&&i<count ? .24*(rand()-.5) : 0
   const t=i===0?0:.12+.88*(i-1+jitter)/(count-1)
   const p=root.clone().addScaledVector(lean,span*t*(1-curve*t)).addScaledVector(drift,span*t*t)
   p.y+=span*t
   nodes.push(p)
   const axis=lean.clone().multiplyScalar(1-2*curve*t).addScaledVector(drift,2*t)
   axis.y=1
   axis.normalize()
   const u=new T.Vector3(1,0,0).cross(axis).normalize(),w=axis.clone().cross(u)
   const radial=a=>u.clone().multiplyScalar(cos(a)).addScaledVector(w,sin(a))
   const radius=(main ? .0016 : .0012)*(1-.7*t)
   const first=pos.length/3
   for(let j=0;j<3;j++){
    v(p.clone().addScaledVector(radial(j*2*PI/3),radius),amber,.46+.57*t)
    if(i){
     const k=(j+1)%3
     ix.push(prev+j,prev+k,first+j,first+j,prev+k,first+k)
    }
   }
   prev=first
   if(!i)continue
   phase+=.39+.23*rand()
   for(let j=0;j<6;j++){
    const r=radial(phase+j*PI/3+.12*rand())
    filament(p,axis,r,length*(main ? 1 : .83)*(.93+.14*rand())*(i===count ? .72 : 1))
    if(main&&fertile&&i>=3&&i<=5&&j%2===0)capsule(p,axis,r)
   }
   if(i===count){
    const tip=v(p.clone().addScaledVector(axis,.004),straw)
    for(let j=0;j<3;j++)ix.push(first+j,first+(j+1)%3,tip)
   }
  }
  return nodes
 }
 const root=new T.Vector3(0,-.005,0)
 const trunk=stem(root,new T.Vector3(rand()-.5,0,rand()-.5).multiplyScalar(.36),height,13+Math.floor(4*rand()),true)
 const azimuth=rand()*PI*2
 for(let i=0;i<2;i++){
  const a=azimuth+i*(2.2+1.6*rand())
  const lean=new T.Vector3(cos(a),0,sin(a)).multiplyScalar(1.09+.54*rand())
  const fork=trunk[1+i*3+Math.floor(3*rand())]
  stem(fork,lean,height*(.51-.14*i+.09*rand()),6-i+Math.floor(3*rand()),false)
 }
 const g=new T.BufferGeometry()
 g.name='Branched antenna sea fir'
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(ix)
 g.computeVertexNormals()
 return g
}

export function hydroids({site,rand,select,emit,clear}){
 // At most 31 whorls, three stem tips and nine capsules per colony.
 const count={arch:7,wall:8,sill:6}[site.id]
 if(!count)return
 const flow=new T.Vector3(),probe=new T.Vector3()
 function exposed({p,n,shade}){
  if(p.y> -10||n.y<-.3||shade<.46)return false
  current(p.x,p.y,p.z,0,flow).normalize()
  return n.dot(flow)<-.32&&clear(probe.copy(p).addScaledVector(flow,-.34),.09)
 }
 // Start small runs on the upstream lips. Keep the bending direction in
 // the local attachment frame, including the random spin of each anchor.
 const path=(site.route??[]).map(p=>new T.Vector3(...p))
 if(site.eye)path.push(new T.Vector3(...site.eye))
 function near(a){
  return path.some(p=>a.p.distanceToSquared(p)<25&&probe.subVectors(p,a.p).dot(a.n)>.25)&&exposed(a)
 }
 const starts=select(3,near,.1)
 const group=starts.slice()
 for(const start of starts){
  group.push(...select(Math.min(3,count-group.length),a=>a.p.distanceToSquared(start.p)<4&&exposed(a),.1))
 }
 if(group.length<count)group.push(...select(count-group.length,near,.1))
 if(group.length<count)group.push(...select(count-group.length,exposed,.1))
 for(const a of group){
  const {x,y,z}=a.p
  current(x,y,z,0,flow).normalize().applyQuaternion(a.q.clone().invert())
  flow.y=0
  emit(a,seaFir(rand,flow.multiplyScalar(.11+.09*rand())))
 }
}
