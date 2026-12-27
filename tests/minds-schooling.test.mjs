import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4} from '../vendor/three/three.module.js'
import {profiles} from '../src/species/index.js'
import {schooling} from '../src/fjord/ecology/schooling.js'
import {feeding} from '../src/fjord/feeding.js'

const h=1/30
function shoal(schoolId){
 return [0,.4,-.4,1.6].map(z=>({
  id:'herring',profile:profiles.herring,schoolId,length:.29,seed:.5,
  pos:new Vector3(.434,-4,z)
 }))
}

function approach(initialRange,range,delay=10){
 const fish=shoal(1),hunter={length:.8,pos:new Vector3(fish[0].pos.x-initialRange,-4,0)}
 const alarm=schooling(fish,[hunter])
 const hunt={prey:fish[0],drive:1}
 function pass(t){
  for(let i=0;i<15;i++)alarm.update(t+i*h,h)
 }
 if(initialRange){
  hunter.groupHunt=hunt
  pass(0)
  hunter.groupHunt=null
  alarm.update(3,h)
 }
 hunter.groupHunt=hunt
 hunter.pos.x=fish[0].pos.x-range
 pass(delay)
 const turn=new Vector3()
 return {fear:alarm.steer(fish[1],turn),turn}
}

test('A repeated approach triggers an earlier, wider split only on a familiar bearing',()=>{
 // This pass is just outside the untrained alarm radius.
 assert.equal(approach(0,5.25).fear,0)
 assert.equal(approach(4.5,5.25).fear,0)
 assert.ok(approach(1,5.25).fear>.1)
 assert.equal(approach(1,-5.25).fear,0)
 assert.equal(approach(1,5.25,42).fear,0)
 assert.ok(approach(1,1).turn.z>approach(0,1).turn.z*1.3)
})

test('A lone catch sends a local wave from the point of impact and teaches the survivors',()=>{
 const fish=shoal(1),other=shoal(2),stock=fish.concat(other)
 const hunter={id:'cod',hunt:.8,length:1,pos:new Vector3(0,-4,0),mat:new Matrix4()}
 const next={length:.8,pos:new Vector3(.434-5.25,-4,.4)}
 const alarm=schooling(stock,[next]),meals=feeding(stock)
 assert.equal(meals.strike(hunter,fish[0],1,fish[0]),false)
 alarm.update(1.5,h)
 assert.equal(alarm.steer(fish[1],new Vector3()),0)
 assert.equal(meals.strike(hunter,fish[0],2),true)
 fish[0].pos.x=30
 hunter.pos.x=20
 alarm.update(2.5,0)
 assert.equal(alarm.steer(fish[1],new Vector3()),0)
 for(let i=1;i<=6;i++)alarm.update(2+i*h,h)
 const turn=new Vector3()
 assert.ok(alarm.steer(fish[1],turn)>0&&turn.x>0&&turn.z>0)
 assert.equal(alarm.steer(fish[0],new Vector3()),0)
 assert.equal(alarm.steer(fish[3],new Vector3()),0)
 assert.equal(alarm.steer(other[1],new Vector3()),0)
 for(let i=7;i<=15;i++)alarm.update(2+i*h,h)
 assert.ok(alarm.steer(fish[3],new Vector3())>0)
 alarm.update(11,h)
 assert.equal(alarm.steer(fish[1],new Vector3()),0)
 assert.ok(!fish[1].memoryNote)
 const cue=new Vector3()
 cue.threat={pos:new Vector3(.434-4,-4,.4),vel:new Vector3(-1,0,0),hunt:.8}
 assert.equal(alarm.steer(fish[1],cue),0,'a departing hunter should not provoke a turn')
 cue.threat.vel.x=1
 assert.ok(alarm.steer(fish[1],cue)>.1&&cue.x>0)
 assert.equal(alarm.steer(fish[2],new Vector3()),0,'no new alarm without a catch')
 assert.equal(alarm.steer(other[1],cue),0,'the other school never learned that direction')
 next.groupHunt={drive:1,prey:fish[1]}
 for(let i=0;i<15;i++)alarm.update(12+i*h,h)
 assert.ok(alarm.steer(fish[2],new Vector3())>.1)
})

test('A school waking after an unobserved catch cannot replay or learn it',()=>{
 const fish=shoal(1),meals=feeding(fish)
 const hunter={id:'cod',hunt:.8,length:1,pos:new Vector3(0,-4,0),mat:new Matrix4()}
 const next={length:.8,pos:new Vector3(.434-5.25,-4,.4)}
 const alarm=schooling(fish,[next])
 alarm.update(0,h)
 assert.equal(meals.strike(hunter,fish[0],1),true)
 next.groupHunt={drive:1,prey:fish[1]}
 for(let i=0;i<30;i++)alarm.update(10+i*h,h)
 const turn=new Vector3()
 assert.equal(alarm.steer(fish[2],turn),0)
 assert.equal(turn.lengthSq(),0)
})
