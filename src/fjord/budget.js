import {rockRange} from './rock-range.js'
import {gneiss} from './gneiss.js'
import * as T from '../../vendor/three/three.module.js'
import {levelAt} from '../library.js'

// The dive camera has a fixed 61° vertical field of view. Measure apparent
// size at 1080p so resizing the canvas won't switch models under the cursor.
const focal=540/Math.tan(61*Math.PI/360)
const benthic=new Set(['anemones','benthos','bivalves','corals','decapods',
 'feather','lemon','littoral','octopus','prawns','shells','spidercrabs',
 'squat','stars','troll'])

export function detailFor(a,distance,level='high',focus){
 const cap=levelAt(a.id,distance,level)
 if(a===focus)return distance<(a.kind==='mercury'?22:10)&&level==='high'?'master':cap
 const plant=a.kind==='kelp'||a.kind==='wrack'
 if(!cap||a.move||a.awake||(!plant&&!benthic.has(a.kind)))return cap

 // Long stipes have little surface detail. Use the width of the frond
 // cluster as the feature size. Hold each tier a little longer on retreat.
 // A wrack spray occupies a small fraction of its frond envelope.
 const spray=distance<10&&plant&&a.id.endsWith('wrack')
 const width=plant?Math.min(spray?.22:.54,a.size):a.size
 const pixels=focal*width*a.scale/Math.max(.01,distance)
 if(distance>=10)return pixels<(a.level?3:4)?null:cap
 if(cap==='low')return cap
 const high=a.level==='high',medium=high||a.level==='medium'
 const close=spray?(high?1.45:1.30):(high?1.85:1.65)
 const mid=spray?(medium?2.75:2.4):(medium?3.1:2.75)
 if(cap==='high'&&(distance<close||pixels>=(high?108:120)))return 'high'
 if(distance<mid||pixels>=(medium?40:45))return 'medium'
 return 'low'
}

function submit(mesh,n){
 mesh.count=n
 mesh.visible=n>0
 if(!n)return
 const attr=mesh.instanceMatrix
 attr.clearUpdateRanges()
 attr.addUpdateRange(0,16*n)
 attr.needsUpdate=true
}

// Keep the static placement and the bed used for collisions intact.
// Pack just the visible transforms into the draw buffers on camera motion.
export function rockBudget(group,material,coast=true){
 const clip=new T.Frustum(),view=new T.Matrix4(),previous=new T.Matrix4()
 const stones=group.children.filter(m=>m.isInstancedMesh&&(!material||m.material===material)&&m.material.uniforms?.mode?.value===7)
 const batches=stones.map(mesh=>{
  const source=mesh.instanceMatrix.array.slice(),k=mesh.userData.stone
  const hasDetails=mesh.userData.hasDetails
  const models=[0,1].map(t=>new T.InstancedMesh(gneiss(k,t,coast),material,mesh.count))
  group.add(...models)
  models.push(mesh)
  for(const m of models){
   m.count=m===mesh?mesh.count:0
   m.frustumCulled=false
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  mesh.geometry.computeBoundingSphere()
  const transform=new T.Matrix4()
  const bounds=Array.from({length:mesh.count},(_,i)=>{
   mesh.getMatrixAt(i,transform)
   const sphere=mesh.geometry.boundingSphere.clone().applyMatrix4(transform)
   sphere.radius*=1.13
   return sphere
  })
  const tier=new Uint8Array(mesh.count).fill(3),counts=[0,0,0]
  return (eye,detailMeters)=>{
   counts.fill(0)
   let changed=false
   for(let i=0;i<bounds.length;i++){
    const sphere=bounds[i]
    let next=0
    const sun=material.uniforms.sun.value
    if(clip.intersectsSphere(sphere)||sphere.radius>.055&&eye.distanceToSquared(sphere.center)<144&&castsInto(clip,sphere,sun,2.5*sphere.radius)){
     const d=eye.distanceTo(sphere.center),r=sphere.radius
     const pixels=focal*r/Math.max(d,.01)
     // Water transmission reaches zero at 115 m even at full clarity.
     if(detailMeters>rockRange.max||d<=115+r&&pixels>=(tier[i] ? .75 : 1)){
      // Keep attached shells on the exact surface used to place them.
      const supporting=hasDetails?.[i]&&d<=detailMeters+r
      next=supporting||pixels>(tier[i]===3?84:97)?3:pixels>(tier[i]>1?20:24)?2:1
     }
    }
    if(next!==tier[i]){tier[i]=next;changed=true}
    if(!next)continue
    const start=16*counts[next-1]++
    if(!changed)continue
    const dest=models[next-1].instanceMatrix.array
    for(let k=0;k<16;k++)dest[start+k]=source[16*i+k]
   }
   if(!changed)return
   for(let j=0;j<3;j++)submit(models[j],counts[j])
  }
 })
 let lastDistance
 return (camera,detailMeters=rockRange.initial)=>{
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  if(lastDistance===detailMeters&&previous.equals(view))return
  lastDistance=detailMeters
  previous.copy(view)
  clip.setFromProjectionMatrix(view)
  for(const update of batches)update(camera.position,detailMeters)
 }
}

// A caster just outside the view can still shade the visible bed. Test
// the swept sphere along the light path against all six clipping planes.
export function castsInto(clip,sphere,sun,distance){
 const {center,radius}=sphere
 let start=0,end=distance
 for(const plane of clip.planes){
  const margin=plane.distanceToPoint(center)+radius,rate=plane.normal.dot(sun)
  if(rate>.000001)end=Math.min(end,margin/rate)
  else if(rate<-.000001)start=Math.max(start,margin/rate)
  else if(margin<0)return false
  if(start>end)return false
 }
 return true
}
