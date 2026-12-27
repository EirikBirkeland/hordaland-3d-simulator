import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {wash} from '../src/coast/boats/wash.js'
import {waveLevel} from '../src/coast/water/waves.js'

function run(boat){
 const subsea=new T.Group(),camera=new T.PerspectiveCamera()
 const effect=wash({subsea},[boat])
 const mesh=subsea.children[0],g=mesh.geometry
 camera.position.set(0,-1,4)
 function frame(clock,settings={}){
  effect.update({camera,clock,...settings})
  assert.equal(mesh.visible,g.instanceCount>0)
  return Array.from({length:g.instanceCount},(_,i)=>new T.Vector4().fromBufferAttribute(g.attributes.drop,i))
 }
 return {frame,mesh,eye:camera.position}
}

test('World-space wake survives a turn, air capture and pause, then dissipates',()=>{
 const boat={x:0,z:0,yaw:0,speed:4,kind:'launch'}
 const {frame,mesh,eye}=run(boat)
 assert.equal(mesh.material.depthWrite,false)
 assert.ok(mesh.material.depthTest&&mesh.userData.submergedOnly)
 assert.ok(frame(0).length)
 boat.z=-1
 assert.equal(frame(.25,{air:true}).length,0)
 boat.yaw=Math.PI/2
 const particles=frame(.5)
 assert.ok(particles.some(p=>p.z>4)&&particles.some(p=>p.x>3.9))
 assert.deepEqual(frame(.5),particles)
 assert.deepEqual(frame(1,{paused:true}),particles)
 eye.set(0,-1,60)
 assert.equal(frame(.5,{paused:true}).length,0)
 eye.z=4
 const close=frame(.5,{detailMeters:1,paused:true})
 assert.ok(close.length&&close.length<particles.length)
 for(const p of close)assert.ok(Math.hypot(p.x,p.y-eye.y,p.z-eye.z)<=1)
 boat.speed=0
 assert.ok(frame(.75).length)
 for(let i=4;i<=20;i++)frame(i*.25)
 assert.equal(frame(5).length,0)
})

test('Cable ferry entrains water at its two trailing corners in either direction',()=>{
 const boat={x:0,z:0,yaw:0,speed:0,kind:'ferry',beam:11,length:35}
 const {frame,eye}=run(boat)
 assert.equal(frame(0).length,0)
 for(const sign of [-1,1]){
  boat.speed=sign*2.5
  eye.z=sign*16.7
  const drops=frame(sign>0?4:2)
  assert.ok(drops.some(p=>p.x>4)&&drops.some(p=>p.x< -4))
  assert.ok(drops.every(p=>Math.abs(p.x)>4&&Math.abs(p.z-eye.z)<.1))
 }
})

test('Repeated simulation times give the same netter wash across frame rates',()=>{
 const pose=t=>({x:0,z:-2*t,speed:2,yaw:0})
 function advance(rate){
  const boat={...pose(0),kind:'netter',pose}
  const {frame}=run(boat)
  const storm={weather:{roughness:1}}
  const start=frame(0,storm)
  assert.ok(start.some(p=>p.z>6))
  for(let i=1;i<=rate*5;i++){
   Object.assign(boat,pose(i/rate))
   frame(i/rate,{air:true})
  }
  const full=frame(5,storm)
  assert.ok(frame(5,{...storm,near:'low'}).length<full.length)
  for(const p of full)assert.ok(p.y<Math.min(0,waveLevel(p.x,p.z,5,1)))
  Object.assign(boat,pose(0))
  assert.deepEqual(frame(0,storm),start)
  return full
 }
 assert.deepEqual(advance(12),advance(60))
})
