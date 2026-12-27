import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,PI,abs}=Math

// At the tide line, take the shelter from a measured depression between
// two raised lips. One open channel leads to a feeding perch on the lip.
export function tidalShelters(geometry,bed,animals,rand){
 const routes=[],plants=(animals?.items??[]).filter(a=>a.tidal)
 const perch=new T.Vector3(),hide=new T.Vector3(),direction=new T.Vector3()
 const normal=new T.Vector3(),hideNormal=new T.Vector3(),point=new T.Vector3()
 if(!geometry.boundingBox)geometry.computeBoundingBox()
 const {min,max}=geometry.boundingBox
 function face(p,n){
  const {x,z}=p,h=.019
  n.set(bed(x-h,z)-bed(x+h,z),2*h,bed(x,z-h)-bed(x,z+h)).normalize()
  return n.y>.41
 }
 function clear(){
  for(let i=1;i<8;i++){
   const t=i/8
   point.lerpVectors(perch,hide,t)
   if(point.y+.022*sin(PI*t)<bed(point.x,point.z))return false
  }
  point.copy(perch).addScaledVector(direction,.055)
  if(point.y+.005<bed(point.x,point.z))return false
  point.copy(perch).addScaledVector(direction,-.05)
  return point.y+.004>=bed(point.x,point.z)
 }
 for(let j=0;j<3200&&routes.length<12;j++){
  const x=min.x+rand()*(max.x-min.x),z=min.z+rand()*(max.z-min.z),y=bed(x,z)
  if(y< -2.65||y>-.59)continue
  hide.set(x,y,z)
  if(routes.some(r=>r.hide.distanceToSquared(hide)<.61**2))continue
  const a=rand()*2*PI,u=cos(a),v=sin(a)
  const lips=bed(x+.096*v,z-.096*u)+bed(x-.096*v,z+.096*u)-2*y
  if(lips<.044||!face(hide,hideNormal))continue
  const d=.152+.084*rand(),px=x+d*u,pz=z+d*v
  perch.set(px,bed(px,pz),pz)
  if(perch.y<y+.007||perch.y>y+.165||!face(perch,normal))continue
  if(normal.dot(hideNormal)<.6)continue
  direction.subVectors(perch,hide).normalize()
  if(abs(direction.dot(normal))>.35||abs(direction.dot(hideNormal))>.48)continue
  direction.projectOnPlane(normal).normalize()
  if(!clear()||plants.some(a=>a.pos.distanceToSquared(perch)<.104**2))continue
  routes.push({perch:perch.clone(),hide:hide.clone(),normal:normal.clone(),hideNormal:hideNormal.clone()})
 }
 return routes
}
