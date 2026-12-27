import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {crustaceans} from '../src/fjord/crustaceans.js'
import {coverMap} from '../src/fjord/crust/cover.js'
import {scavengers} from '../src/fjord/ecology/scavenge.js'

const floor=()=>-8
function scene(t,id,size,ground={bed:floor},food=[]){
  const a={id,size,scale:1,pos:new T.Vector3(0,-8,0),mat:new T.Matrix4()}
  const scent=scavengers(food)
  const sim=crustaceans({floor},ground,[a],random(1580),scent)
  t.after(()=>{sim.dispose();scent.dispose()})
  let frame=0
  const step=eye=>sim.update(++frame/30,1/30,eye)
  function until(activity){
    for(let i=0;i<900 && a.activity!==activity;i++)step(null)
    assert.equal(a.activity,activity)
  }
  const range=(x=0,z=0)=>Math.hypot(a.pos.x-x,a.pos.z-z)/size
  return {a,step,until,range}
}

test('A startled langoustine finishes returning, then extends its range after quiet trips',t=>{
  const {a,step,until,range}=scene(t,'langoustine',.21)
  until('Feeding')
  step(a.pos.clone().add(new T.Vector3(0,0,.2)))
  until('Flicking its tail')
  until('Returning to its burrow')
  assert.ok(range()>1,'A sideways escape overshot the mouth')
  let previous=0
  for(let trip=0;trip<4;trip++){
    until('Watching')
    assert.ok(range()<.3)
    until('Exploring')
    assert.ok(a.memoryNote)
    until('Returning to its burrow')
    if(!trip){
      assert.ok(range()<.75)
      assert.ok(a.pos.z<0,'First outing avoids the direction of the scare')
    }
    assert.ok(range()>previous)
    previous=range()
  }
  assert.ok(previous>1)
  until('Exploring')
  assert.ok(!a.memoryNote)
})

test('A langoustine works around a rock across the direct line home',t=>{
  const L=.21
  let blocked=false
  function bed(x,z){
    if(Math.hypot(x/L-.35,z/L+.85)>.24)return floor()
    blocked=true
    return -7
  }
  const {a,step,until,range}=scene(t,'langoustine',L,{bed})
  until('Feeding')
  step(a.pos.clone().add(new T.Vector3(0,0,.2)))
  until('Returning to its burrow')
  assert.equal(blocked,false)
  until('Watching')
  assert.ok(blocked && range()<.3)
})

for(const id of ['spiny-squat-lobster','rugose-squat-lobster']){
  test(id+' keeps short trips centred on rock cover after an alarm',t=>{
    const L=.063,r=.28,x=-r-3*L
    const ground={rocks:[{x,z:0,r,y:-8,h:.3}],bed:(u,v)=>Math.hypot(u-x,v)<r?-7:-8}
    const cover={x:0,z:0,yaw:0,L}
    coverMap({floor},ground)(cover)
    const {a,step,until,range}=scene(t,id,L,ground)
    until('Feeding')
    step(a.pos.clone().add(new T.Vector3(0,0,.2)))
    until('Watching')
    assert.ok(range()>1 && range(cover.safeX,cover.safeZ)<.3)
    until('Feeding')
    until('Returning to shelter')
    assert.ok(range(cover.safeX,cover.safeZ)<1.2)
  })
}

test('Losing a scent far from the burrow interrupts the usual foraging cycle',t=>{
  const food={pos:new T.Vector3(.84,-8,.01),length:.29,settled:true,remaining:.72}
  const {a,step,until,range}=scene(t,'langoustine',.21,undefined,[food])
  until('Scavenging')
  assert.ok(range()>2)
  food.remaining=0
  step(null)
  assert.equal(a.activity,'Returning to its burrow')
  until('Watching')
  assert.ok(range()<.3)
})
