import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {commuters} from '../src/coast/boats/commuters.js'
import {halfPeriod,halfLength,northLandingGate,southLandingGate,ferryRun} from '../src/coast/boats/crossing.js'

function setup(){
 const ctx={coast:new T.Group(),blocks:[]}
 const camera=new T.PerspectiveCamera()
 camera.position.set(10000,10,10000)
 const {x,z,yaw}=northLandingGate
 const ferry={main:new T.Mesh(),sin:Math.sin(yaw),cos:Math.cos(yaw),vehicles:[]}
 const traffic=commuters(ctx,null,ferry),run=ferryRun()
 const walkers=ctx.coast.children.filter(m=>m.name==='Ferry passenger')
 const cars=ctx.coast.children.filter(m=>!walkers.includes(m))
 function at(service){
  Object.assign(ferry,run(service),{service})
  ferry.x=x+ferry.sin*(halfLength+ferry.distance)
  ferry.z=z+ferry.cos*(halfLength+ferry.distance)
  traffic.update({camera,clock:service})
 }
 return {ctx,ferry,walkers,cars,camera,at}
}

// Separating axes for the oriented footprints on deck and at both quays.
function apart(a,b){
 const c=Math.cos(a.yaw),s=Math.sin(a.yaw),x=a.x-b.x,z=a.z-b.z
 const u=Math.abs(Math.cos(a.yaw-b.yaw)),v=Math.abs(Math.sin(a.yaw-b.yaw))
 return 2*Math.abs(c*x-s*z)>a.w+b.w*u+b.d*v||
        2*Math.abs(s*x+c*z)>a.d+b.d*u+b.w*v
}

test('All three loads use both shores without overlapping or blocking the bike lane',()=>{
 const {ctx,ferry,walkers,cars,at}=setup()
 assert.equal(cars.length,7)
 assert.equal(walkers.length,3)
 assert.deepEqual(ctx.blocks,ferry.vehicles)
 const all=[...cars,...walkers],last=all.map(()=>new T.Vector3())
 const lane=(start,length,sign)=>({
  x:start.x-2.2*ferry.cos+sign*length*.5*ferry.sin,
  z:start.z+2.2*ferry.sin+sign*length*.5*ferry.cos,
  w:2.3,d:length,yaw:start.yaw
 })
 const north=lane(northLandingGate,28,-1),south=lane(southLandingGate,12.5,1)
 for(let step=0;step<=6*halfPeriod*10;step++){
  at(step/10)
  if(step%(halfPeriod*10)===300){
   const aboard=walkers.filter(m=>Math.hypot(m.position.x-ferry.x,m.position.z-ferry.z)<14)
   assert.equal(aboard.length,1)
  }
  const bodies=[...ctx.blocks,...walkers.map(m=>({
   x:m.position.x,z:m.position.z,w:.52,d:.35,yaw:m.rotation.y
  }))]
  const deck={x:ferry.x-2.2*ferry.cos,z:ferry.z+2.2*ferry.sin,
   w:2.3,d:2*halfLength,yaw:north.yaw}
  for(const [i,a] of bodies.entries()){
   const p=all[i].position
   if(step)assert.ok(p.distanceTo(last[i])<.91,'discontinuity at '+step/10)
   last[i].copy(p)
   assert.equal(a.x,p.x)
   assert.equal(a.z,p.z)
   assert.equal(a.yaw,all[i].rotation.y)
   for(const b of [deck,north,south])assert.ok(apart(a,b)||apart(b,a),'bike lane at '+step/10)
   for(let j=0;j<i;j++){
    const b=bodies[j]
    assert.ok(apart(a,b)||apart(b,a),'traffic overlap at '+step/10)
   }
  }
 }
})

test('Seeking between berths preserves passengers, load, deck height and tyre pose',()=>{
 const {ferry,walkers,cars,camera,at}=setup()
 at(27.399999999999725) // A render tick within roundoff of the braking endpoint.
 at(30)
 const onDeck=m=>Math.hypot(m.position.x-ferry.x,m.position.z-ferry.z)<14
 const load=[...cars,...walkers].filter(onDeck)
 assert.ok(load.some(m=>cars.includes(m))&&load.some(m=>walkers.includes(m)))
 const saved=load.map(m=>m.position.clone())
 at(halfPeriod)
 for(const [i,m] of load.entries()){
  assert.ok(onDeck(m))
  assert.equal(m.position.y,1.55)
  assert.ok(Math.abs(m.position.z-saved[i].z-ferry.cos*ferry.distance)<1e-6)
 }
 at(halfPeriod+30)
 assert.ok(load.every(m=>!onDeck(m)))
 const car=load.find(m=>cars.includes(m))
 camera.position.copy(saved[load.indexOf(car)])
 at(30)
 const detail=car.geometry.drawRange.count
 const tyres=car.geometry.attributes.position.array.slice()
 at(20)
 assert.notDeepEqual(car.geometry.attributes.position.array,tyres)
 at(30)
 assert.deepEqual(car.geometry.attributes.position.array,tyres)
 camera.position.y+=150
 at(30)
 assert.ok(car.geometry.drawRange.count<detail/5)
})
