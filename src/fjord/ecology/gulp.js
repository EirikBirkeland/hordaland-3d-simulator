import * as T from '../../../vendor/three/three.module.js'
import {asset} from '../../library.js'
import {mouthFraction} from '../feeding.js'

const {smoothstep}=T.MathUtils
const headFirst=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI)

// A captured fish leaves its school immediately. For a fraction of a
// second a separate body follows the same mouth that made contact.
export function gulps(ground,water){
 const active=[],rotation=new T.Quaternion(),offset=new T.Vector3(),basis=new T.Matrix4()
 const material=water.material(1)
 function caught(prey,hunter,t){
  if(active.length>=6)return
  const model=asset(prey.id,'low'),mesh=new T.Group()
  for(const {geometry} of model.parts){
   // The school's shared geometry may have instance attributes attached.
   const g=geometry.clone()
   g.deleteAttribute('pose')
   g.deleteAttribute('presence')
   mesh.add(new T.Mesh(g,material))
  }
  mesh.name=prey.id+' catch'
  ground.group.add(mesh)
  rotation.setFromRotationMatrix(basis.extractRotation(hunter.mat)).invert()
  const start=prey.pos.clone().sub(hunter.pos).applyQuaternion(rotation)
  const attitude=new T.Quaternion().setFromRotationMatrix(basis.extractRotation(prey.mat))
  attitude.premultiply(rotation)
  const ratio=prey.length/hunter.length
  active.push({mesh,hunter,t,start,attitude,scale:prey.length/model.size,
   length:prey.length,duration:.37+.82*ratio})
 }
 function release(i){
  const {mesh}=active[i]
  mesh.removeFromParent()
  for(const part of mesh.children)part.geometry.dispose()
  active.splice(i,1)
 }
 function draw(t){
  for(let i=active.length-1;i>=0;i--){
   const {mesh,hunter,start,attitude,length,scale,duration,t:born}=active[i]
   const u=(t-born)/duration
   if(u>=1||hunter.absent||hunter.dead||hunter.pilot?.eyes){release(i);continue}
   const turn=smoothstep(u,0,.41),gulp=smoothstep(u,.23,1)
   rotation.setFromRotationMatrix(basis.extractRotation(hunter.mat))
   const reach=mouthFraction(hunter)*hunter.length
   offset.set(reach+length*(.16-.64*gulp),-.018*hunter.length,0)
   mesh.position.copy(start).lerp(offset,turn).applyQuaternion(rotation).add(hunter.pos)
   mesh.quaternion.copy(attitude).slerp(headFirst,turn).premultiply(rotation)
   mesh.scale.setScalar(scale*(1-.68*smoothstep(u,.68,1)))
  }
 }
 return {caught,draw,dispose(){
  while(active.length)release(active.length-1)
  material.dispose()
 }}
}
