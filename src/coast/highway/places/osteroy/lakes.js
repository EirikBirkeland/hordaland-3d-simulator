import * as T from '../../../../../vendor/three/three.module.js'
import {water} from '../romarheim/water.js'
import {lakes as osteroy} from './data.js'
import {nordhordland} from './nordhordland.js'

// Share the same basin list with the route chart and tree exclusions.
export const lakes=osteroy.concat(nordhordland)

// Reuse the regional ripple and skyline shader. These are independent
// water planes at their surveyed levels, with no extra mirror passes.
export function osteroyLakes(ctx,height){
 const coast=new T.Group()
 coast.name='Osterøy and Nordhordland · freshwater'
 coast.userData=ctx.coast.userData
 ctx.coast.add(coast)
 water({ctx:{coast,water:ctx.water},height},lakes,2.4)
 const surfaces=coast.children[0]
 surfaces.name='Osterøy and Nordhordland · lakes'
 const ranges=surfaces.children.map(surface=>{
  surface.geometry.computeBoundingSphere()
  const {center,radius}=surface.geometry.boundingSphere
  return {surface,center,rangeSq:Math.min(12000,3600+radius*6)**2}
 })
 return {update({camera,fullRange}){
  // Keep the largest reservoirs visible from aircraft and distant ridges.
  for(const {surface,center,rangeSq} of ranges){
   surface.visible=fullRange||camera.position.distanceToSquared(center)<rangeSq
  }
 }}
}
