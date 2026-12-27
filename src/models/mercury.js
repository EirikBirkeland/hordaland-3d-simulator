// Original fictional animal. One continuous mantle from the back of the
// throat to the tail, with accretions parameterised on that same surface.
import * as T from '../../vendor/three/three.module.js'
import {random} from '../sites.js'
export const ids=['kvikksolvmonsteret']
const {sin,cos,PI,abs,max,min}=Math
const TAU=2*PI, V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c)
const smooth=T.MathUtils.smoothstep
const mix=(a,b,s)=>C(a).lerp(C(b),min(1,max(0,s)))
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1)
const silver=0xb8d4e2,ink=0x100f1b,bone=0xe1d1a1
const rust=0x8c4132,lip=0x883045
const vein=(p,t)=>sin(p.x*4.3+1.7*sin(3*p.z)+p.y*2.2+t)*cos(p.z*5.4-p.y*3.2)
const add=(p,d,s)=>p.clone().addScaledVector(d,s)

export function build(id,detail){
 const rand=random(806304),j=()=>rand()-.5
 const tier=['low','medium','high','master'].indexOf(detail)
 const lod=(...levels)=>levels[tier]
 const group=new T.Group()
 group.name=id;group.userData.size=14
 const bins=[0,1,2].map(()=>({p:[],c:[],i:[],l:[]}))
 let part=bins[0]
 function vert(p,c,l=0){
  part.p.push(p.x,p.y,p.z)
  part.c.push(c.r,c.g,c.b)
  part.l.push(l)
 }
 // Winding for a tube is circumferential edge cross axial edge.
 function grid(n,h,sample,wrap=true,reverse=false){
  const width=wrap?n:n+1,start=part.l.length
  for(let y=0;y<=h;y++){
   const row=sample(y/h)
   for(let x=0;x<width;x++){
    row(x/n)
    if(!y||x===n)continue
    const a=start+(y-1)*width+x,b=start+(y-1)*width+(x+1)%width,d=a+width,e=b+width
    if(reverse)part.i.push(a,d,b,b,d,e)
    else part.i.push(a,b,d,b,e,d)
   }
  }
 }
 function egg(p,r,col,axis=Y,bin=0,light=0,Q=1,distort=0){
  part=bins[bin]
  const q=new T.Quaternion().setFromUnitVectors(Y,axis.clone().normalize())
  const n=max(5,Math.round(lod(7,10,16,29)*Q))
  grid(n,max(4,Math.round(n*.66)),t=>{
   const a=(t-.5)*PI
   return u=>{
    const b=TAU*u,d=1+distort*sin(3*b+t*6)*cos(a)
    const point=V(cos(b)*r[0]*cos(a)*d,r[1]*sin(a),-sin(b)*r[2]*cos(a)*d).applyQuaternion(q).add(p)
    vert(point,C(col).multiplyScalar(.83+.16*sin(a)+.12*cos(b*3+t*10)),light)
   }
  })
 }
 // Parallel transport avoids rotating the sucker rows through a bend.
 function path(points){
  const curve=new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:V(...p)))
  let axis=abs(curve.getTangent(0).z)>.89?Y.clone():Z.clone()
  return t=>{
   const v=curve.getTangent(t)
   axis.addScaledVector(v,-axis.dot(v)).normalize()
   return {p:curve.getPoint(t),v,w:axis.clone(),n:v.clone().cross(axis)}
  }
 }
 function tube(points,r,c,bin=0,Q=1,flat=1,ridge=0,l=0){
  part=bins[bin]
  const frame=path(points),n=max(4,Math.round(lod(5,7,11,19)*Q))
  const rows=max(3,Math.round((points.length-1)*lod(2,3,5,9)*Q))
  grid(n,rows,t=>{
   const {p,w,n}=frame(t)
   const radius=typeof r==='function'?r(t):r*(1-t)**.79+.001
   return u=>{
    const a=TAU*u,k=radius*(1+ridge*cos(5*a+.42*sin(t*8))+ridge*.56*sin(62*t))
    const q=add(p,w,k*cos(a)).addScaledVector(n,k*flat*sin(a))
    const color=typeof c==='function'?c(t,a):C(c)
    vert(q,color.multiplyScalar(.86+.12*cos(2*a+3*t)+.09*vein(q,3)),l)
   }
  })
 }
 function spike(p,v,r,c=bone,bin=0,Q=.68){
  const m=add(p,v,.51)
  m.x+=.12*v.length()
  tube([p,m,p.clone().add(v)],r,t=>mix(c,bin?0xedfcff:0xf3e6bc,t),bin,Q)
 }
 // Non-uniform longitudinal stations give space to the gill chamber,
 // the long pinched tail and a protruding, everted lower jaw.
 const section=new T.CatmullRomCurve3([
  [-7.4,.016,.01],[-6.5,.3,.16],[-5.8,.47,.28],[-4.2,.57,.4],
  [-2.6,.75,.88],[-1.35,1.28,1.36],[.32,1.89,1.95],[1.85,2.07,2.38],
  [3.25,1.83,2.42],[4.16,1.49,2.18],[4.87,1.37,2.08],[5.05,1.28,1.96],
  [4.86,1.11,1.73],[4.25,.90,1.48],[3.66,.62,1.24],[2.72,.32,.66],[2.4,.001,.001]
 ].map(a=>V(...a)) ,false,'catmullrom',.36)
 function surface(t,a){
  const {x,y,z}=section.getPoint(t/16)
  const b=sin(a),d=cos(a),g=smooth(t,7,11),back=1-smooth(t,1,8)
  const fold=sin(4*a+t*.95)+.51*sin(9*a-1.6*t)+.27*cos(17*a+t*2.4)
  const lobe=1+(.035+.05*back)*fold
  const p=V(x+g*(.31*d*d-.39*b+.11*sin(3*a))+.13*sin(2*a+t)*back,
    y*b*lobe+.35*sin(.78*t)*back+.22*d-.39*g+.18*sin(t*.72),
    z*d*lobe+back*(1.22*sin(.78*t+.4)-.4)+.19*sin(t*.58))
  const r=.026*vein(p,0)+.013*sin(16*p.x+8*p.y)*cos(10*p.z)
  p.z+=d*r;p.y+=b*r
  return p
 }
 const circumference=lod(30,54,106,212)
 grid(circumference,16*lod(3,5,9,18),s=>{
  const t=16*s
  return u=>{
   const a=u*TAU,p=surface(t,a),m=vein(p,1)
   const bleed=smooth(t,7.5,10.8)
   const c=mix(0xae9281,0x263c47,.6+.55*sin(a)+.17*m)
   c.lerp(C(0x784245),.62*smooth(m+.4*sin(4*a),-.17,.85))
   c.lerp(C(lip),bleed).lerp(C(0x0c030d),smooth(t+.17*m,11,14.6))
   c.multiplyScalar((.9+.26*m+.14*sin(p.x*12+sin(8*a))+.09*cos(56*a))*(.6+.4*smooth(t,0,4)))
   vert(p,c)
  }
 },true,true)
 // Concentric pleats recede into the throat. Secondary, smaller teeth
 // hook backwards into it instead of making a single even picket fence.
 for(let k=0;k<4;k++){
  const t=[10.79,11.65,12.66,13.73][k]
  const pts=Array.from({length:41},(_,i)=>surface(t,i/40*TAU))
  tube(pts,s=>(.135-.026*k)*(1+.22*cos(s*27*PI)),(s,a)=>mix(0x421429,0xcb7769,.5+.36*cos(a)+.14*sin(s*127)),0,.92)
 }
 for(let k=0;k<(tier?3:2);k++){
  const count=[47,39,26][k]
  for(let i=0;i<count;i++){
   const a=(i+.32*j())/count*TAU,t=11.52+k*.93+.19*j()
   const p=surface(t,a),length=(.33+.56*rand()**2+.39*abs(sin(a))**4)*(1-.25*k)
   const n=V(-.09+.23*j(),-sin(a),-.76*cos(a)).normalize()
   const m=add(p,n,length*.42);m.x+=.13
   const tip=add(p,n,length);tip.x-=.18
   const radius=(.044+.061*rand())*(1-.18*k)
   tube([p,m,tip],s=>radius*(1-s)**1.17+.001,(s,b)=>mix(0x743531,0xffedd0,smooth(s+.1*cos(4*b),.02,.6)),0,lod(.47,.71,.94,1.25))
  }
 }
 // Lapping silver runs follow the topology of the mantle. Each molten
 // channel terminates in finer veins and drops at the gill covers.
 for(let i=0;i<19;i++){
  const a=i*2.4,start=1.6+rand()*4.1,len=4.1+rand()*1.8
  const width=.042+.17*rand()**2
  const pts=Array.from({length:22},(_,k)=>{
   const f=k/21
   return surface(start+len*f,a+.27*sin(f*7.2+a)+.09*cos(19*f+a))
  })
  tube(pts,t=>.006+width*sin(PI*t)**.6*(1+.31*sin(t*18+a)),silver,1,.81,.83,.12)
  for(let b=0;b<4;b++){
   const p=pts[4+4*b],r=width*(.39+rand())
   egg(p,[r,r*1.6,r],silver,V(1,.51*sin(a),.35),1,0,.81,.14)
   if(b===3&&sin(a)<.24)tube([p,add(p,Y,-r*1.8),add(p,Y,-r*3.3)],t=>r*(.2+.51*sin(PI*t)**3+.41*sin(PI*t*2)**4),silver,1,.8)
  }
 }
 // One swollen wolffish socket and a suite of eyes of different sizes,
 // partly buried in the cheek. Concentric, off-axis pupils share a gaze.
 function eye(p,r,n){
  n.normalize()
  const tangent=Y.clone().cross(n).normalize(),up=n.clone().cross(tangent)
  egg(p,[1.37*r,.86*r,1.25*r],0x48202d,n,0,0,1.35,.19)
  egg(add(p,n,.21*r),[r,.94*r,r],0x0c1219,n,2,0,1.36)
  const iris=add(p,n,.91*r)
  egg(iris,[.69*r,.31*r,.69*r],0x9d431a,n,2,0,1.27)
  egg(add(iris,n,.107*r),[.54*r,.24*r,.54*r],0x07070a,n,2,0,1.35)
  // Serrated copper fibres and a heavy brow interrupt each iris.
  const rim=(a,lift,width)=>add(add(add(p,n,lift*r),tangent,width*r*cos(a)),up,width*r*sin(a))
  const filaments=lod(7,12,32,62)
  for(let k=0;k<filaments;k++){
   const a=k*TAU/filaments
   const from=rim(a,1.13,.41),to=rim(a+.036,1.026,.645)
   tube([from,to],.027*r,k%3?0xbc661c:0xffc559,2,.4,1,0,.026)
  }
  for(let k=0;k<3;k++){
   const pts=Array.from({length:24},(_,i)=>{
    const a=i/23*(k?TAU:PI*1.14)-.14
    return rim(a,.74-.18*k+.08*cos(4*a),.81+.14*k+.06*sin(5*a))
   })
   tube(pts,t=>r*(k?.116:.23)*(.62+.38*sin(PI*t))*(1+.16*cos(t*41)),k===2?0x743644:0x481e26,0,.9,1,.17)
  }
  egg(rim(.95,1.241,.23),[.05*r,.04*r,.06*r],0xf4ffff,Y,2,.66,.72)
 }
 for(const [t,a,r] of [[8.53,.72,.415],[9.38,1.13,.25],[7.92,.28,.246],[8.89,.38,.155],[8.32,2.46,.37],[9.5,2.17,.19],[6.4,2.83,.235]]){
  eye(surface(t,a),r,V(.64,sin(a)*.84,cos(a)))
 }
 // A second mouth under the eye has the muscular rim of a lamprey.
 const pit=surface(7.18,-.14)
 egg(pit,[.74,.26,.64],0x16091b,Z)
 for(let k=0;k<3;k++){
  const r=.69-k*.15
  const ring=Array.from({length:29},(_,i)=>add(add(add(pit,X,r*cos(i*TAU/28)),Y,r*.83*sin(i*TAU/28)),Z,.18+k*.032))
  tube(ring,()=>.093,(s,a)=>mix(0x5b2433,0xb58667,.43+.4*cos(a)+.11*sin(s*61)),0,.75)
  for(let i=0;i<14;i++)spike(ring[2*i],V(-.14*cos(i*TAU/14),-.1*sin(i*TAU/14),.12),.045,bone,0,.46)
 }
 // Torn dorsal fin and recurved comb of spines from tail to shoulder.
 part=bins[0]
 grid(lod(36,75,149,295),lod(3,5,9,18),s=>u=>{
  const p=surface(.18+u*7.56,1.57)
  const ridge=.67+.52*u+.54*sin(u*6.9+.5)**2
  p.y+=s*ridge*(.77+.19*cos(18*TAU*u)-.13*sin(u*53))
  p.x-=s*(.41+.39*u);p.z+=s*(.13*sin(18*u)+.07*cos(18*TAU*u))
  vert(p,mix(0x321d36,0xa95846,.15+.51*s+.26*cos(u*18*TAU)))
 },false)
 for(let i=0;i<19;i++){
  const u=i/18,p=surface(.18+u*7.56,1.57)
  spike(p,V(-.5-.36*u,.83+.57*u+.62*sin(u*6.9+.5)**2,.23*sin(i*1.6)),.068+.064*u,i%4?bone:silver,i%4?0:1,1)
 }
 // Fused lobster segments and broken troll crab legs on the flanks.
 for(const side of [-1,1]){
  for(let k=0;k<4;k++){
   const p=surface(5.1+k*.59,side>0?.42:PI-.42)
   const length=.83+.17*k
   const knee=add(p,V(.4*k-1,.75+.44*sin(k+side),side*1.1),length)
   const heel=add(knee,V(-.93+.23*k,-.33+.5*cos(k),side*.55),length)
   const point=add(heel,V(-.95,-1.4+.35*sin(k),-.3*side),length)
   for(const [u,v,r] of [[p,knee,.19],[knee,heel,.145],[heel,point,.117]]){
    tube([u,u.clone().lerp(v,.52).addScaledVector(Y,.13),v],t=>r*(.84+.29*sin(PI*t))*(v===point?1-t:1),
     (t,a)=>mix(0x291a2b,0xc65137,.56+.26*sin(4*a)+.19*cos(t*9)),0,1.05,.82,.14)
    egg(u,[r,r*1.22,r*1.16],k===2?silver:rust,Y,k===2?1:0,0,.79,.1)
    if(v!==point)for(let m=1;m<=3;m++)spike(u.clone().lerp(v,m*.21),V(-.09,.25,.04*side),r*.46,rust)
   }
  }
  const p=surface(7.64,side>0?-.59:PI+.59)
  const joint=add(p,V(.23,-.75,side*1.38),1)
  const wrist=add(joint,V(1.62,.19,side*.62),side>0?1:.66)
  tube([p,joint,wrist],t=>.34+.15*cos(t*8),t=>mix(0x3b1e28,0x9d4537,t),0,1.7,.8,.08)
  const q=side>0?1:.75
  const palm=add(wrist,X,.68*q)
  egg(palm,[.58*q,1.12*q,.43*q],0x9c4b3a,X,0,0,1.8,.16)
  for(let f of [-1,1]){
   const h=add(palm,Y,f*.29*q)
   tube([h,add(h,V(.83,.15*f,-.09*side),q),add(h,V(1.69,.33*f,-.31*side),q),
    add(h,V(2.25,-.11*f,-.5*side),q)],s=>q*(.365*(1-s)**.63+.01),s=>mix(0x974232,ink,smooth(s,.21,.67)),0,1.64,.81,.06)
   for(let b=0;b<6;b++)spike(add(h,V(.78+.2*b,-f*(.12-.048*b),-.16*side),q),V(.07,-f*.21,0),.1*q,bone)
  }
 }
 // The ventral arms are not radially symmetric. Spiral suckers face
 // away from the gut and diminish with the taper of each arm.
 for(let i=0;i<7;i++){
  const side=i%2?1:-1,az=-.91-.19*(i%3)
  const start=surface(5.4+i*.62,side>0?az:PI-az)
  const len=3.61+3.35*rand(),sway=i*2.71
  const pts=Array.from({length:14},(_,k)=>{
   const t=k/13
   return add(start,V(-len*t+.62*sin(8*t+sway),-1.93*sin(t*3.7)-.81*sin(9*t+sway),side*(1.54+1.31*sin(4*t+sway))+.55*cos(10*t)),smooth(t,0,.24))
  })
  tube(pts,t=>.011+.412*(1-t)**1.22,(t,a)=>mix(0x442039,0xb26056,.46+.35*sin(a*2+7*t)+.14*sin(38*t)),0,1.23,.89,.046)
  const frame=path(pts),count=lod(7,12,20,29)
  for(let k=0;k<count;k++){
   const t=.07+.82*k/count,{p,w,n}=frame(t)
   const a=.72*sin(t*7)+side*.43+(k%2?.41:-.41)
   const normal=w.multiplyScalar(side*cos(a)).addScaledVector(n,sin(a))
   const r=.36*(1-t)**1.22
   const centre=add(p,normal,.86*r)
   egg(centre,[r*.38,r*.22,r*.38],0xe1a787,normal,0,0,.52)
   if(tier>0)egg(add(centre,normal,.19*r),[.22*r,.05*r,.22*r],0x521b32,normal,0,0,.46)
  }
 }
 // Fishing filament, trailing sensory barbels and cold light organs.
 tube([[2.8,1.52,.16],[3.25,3,.42],[4.6,3.48,.23],[5.7,2.99,-.15],[5.91,1.81,.14]],
  s=>.094-.061*s,silver,1,1.56)
 egg(V(5.91,1.76,.14),[.22,.32,.24],0xb9ffef,Y,2,2.16,1.28,.13)
 for(let i=0;i<29;i++){
  const a=TAU*i/29,p=surface(9.84,a),l=.33+rand()**3*1.4
  const drift=V(.11,-l,cos(a)*.67*l)
  const end=add(p,drift,1)
  tube([p,add(p,V(.21,-.27,cos(a)*.21),1),end],.043+rand()*.03,i%6?lip:silver,i%6?0:1,.78)
  if(i%3===0)egg(end,[.055,.085,.055],0x8ca6a2,Y,2,.73,.61)
 }
 // Bulging seams under the cheeks and the heel of the larger crusher.
 for(const side of [-1,1]){
  for(let k=0;k<18;k++){
   const a=(side>0?.1:PI-.1)+.49*sin(5*k)
   const t=7.83+.84*cos(k*2.41)
   const p=surface(t,a),r=.06+.27*(.5+.5*cos(k*3.53))**2
   const pooled=k%3!==1
   egg(p,[r*.79,r*1.19,r],pooled?silver:rust,V(.3,1,.44),pooled?1:0,0,1.04,.23)
   if(pooled)tube([p,add(p,V(.2,-1,side*.4),r),add(p,V(-.5,-2,side*.2),r)],
    f=>r*(.25+.28*cos(f*6)**2)*(1-f)**.37,silver,1,.84)
  }
 }
 for(let k=0;k<53;k++){
  const a=k*2.4,t=2.57+rand()*6.96,r=.04+.18*rand()**3
  const p=surface(t,a)
  egg(p,[r*1.2,r,r],k%4?0x795147:silver,Y,k%4?0:1,0,.61,.17)
  if(k%4===0)spike(p,V(-r*1.62,sin(a)*r*1.87,cos(a)*r*2.1),r*.76,silver,1)
 }
 bins.forEach(({p,c,i,l},k)=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setAttribute('glow',new T.Float32BufferAttribute(l,1))
  g.setIndex(i);g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:[.52,.13,.19][k],metalness:k===1?.92:0})
  const mesh=new T.Mesh(g,mat)
  mesh.name=['Mantle','Quicksilver','Lenses'][k]
  group.add(mesh)
 })
 return group
}
