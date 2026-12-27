import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {waterSystem} from '../src/water.js'
import {alignSun,sunPass} from '../src/fjord/optics/sun.js'
import {castsInto} from '../src/fjord/budget.js'
import {shingle} from '../src/fjord/geology/drift.js'
import {wakes} from '../src/fjord/silt.js'
import {refract} from '../src/fjord/optics/lenses.js'

test('Refraction deposits energy in the lens channel without altering the noise field',()=>{
 const a=new Uint8Array(128*128*4).fill(79),b=a.slice()
 refract(a,128);refract(b,128)
 assert.deepEqual(a,b)
 let sum=0,hot=0
 for(let i=0;i<a.length;i+=4){
  assert.ok(a[i]===79&&a[i+1]===79&&a[i+2]===79)
  sum+=a[i+3]
  if(a[i+3]>96)hot++
 }
 assert.ok(sum/16384>38&&sum/16384<51)
 assert.ok(hot>500)
})

test('Light projection stays locked to integral texels on camera motion',()=>{
 const camera=new T.PerspectiveCamera(),sun=new T.Vector3(-.41,.84,.36).normalize()
 const light=new T.OrthographicCamera(-8,8,8,-8,.05,48)
 const anchor=new T.Vector3(33,-9,-38)
 for(const res of [1024,2048]){
  camera.position.set(36,-6.5,-38)
  alignSun(camera,light,sun,res)
  const a=anchor.clone().project(light)
  for(let i=0;i<48;i++){
   camera.position.x+=.00173;camera.rotation.y+=.003
   alignSun(camera,light,sun,res)
   const b=anchor.clone().project(light).sub(a).multiplyScalar(res*.5)
   for(const n of [b.x,b.y])assert.ok(Math.abs(n-Math.round(n))<1e-7)
  }
 }
})

test('A caster outside the frame can throw a shadow across its edge',()=>{
 const clip=new T.Frustum().setFromProjectionMatrix(new T.PerspectiveCamera(90,1,.1,22).projectionMatrix)
 const ball=new T.Sphere(new T.Vector3(0,3,-2),.1),sun=new T.Vector3(0,1,0)
 assert.ok(!clip.intersectsSphere(ball))
 assert.ok(castsInto(clip,ball,sun,1.5))
 assert.ok(!castsInto(clip,ball,sun,.4))
 assert.ok(!castsInto(clip,ball,sun.negate(),1.5))
})

test('The shadow pass restores game materials and render targets, even after an exception',()=>{
 const camera=new T.PerspectiveCamera(),scene=new T.Scene(),water=waterSystem()
 const original=water.material(3)
 original.defines.SWIMMERS=1
 const kelp=new T.Mesh(new T.BoxGeometry(),original)
 scene.add(kelp,water.sky)
 let active=null,calls=0
 const draw=sunPass({setRenderTarget(t){active=t},render(){
  calls++
  assert.ok(active?.depthTexture?.isDepthTexture)
  assert.equal(water.sky.visible,false)
  assert.equal(kelp.material.vertexShader,original.vertexShader)
  assert.equal(kelp.material.defines.SWIMMERS,1)
  assert.equal(kelp.material.uniforms.clock,water.uniforms.clock)
  if(calls===1)throw Error('abort')
 }},water.uniforms)
 assert.throws(()=>draw(scene,camera,'high'),/abort/)
 assert.equal(kelp.material,original);assert.equal(water.sky.visible,true)
 assert.equal(active,null)
 draw(scene,camera,'medium')
 assert.equal(water.uniforms.shadowTexel.value,1/1024)
 draw(scene,camera,'low')
 assert.equal(water.uniforms.shadowTexel.value,0)
 water.uniforms.day.value=.01
 draw(scene,camera,'high')
 assert.equal(water.uniforms.penumbra.value,null)
 assert.equal(calls,2)
})

test('Close debris regenerates identically and stays seated on sloping bottom',()=>{
 const site={floor:(x,z)=>-.18*x+.11*z-3}
 const group=new T.Group(),camera=new T.PerspectiveCamera(61,1.6,.026,220)
 const update=shingle(site,group,new T.MeshBasicMaterial())
 function frames(x,q){
  camera.position.set(x,site.floor(x,0)+.92,0)
  camera.rotation.x=-1.14;camera.updateMatrixWorld()
  update(camera,q)
  return group.children.map(m=>m.instanceMatrix.array.slice(0,16*m.count))
 }
 const first=frames(0,'high')
 assert.ok(first.every(a=>a.length>0))
 for(const data of first)for(let j=0;j<data.length;j+=16){
  const gap=site.floor(data[j+12],data[j+14])-data[j+13]
  assert.ok(gap>=0&&gap<.014)
 }
 assert.ok(frames(0,'low').every(a=>a.length===0))
 frames(32,'high')
 assert.deepEqual(frames(0,'high'),first)
})

test('Tail wash raises sediment only on soft ground and only for nearby movement',()=>{
 const site={floor:()=>-9,normal:()=>new T.Vector3(0,1,0)}
 let bed=-9
 const marks=[]
 const animal={profile:{style:'wrasse',cruise:.22},length:.4,pos:new T.Vector3(0,-8.9,1),vel:new T.Vector3(.78,0,0)}
 const stir=wakes(site,{bed:()=>bed},[animal],{emit(...args){marks.push(args)}})
 const eye=new T.Vector3(0,-8.5,0)
 stir(0,eye,null)
 assert.equal(marks.length,1)
 assert.ok(marks[0][0]<0&&marks[0][1]===-9)
 stir(.2,eye,null)
 stir(1,new T.Vector3(25,0,0),null)
 bed=-8.9;stir(2,eye,null)
 bed=-9;animal.pos.y=-7;stir(3,eye,null)
 assert.equal(marks.length,1)
 stir(4,eye,eye)
 eye.x+=.32
 stir(4.3,eye,eye)
 assert.equal(marks.length,2)
})
