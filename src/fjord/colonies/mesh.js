import * as T from '../../../vendor/three/three.module.js'
import {rockRange,fadeStart2} from '../rock-range.js'

// Keep the transform, tint and radius together. A cell can span a vertical
// wall, so use the depth axis as well as the two chart coordinates.
function partition(records,geometry){
 if(!geometry.boundingSphere)geometry.computeBoundingSphere()
 const {center,radius}=geometry.boundingSphere
 // Bound the whole model about its attachment, including when it shrinks.
 const extent=center.length()+radius
 const data=new Float32Array(20*records.length),cells=new Map()
 const bound=new T.Sphere()
 for(let i=0;i<records.length;i++){
  const {matrix,color}=records[i],offset=20*i
  matrix.toArray(data,offset)
  color.toArray(data,offset+16)
  bound.radius=data[offset+19]=extent*matrix.getMaxScaleOnAxis()
  const {x,y,z}=bound.center.fromArray(data,offset+12)
  const key=Math.floor(x/4)*65536+Math.floor(y/4)*256+Math.floor(z/4)
  let cell=cells.get(key)
  if(!cell){
   cell={sphere:new T.Sphere(),items:[]}
   cells.set(key,cell)
  }
  cell.sphere.union(bound)
  cell.items.push(i)
 }
 return {data,cells:Array.from(cells.values())}
}

function upload(attr,count){
 attr.clearUpdateRanges()
 attr.addUpdateRange(0,count*attr.itemSize)
 attr.needsUpdate=true
}

export function batch(group,geometry,material,records,name,maxTris=15000){
 const triangles=(geometry.index??geometry.attributes.position).count/3
 // Allocate once for the largest radius. Only upload the portion in view.
 const capacity=records.length
 const mesh=new T.InstancedMesh(geometry,material,capacity)
 mesh.name=name
 mesh.userData.grit=true
 mesh.frustumCulled=false
 mesh.count=0
 mesh.visible=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage)
 group.add(mesh)

 const {data,cells}=partition(records,geometry)
 const d2=new Float32Array(records.length),visible=[]
 const priority=new Float32Array(records.length)
 const ranked=(a,b)=>priority[a]-priority[b]
 const clip=new T.Frustum(),bound=new T.Sphere()
 const view=new T.Matrix4(),last=new T.Matrix4()
 let lastQuality,lastDistance
 return (camera,t,quality='high',detailMeters=rockRange.initial)=>{
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  if(lastQuality===quality&&lastDistance===detailMeters&&view.equals(last))return
  last.copy(view)
  lastQuality=quality
  lastDistance=detailMeters
  clip.setFromProjectionMatrix(view)
  const eye=camera.position
  const limit2=detailMeters**2
  const budget=maxTris*(quality==='low'?.12:quality==='medium'?.45:1)*Math.max(1,(detailMeters/rockRange.initial)**2)
  const limit=Math.min(capacity,Math.floor(budget/triangles))
  visible.length=0
  for(const {sphere,items} of cells){
   if(eye.distanceToSquared(sphere.center)>(detailMeters+sphere.radius)**2||!clip.intersectsSphere(sphere))continue
   for(const i of items){
    const offset=20*i
    bound.center.fromArray(data,offset+12)
    const distance=eye.distanceToSquared(bound.center)
    if(distance>=limit2)continue
    bound.radius=data[offset+19]
    if(!clip.intersectsSphere(bound))continue
    d2[i]=distance
    visible.push(i)
   }
  }

  // Keep the first two metres intact. When a dense bed exceeds its budget,
  // thin it gradually with distance instead of cutting off the entire far
  // edge. A stable rank per shell avoids picking a new subset every frame.
  if(visible.length>limit){
   for(const i of visible){
    const weight=(Math.imul(i,0x9e3779b1)>>>0)/4294967296
    priority[i]=d2[i]<4?d2[i]-4:(d2[i]-4)*weight
   }
   visible.sort(ranked)
  }
  mesh.count=Math.min(limit,visible.length)
  mesh.visible=mesh.count>0
  if(!mesh.visible)return
  const out=mesh.instanceMatrix.array
  for(let j=0;j<mesh.count;j++){
   const i=visible[j],src=20*i,dst=16*j
   const fade=1-T.MathUtils.smoothstep(d2[i],fadeStart2*limit2,limit2)
   for(let k=0;k<12;k++)out[dst+k]=data[src+k]*fade
   for(let k=12;k<16;k++)out[dst+k]=data[src+k]
   mesh.instanceColor.setXYZ(j,data[src+16],data[src+17],data[src+18])
  }
  upload(mesh.instanceMatrix,mesh.count)
  upload(mesh.instanceColor,mesh.count)
 }
}
