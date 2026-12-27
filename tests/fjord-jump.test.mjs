import test from 'node:test'
import assert from 'node:assert/strict'
import {course,deck,rampStart} from '../src/coast/bike/jump.js'
import {ramps} from '../src/coast/bike/ramps.js'
import {motorcycleModel} from '../src/coast/bike/model.js'
import {motorcycle} from '../src/coast/bike/index.js'
import {asphalt} from '../src/coast/highway/asphalt.js'
import * as T from '../vendor/three/three.module.js'

const still=new Set(),gas=new Set(['KeyW']),brake=new Set(['KeyS'])
function run(b,seconds,keys,hz=60){
 const frames=Math.floor(seconds*hz)
 for(let i=0;i<frames;i++)b.step(1/hz,keys)
 b.step(seconds-frames/hz,keys)
}
const terrain=()=>-2

test('Landing and riding away keep both tyres on the raised asphalt mesh',()=>{
 const s=course.end+80,x=course.lipX-s,z=course.z
 const roads=[{id:7,w:6,points:[[x+10,z],[x-20,z]],ys:[5,5.6]}]
 const ctx={highway:{roads,height:()=>5},coast:new T.Group(),spots:[]}
 asphalt(ctx,roads,ctx.highway.height)
 const pavement=ctx.coast.getObjectByName('Masfjorden · road surface')
 const sim=motorcycle(ctx),camera=new T.PerspectiveCamera()
 sim.challenge(true)
 const b=sim.drive
 Object.assign(b,{x:x+8,z,y:6.4,speed:7,pitch:0})
 function checkTyres(){
  sim.step(camera,still,0)
  const down=new T.Vector3(0,-1,0).applyQuaternion(sim.root.quaternion)
  for(const name of ['Front wheel','Rear wheel']){
   const hub=sim.root.getObjectByName(name).getWorldPosition(new T.Vector3())
   const [hit]=new T.Raycaster(hub,down).intersectObject(pavement,false)
   assert.ok(hit&&Math.abs(hit.distance-.312)<.006,name)
  }
 }
 run(b,.1,still)
 assert.ok(b.airborne)
 run(b,1,still)
 assert.ok(!b.airborne&&b.speed>0)
 checkTyres()
 run(b,1,gas)
 assert.ok(b.x<x-4)
 checkTyres()
 run(b,1.5,gas)
 assert.ok(b.x<x-22)
 assert.equal(b.y,5)
})

test('Both decks match the ride surface and leave open water between them',()=>{
 const mesh=ramps(terrain).children[0]
 const pos=mesh.geometry.attributes.position
 let lip=false,edge=false
 for(let i=0;i<pos.count;i++){
  const s=-pos.getX(i)
  assert.ok(s<=0||s>=course.catchStart)
  assert.ok(Number.isFinite(pos.getY(i)))
  if(s===0&&Math.abs(pos.getY(i)-deck(0).y)<.001)lip=true
  if(s===course.catchStart&&Math.abs(pos.getY(i)-deck(s).y)<.001)edge=true
 }
 assert.ok(lip&&edge)
 assert.equal(deck(650),null)
 for(const [a,b] of [[course.start,0],[course.catchStart,course.end]]){
  for(let s=a+1;s<b;s++){
   const slope=(deck(s+.01).y-deck(s-.01).y)/.02
   assert.ok(Math.abs(slope-Math.tan(deck(s).pitch))<.0001)
  }
 }
})

const boost=new Set(['KeyW','ShiftLeft'])
function ride(height=terrain){
 const roads=[{id:7,w:6,points:[[0,0],[100,0]],ys:[5,5]}]
 const sim=motorcycle({highway:{roads,height},coast:new T.Group(),spots:[]})
 const b=sim.drive
 sim.mount()
 sim.challenge(true)
 assert.equal(sim.drive,b)
 return sim
}
function until(b,done,keys,hz=60){
 for(let i=0;i<hz*40;i++){
  if(done())return
  b.step(1/hz,keys)
 }
 assert.fail('No transition at '+JSON.stringify([b.x,b.y,b.speed,b.airborne]))
}

test('Cross the fjord, land on the deck and jump again from an ordinary hill',()=>{
 // After the elevated deck, a plateau runs up to a sharp second ridge.
 const hill=(x,z)=>Math.max(5,Math.min(75,5+(course.lipX-x-2200)*.3,75+(x-course.lipX+2480)))
 const sim=ride(hill),b=sim.drive
 for(const hz of [15,60,165]){
  sim.reset()
  run(b,1,still,hz)
  assert.equal(b.x,rampStart().x)
  run(b,21,gas,hz)
  until(b,()=>b.airborne,still,hz)
  assert.ok(b.x>course.lipX-12&&b.x<=course.lipX+.5)
  assert.ok(!b.nitro)
  until(b,()=>!b.airborne,gas,hz)
  const s=course.lipX-b.x
  assert.ok(s>course.catchStart&&s<course.end)
  assert.ok(b.speed>60&&b.contact)
  const v=b.speed
  run(b,.2,boost,hz)
  assert.ok(b.nitro&&b.speed>v)
  until(b,()=>b.offroad&&!b.airborne,gas,hz)
  until(b,()=>course.lipX-b.x>2500,gas,hz)
  assert.ok(b.airborne&&b.y>hill(b.x,b.z)+10)
  until(b,()=>!b.airborne,gas,hz)
  assert.ok(b.speed>0)
  assert.equal(b,sim.drive)
 }
})

test('Full nitro overshoots and lands normally beyond the ramp',()=>{
 const sim=ride(()=>10),b=sim.drive
 until(b,()=>b.airborne,boost)
 assert.ok(!b.nitro&&b.speed>240)
 until(b,()=>!b.airborne,boost)
 assert.ok(course.lipX-b.x>course.end&&b.speed>40&&b.offroad)
 run(b,.05,boost)
 assert.ok(b.nitro)
 sim.park()
 const x=b.x
 sim.mount()
 assert.ok(!sim.retry&&b.x===x&&b.y===10)
})

test('Steer off the side, retry, turn freely in the air and flip without a failure lock',()=>{
 const sim=ride(()=>12),b=sim.drive
 until(b,()=>b.airborne,new Set(['KeyW','KeyD']))
 assert.ok(Math.abs(b.z-course.z)>course.halfWidth-.5&&b.y>200)
 const heading=b.heading
 run(b,.5,new Set(['KeyA']))
 assert.ok(b.heading<heading)
 sim.reset()
 assert.ok(!b.airborne&&!b.contact&&b.speed===0)
 run(b,21,gas)
 until(b,()=>b.airborne,still)
 run(b,2.5,brake)
 assert.ok(b.pitch>Math.PI*2)
 until(b,()=>!b.airborne,brake)
 assert.ok(b.speed>0)
 run(b,.1,boost)
 assert.ok(b.nitro)
})

test('A short launch splashes down at the lip and can immediately accelerate again',()=>{
 const sim=ride(),b=sim.drive
 run(b,16,gas)
 until(b,()=>b.airborne,still)
 until(b,()=>!b.airborne,still)
 assert.ok(b.deadEnd&&b.speed===0)
 assert.ok(Math.abs(b.x-course.lipX)<1)
 run(b,.2,gas)
 assert.ok(b.speed>0)
})

test('The assembled V4 has independent wheel, steering, stand, rider and tuck transforms',()=>{
 const {root,pose}=motorcycleModel()
 const b=ride().drive,get=name=>root.getObjectByName(name)
 const rider=get('Rider'),stand=get('Side stand'),helmet=get('Helmet')
 pose(b,false,false)
 assert.ok(stand.visible&&!rider.visible)
 assert.equal(get('Nitro exhaust').visible,false)
 b.nitro=true
 pose(b,true,false)
 assert.equal(get('Nitro exhaust').visible,true)
 const y=helmet.position.y
 Object.assign(b,{steer:1,speed:100,spin:2,braking:true})
 pose(b,true,false)
 assert.ok(rider.visible&&!stand.visible&&helmet.position.y<y-.10)
 assert.equal(get('Front wheel').rotation.x,-2)
 assert.equal(get('Rear wheel').rotation.x,-2)
 assert.ok(get('Steering').quaternion.y<0)
 let calls=0
 root.traverse(obj=>{
  if(!obj.isMesh)return
  calls++
  const g=obj.geometry
  for(const a of [...Object.values(g.attributes),...Object.values(g.morphAttributes).flat()])
   assert.ok(a.array.every(Number.isFinite),obj.name)
  if(g.index)assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
 })
 assert.ok(calls<30)
 pose(b,true,true)
 assert.ok(!rider.visible)
})
