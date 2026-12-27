import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {wakes} from '../src/coast/boats/wakes.js'
import {waveLevel} from '../src/coast/water/waves.js'

function setup(vessel,height=()=>-12){
 const coast=new T.Group(),camera=new T.PerspectiveCamera()
 camera.position.set(0,3,0)
 const {update,dispose}=wakes({coast,terrain:{height}},[vessel])
 const mesh=coast.children[0],{position,wash}=mesh.geometry.attributes
 function step(clock,extra={}){
  update({camera,clock,air:true,weather:{roughness:.6},...extra})
  const geo=mesh.geometry
  const active=geo.index.array.subarray(0,geo.drawRange.count)
  assert.equal(mesh.visible,active.length>0)
  return [...new Set(active)].map(i=>({
   x:position.getX(i),y:position.getY(i),z:position.getZ(i),
   side:wash.getX(i),distance:wash.getY(i),opacity:wash.getZ(i),bow:wash.getW(i)
  }))
 }
 return {step,mesh,camera,coast,dispose}
}

test('A passing launch leaves a curved track on the moving sea, even on site arrival',()=>{
 const pose=t=>({x:40*(1-Math.cos(t/8)),z:-40*Math.sin(t/8),yaw:-t/8,speed:5})
 const boat={kind:'launch',length:6.7,beam:2.4,pose,...pose(0)}
 const {step,camera}=setup(boat)
 const trail=step(0)
 assert.ok(trail.length>100)
 for(const p of trail){
  assert.ok(Math.abs(p.y-waveLevel(p.x,p.z,0,.6))<1e-5)
  assert.ok(p.opacity>=0&&p.opacity<=1)
 }
 const wash=trail.filter(p=>!p.bow&&!p.side)
 const old=wash.find(p=>p.distance===30),then=pose(-6)
 assert.ok(Math.abs(old.x-then.x-Math.sin(then.yaw)*boat.length*.47)<1e-4)
 assert.ok(Math.abs(old.z-then.z-Math.cos(then.yaw)*boat.length*.47)<1e-4)
 assert.ok(wash[0].opacity>old.opacity)
 assert.deepEqual(step(1,{paused:true}),trail)
 camera.position.set(900,1,0)
 assert.equal(step(1,{paused:true}).length,0)
 camera.position.set(0,3,0)
 assert.deepEqual(step(1,{paused:true}),trail)
})

test('Cable ferry reverses its displaced shoulders without a central propeller plume',()=>{
 const ferry={kind:'ferry',x:0,z:0,yaw:0,speed:-2.6,beam:11,length:35}
 const {step}=setup(ferry)
 step(0)
 ferry.z=1.3
 const trail=step(.5)
 assert.ok(trail.length>0)
 for(const p of trail){
  assert.ok(Math.abs(p.x)>1)
  assert.ok(p.bow?p.z>14:p.z< -14)
 }
 ferry.speed=0
 assert.ok(step(.75).length>0)
 for(let t=1;t<13;t++)step(t)
 assert.equal(step(13).length,0)
 ferry.speed=2.6
 step(13.25)
 ferry.z-=1.3
 assert.ok(step(13.75).some(p=>p.bow&&p.z< -14))
 ferry.x+=30
 assert.equal(step(14).length,0)
})

test('Wake strips break over dry ground and use the coast depth only in the air pass',()=>{
 const pose=t=>({x:0,z:-3*t,yaw:0,speed:3})
 const boat={kind:'netter',beam:3.2,length:9,pose,...pose(0)}
 const height=(x,z)=>z>10&&z<12?1:-5
 const {step,mesh,camera,coast,dispose}=setup(boat,height)
 assert.equal(step(0,{air:false}).length,0)
 const points=step(0)
 assert.ok(points.some(p=>p.z>12)&&points.some(p=>p.z<10))
 assert.ok(points.every(p=>height(p.x,p.z)<0))
 const geo=mesh.geometry
 for(let i=0;i<geo.drawRange.count;i+=3){
  const z=[0,1,2].map(j=>geo.attributes.position.getZ(geo.index.array[i+j]))
  assert.ok(Math.max(...z)-Math.min(...z)<2)
 }
 const depth=new T.DepthTexture(),mask=camera.layers.mask
 assert.ok(!mesh.layers.test(camera.layers))
 const renderer={autoClear:true,render(obj,eye){
  assert.equal(obj,mesh)
  assert.equal(eye,camera)
  assert.ok(mesh.layers.test(camera.layers))
  assert.equal(this.autoClear,false)
  assert.equal(mesh.material.uniforms.shoreDepth.value,depth)
  throw Error('interrupted')
 }}
 assert.throws(()=>coast.userData.drawWakes(renderer,camera,depth),/interrupted/)
 assert.equal(mesh.material.uniforms.shoreDepth.value,null)
 assert.equal(renderer.autoClear,true)
 assert.equal(camera.layers.mask,mask)
 dispose()
 assert.equal(coast.userData.drawWakes,undefined)
})

test('A heading crossing ±π keeps its trail while a discontinuous turn clears it',()=>{
 const boat={kind:'launch',beam:2.4,length:6.7,x:0,z:0,yaw:Math.PI-.05,speed:4}
 const {step}=setup(boat)
 step(0)
 boat.yaw=.05-Math.PI
 boat.z=2
 const trail=step(.5)
 assert.ok(trail.length)
 assert.ok(trail.every(p=>p.bow?p.z>2:p.z<0))
 boat.yaw=0
 assert.equal(step(.6).length,0)
})
