import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4} from '../vendor/three/three.module.js'
import {marine} from '../src/fjord/marine.js'
import {feeding} from '../src/fjord/feeding.js'

function passage(x=44,z=0){
 const pos=new Vector3(0,-10,0)
 const a={id:'porpoise',size:1.5,scale:1,pos,mat:new Matrix4().setPosition(pos)}
 const fish=Array.from({length:10},(_,i)=>({
  id:'herring',length:.24,pos:new Vector3(i?44:x,-10,z),vel:new Vector3(.2,0,0),seed:.5
 }))
 const simulation=marine({},{bed:()=>-60},[a,...fish],()=>0,feeding(fish).strike)
 let step=0
 function run(frames,diver=null,radius=0){
  for(let i=0;i<frames;i++)simulation.update(++step/30,1/30,diver,radius)
 }
 return {a,prey:fish[0],run,simulation}
}

test('A porpoise searches along the last observed course and then gives up',()=>{
 function lose(hiddenZ){
  const {a,prey,run,simulation}=passage(8,-3)
  prey.vel.set(0,0,-1)
  run(15)
  assert.equal(a.prey,prey)
  prey.absent=true
  prey.pos.z=hiddenZ
  run(105)
  assert.equal(a.prey,null)
  assert.ok(a.memoryNote&&a.pos.z<-2)
  const pos=a.pos.clone(),note=a.memoryNote
  simulation.update(4,0,a.pos)
  assert.deepEqual(a.pos,pos)
  assert.equal(a.memoryNote,note)
  run(60)
  assert.ok(!a.memoryNote)
  simulation.dispose()
  return pos
 }
 assert.deepEqual(lose(40),lose(-40))
})

test('The return to a catch waits for digestion and yields to surfacing',()=>{
 const {a,prey,run,simulation}=passage(3)
 const patch=prey.pos.clone()
 run(60)
 assert.ok(prey.dead&&a.fedUntil>2)
 prey.pos.set(-40,-30,40)
 run(270)
 assert.ok(!a.memoryNote&&a.fedUntil>11)
 const distance=a.pos.distanceTo(patch)
 run(150)
 assert.ok(a.memoryNote&&a.pos.distanceTo(patch)<distance-4)
 run(60)
 assert.equal(a.activity,'Surfacing')
 assert.ok(!a.memoryNote)
 simulation.dispose()
})

test('Taking the helm clears an interrupted search',()=>{
 const {a,prey,run,simulation}=passage(8,-3)
 run(15)
 prey.absent=true
 run(45)
 assert.ok(a.memoryNote)
 a.pilot={drive:1}
 run(1)
 assert.equal(a.activity,'Swimming')
 assert.ok(!a.memoryNote)
 a.pilot=null
 run(30)
 assert.ok(!a.memoryNote)
 simulation.dispose()
})

test('A vehicle hull shifts the avoidance turn outward only when present',()=>{
 const visitor=new Vector3(0,-10,7.2)
 function pass(diver,radius){
  const {a,run,simulation}=passage()
  run(30,diver,radius)
  simulation.dispose()
  return [a.fear,a.pos.z]
 }
 const observer=pass(null,0)
 assert.deepEqual(pass(null,2.5),observer)
 assert.deepEqual(pass(visitor,0),observer)
 const [fear,z]=pass(visitor,2.5)
 assert.ok(fear>.15&&z<observer[1]-.2)
})
