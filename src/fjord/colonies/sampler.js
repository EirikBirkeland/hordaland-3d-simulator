import * as T from '../../../vendor/three/three.module.js'

// Gneiss is a radial deformation of a cube grid. Undo the Y compression
// only to locate the grid cell. The hit and normal use its actual facets.
export function sampler(geometry,matrix){
 const position=geometry.attributes.position,index=geometry.index.array
 const cells=Math.sqrt(index.length/36)
 const world=matrix.clone(),local=world.clone().invert()
 const normal=new T.Matrix3().getNormalMatrix(world)
 const ray=new T.Ray(),cube=new T.Vector3()
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 function hit(i,p,n){
  a.fromBufferAttribute(position,index[i])
  b.fromBufferAttribute(position,index[i+1])
  c.fromBufferAttribute(position,index[i+2])
  if(!ray.intersectTriangle(a,b,c,false,p))return false
  p.applyMatrix4(world)
  T.Triangle.getNormal(a,b,c,n).applyNormalMatrix(normal)
  return true
 }
 function cell(value){
  return Math.min(cells-1,Math.floor((value+1)*.5*cells))
 }
 return function sample(direction,p,n){
  ray.direction.copy(direction).transformDirection(local)
  cube.copy(ray.direction)
  cube.y/=.98
  const x=Math.abs(cube.x),y=Math.abs(cube.y),z=Math.abs(cube.z)
  const size=Math.max(x,y,z)
  if(!(size>0))return false
  const axis=size===x?0:size===y?1:2
  const side=axis*2+(cube.getComponent(axis)>0?1:0)
  const u=cell(cube.getComponent((axis+1)%3)/size)
  const v=cell(cube.getComponent((axis+2)%3)/size)
  const first=((side*cells+u)*cells+v)*6
  if(hit(first,p,n)||hit(first+3,p,n))return true
  // At a grid edge, rounding vertices to float32 can shift the hit
  // across a cell boundary or even onto an adjacent cube face.
  for(let i=0;i<index.length;i+=3)if(hit(i,p,n))return true
  return false
 }
}
