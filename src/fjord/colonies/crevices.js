import * as T from '../../../vendor/three/three.module.js'

const {abs,cos,sin,min,max,PI}=Math
const up=new T.Vector3(0,1,0)

// Search from the foot of the rock upwards. A shrimp feeding just above
// a seam should be able to back into that seam in a single tail flick.
export function crevice(site,{center,sample},rand){
 const perch=new T.Vector3(),normal=new T.Vector3()
 const hide=new T.Vector3(),hideNormal=new T.Vector3()
 const front=new T.Vector3(),side=new T.Vector3(),ray=new T.Vector3()
 const point=new T.Vector3(),hit=new T.Vector3(),n=new T.Vector3()
 const axis=new T.Vector3(),probe=new T.Vector3()
 const phase=2*PI*rand()
 let best=null,score=-Infinity

 function clear(p){
  if(p.y<site.floor(p.x,p.z)+.009)return false
  ray.subVectors(p,center)
  return sample(ray,hit,n)&&ray.lengthSq()>=hit.distanceToSquared(center)
 }
 function openRoute(){
  // Allow less lift than the smallest shrimp uses. The low tail fan
  // needs a separate check at both ends of the range of body lengths.
  for(let j=0;j<=8;j++){
   const t=j/8
   axis.lerpVectors(normal,hideNormal,t).normalize()
   point.lerpVectors(perch,hide,t).addScaledVector(axis,.017*sin(PI*t))
   if(j&&j<8&&!clear(point))return false
   side.copy(front).projectOnPlane(axis).normalize()
   if(!clear(probe.copy(point).addScaledVector(side,.055).addScaledVector(axis,.004)))return false
   point.addScaledVector(axis,.0009)
   if(!clear(probe.copy(point).addScaledVector(side,-.04))||
      !clear(probe.copy(point).addScaledVector(side,-.055)))return false
  }
  return true
 }

 for(let i=0;i<72;i++){
  if(i>=40&&best)break
  const angle=phase+i*2.399963
  ray.set(cos(angle),rand()*.84-.34,sin(angle))
  if(!sample(ray,hide,hideNormal)||hideNormal.y>.58||hide.y>-.28)continue
  const gap=hide.y-site.floor(hide.x,hide.z)
  if(gap<.04)continue
  front.copy(up).projectOnPlane(hideNormal).normalize()
   .applyAxisAngle(hideNormal,(rand()-.5)*2.66)
  ray.subVectors(hide,center).addScaledVector(front,.17+.13*rand())
  if(!sample(ray,perch,normal)||normal.y<-.2||normal.dot(hideNormal)<.53)continue
  if(perch.y>-.21||perch.y<site.floor(perch.x,perch.z)+.072)continue
  if(max(abs(perch.x),abs(perch.z),abs(hide.x),abs(hide.z))>49.84)continue
  front.subVectors(perch,hide)
  const length=front.length()
  if(length<.15||length>.31||front.y<.018)continue
  front.divideScalar(length)
  if(abs(front.dot(normal))>.47||abs(front.dot(hideNormal))>.47)continue

  // Measure the two lips across a crack relative to its local tangent.
  // On a smooth boulder favour an undercut or a gap at the sand line.
  side.crossVectors(front,hideNormal).normalize()
  let lips=0
  for(const d of [-.083,.083]){
   ray.subVectors(hide,center).addScaledVector(side,d)
   if(sample(ray,hit,n))lips+=min(.022,hit.sub(hide).dot(hideNormal))
  }
  if(lips<.007&&hideNormal.y>-.1&&gap>.16)continue
  const shelter=lips*23-.65*hideNormal.y+.09/(.075+gap)
  if(shelter<=score||!openRoute())continue
  score=shelter
  best={perch:perch.clone(),hide:hide.clone(),normal:normal.clone(),hideNormal:hideNormal.clone()}
 }
 return best
}
