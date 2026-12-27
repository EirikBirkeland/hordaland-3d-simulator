import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {flight} from '../src/coast/wildlife/flight.js'

function coastBirds(){
 const coast=new T.Group(),eye=new T.Vector3(-27.28,1.055,-268.68)
 const update=flight({ctx:{coast}})
 const frame={camera:{position:eye},near:'high',dt:.05,clock:0}
 update(frame)
 const birds=coast.children.filter(b=>b.name==='European herring gull')
 const perched=birds.filter(b=>b.morphTargetInfluences[8]===1)
 const west=perched.find(b=>b.position.x<0),north=perched.find(b=>b.position.x>0)
 function advance(seconds,options={}){
  for(let i=0;i<Math.round(seconds/frame.dt);i++){
   if(!options.paused)frame.clock+=frame.dt
   update({...frame,...options})
  }
 }
 return {advance,eye,west,north,flyer:birds[0]}
}

test('a fast approach flushes a gull that later returns and responds to slower visitors',()=>{
 const {advance,eye,west}=coastBirds()
 const home=west.position.clone()
 advance(1)
 advance(.5,{diving:true,paused:true})
 advance(.5)
 assert.deepEqual(west.position,home)
 eye.x+=5.6
 advance(1,{diving:true})
 assert.deepEqual(west.position,home)
 advance(1,{diving:true,diverSpeed:4.5})
 assert.ok(west.position.distanceTo(home)>3)
 advance(28)
 assert.deepEqual(west.position,home)
 assert.equal(west.morphTargetInfluences[8],1)
 advance(1,{diving:true})
 assert.ok(west.position.distanceTo(home)>3)
})

test('a gull circles while a surfaced hull occupies the quay, independent of camera',()=>{
 const {advance,eye,north}=coastBirds()
 const home=north.position.clone()
 eye.copy(home)
 const sub={pos:home.clone().setY(-4),radius:1}
 advance(1,{sub})
 assert.deepEqual(north.position,home)
 eye.x+=50
 sub.pos.y=-1
 advance(30,{sub})
 assert.ok(north.position.distanceTo(home)>10)
 sub.pos.y=-4
 advance(50,{sub})
 assert.deepEqual(north.position,home)
})

test('a disturbed approach turns back into the circuit without a jump',()=>{
 const {advance,west}=coastBirds()
 const home=west.position.clone()
 advance(.5,{diving:true})
 advance(25)
 assert.ok(west.position.distanceTo(home)<4)
 const prev=west.position.clone()
 for(let i=0;i<140;i++){
  advance(.05,{diving:i<20})
  assert.ok(prev.distanceTo(west.position)<.8)
  assert.ok(west.position.y>=home.y)
  assert.ok(west.morphTargetInfluences.every(Number.isFinite))
  prev.copy(west.position)
 }
 assert.ok(west.position.distanceTo(home)>10)
 advance(30)
 assert.deepEqual(west.position,home)
})

test('the next low pass climbs ahead of a remembered disturbance and later relaxes',()=>{
 const visit=coastBirds(),control=coastBirds()
 visit.eye.set(55,1,-20)
 control.eye.copy(visit.eye)
 function heightGap(seconds,diving=false){
  visit.advance(seconds,{diving})
  control.advance(seconds)
  return visit.flyer.position.y-control.flyer.position.y
 }
 assert.ok(heightGap(1,true)>1)
 assert.ok(Math.abs(heightGap(23))<.01)
 visit.eye.x+=500
 heightGap(9)
 assert.equal(visit.flyer.visible,false)
 visit.eye.copy(control.eye)
 assert.ok(heightGap(.05)>1)
 assert.ok(Math.abs(heightGap(66))<.01)
})
