import * as T from '../../vendor/three/three.module.js'
import {random} from '../sites.js'
import {mussel,musselBed} from './colonies/mussel.js'
import {limpet,grazingRoom} from './colonies/limpet.js'
import {hydroid} from './colonies/hydroid.js'
import {anemone} from './colonies/anemone.js'
import {batch} from './colonies/mesh.js'
import {sampler} from './colonies/sampler.js'
import {profile} from './colonies/profiles.js'
import {shrimp} from './colonies/shrimp.js'
import {ledgePatches} from './colonies/faces.js'
import {outcrops} from './colonies/outcrops.js'
import {rockRange} from './rock-range.js'

const {sin,cos,PI,sqrt,floor}=Math
const up=new T.Vector3(0,1,0)
// Triangle allowances at the default draw distance.
const budgets=[180000,54000,108000,67500,67500]

export function colonies(props){
 const {site,group,water}=props
 const layer=new T.Group(),shell=water.material(0),valves=water.material(0)
 valves.defines={...valves.defines,MUSSEL_FINISH:1}
 layer.name='Living rock'
 const shrimpBed=shrimp(props,layer)
 const rand=random(234901+site.index)
 const shapes=[mussel(random(8361)),limpet(random(39434)),hydroid(random(6234)),
  anemone(random(42)),anemone(random(1321))]
 const bed=musselBed(shapes[0],random(14329+site.index))
 const records=shapes.map(()=>[])
 const top=new T.Vector3(),axis=new T.Vector3()
 const rot=new T.Quaternion(),spin=new T.Quaternion(),scale=new T.Vector3()
 const anchor=new T.Vector3(),out=new T.Vector3(),dir=new T.Vector3()
 const p=new T.Vector3(),n=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3()
 function attach(k,position,normal,size,yaw,light){
  rot.setFromUnitVectors(up,normal).multiply(spin.setFromAxisAngle(up,yaw))
  scale.set(size,size*(.79+.37*rand()),size*(.87+.24*rand()))
  if(!k)bed.orient(rot,scale)
  const matrix=new T.Matrix4().compose(position,rot,scale)
  const warmth=rand()-.5
  const color=new T.Color(1+.36*warmth,1+.19*(rand()-.5),1-.39*warmth).multiplyScalar(light)
  if(!k)bed.seat(matrix,normal,size,color)
  records[k].push({matrix,color})
  return matrix
 }
 function patch(rock,anchor,out){
  const {sample,center,radius}=rock
  const choice=profile(site,anchor,out,center,rand)
  if(!choice)return
  const {kind,size,yaw,tint}=choice
  const k=kind===3&&rand()<.42?4:kind
  const count=kind===0?15+floor(rand()*28):kind===1?1+floor(rand()*4):2+floor(rand()*5)
  rot.setFromUnitVectors(up,out).multiply(spin.setFromAxisAngle(up,yaw))
  u.set(1,0,0).applyQuaternion(rot)
  v.set(0,0,1).applyQuaternion(rot)
  // Pack shells closely, with smaller recruits tucked among the adults.
  // Each member resamples the rock, following local cracks and corners.
  for(let i=0;i<count;i++){
   const a=i*2.4+.39*rand(),r=size*sqrt(i)*(kind===0?.39:.63)
   dir.subVectors(anchor,center).addScaledVector(u,1.34*r*cos(a)).addScaledVector(v,.82*r*sin(a))
   if(!sample(dir,p,n)||n.dot(out)<.36||p.y<site.floor(p.x,p.z)+.027||p.y>-.16)continue
   const s=size*(.66+.51*rand())
   const heading=yaw+(rand()-.5)*(kind===1?5.8:1.24)
   const host=attach(k,p,n,s,heading,tint*(.76+.53*rand()))
   if(radius)rock.hasDetails=true
   if(!k&&rand()<.18){
    top.copy(bed.crown).applyMatrix4(host)
    axis.setFromMatrixColumn(host,1).normalize()
    attach(0,top,axis,s*(.41+.28*rand()),heading+.97,tint*1.23)
   }
  }
 }
 const transform=new T.Matrix4()
 for(const mesh of group.children){
  if(!mesh.isInstancedMesh||!Number.isInteger(mesh.userData.stone))continue
  const hosts=mesh.userData.hasDetails??=new Uint8Array(mesh.count)
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,transform)
   const radius=transform.getMaxScaleOnAxis()
   if(radius<.47)continue
   const center=new T.Vector3().setFromMatrixPosition(transform)
   const rock={center,radius,sample:sampler(mesh.geometry,transform)}
   shrimpBed.settle(rock)
   const count=floor(2+radius*radius*(3+8*rand()))
   for(let j=0;j<count;j++){
    const a=2*PI*rand(),y=rand()*1.12-.12,r=sqrt(1-y*y)
    dir.set(r*cos(a),y,r*sin(a))
    if(!rock.sample(dir,anchor,out)||anchor.y<site.floor(anchor.x,anchor.z)+.025)continue
    patch(rock,anchor,out)
   }
   if(rock.hasDetails)hosts[i]=1
  }
 }

 ledgePatches(site,group,rand,patch)
 for(const mesh of group.children){
  for(const route of mesh.geometry?.userData.shelters??[])shrimpBed.occupy(route,4.6)
 }
 const spots=outcrops(props,layer,attach,shrimpBed)
 records[1]=grazingRoom(records[1])
 group.add(layer)
 const update=shapes.map((geometry,k)=>{
  return batch(layer,geometry,k?shell:valves,records[k],geometry.name,budgets[k])
 })
 return {spots,update(camera,t,quality,diver=null,detailMeters=rockRange.initial){
  for(const draw of update)draw(camera,t,quality,detailMeters)
  shrimpBed.update(camera,t,quality,diver)
 }}
}
