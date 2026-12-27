import * as T from '../../../vendor/three/three.module.js'
import {random} from './common.js'

const V=T.Vector3,{cos,sin,PI}=Math,tau=2*PI
const [plum,rust,ochre,rose,blush,cream,ivory]=[
 0x51293e,0x934850,0xc88561,0xe4a38b,0xffd3c2,0xffedcf,0xfffbed
].map(c=>new T.Color(c))

export function thicket(seed){
 const rand=random(seed),range=(a,b)=>a+(b-a)*rand()
 const xyz=[],rgb=[],glow=[],index=[],knuckles=[]
 function vertex(p,c,light,g){
  xyz.push(p.x,p.y,p.z)
  rgb.push(c.r*light,c.g*light,c.b*light)
  return glow.push(g)-1
 }

 // Sweep elliptical, fluted sections around a crooked centreline. Return
 // the seam positions too, so the next tier grows out of the actual bends.
 function lobe(start,dir,length,r,sides,profile,cap,shade,depth=0){
  const u=(Math.abs(dir.y)>.92?new V(0,0,1):new V(0,1,0)).cross(dir).normalize()
  const v=dir.clone().cross(u)
  const phase=tau*rand(),flatten=range(.73,.97),curl=range(-.56,.56)
  const radial=a=>u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
  const bend=radial(tau*rand()).multiplyScalar(r*range(.15,.52))
  const centers=[]
  let last
  for(const [t,w,color,g] of profile){
   const center=start.clone().addScaledVector(dir,t*length).addScaledVector(bend,sin(t*PI))
   centers.push(center)
   const ring=[]
   for(let k=0;k<sides;k++){
    const a=phase+k*tau/sides+curl*t
    const flute=.11*sin(3*a+phase)+.07*cos(2*a-phase)+range(-.067,.067)
    const width=w*r*(1+flute)
    const p=center.clone().addScaledVector(u,width*cos(a))
     .addScaledVector(v,width*sin(a)*flatten)
     .addScaledVector(dir,r*(.094*sin(2*a+phase)+range(-.04,.04)))
    if(!t)p.y=Math.max(-.045,p.y)
    ring.push(vertex(p,color,Math.min(1,shade*(.94+.46*flute+rand()*.08)),g))
   }
   if(last){
    for(let i=0;i<sides;i++){
     const j=(i+1)%sides
     index.push(last[i],last[j],ring[i],last[j],ring[j],ring[i])
    }
   }
   last=ring
  }
  const pole=vertex(start.clone().addScaledVector(dir,length-depth),...cap)
  for(let i=0;i<sides;i++)index.push(last[i],last[(i+1)%sides],pole)
  return {centers,radial}
 }

 // A swollen shoulder rolls inward to a scalloped lip. The recessed
 // centre stays warm and dark even under the diver's lamp.
 function cup(start,axis,length,r,sides,base,tone){
  const tint=cream.clone().lerp(ivory,rand()),light=range(.91,1)
  const mouth=rust.clone().lerp(rose,rand())
  lobe(start,axis,length,r,sides,[
   [.04,.68,base,.04],[.7,1.09,tone,.14],[1,.74,tint,range(.21,.26)]
  ],[mouth,range(.43,.74),.012],light,.62*r)
 }

 function club(start,dir,size,n){
  const r=size*range(.070,.091),length=size*range(.18,.266)
  const skin=blush.clone().lerp(cream,rand()*.77)
  const shade=range(.81,1),base=ochre.clone().lerp(rose,rand())
  const {centers,radial}=lobe(start,dir,length,r,6,[
   [.01,.77,base,.005],[.47,.94,rose,.024],[.74,1.16,skin,.055],[.94,.77,skin,.085]
  ],[cream,shade,.1],shade)
  knuckles.push(centers[2])
  const spin=tau*rand(),tone=cream.clone().lerp(blush,rand()*.6)
  const head=dir.clone().addScaledVector(radial(spin+PI),range(.08,.38)).normalize()
  cup(centers[2],head,r*range(1.37,2.06),r*range(.54,.7),7,skin,cream)
  for(let k=0;k<n;k++){
   const side=radial(spin+(k+range(-.14,.14))*tau/n)
   const axis=side.clone().addScaledVector(dir,range(.08,1.04)).normalize()
   const origin=centers[1].clone().lerp(centers[3],range(.03,.85)).addScaledVector(side,r*.33)
   cup(origin,axis,r*range(.99,1.69),r*range(.36,.57),5,rose,tone)
  }
 }

 // Low spreading skirts surround a tighter cluster of upright lobes.
 const spin=rand()*tau
 for(let i=0;i<11;i++){
  const low=i<6,central=i===10
  const a=spin+(i+range(-.22,.22))*tau/(low?6:4)
  const h=low?range(.23,.4):central?.72:range(.48,.64)
  const reach=low?range(.38,.49):central?.08:range(.2,.32)
  const outward=new V(cos(a),0,sin(a))
  const start=outward.clone().multiplyScalar(low?.087:.032)
  start.y=-.019
  const end=outward.clone().multiplyScalar(reach)
  end.y=h
  const dir=end.clone().sub(start).normalize()
  const width=range(.086,.121)
  const {centers,radial}=lobe(start,dir,start.distanceTo(end),width,7,[
   [0,1.33,plum,0],[.34,.85,rust,0],[.61,.78,ochre,.003],
   [.82,1.02,ochre,.013],[.96,.69,rose,.032]
  ],[blush,.89,.05],range(.76,1))
  const count=2+i%2,phase=rand()*tau
  club(centers[3],dir,range(.97,1.19),2+i%3)
  for(let j=0;j<count;j++){
   const offset=radial(phase+(j+range(-.13,.13))*tau/count)
   const axis=offset.addScaledVector(dir,range(.22,.95))
   axis.y+=.27
   axis.y=Math.max(axis.y,-.17)
   const origin=centers[2].clone().lerp(centers[4],range(-.21,.76))
   club(origin,axis.normalize(),range(.82,1.12),2+(i+j+1)%3)
  }
  for(const sign of [-1,1]){
   const origin=centers[1].clone().lerp(centers[2],rand())
   const axis=radial(phase+sign*1.42).addScaledVector(dir,.43).normalize()
   cup(origin,axis,width*range(1.21,1.63),width*.33,5,ochre,blush)
  }
 }

 // Bake a soft shadow between overlapping heads, including inside the
 // crown where the surrounding skeleton screens out light from above.
 const p=new V()
 let height=0,radius=0
 for(let i=0;i<xyz.length;i+=3){
  p.fromArray(xyz,i)
  height=Math.max(height,p.y)
  radius=Math.max(radius,Math.hypot(p.x,p.z))
  let shade=0
  for(const c of knuckles){
   const d=c.distanceToSquared(p)
   if(d<.085)shade+=Math.max(0,1-d/.085)**2*(c.y>p.y?.34:.16)
  }
  const light=1/(1+shade)
  for(let j=0;j<3;j++)rgb[i+j]*=light
  glow[i/3]*=light
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('glow',new T.Float32BufferAttribute(glow,1))
 g.setIndex(index)
 const scale=.821/radius
 g.scale(scale,1/height,scale)
 g.computeVertexNormals()
 g.computeBoundingBox()
 g.computeBoundingSphere()
 return g
}
