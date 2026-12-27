import * as T from '../../vendor/three/three.module.js'

// Normal swims use bounded pooled batches. A whole-scene view may need more
// space. Replace both attributes together and release the old GPU buffers.
export function growInstances(mesh){
 const slots=2*mesh.instanceMatrix.count
 mesh.dispose()
 for(const name of ['instanceMatrix','instanceColor']){
  const previous=mesh[name]
  const next=new T.InstancedBufferAttribute(new Float32Array(slots*previous.itemSize),previous.itemSize)
  next.setUsage(previous.usage)
  next.array.set(previous.array)
  mesh[name]=next
 }
}
