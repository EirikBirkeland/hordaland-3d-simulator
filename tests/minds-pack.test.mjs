import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {profiles} from '../src/species/index.js'
import {groupHunt} from '../src/fjord/ecology/group-hunt.js'
import {feeding,mouthPoint} from '../src/fjord/feeding.js'

const h=1/30
function fish(id,length,x,z,schoolId){
 const pos=new Vector3(x,-3,z)
 return {id,length,schoolId,pos,profile:profiles[id],scale:1,heading:0,seed:.5,
  vel:new Vector3(.5,0,0),mat:new Matrix4().setPosition(pos)}
}
const shoal=(x,id)=>[0,1,-1,2,-2].map(z=>fish('herring',.2,x,z,id))
function setup(extra=[],bed){
 const hunters=[0,1,-1,2].map(z=>fish('saithe',.8,0,z,1))
 const prey=shoal(3,2),population=[...hunters,...prey,...extra]
 const pack=groupHunt(population,bed)
 pack.update(1,h)
 return {hunters,prey,population,pack}
}

test('An isolated hunter leaves other fish free to form a team',()=>{
 const lone=fish('saithe',.8,3,9,1)
 const {hunters}=setup([lone,fish('herring',.2,4,9,2)])
 assert.ok(!lone.groupHunt)
 assert.ok(hunters.every(a=>a.groupHunt))
})

test('A ledge blocks recruitment and breaks visual contact during pursuit',()=>{
 let ridge=true
 const bed=x=>ridge&&x>1&&x<2?-2:-5
 const other=shoal(-3,3)
 assert.ok(setup(other,bed).hunters.every(a=>other.includes(a.groupHunt.prey)))
 const {hunters,pack}=setup([],bed)
 assert.ok(hunters.every(a=>!a.groupHunt))
 ridge=false
 pack.update(2,h)
 assert.ok(hunters.every(a=>a.groupHunt))
 ridge=true
 pack.update(2.25,h)
 assert.ok(hunters.every(a=>!a.groupHunt))
 ridge=false
 pack.update(7,h)
 assert.equal(hunters[0].groupHunt.note,null)
})

test('Culling drops active targets without teaching a false miss',()=>{
 const {hunters,pack}=setup()
 const initial=hunters[0].groupHunt.aim.x
 pack.suspend()
 assert.ok(hunters.every(a=>!a.groupHunt))
 pack.update(12,h)
 assert.equal(hunters[0].groupHunt.aim.x,initial)
 assert.equal(hunters[0].groupHunt.note,null)
})

test('Partners keep their targets when an interceptor takes the lead',()=>{
 const {hunters,pack}=setup()
 const [driver,left,right,interceptor]=hunters
 assert.equal(interceptor.groupHunt.role,'Intercepting')
 const targets=hunters.slice(1).map(a=>a.groupHunt.prey)
 driver.pilot=true
 pack.update(1+h,0)
 assert.equal(interceptor.groupHunt.role,'Intercepting')
 pack.update(1+h,h)
 assert.equal(driver.groupHunt,null)
 assert.equal(interceptor.groupHunt.role,'Driving the shoal')
 hunters.slice(1).forEach((a,i)=>assert.equal(a.groupHunt.prey,targets[i]))
 left.fear=1
 right.cleaning=true
 pack.update(1+2*h,h)
 assert.ok(hunters.every(a=>!a.groupHunt))
 left.fear=0
 driver.pilot=right.cleaning=false
 pack.update(6,h)
 assert.equal(driver.groupHunt.note,null,'a disturbance should not count as a miss')
})

test('Only a close pass at the jaws shortens the lead on the next chase',()=>{
 for(const x of [0,2.5,3.5]){
  const {hunters:[driver],pack}=setup()
  const initial=driver.groupHunt.aim.x
  driver.pos.x=x
  pack.update(3,h)
  driver.pos.x=0
  pack.update(8,h)
  assert.equal(driver.groupHunt,null)
  pack.update(13,h)
  const next=driver.groupHunt.aim.x
  assert.ok(x===2.5?next<initial:next>initial)
  pack.update(20,h)
  pack.update(80,h)
  assert.equal(driver.groupHunt.aim.x,initial,'a long absence erases the adjustment')
 }
})

test('A failed pass favours an untried shoal without transferring the old lead',()=>{
 const other=shoal(3.15,3)
 const {hunters:[driver],pack}=setup(other)
 const initial=driver.groupHunt.aim.x-driver.groupHunt.prey.pos.x
 pack.update(8,h)
 pack.update(13,h)
 const {prey,aim,note}=driver.groupHunt
 assert.ok(other.includes(prey))
 assert.ok(Math.abs(aim.x-prey.pos.x-initial)<1e-9)
 assert.equal(note,null)
})

test('A confirmed catch draws the group back to a productive route',()=>{
 const other=shoal(3.7,3)
 const {hunters,prey,population,pack}=setup(other)
 const [driver,...partners]=hunters
 const meals=feeding(population),meal=driver.groupHunt.prey
 const origin=driver.pos.clone()
 driver.pos.x=meal.pos.x-mouthPoint(driver,new Vector3()).x
 driver.hunt=1
 assert.ok(meals.strike(driver,meal,1+h))
 driver.pos.copy(origin)
 pack.update(1+2*h,h)
 assert.ok(hunters.every(a=>!a.groupHunt))
 for(const f of other)f.pos.x=2.85
 pack.update(6,h)
 assert.equal(driver.groupHunt,null,'the fed driver stays out')
 for(const a of partners){
  assert.ok(prey.includes(a.groupHunt.prey))
  assert.notEqual(a.groupHunt.prey,meal)
 }
})
