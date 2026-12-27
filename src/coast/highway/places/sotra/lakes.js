import * as T from '../../../../../vendor/three/three.module.js'
import {water} from '../romarheim/water.js'
import {lakes} from './water-data.js'

export {lakes}

export function sotraLakes(ctx,height){
 const group=new T.Group()
 group.name='Øygarden · lakes'
 group.userData=ctx.coast.userData
 ctx.coast.add(group)
 // Use the shared wind, sky, and bank shader without extra reflection passes.
 water({ctx:{coast:group,water:ctx.water},height},lakes,2.5)
 const basins=group.children[0]
 basins.name='Sotra · freshwater'
 const ranges=basins.children.map(mesh=>{
  mesh.geometry.computeBoundingSphere()
  const {center,radius}=mesh.geometry.boundingSphere
  return {mesh,center,limit:Math.min(12000,3900+radius*8)**2}
 })
 return {update({camera,fullRange}){
  for(const {mesh,center,limit} of ranges){
   mesh.visible=fullRange||camera.position.distanceToSquared(center)<limit
  }
 }}
}
