import * as T from '../../../vendor/three/three.module.js'

// Keep the survey indices unchanged for collision and deterministic woodland.
// Most distant survey tiles contain only a handful of faces. Submit adjacent
// ones together, while leaving dense stretches of road independently cullable.
export function terrainTiles(parent,mesh,tiles){
 if(!tiles){parent.add(mesh);return}
 const source=mesh.geometry,idx=source.index.array
 const groups=new Map(),parts=[]
 for(const [start,end,x,y,z,r] of tiles){
  if(end<=start)continue
  const key=Math.floor(x/1800)+Math.floor(z/1800)*1024
  let group=groups.get(key)
  if(!group||group.length+end-start>90000){
   group={length:0,sphere:new T.Sphere(),ranges:[]}
   groups.set(key,group)
   parts.push(group)
  }
  group.ranges.push(idx.subarray(start,end))
  group.length+=end-start
  group.sphere.union(new T.Sphere(new T.Vector3(x,y,z),r))
 }
 for(const part of parts){
  const geometry=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(source.attributes))geometry.setAttribute(name,attribute)
  const elements=part.ranges.length===1?part.ranges[0]:new Uint32Array(part.length)
  if(part.ranges.length>1){
   let offset=0
   for(const range of part.ranges){
    elements.set(range,offset)
    offset+=range.length
   }
  }
  delete part.ranges
  geometry.setIndex(new T.BufferAttribute(elements,1))
  geometry.boundingSphere=part.sphere
  const tile=new T.Mesh(geometry,mesh.material)
  tile.name=mesh.name;tile.receiveShadow=true
  tile.matrixAutoUpdate=false
  parent.add(tile)
  part.tile=tile
 }
 // Oblique clip planes in the water reflections replace the usual far
 // plane. Bound those draws too. Leave padding for movement between updates.
 const last=new T.Vector3(Infinity,0,0)
 let previous
 return {update({camera,fullRange}){
  if(fullRange===previous&&last.distanceToSquared(camera.position)<64**2)return
  previous=fullRange;last.copy(camera.position)
  for(const {sphere,tile} of parts)
   tile.visible=fullRange||last.distanceToSquared(sphere.center)<(camera.far+100+sphere.radius)**2
 }}
}
