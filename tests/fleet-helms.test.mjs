import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {Builder} from '../src/coast/boats/build.js'
import {helms} from '../src/coast/boats/helms.js'
import {motorboat} from '../src/coast/boats/motorboat.js'
import {sjarkhouse} from '../src/coast/boats/sjarkhouse.js'

for(const [kind,build] of [['launch',motorboat],['netter',sjarkhouse]]){
 test(kind+' skipper is visible only through the moving cabin glazing',()=>{
  const b=new Builder()
  build(b)
  const enamel=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true})
  const main=new T.Mesh(b.geometry(),enamel),dive=new T.Group()
  const berth=main.clone(),ferry=new T.Group()
  const crew=helms({},[{kind,main,dive},{kind:'ferry',main:ferry},{main:berth}])
  assert.equal(berth.children.length+dive.children.length+ferry.children.length,0)
  assert.equal(main.children.length,1)
  assert.equal(main.material,enamel)
  const glass=main.children[0]
  assert.ok(glass.geometry.index.count<=300)
  assert.equal(glass.material.depthFunc,T.EqualDepth)
  assert.equal(glass.material.depthWrite,false)
  assert.ok(glass.renderOrder>main.renderOrder)
  const shader={...T.ShaderLib.phong,uniforms:{}}
  glass.material.onBeforeCompile(shader)
  assert.match(shader.vertexShader,/helmRay=position-/)
  assert.match(shader.fragmentShader,/diffuseColor.rgb\*=1.-skipper\(\)/)
  const station=shader.uniforms.helmStation.value,pose=shader.uniforms.helmPose.value
  main.position.set(227,.13,-318)
  main.rotation.set(.05,.78,-.036,'YXZ')
  main.updateMatrixWorld()
  const eye=station.clone().applyMatrix4(main.matrixWorld)
  // The glass depth and parent depth must match after yaw, pitch and roll.
  for(const v of [[0,0,-1],[1,0,0],[-1,0,0]]){
   const axis=new T.Vector3(...v).applyQuaternion(main.quaternion)
   const ray=new T.Raycaster(eye.clone().addScaledVector(axis,3),axis.negate(),0,3)
   const surface=ray.intersectObject(main,false)[0]
   const pane=ray.intersectObject(glass,false)[0]
   assert.ok(pane&&surface&&Math.abs(pane.distance-surface.distance)<1e-6)
  }
  const camera=new T.PerspectiveCamera()
  camera.position.copy(eye).x+=3.7
  const frame={camera,detailMeters:4,clock:10}
  crew.update(frame)
  assert.ok(glass.visible&&pose.w>0&&pose.w<1)
  const frozen=pose.clone()
  crew.update({...frame,paused:true})
  assert.deepEqual(pose,frozen)
  crew.update({...frame,clock:11})
  assert.notEqual(pose.y,frozen.y)
  crew.update({...frame,detailMeters:1})
  assert.equal(glass.visible,false)
  crew.update({...frame,detailMeters:50})
  assert.ok(glass.visible&&pose.w===1)
  main.visible=false
  crew.update(frame)
  assert.equal(glass.visible,false)
 })
}
