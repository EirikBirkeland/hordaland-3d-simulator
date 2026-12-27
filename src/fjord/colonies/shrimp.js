import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {crevice} from './crevices.js'
import {retreat} from './retreat.js'
import {shrimpModel} from './shrimp-model.js'

const {abs,min}=Math

// The host is sampled exactly. Reject approaches intersecting a neighbour's
// clearance volume, including the space needed for the animal to turn.
function clear(rocks,center,{perch,hide}){
 for(const rock of rocks){
  const {x,y,z,r,h}=rock
  if(abs(center.x-x)<1e-4&&abs(center.z-z)<1e-4)continue
  if(abs(perch.x-x)>r*1.18+.4||abs(perch.z-z)>r*1.18+.4)continue
  const radius=r*1.18+.069,height=h*1.08+.069
  for(let i=0;i<=4;i++){
   const t=i/4
   const dx=perch.x+(hide.x-perch.x)*t-x,dz=perch.z+(hide.z-perch.z)*t-z
   const dy=perch.y+(hide.y-perch.y)*t-y
   if((dx*dx+dz*dz)/(radius*radius)+(dy*dy)/(height*height)<1)return false
  }
 }
 return true
}

export function shrimp({site,water,rocks=[]},layer){
 const rand=random(625329+site.index),population=[]
 const limit=12,slots=rocks.length+256,geometry=shrimpModel(rand,slots)
 const {pose}=geometry.attributes
 const material=water.material(18,1)
 material.defines={...material.defines,SWIMMERS:1}
 const mesh=new T.InstancedMesh(geometry,material,slots)
 mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(slots*3),3).setUsage(T.DynamicDrawUsage)
 mesh.name=geometry.name
 mesh.userData.grit=true
 mesh.visible=false
 mesh.frustumCulled=false
 mesh.count=0
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 layer.add(mesh)

 function occupy(route,range){
  const step=retreat(route,route.size??.08+.03*rand(),rand)
  population.push({step,mat:new T.Matrix4(),phase:9*rand(),range,route})
 }
 function settle(rock){
  const {center,radius}=rock
  if(center.y< -36||rand()>(center.y> -15?.64:.33))return
  const route=crevice(site,rock,rand)
  if(!route||!clear(rocks,center,route))return
  occupy(route,min(4.6,radius*9))
 }

 const clip=new T.Frustum(),view=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),.18)
 const visible=[]
 const nearest=(a,b)=>a.distance-b.distance
 function update(camera,t,quality,diver){
  const low=quality==='low',medium=quality==='medium'
  clip.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  visible.length=0
  for(const animal of population){
   // Motion and all shelter timers run even while the observer looks away.
   const activity=animal.step(t,diver,animal.mat)
   if(activity<0)continue
   bounds.center.setFromMatrixPosition(animal.mat)
   const distance=camera.position.distanceToSquared(bounds.center)
   const range=camera.userData?.fullRange?Infinity:animal.range*(low?.58:medium?.8:1)
   if(distance>=.998*range*range||!clip.intersectsSphere(bounds))continue
   animal.fade=1-T.MathUtils.smoothstep(distance,.55*range*range,range*range)
   animal.distance=distance
   animal.activity=activity
   const {peek,hide}=animal.route
   animal.light=peek===undefined?1:.16+.84*T.MathUtils.smoothstep(bounds.center.distanceTo(hide),.07,.27)
   visible.push(animal)
  }

  // Keep companions in the same opening together on low detail. Picking
  // just the nearest would swap individuals as they flick backwards.
  const capacity=camera.userData?.fullRange?slots:low?(visible.some(a=>a.route.peek!==undefined)?3:1):medium?5:limit
  if(visible.length>capacity)visible.sort(nearest)
  mesh.count=min(visible.length,capacity)
  mesh.visible=mesh.count>0
  if(!mesh.visible)return
  for(let i=0;i<mesh.count;i++){
   const {mat,fade,activity,phase,light}=visible[i]
   mesh.setMatrixAt(i,mat)
   mesh.instanceColor.setXYZ(i,light,light,light)
   const out=mesh.instanceMatrix.array
   if(fade<1)for(let j=i*16;j<i*16+11;j++)out[j]*=fade
   const cycle=t+phase
   pose.setXYZW(i,cycle*7,activity,cycle,activity>.16?-activity:.44+.22*Math.sin(cycle*2))
  }
  mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=pose.needsUpdate=true
 }
 return {settle,occupy,update}
}
