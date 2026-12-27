import * as T from '../../../vendor/three/three.module.js'
import {hull} from './hull.js'
import {windlass} from './windlass.js'
import {chain} from './chain.js'
import {bridge} from './bridge.js'
import {plates} from './plates.js'
import {hatches} from './hatches.js'
import {funnel} from './funnel.js'
import {mast} from './mast.js'
import {engine} from './engine.js'
import {plumose} from './plumose.js'
import {sponge} from './sponge.js'
import {hydroids} from './hydroids.js'
import {shells} from './shells.js'
import {collision} from './collision.js'
import {weather} from './weather.js'
import {scour} from './scour.js'
import {wreckFish} from './fish.js'
import {garden} from './garden.js'

const V=T.Vector3,deg=Math.PI/180
const up=new V(0,1,0)

// Bake all individual fittings into indexed, vertex-coloured surfaces.
// Keep fine work in a separate draw so it can be culled outside torch range.
function batch(){
 const positions=[],normals=[],colors=[],indices=[]
 const rgb=new T.Color()
 function add(g,color,detail){
  if(!g.attributes.normal)g.computeVertexNormals()
  const {position:p,normal:n,color:c}=g.attributes
  const start=positions.length/3
  if(color!=null)rgb.set(color)
  for(let i=0;i<p.count;i++){
   positions.push(p.getX(i),p.getY(i),p.getZ(i))
   normals.push(n.getX(i),n.getY(i),n.getZ(i))
   if(color==null)rgb.fromBufferAttribute(c,i)
   colors.push(rgb.r,rgb.g,rgb.b)
  }
  const ix=g.index?.array
  for(let i=0;i<(ix?.length??p.count);i+=3){
   const a=ix?ix[i]:i,b=ix?ix[i+1]:i+1,c=ix?ix[i+2]:i+2
   const x=p.getX(a),y=p.getY(a),z=p.getZ(a)
   const ux=p.getX(b)-x,uy=p.getY(b)-y,uz=p.getZ(b)-z
   const vx=p.getX(c)-x,vy=p.getY(c)-y,vz=p.getZ(c)-z
   // Clipped planking and underwater lofts may converge at a station.
   if((uy*vz-uz*vy)**2+(uz*vx-ux*vz)**2+(ux*vy-uy*vx)**2>1e-18)
    indices.push(start+a,start+b,start+c)
  }
 }
 function build(){
  const g=new T.BufferGeometry()
  for(const [name,values] of [['position',positions],['normal',normals],['color',colors]])
   g.setAttribute(name,new T.Float32BufferAttribute(values,3))
  g.setIndex(indices)
  g.computeBoundingSphere()
  return g
 }
 return {add,build}
}

function compose(group,material,generators,floor,gravity){
 const layers=[batch(),batch()]
 function add(g,color,detail=false){
  layers[detail?1:0].add(g,color)
 }
 function tube(a,b,r,color,detail=false,n=7,r2=r){
  const p=new V(...a),q=new V(...b),v=q.clone().sub(p)
  const g=new T.CylinderGeometry(r2,r,v.length(),n)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()))
  g.translate(...p.lerp(q,.5).toArray())
  add(g,color,detail)
 }
 function box(center,size,color,detail=false,rotation=[0,0,0]){
  const g=new T.BoxGeometry(...size)
  g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)))
  add(g.translate(...center),color,detail)
 }
 const w={floor,gravity,add,box,tube}
 for(const make of generators)make(w)
 return layers.map((layer,i)=>{
  const mesh=new T.Mesh(layer.build(),material)
  mesh.name=(generators[0]===hull?'Structure':'Colonies')+(i?' · fine':'')
  group.add(mesh)
  return mesh
 })
}

// An interpretation on the 90 m contour. The supplied approximate pin
// is in a shallow arm of the fjord. See research/coast-wreck.md.
export function wreck(ctx){
 const group=new T.Group()
 group.name='D/S Masfjord · 1944'
 group.rotation.set(-11*deg,Math.atan2(-35,-12),-12*deg,'YZX')
 const centre=new V(-80,ctx.terrain.height(-80,-75.5)+2.53,-75.5)
 group.position.copy(centre).sub(new V(18.44,0,0).applyQuaternion(group.quaternion))
 group.updateMatrix()
 const matrix=group.matrix
 const world=(x,y,z)=>new V(x,y,z).applyMatrix4(matrix)
 const inverse=matrix.clone().invert()
 const gravity=new V(0,-1,0).transformDirection(inverse)
 const floor=(x,z)=>{
  let y=-2.6
  for(let j=0;j<4;j++){
   const p=world(x,y,z)
   y+=(ctx.terrain.height(p.x,p.z)-p.y)/matrix.elements[5]
  }
  return y
 }
 const body=compose(group,weather(ctx.water.material(0)),[hull,windlass,chain,bridge,hatches,engine,funnel,mast,plates,scour],floor,gravity)
 const life=compose(group,ctx.water.material(0),[plumose,sponge,shells,hydroids],floor,gravity)
 const bloom=garden(ctx.water.uniforms,group,inverse,floor,gravity)
 ctx.subsea.add(group)

 function spot(id,name,eye,target){
  const p=world(...eye),v=world(...target).sub(p).normalize()
  ctx.spots.push({id,name,x:p.x,y:p.y,z:p.z,heading:(Math.atan2(v.x,-v.z)/deg+360)%360,tilt:Math.asin(v.y)/deg})
 }
 spot('masfjord','D/S Masfjord',[-1.3,4.52,6.16],[4.04,2.48,1.95])
 spot('wheelhouse','Masfjord · wheelhouse',[18.72,5.85,-1.32],[16.15,5.24,-.36])
 spot('funnel','Masfjord · fallen funnel',[26.4,.75,-10],[23.27,-.89,-6.66])
 const point=new V()
 function update({camera,near,air}){
  point.copy(camera.position).applyMatrix4(inverse)
  const distance2=(Math.max(0,Math.abs(point.x-18.44)-18.44))**2+point.y**2+point.z**2
  // Let the dive light reach the width of the hull on approach.
  ctx.water.uniforms.wreckSpill.value=air?0:1-T.MathUtils.smoothstep(distance2,10**2,24**2)
  group.visible=camera.userData?.fullRange||!air&&distance2<125**2
  if(!group.visible)return
  bloom.update(distance2,near,camera.userData?.fullRange)
  life[0].visible=camera.userData?.fullRange||distance2<36**2
  life[1].visible=body[1].visible=camera.userData?.fullRange||distance2<(near==='low'?10:near==='medium'?15:20)**2
 }
 function dispose(){
  ctx.water.uniforms.wreckSpill.value=0
  bloom.dispose()
 }
 return {update,dispose,...collision(matrix,floor),fish:wreckFish(matrix,floor)}
}
