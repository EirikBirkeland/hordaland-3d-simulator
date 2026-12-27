import {rockRange,fadeStart2} from '../rock-range.js'
import * as T from '../../../vendor/three/three.module.js'

const {min,floor}=Math
const up=new T.Vector3(0,1,0)

// Keep the original transforms in 3D cells. Stream only the visible portion
// of each shape to one instanced draw, including on steep wall sections.
export function details(group,rand){
 const bins=new Map(),batches=[]
 const rot=new T.Quaternion(),spin=new T.Quaternion(),scale=new T.Vector3()
 const matrix=new T.Matrix4()
 function layer(shapes,material,reach){
  const adjustable=reach===undefined
  const variants=shapes.map(g=>({g,material,total:0,adjustable}))
  batches.push(...variants)
  return (index,p,n,size,yaw,sink,tint)=>{
   const b=variants[index]
   const x=floor(p.x/5),y=floor(p.y/5),z=floor(p.z/5),key=x*65536+y*256+z
   if(!bins.has(key)){
    const sphere=new T.Sphere(new T.Vector3(5*x+2.5,5*y+2.5,5*z+2.5),4.85)
    bins.set(key,{sphere,items:[],fixed:0,adjustable:false})
   }
   rot.setFromUnitVectors(up,n).multiply(spin.setFromAxisAngle(up,yaw))
   matrix.compose(p,rot,scale.setScalar(size))
   // Preserve the seeded placement sequence for gravel sharing this bed.
   const variation=.83+.17*rand()
   const limit=adjustable?0:min(12.5,1.85+reach*size)*variation
   const m=Float32Array.from(matrix.elements)
   m[12]-=m[4]*sink;m[13]-=m[5]*sink;m[14]-=m[6]*sink
   const cell=bins.get(key)
   if(adjustable)cell.adjustable=true
   else cell.fixed=Math.max(cell.fixed,limit)
   cell.items.push({m,b,size,tint,limit2:limit*limit})
   b.total++
  }
 }

 function finish(){
  const groupDetail=new T.Group()
  groupDetail.name='Shell beds and stone surfaces'
  group.add(groupDetail)
  for(const b of batches){
   const mesh=b.mesh=new T.InstancedMesh(b.g,b.material,b.total)
   mesh.name=b.g.name
   mesh.frustumCulled=false
   mesh.visible=false
   mesh.count=0
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*b.total),3).setUsage(T.DynamicDrawUsage)
   groupDetail.add(mesh)
  }
  const clip=new T.Frustum(),bound=new T.Sphere(),view=new T.Matrix4(),prev=new T.Matrix4()
  function upload(attr,count){
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,count*attr.itemSize)
   attr.needsUpdate=true
  }
  let lastDistance
  return (camera,t,detailMeters=rockRange.initial)=>{
   view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   if(lastDistance===detailMeters&&prev.equals(view))return
   lastDistance=detailMeters
   prev.copy(view)
   clip.setFromProjectionMatrix(view)
   const eye=camera.position
   const distance2=detailMeters**2
   for(const b of batches)b.mesh.count=0
   for(const cell of bins.values()){
    // A cell can hold both adjustable shells and fixed-range gravel.
    const cutoff=(camera.userData?.fullRange?detailMeters:Math.max(cell.fixed,cell.adjustable?detailMeters:0))+cell.sphere.radius
    if(eye.distanceToSquared(cell.sphere.center)>cutoff**2||!clip.intersectsSphere(cell.sphere))continue
    for(const item of cell.items){
     const {m,b,size,tint}=item
     const limit2=b.adjustable||camera.userData?.fullRange?distance2:item.limit2
     const d2=(eye.x-m[12])**2+(eye.y-m[13])**2+(eye.z-m[14])**2
     if(d2>=(b.adjustable?limit2:.998*limit2))continue
     bound.center.set(m[12],m[13],m[14])
     bound.radius=size
     if(!clip.intersectsSphere(bound))continue
     const mesh=b.mesh,i=mesh.count++,a=mesh.instanceMatrix.array
     // Sink the last few pixels into the contact point, avoiding cutoffs.
     const fade=1-T.MathUtils.smoothstep(d2/limit2,b.adjustable?fadeStart2:.4,1)
     a.set(m,i*16)
     if(fade<1)for(let j=i*16;j<i*16+11;j++)a[j]*=fade
     mesh.instanceColor.setXYZ(i,tint,tint,tint)
    }
   }
   for(const {mesh} of batches){
    mesh.visible=mesh.count>0
    if(!mesh.visible)continue
    upload(mesh.instanceMatrix,mesh.count)
    upload(mesh.instanceColor,mesh.count)
   }
  }
 }
 return {layer,finish}
}
