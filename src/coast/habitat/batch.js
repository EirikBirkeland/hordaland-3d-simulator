import * as T from '../../../vendor/three/three.module.js'
import {rockRange,fadeStart2} from '../../fjord/rock-range.js'

// Match the coast's loose shells and rubble. Draw each colony down toward
// its attachment in the last 15% of the chosen range. The offset needs
// submillimetre precision only within the colony itself.
export function gardenFinish(material){
 const reach={value:rockRange.initial}
 if(material.isShaderMaterial){
  material.uniforms.settlerRange=reach
  material.vertexShader=material.vertexShader
   .replace('void main(){',`
    attribute vec3 settlerOffset;
    uniform float settlerRange;
    void main(){`)
   .replace('vec3 p=position;',`
    vec3 fromEye=position-settlerOffset-cameraPosition;
    float boundary=dot(fromEye,fromEye)/(settlerRange*settlerRange);
    vec3 p=position-settlerOffset*smoothstep(${fadeStart2},1.,boundary);`)
 }
 return reach
}

// Consolidate each outcrop and each of its gardens into one indexed draw.
// The small colonies are authored in metres, with Y out from the substrate.
export function batch(){
 const positions=[],normals=[],colours=[],indices=[],patches=[],offsets=[]
 const v=new T.Vector3(),n=new T.Vector3(),rgb=new T.Color()
 function emit(anchor,g,color){
  if(!g.attributes.normal)g.computeVertexNormals()
  const {position,normal,color:paint}=g.attributes
  const first=positions.length/3,start=indices.length
  if(!paint)rgb.set(color)
  const light=anchor?.shade??1
  for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i)
   n.fromBufferAttribute(normal,i)
   if(anchor){
    v.applyQuaternion(anchor.q)
    offsets.push(Math.round(v.x*32767),Math.round(v.y*32767),Math.round(v.z*32767))
    v.add(anchor.p)
    n.applyQuaternion(anchor.q)
   }
   if(paint)rgb.fromBufferAttribute(paint,i)
   positions.push(v.x,v.y,v.z)
   normals.push(n.x,n.y,n.z)
   colours.push(rgb.r*light,rgb.g*light,rgb.b*light)
  }
  const ix=g.index?.array
  for(let i=0;i<(ix?.length??position.count);i++)indices.push(first+(ix?ix[i]:i))
  if(anchor){
   const last=patches[patches.length-1]
   if(last?.p===anchor.p)last.end=indices.length
   else patches.push({p:anchor.p,start,end:indices.length,on:true})
  }
 }

 function build(parent,material,name){
  if(!indices.length)return
  const g=new T.BufferGeometry()
  for(const [key,values] of [['position',positions],['normal',normals],['color',colours]])
   g.setAttribute(key,new T.Float32BufferAttribute(values,3))
  if(offsets.length)g.setAttribute('settlerOffset',new T.Int16BufferAttribute(offsets,3,true))
  g.setIndex(indices)
  g.computeBoundingBox()
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  parent.add(mesh)
  return mesh
 }
 return {emit,build,patches}
}

// Change only the element list when a whole colony crosses the user's
// distance threshold. Tiny rods and fans can't be cut off in mid-water.
export function detailCull(mesh,patches){
 if(!mesh)return ()=>{}
 const g=mesh.geometry,dynamic=g.index.setUsage(T.DynamicDrawUsage)
 const source=dynamic.array.slice()
 let count=source.length
 return (eye,limit)=>{
  if(g.boundingBox.distanceToPoint(eye)>limit){
   mesh.visible=false
   return
  }
  let dirty=false
  for(const patch of patches){
   const on=eye.distanceToSquared(patch.p)<=limit*limit
   if(on!==patch.on){patch.on=on;dirty=true}
  }
  if(dirty){
   count=0
   for(const {start,end,on} of patches)if(on){
    dynamic.array.set(source.subarray(start,end),count)
    count+=end-start
   }
   g.setDrawRange(0,count)
   if(count){
    dynamic.clearUpdateRanges()
    dynamic.addUpdateRange(0,count)
    dynamic.needsUpdate=true
   }
  }
  mesh.visible=count>0
 }
}
