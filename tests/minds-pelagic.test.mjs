import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {profiles} from '../src/species/index.js'
import {individual,pelagic} from '../src/fjord/pelagic.js'
import {feeding} from '../src/fjord/feeding.js'

const h=1/30,floor=()=>-12
function fish(id,size,x,z){
 const pos=new Vector3(x,-6,z)
 const a={id,size,pos,mat:new Matrix4().setPosition(pos),scale:1}
 individual(a,profiles[id],()=>.25)
 return a
}
function pursuit(x,z){
 const a=fish('cod',.9,0,0),b=fish('herring',.18,x,z),other=fish('herring',.18,20,0)
 const meals=feeding([b,other])
 const step=pelagic({floor},{bed:floor},[a],[b,other],{meals})
 return {a,b,other,step}
}

test('A lone cod leads a crossing herring and closes to mouth contact',()=>{
 const moving=pursuit(2,-.85),still=pursuit(2,-.85)
 const {a,b,step}=moving
 b.vel.z=.4
 for(let i=1;i<=75&&!b.dead;i++){
  b.pos.addScaledVector(b.vel,h)
  step(i*h,h)
  still.step(i*h,h)
  if(i===30){
   assert.equal(a.activity,'In pursuit')
   assert.ok(a.pos.z>still.a.pos.z+.08,'the cod should aim ahead of the crossing fish')
  }
 }
 assert.ok(b.dead&&a.fedUntil>2.5)
 assert.equal(a.chase.prey,null)
})

test('A hunter turning back toward prey holds its sprint until aligned',()=>{
 const ahead=pursuit(2,.1),behind=pursuit(-2,.1)
 for(let i=1;i<=30;i++){
  ahead.step(i*h,h)
  behind.step(i*h,h)
 }
 assert.ok(Math.abs(behind.a.heading)>1)
 assert.ok(behind.a.speed<.65*ahead.a.speed)
 for(let i=31;i<=75;i++)behind.step(i*h,h)
 assert.ok(behind.a.speed>.9)
})

test('A stalled pursuit ends, sparing only that target until the next attempt',()=>{
 const {a,b,other,step}=pursuit(2,0)
 for(let i=1;i<=78;i++){
  // The first herring keeps its distance even as the cod accelerates.
  b.pos.copy(a.pos);b.pos.x+=2
  b.vel.copy(a.vel)
  step(i*h,h)
 }
 assert.equal(a.activity,'Breaking off')
 assert.equal(a.chase.prey,null)
 other.pos.copy(a.pos);other.pos.x+=2.5
 const before=a.pos.clone()
 step(30,0)
 assert.deepEqual(a.pos,before)
 step(79*h,h)
 assert.equal(a.chase.prey,other)
 assert.equal(a.chase.avoid,b)
 assert.match(a.memoryNote,/Switching targets/)
 other.absent=true
 step(80*h,h)
 assert.equal(a.chase.prey,null)
 assert.ok(!a.memoryNote)
 step(6,h)
 assert.equal(a.chase.prey,b)
})

test('Remembered diver approaches affect flight without changing hull avoidance',()=>{
 function fear(trust,radius){
  const a=fish('haddock',.72,0,0)
  const site={floor,memories:{'haddock/0':{trust}}}
  const step=pelagic(site,{bed:floor},[a])
  step(h,h,new Vector3(2.3+radius,-6,0),null,radius)
  return a.fear
 }
 assert.ok(fear(-3,0)>fear(0,0))
 assert.equal(fear(-3,1),fear(0,1))
})

test('Quiet formation scans never delay a nearby diver alarm or retain a lost target',()=>{
 const {a,b,step}=pursuit(20,0)
 const dt=1/120
 step(dt,dt)
 assert.ok(a.perception.next>2*dt)
 step(2*dt,dt,a.pos.clone().add(new Vector3(.2,0,0)))
 assert.ok(a.fear>0)
 b.pos.set(1,-6,0)
 for(let i=3;i<=24;i++)step(i*dt,dt)
 assert.equal(a.chase.prey,b)
 b.dead=true
 step(25*dt,dt)
 assert.equal(a.chase.prey,null)
})
