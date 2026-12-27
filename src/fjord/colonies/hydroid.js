import * as T from '../../../vendor/three/three.module.js'

const {cos,sin,PI}=Math

// Three plumes share a creeping base. The flanking shoots lean away
// from the leader and turn their rows of polyps into different planes.
function plume(i,rand){
 const height=i?.54+.16*rand():.84+.06*rand()
 const reach=i?i*(.27+.09*rand()):.08*(rand()-.5)
 const bend=.085+.072*rand(),tilt=i*.88+.48*(rand()-.5)
 const roll=.87*(rand()-.5)
 function centre(t){
  return new T.Vector3(reach*t,height*t,bend*t*t-i*.1*t)
 }
 function frame(t){
  const axis=new T.Vector3(reach,height,2*bend*t-i*.1).normalize()
  const a=tilt+roll*t
  const side=new T.Vector3(cos(a),0,sin(a))
  side.addScaledVector(axis,-axis.dot(side)).normalize()
  const normal=new T.Vector3().crossVectors(axis,side)
  return {axis,side,normal}
 }
 return {centre,frame,height}
}

function shoot(i,rand,straw,ivory,v,indices){
 const {centre,frame,height}=plume(i,rand)
 const levels=i?[-.06,.25,.56]:[-.05,.22,.42,.62]
 let prev
 for(const t of levels){
  const {side,normal}=frame(t)
  const r=height*(.024-.017*t)
  const ring=Array.from({length:3},(_,k)=>{
   const a=k*2*PI/3
   const p=centre(t).addScaledVector(side,r*cos(a)).addScaledVector(normal,r*sin(a))
   return v(p,t<0?0x684629:straw,.61+.49*t)
  })
  if(prev)for(let k=0;k<3;k++){
   const j=(k+1)%3
   indices.push(prev[k],prev[j],ring[k],ring[k],prev[j],ring[j])
  }
  prev=ring
 }
 const tip=v(centre(1),ivory)
 for(let k=0;k<3;k++)indices.push(prev[k],prev[(k+1)%3],tip)

 // Attach to the straight segments of the stem so the fine branches
 // stay connected even on the strongly curved outer shoots.
 levels.push(1)
 for(let k=1;k<levels.length;k++)for(const sign of [-1,1]){
  const u=k===levels.length-1?.51:.865
  const f=u+.064*sign+.028*(rand()-.5)
  const t=levels[k-1]+f*(levels[k]-levels[k-1])
  const root=centre(levels[k-1]).lerp(centre(levels[k]),f)
  const {axis,side,normal}=frame(t)
  const len=height*(.14+.11*sin(t*PI))*(.89+.18*rand())
  const dir=side.multiplyScalar(sign).addScaledVector(axis,.48+.25*rand())
   .addScaledVector(normal,.27*(rand()-.5)).normalize()
  function point(s,h,d,c){
   return v(root.clone().addScaledVector(dir,s*len).addScaledVector(axis,h*height)
    .addScaledVector(normal,d*height),c)
  }
  indices.push(point(0,-.011,0,straw),point(0,.011,0,straw),point(1,0,0,ivory))
  const polyps=t>.73?3:4
  for(let n=0;n<polyps;n++){
   const s=.21+.6*n/(polyps-1)
   const depth=(n%2?1:-1)*(.03+.022*rand())
   indices.push(point(s-.046,0,0,straw),point(s+.046,0,0,straw),
    point(s+.14,.059+.036*rand(),depth,ivory))
  }
 }
}

export function hydroid(rand){
 const positions=[],rgb=[],indices=[]
 const straw=new T.Color(0xbe884f).lerp(new T.Color(0xd9bb82),rand())
 const ivory=new T.Color(0xf3dbba).lerp(new T.Color(0xfff9dc),rand())
 function vertex(p,tint,light=1){
  const c=new T.Color(tint).multiplyScalar(light)
  rgb.push(c.r,c.g,c.b)
  return positions.push(p.x,p.y,p.z)/3-1
 }
 for(const i of [-1,0,1])shoot(i,rand,straw,ivory,vertex,indices)
 const g=new T.BufferGeometry()
 g.name='Feather hydroids'
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(indices)
 g.computeBoundingBox()
 g.scale(1,1/g.boundingBox.max.y,1)
 g.computeVertexNormals()
 g.computeBoundingSphere()
 return g
}
