import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {brushUniforms,updateBrush} from '../src/fjord/brush.js'
import {waterSystem} from '../src/water.js'
import {sunPass} from '../src/fjord/optics/sun.js'

const point=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const fish=()=>({awake:true,length:.8,profile:{style:'wrasse'},pos:point(),
 mat:new T.Matrix4(),vel:point(.7,0,0)})

// Signed displacement in millimetres at one world lattice point.
function read(u,x=0,y=0,z=0){
 const {data,width:n}=u.brushField.value.image
 const cell=m=>Math.round(m*6)&(n-1)
 const i=4*(cell(x)+n*(cell(y)+n*cell(z)))
 return [0,1,2].map(j=>5*(data[i+j]-128))
}

test('Observer movement, attached plants and hidden animals exert no force',()=>{
 const u=brushUniforms(),camera={position:point()}
 const items=[{dead:true},{absent:true},{alive:false},{visibility:0},{buried:true},
  {awake:false},{kind:'kelp',pilot:{}},{kind:'wrack',pilot:{}},{pos:point(17,0,0)}]
  .map(a=>({...fish(),...a}))
 const version=u.brushField.value.version
 for(let i=0;i<40;i++){
  camera.position.set(i/12,1-i/20,.5)
  updateBrush(u,items,camera,i/30)
 }
 assert.equal(u.brushArea.value.w,0)
 assert.equal(u.brushField.value.version,version)
})

test('Flanks part in opposite directions, drag follows a swimming animal and stays at its depth',()=>{
 const u=brushUniforms(),camera={position:point()},a=fish(),items=[a]
 updateBrush(u,items,camera,0)
 const right=read(u,0,0,1/6),left=read(u,0,0,-1/6)
 assert.ok(right[2]>50)
 assert.equal(right[2],-left[2])
 assert.ok(read(u)[0]>30)
 assert.deepEqual(read(u,0,1,0),[0,0,0])
 assert.deepEqual(read(u,0,0,1),[0,0,0])
 camera.position.set(-1.46,.37,.14)
 updateBrush(u,items,camera,.1)
 assert.deepEqual(read(u,0,0,1/6),right)
 camera.position.set(64/6,0,0)
 updateBrush(u,items,camera,.2)
 assert.deepEqual(read(u,64/6,0,1/6),[0,0,0],'no wake across a wrapped edge')
})

test('Diver pressure pauses, rebounds briefly and settles at the same rate at 20 and 60 Hz',()=>{
 function sample(hz){
  const u=brushUniforms(),camera={position:point()},items=[]
  const result=[],offset=()=>read(u,1/3)[0]
  updateBrush(u,items,camera,0,camera.position)
  const held=offset(),frame=u.brushField.value.version
  assert.ok(held>180)
  updateBrush(u,items,camera,0)
  assert.equal(offset(),held)
  assert.equal(u.brushField.value.version,frame)
  for(let i=1;i<=2*hz;i++){
   updateBrush(u,items,camera,i/hz)
   if(i%(hz/10)===0)result.push(offset())
  }
  assert.ok(result[0]>held*.75&&result[0]<held)
  assert.ok(result[5]<0&&result[5]>-.12*held)
  assert.equal(result.at(-1),0)
  assert.equal(u.brushArea.value.w,0)
  return result
 }
 assert.deepEqual(sample(20),sample(60))
})

test('A vehicle parts blades along its hull even with a detached camera',()=>{
 const camera={position:point(8,0,5)}
 function hull(heading){
  const u=brushUniforms()
  const vehicle={pos:point(),width:1.4,height:1.6,length:4,heading}
  updateBrush(u,[],camera,0,null,.7,vehicle)
  return u
 }
 const north=hull(0),east=hull(Math.PI/2)
 assert.ok(read(north,.5,0,-2)[0]>150)
 assert.deepEqual(read(east,.5,0,-2),[0,0,0])
 assert.equal(read(east,2,0,.5)[2],read(north,.5,0,-2)[0])
 assert.deepEqual(read(north,0,2,-2),[0,0,0])
})

test('A rewind clears earlier wakes and each water system keeps its own field',()=>{
 const u=brushUniforms(),other=brushUniforms(),camera={position:point()}
 const a=fish(),items=[a]
 updateBrush(u,items,camera,9)
 assert.ok(read(u)[0]>0)
 assert.deepEqual(read(other),[0,0,0])
 a.arrivedAt=0
 updateBrush(u,items,camera,0)
 assert.deepEqual(read(u),[0,0,0])
 assert.equal(u.brushArea.value.w,0)
 updateBrush(u,items,camera,1)
 const partial=read(u)[0]
 updateBrush(u,items,camera,2)
 assert.ok(partial>0&&partial<read(u)[0])
})

test('Plant silhouettes use the same contact field in the sun and colour passes',()=>{
 const water=waterSystem(),u=water.uniforms,camera=new T.PerspectiveCamera()
 const scene=new T.Scene(),plant=water.material(3),shoot=new T.Mesh(new T.BoxGeometry(),plant)
 scene.add(shoot)
 assert.equal(water.material(0).defines.PLANT_BRUSH,undefined,'fixed holdfast')
 assert.equal(water.material(1).defines.PLANT_BRUSH,undefined,'fish')
 assert.equal(plant.defines.PLANT_BRUSH,1)
 assert.equal(plant.uniforms.brushField,u.brushField)
 assert.equal(plant.uniforms.brushArea,u.brushArea)
 const items=[]
 updateBrush(u,items,camera,0,camera.position)
 const version=u.brushField.value.version
 updateBrush(u,items,camera,.1,camera.position)
 assert.equal(u.brushField.value.version,version,'no upload while the field is steady')
 let drawn=false
 sunPass({setRenderTarget(){},render(){
  drawn=true
  assert.notEqual(shoot.material,plant)
  assert.equal(shoot.material.defines.PLANT_BRUSH,1)
  assert.equal(shoot.material.vertexShader,plant.vertexShader)
  assert.equal(shoot.material.uniforms.brushField,u.brushField)
  assert.equal(shoot.material.uniforms.brushArea,u.brushArea)
 }},u)(scene,camera,'medium')
 assert.ok(drawn)
 assert.equal(shoot.material,plant)
})
