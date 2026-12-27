import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {shore} from '../src/coast/wildlife/shore.js'

// A single sloping beach. The feeding strip runs along Z, centred at -32.
function beach(){
 const ctx={terrain:{isClear:(x,z)=>Math.abs(z+32)<3},coast:new T.Group(),spots:[]}
 const height=x=>.22+.08*(x-98)
 const step=shore({ctx,height,rand:()=>0})
 const eye=new T.Vector3(98,.43,-32)
 const frame={camera:{position:eye},clock:0,air:true,near:'low',diving:false,dt:1/30,paused:true}
 step(frame)
 frame.paused=false
 const birds=ctx.coast.children.filter(b=>b.isSkinnedMesh&&b.visible)
 assert.equal(birds.length,2)
 function run(seconds){
  for(let i=0;i<seconds*30;i++){
   if(!frame.paused)frame.clock+=frame.dt
   step(frame)
  }
 }
 function pose(){
  return birds.map(b=>[b,...b.skeleton.bones].map(o=>[...o.position,...o.quaternion,...o.scale]))
 }
 return {eye,frame,run,pose,birds,offsets:()=>birds.map(b=>b.position.z+32)}
}

test('Shorebirds ignore Observer, freeze on pause and respond to a hull independently of its camera',()=>{
 const near=beach(),far=beach()
 far.eye.x-=18
 near.run(3)
 far.run(3)
 assert.deepEqual(near.pose(),far.pose())
 const frozen=near.pose()
 near.frame.paused=true
 near.frame.diving=true
 near.eye.z-=2
 near.run(2)
 assert.deepEqual(near.pose(),frozen)
 far.frame.sub={pos:new T.Vector3(98,-.2,-32)}
 far.run(3)
 const [left,right]=far.offsets()
 assert.ok(left< -1.9&&right>1.9)
 far.eye.x-=40
 far.run(.1)
 assert.ok(far.birds.every(b=>!b.visible))
})

test('Oystercatchers double back when passed and revisit the interrupted feeding spot',()=>{
 const {eye,frame,offsets,run}=beach()
 const interrupted=offsets()
 frame.diving=true
 run(2)
 const [left,right]=offsets()
 assert.ok(left< -1.9&&right>1.9)
 eye.z+=3
 run(2.5)
 const [other,passed]=offsets()
 assert.equal(other,left)
 assert.ok(passed>.35&&passed<.5)
 frame.diving=false
 run(3.6)
 assert.deepEqual(offsets(),interrupted)
})

test('A recent close pass lowers tolerance of a second approach, then fades',()=>{
 const wary=beach(),naive=beach(),rested=beach()
 for(const pair of [wary,rested]){
  pair.frame.diving=true
  pair.run(2)
  pair.frame.diving=false
  pair.run(3.6)
 }
 rested.run(32)
 for(const pair of [wary,naive,rested]){
  pair.eye.x-=3.55
  pair.frame.diving=true
  pair.run(3)
 }
 assert.ok(wary.offsets().every(z=>Math.abs(z)>1.9))
 for(const pair of [naive,rested])assert.ok(pair.offsets().every(z=>Math.abs(z)<1.8))
})
