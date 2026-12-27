import test from 'node:test'
import assert from 'node:assert/strict'
import {territories} from '../src/fjord/ecology/territory.js'

const h=1/30,ground={bed:()=>-5}
const fish=(x,length,id='ballan-wrasse',seed=.5)=>({
 id,pos:{x,y:-4,z:0},home:{x,y:-4,z:0},length,seed,
 heading:0,speed:.3,profile:{cruise:.3,burst:2},memory:{wins:0}
})

function patch(){
 const owner=fish(0,.4),visitor=fish(.8,.32),other=fish(4,.32)
 const turf=territories([owner,visitor,other],ground)
 function steer(a,t){
  const n={x:0,y:0,z:0},o={speed:1}
  turf.steer(a,t,n,o)
  return {...n,speed:o.speed}
 }
 turf.update(9,h)
 return {owner,visitor,other,turf,steer}
}

test('A returning rival yields to a flank display, a lookalike gets the first challenge',()=>{
 for(const same of [true,false]){
  const {owner,visitor,other,turf,steer}=patch()
  const first=steer(owner,9),pace=steer(visitor,9.1).speed
  visitor.pos.x=2
  turf.update(10,h)
  assert.equal(owner.memory.wins,1)
  const next=same?visitor:other
  next.pos.x=.8
  owner.pos.z=next.pos.z=.3
  turf.update(21,h)
  const second=steer(owner,21)
  if(same){
   assert.ok(second.x<first.x&&Math.abs(second.z)>Math.abs(first.z))
   const escape=steer(visitor,21.1)
   assert.ok(escape.speed>pace&&escape.z>0)
   assert.ok(owner.memoryNote&&visitor.memoryNote)
   turf.update(21.2,0)
   assert.ok(owner.memoryNote)
   visitor.pilot={}
   turf.update(21.3,h)
   assert.ok(!owner.memoryNote&&!visitor.memoryNote)
  }else assert.deepEqual(second,first)
  assert.deepEqual(owner.memory,{wins:1})
 }
})

test('Saved wins increase reach but a recruit in the same slot starts fresh',()=>{
 const owner=fish(0,.4)
 owner.memory.wins=5
 const turf=territories([owner],ground)
 turf.update(9,h)
 const reach=owner.territory.radius
 owner.dead=true
 turf.update(10,h)
 owner.dead=false
 owner.memory.wins=0
 owner.arrivedAt=50
 turf.update(52,h)
 assert.ok(owner.territory.radius<reach)
})

test('A coastal refuge is temporary while fjord residents defend their refuge',()=>{
 for(const coast of [true,false]){
  const owner=fish(0,.4)
  owner.coast=coast
  owner.refuge={x:.75,y:-4,z:0}
  const turf=territories([owner],ground)
  turf.update(9,h)
  assert.equal(owner.territory.x,coast?owner.home.x:owner.refuge.x)
 }
})

test('After a failed defence the resident rests and then intercepts a crossing rival',()=>{
 const {owner,visitor,turf,steer}=patch()
 visitor.heading=-Math.PI/2
 const first=steer(owner,9.3)
 turf.update(12,h)
 assert.equal(owner.memory.wins,0)
 assert.equal(steer(owner,12).x,0)
 turf.update(20,h)
 const retry=steer(owner,20.3)
 assert.ok(retry.z>first.z&&retry.speed>first.speed)
 visitor.pos.x=2
 turf.update(21,h)
 assert.equal(owner.memory.wins,1)
 assert.ok(!owner.memoryNote)
})

test('A disturbance, a lengthy absence or a replacement fish cannot teach a response',()=>{
 for(const reason of ['disturbed','replacement','expired','culled']){
  const {owner,visitor,turf,steer}=patch()
  const first=steer(owner,9)
  visitor.pos.x=2
  if(reason==='disturbed')visitor.fear=1
  turf.update(reason==='culled'?19:10,h)
  assert.equal(owner.memory.wins,Number(reason==='replacement'||reason==='expired'))
  visitor.fear=0
  visitor.pos.x=.8
  if(reason==='replacement')visitor.arrivedAt=24
  const t=reason==='expired'?80:31
  turf.update(t,h)
  assert.deepEqual(steer(owner,t),first)
 }
})

test('Corkwing and resident rock cooks hold patches while station partners share theirs',()=>{
 const corkwing=fish(0,.18,'corkwing'),roamer=fish(.4,.13,'rock-cook',.8)
 const resident=fish(2,.13,'rock-cook',.2)
 const client=fish(4,.4),cleaner=fish(4.5,.16,'goldsinny')
 client.station=cleaner.station=true
 const turf=territories([corkwing,roamer,resident,client,cleaner],ground)
 turf.update(9,h)
 assert.ok(corkwing.territory&&resident.territory&&client.territory)
 assert.equal(roamer.territory,null)
 for(const a of [client,roamer])turf.steer(a,9,{x:0,y:0,z:0},{speed:1})
 assert.equal(roamer.activity,'Yielding ground')
 assert.notEqual(client.activity,'Defending territory')
})
