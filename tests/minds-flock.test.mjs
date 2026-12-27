import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {profiles} from '../src/species/index.js'
import {flock} from '../src/fjord/flock.js'

function fish(id,x,z=0){
 const pos=new Vector3(x,-4,z)
 return {id,pos,length:id==='cod'?1:.25,seed:.5,schoolId:-1,profile:profiles[id],
  mat:new Matrix4().setPosition(pos),vel:new Vector3()}
}

test('A lone hunter commits to a closing pass, then switches for a fish at its jaws',()=>{
 const grid=flock(),cod=fish('cod',0),outbound=fish('herring',2),inbound=fish('herring',2.15)
 outbound.vel.x=1
 inbound.vel.x=-.8
 const school=[cod,outbound,inbound]
 grid.index(school,0)
 assert.equal(grid.sense(cod,{}).prey,inbound)
 outbound.vel.x=inbound.vel.x=0
 grid.index(school,.1)
 assert.equal(grid.sense(cod,{}).prey,inbound,'small changes in rank should not reset pursuit')
 outbound.pos.x=.434
 grid.index(school,.2)
 assert.equal(grid.sense(cod,{}).prey,outbound)
 assert.equal(grid.sense(cod,{},outbound).prey,inbound,'skip a recently escaped target')
})

test('A school that leaves the active area starts a fresh search on return',()=>{
 const grid=flock(),cod=fish('cod',0),first=fish('herring',2),second=fish('herring',2.1)
 const school=[cod,first,second]
 grid.index(school,0)
 assert.equal(grid.sense(cod,{}).prey,first)
 grid.index([],1)
 first.pos.x=2.2
 grid.index(school,2)
 assert.equal(grid.sense(cod,{}).prey,second)
})

test('Rock screens both the predator and its prey, with a fallback in open water',()=>{
 const grid=flock((x,z)=>x>.85&&x<1.15&&Math.abs(z)<.5?-3:-6)
 const cod=fish('cod',0),hidden=fish('herring',2),visible=fish('herring',2,2)
 grid.index([cod,hidden,visible],0)
 assert.equal(grid.sense(cod,{}).prey,visible)
 assert.equal(grid.sense(hidden,{}).threat,null)
 assert.equal(grid.sense(visible,{}).threat,cod)
 visible.buried=true
 assert.equal(grid.sense(cod,{}).prey,null)
})

test('An approaching predator can be more urgent than a retreating one',()=>{
 const grid=flock(),herring=fish('herring',0),near=fish('cod',2),far=fish('cod',-2.2)
 near.vel.x=far.vel.x=1
 grid.index([herring,near,far],0)
 assert.equal(grid.sense(herring,{}).threat,far)
 far.vel.x=-1
 assert.equal(grid.sense(herring,{}).threat,near)
})

test('Pursuit releases a protected or lost target without bypassing recruitment',()=>{
 const grid=flock(),cod=fish('cod',0),prey=fish('herring',1),next=fish('herring',2)
 const school=[cod,prey,next]
 grid.index(school,0)
 assert.equal(grid.sense(cod,{}).prey,prey)
 for(const change of [{dead:true},{pilot:{}},{sheltering:true,refuge:{phase:'rest',cover:true}}]){
  Object.assign(prey,change)
  assert.equal(grid.sense(cod,{}).prey,next)
  for(const key in change)delete prey[key]
 }
 prey.arrivedAt=1
 grid.index(school,2.9)
 assert.equal(grid.sense(cod,{}).prey,next)
 grid.index(school,3)
 assert.equal(grid.sense(cod,{}).prey,prey)
 cod.fedUntil=5
 assert.equal(grid.sense(cod,{}).prey,null)
})

test('Terrain queries stay bounded even for a dense school behind a ridge',()=>{
 let probes=0
 const grid=flock(x=>{probes++;return x>1&&x<4?-3:-6})
 const cod=fish('cod',0)
 grid.index([cod,...Array.from({length:128},(_,i)=>fish('herring',5+i*.01))],0)
 assert.equal(grid.sense(cod,{}).prey,null)
 assert.ok(probes>0&&probes<=10)
})
