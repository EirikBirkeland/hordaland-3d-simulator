import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {feeding} from '../src/fjord/feeding.js'
import {flock} from '../src/fjord/flock.js'
import {appetite,preyPreference} from '../src/fjord/ecology/diet.js'
import {mammals} from '../src/fjord/marine/profiles.js'
import {profiles} from '../src/species/index.js'

function fish(id,length,x){
 const pos=new Vector3(x,-4,1)
 return {id,length,pos,vel:new Vector3(),profile:profiles[id]??mammals[id],
  mat:new Matrix4().setPosition(pos),hunt:.8,fear:0,seed:.3}
}
function school(length=.29){
 const cod=fish('cod',1,0),other=fish('cod',1,3)
 const bait=Array.from({length:20},()=>fish('herring',length,.43))
 return {cod,bait,meals:feeding([cod,other,...bait])}
}

test('Only a confirmed capture teaches the hunter and alarms the prey school',()=>{
 const {cod,bait,meals}=school(),prey=bait[0],group=bait[1].shoal
 assert.equal(meals.strike(cod,prey,1,prey),false)
 assert.equal(cod.meal,undefined)
 assert.equal(group.lastKill,undefined)
 assert.equal(meals.strike(cod,prey,2,cod),true)
 prey.pos.set(12,-6,3)
 cod.pos.set(6,-5,3)
 assert.deepEqual([group.lastKill,group.killX,group.killY,group.killZ],[2,.43,-4,1])
 assert.deepEqual([group.hunterX,group.hunterY,group.hunterZ],[0,-4,1])
 const {x,y,z,until}=cod.meal
 assert.deepEqual([x,y,z,until],[.43,-4,1,cod.fedUntil])
 assert.equal(cod.shoal.lastKill,undefined)
})

test('Larger meals slow the return of appetite after digestion',()=>{
 function eat(length){
  const {cod,bait,meals}=school(length)
  assert.equal(appetite(cod,0,.6),.6)
  assert.equal(meals.strike(cod,bait[0],0),true)
  assert.equal(appetite(cod,1,.9),0)
  assert.equal(appetite(cod,cod.fedUntil,.9),0)
  assert.ok(appetite(cod,cod.fedUntil+70,.1)>.1)
  return appetite(cod,cod.fedUntil+2,.9)
 }
 const large=eat(.42),small=eat(.12)
 assert.ok(0<large&&large<small&&small<.9)
})

test('Closely spaced catches leave a hunter full for longer',()=>{
 function interval(delay){
  const {cod,bait,meals}=school()
  assert.ok(meals.strike(cod,bait[0],1))
  const t=cod.fedUntil+delay
  cod.hunt=.8
  assert.ok(meals.strike(cod,bait[1],t))
  return cod.fedUntil-t
 }
 assert.ok(interval(5)>interval(25))
})

test('Similar catches reinforce a preference which fades during a long fast',()=>{
 const {cod,bait,meals}=school(),prey=bait[1]
 const preference=()=>preyPreference(cod,prey,cod.fedUntil+6)
 assert.equal(preyPreference(cod,prey,0),1)
 assert.ok(meals.strike(cod,bait[0],1))
 const first=preference(),t=cod.fedUntil+6
 assert.ok(first>preyPreference(cod,fish('goldsinny',prey.length,.43),t))
 assert.ok(first>preyPreference(cod,fish('herring',.1,.43),t))
 cod.hunt=.8
 assert.equal(meals.strike(cod,prey,t,prey),false)
 assert.equal(preference(),first)
 assert.ok(meals.strike(cod,prey,t))
 assert.ok(preference()>first)
 assert.equal(preyPreference(cod,bait[2],cod.fedUntil+61),1)
})

test('A familiar meal can change the next pursuit but never outranks mouth contact',()=>{
 const {cod,bait,meals}=school()
 assert.ok(meals.strike(cod,bait[0],1))
 const familiar=fish('herring',.29,2.03),nearer=fish('goldsinny',.16,2)
 function choose(delay){
  // Each trial starts a new search with no target already in pursuit.
  const grid=flock()
  grid.index([cod,familiar,nearer],cod.fedUntil+delay)
  return grid.sense(cod,{}).prey
 }
 assert.equal(choose(8),familiar)
 assert.equal(choose(62),nearer)
 nearer.pos.x=.43
 assert.equal(choose(8),nearer)
})

test('A new recruit does not inherit the previous hunter’s catch',()=>{
 const {cod,bait,meals}=school(),seal=fish('grey-seal',2.5,-.47*2.5)
 assert.ok(meals.strike(cod,bait[0],1))
 assert.ok(meals.strike(seal,cod,2))
 meals.update(cod.returnAt+1,null)
 assert.equal(cod.dead,false)
 assert.equal(cod.lastMeal,undefined)
 assert.equal(cod.fedUntil,undefined)
 assert.equal(preyPreference(cod,bait[1],cod.arrivedAt),1)
})
