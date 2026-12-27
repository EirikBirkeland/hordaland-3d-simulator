import * as T from '../../../vendor/three/three.module.js'
import {random} from './common.js'

const V=T.Vector3, {cos,sin,PI,floor}=Math, turn=2*PI
const pigments=[
 [0x782317,0xf0601d,0xffd594],
 [0x982e10,0xff9716,0xffeb9c],
 [0x651717,0xd73c1f,0xffb776],
 [0x882717,0xff772c,0xffdfac],
 [0x8c4017,0xfca329,0xffefaf]
].map(p=>p.map(c=>new T.Color(c)))

// Trace the outside, roll over the lip and descend into the central cavity.
// Height, radius, pigment (root -1 to rim +1), light, glow
const wall=[
 [-.03,.71,-1,.24,0],[.12,.65,-.8,.5,0],[.25,.55,-.44,.74,0],
 [.41,.58,-.17,.9,.01],[.57,.71,0,.94,.02],[.72,.83,.04,1,.03],
 [.84,.9,0,.98,.03],[.93,.95,.07,.91,.03],[.969,1.03,.36,1,.066],
 [.995,1.015,.86,1,.12],[1,.94,1,1,.12],[.979,.858,.55,.91,.07],
 [.92,.795,0,.52,.012],[.77,.71,-.46,.25,0],[.5,.438,-.85,.09,0]
]

export function sponges(seed){
 const rand=random(seed),xyz=[],rgb=[],glow=[],index=[]
 function vertex(p,c,light,lum=0){
  xyz.push(p.x,p.y,p.z)
  rgb.push(c.r*light,c.g*light,c.b*light)
  return glow.push(lum)-1
 }
 // Rings run clockwise viewed down the growth axis.
 function join(a,b){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   if(typeof b==='number')index.push(a[i],b,a[j])
   else index.push(a[i],b[i],a[j],a[j],b[i],b[j])
  }
 }
 function vase(origin,top,r,n,palette,count){
  const [root,skin,cream]=palette
  const axis=top.clone().sub(origin).normalize()
  const u=new V(axis.y,-axis.x,0).normalize(),v=u.clone().cross(axis)
  const bend=(rand()-.5)*.48,phase=rand()*turn,lean=rand()*turn
  const squash=.75+.23*rand(),twist=.5*(rand()-.5)
  const flutes=floor(n*.28),belly=(rand()-.3)*.22
  const rows=[]
  for(const [k,[t,width,tint,light,lum]] of wall.entries()){
   const row=[],center=origin.clone().lerp(top,t).addScaledVector(v,bend*r*sin(PI*t))
   const paint=skin.clone().lerp(tint<0?root:cream,Math.abs(tint))
   for(let i=0;i<n;i++){
    const a=turn*i/n,b=a+twist*t
    const pleat=cos(flutes*a+phase+.58*sin(3*a+phase))
    const lobes=.108*sin(3*a+phase)+.067*cos(2*a-lean)
    const lip=.17*sin(a+lean)+.09*cos(3*a-phase)+.046*pleat
    const spread=r*width*(1+lobes+(.09-.04*t)*pleat+belly*sin(PI*t)**2)
    const p=center.clone().addScaledVector(u,spread*cos(b))
     .addScaledVector(v,spread*squash*sin(b)).addScaledVector(axis,r*t*t*lip)
    const groove=.84+.18*pleat+.09*sin(4*a-phase+3*t)+.28*(rand()-.5)
    row.push(vertex(p,paint,light*groove,lum))
   }
   if(k)join(rows[k-1],row)
   rows.push(row)
  }
  join(rows.at(-1),vertex(origin.clone().lerp(top,.34),root,.023))

  // Each tiny intake pore grows from a triangle of the bent, fluted wall.
  // A raised collar surrounds a darker recessed centre.
  const point=i=>new V().fromArray(xyz,3*i)
  const collar=skin.clone().lerp(cream,.34)
  for(let j=0;j<count;j++){
   const i=floor((j+rand()*.7)*n/count),next=(i+1)%n
   const k=2+floor(5*rand())
   const [a,b,c]=(rand()<.5
    ? [rows[k][i],rows[k+1][i],rows[k][next]]
    : [rows[k+1][next],rows[k][next],rows[k+1][i]]).map(point)
   const center=a.clone().add(b).add(c).multiplyScalar(1/3)
   const x=b.sub(a).normalize(),normal=x.clone().cross(c.sub(a)).normalize()
   const z=x.clone().cross(normal),size=r*(.059+.075*rand())
   const foot=[],rim=[]
   for(let l=0;l<5;l++){
    const angle=turn*l/5
    const d=x.clone().multiplyScalar(cos(angle)).addScaledVector(z,.84*sin(angle))
    foot.push(vertex(center.clone().addScaledVector(d,size).addScaledVector(normal,-.25*size),skin,.58))
    rim.push(vertex(center.clone().addScaledVector(d,.55*size).addScaledVector(normal,.48*size),collar,.95,.052))
   }
   join(foot,rim)
   join(rim,vertex(center.addScaledVector(normal,.09*size),root,.19))
  }
 }

 const spin=turn*rand(),hue=floor(5*rand())
 function radial(a,d,h){return new V(d*cos(a),h,d*sin(a))}
 vase(new V(),radial(spin,.048,.96),.235+.04*rand(),30,pigments[hue],20)
 // Unequal generations lean out from a common foot, with the youngest
 // tucked between the two largest flanking cups.
 const sides=[[.73,.201,24,16],[.385,.145,16,9],[.58,.174,22,14],[.48,.164,20,12]]
 for(const [i,[height,r,n,count]] of sides.entries()){
  const a=spin+i*PI/2+.26*(rand()-.5)
  const top=radial(a,.48+rand()*.064,height+.097*(rand()-.5))
  vase(radial(a+.28*(rand()-.5),.235,0),top,r,n,pigments[(hue+i+1)%5],count)
 }

 // Low overlapping lobes with smaller swollen tips along the edge.
 for(let i=0;i<=13;i++){
  const a=spin+turn*(i+rand()*.58)/13
  const center=i===13?new V():radial(a,.315+.081*rand(),0)
  const r=i===13?.34:.102+.088*rand(),h=.071+.1*rand()
  const [root,skin,cream]=pigments[(hue+i)%5]
  let prev
  const collar=skin.clone().lerp(cream,.32)
  for(const [w,t,paint,light] of [[1,-.21,root,.26],[.91,.48,skin,.36],[.56,.83,skin,.65],[.24,1,collar,.96]]){
   const ring=[]
   for(let k=0;k<7;k++){
    const p=radial(a+turn*k/7,w*r*(.81+.38*rand()),h*t*(.88+.21*rand())).add(center)
    ring.push(vertex(p,paint,light*(.7+.36*rand())))
   }
   if(prev)join(prev,ring)
   prev=ring
  }
  join(prev,vertex(center.setY(h*.59),root,.1))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('glow',new T.Float32BufferAttribute(glow,1))
 g.setIndex(index)
 g.computeBoundingBox()
 const size=g.boundingBox.getSize(new V())
 g.scale(Math.max(1,1.1/size.x),1/g.boundingBox.max.y,Math.max(1,1.1/size.z))
 g.computeVertexNormals()
 return g
}
