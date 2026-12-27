import * as T from '../../../../vendor/three/three.module.js'
import {builder} from './kit.js'
import {pilot} from './pilot.js'

const {smoothstep}=T.MathUtils

// Full-tuck pattern in the same millimetre coordinates as pilot.js. Bend
// the spine from the waist, compressing the front of the suit at the tank.
const folded={
 back(x,y,f){
  const bend=smoothstep(y+f,685,1180)
  const depth=Math.max(0,1130-y+f)
  const h=y-1215+depth*.14,r=f-81-depth*.14
  return [x,y+bend*(1110+.853*h-.523*r-y),f+bend*(140+.523*h+.853*r-f)]
 },
 // Move the elbow down while rotating each sleeve about its joint.
 arm(x,y,f){
  const h=y-996,r=f-80
  return [x+9*(1-smoothstep(y,1000,1200)),881+.966*h-.259*r,92+.259*h+.966*r]
 },
 forearm(x,y,f){
  const h=y-968,r=f-371
  const bend=1-smoothstep(f,259,337)
  return [x+9*(1-smoothstep(f,95,302)),y+bend*(.389*r-.079*h),f-bend*(.389*h+.079*r)]
 }
}

export function tuck(rider){
 // Build a second pose once, with identical section cuts, seams and indices.
 // Only morph weights and the rigid helmet transform change during a ride.
 const target=new T.Group()
 builder()(target,'Folded',kit=>pilot(kit,folded))
 const meshes=rider.children.filter(m=>m.isMesh)
 meshes.forEach((mesh,i)=>{
  const g=mesh.geometry,other=target.children[i].geometry
  for(const key of ['position','normal'])g.morphAttributes[key]=[other.attributes[key]]
  mesh.updateMorphTargets()
  other.dispose()
  target.children[i].material.dispose()
 })
 const helmet=rider.getObjectByName('Helmet')
 const centre=new T.Vector3(0,1.465,-.223)
 function update(t){
  for(const mesh of meshes)mesh.morphTargetInfluences[0]=t
  helmet.rotation.x=.06+.042*t
  helmet.position.copy(centre).applyQuaternion(helmet.quaternion).negate()
  helmet.position.add(centre)
  helmet.position.y-=.036+.127*t
  helmet.position.z-=.094*t
 }
 update(0)
 return update
}
