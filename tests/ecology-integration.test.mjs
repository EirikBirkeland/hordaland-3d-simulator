import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {shoals} from '../src/schools.js'
import {waterSystem} from '../src/water.js'

function replay(near){
 const site={id:'bergen',index:0,floor:()=>-6,normal:()=>new T.Vector3(0,1,0)}
 const ground={group:new T.Group(),bed:site.floor,rocks:[]}
 const life=shoals(waterSystem())
 const cod=life.add('cod',new T.Matrix4().makeTranslation(0,-5,0))
 const school=Array.from({length:16},(_,i)=>{
  const x=.55+.4*Math.floor(i/4),z=-.05-.35*(i%4)
  const fish=life.add('herring',new T.Matrix4().makeRotationY(Math.PI).setPosition(x,-5,z))
  fish.schoolId=1
  return fish
 })
 const prey=school[0]
 const crab=life.add('edible-crab',new T.Matrix4().makeTranslation(.15,-6,.15))
 const camera=new T.PerspectiveCamera(61,1.6,.026,220)
 camera.position.set(near?0:45,-5,near?3:45)
 camera.updateMatrixWorld()
 const frame=t=>life.update(camera,t,near?'high':'low')
 life.start(site,ground)
 try{
  const {remains}=life.sim
  frame(0)
  assert.equal(!!prey.level,near)
  assert.equal(remains.length,0)
  // Let the shoal approach head-on. Only the animal controllers can make a catch.
  for(let i=1;i<=15;i++)frame(i/30)
  assert.ok(cod.fedUntil>.5)
  assert.equal(prey.dead,true)
  assert.equal(prey.shoal.out,1)
  assert.equal(prey.level,null)
  assert.equal(remains.length,1)
  const [body]=remains
  assert.equal(body.id,prey.id)
  assert.notEqual(body.pos,prey.pos)
  const start=body.pos.clone(),initial=body.remaining
  frame(.75)
  assert.ok(body.pos.y<start.y&&!body.settled)
  const falling=body.pos.clone()
  frame(.75)
  assert.deepEqual(body.pos,falling,'A paused frame moved the remains')

  let scavenged=false
  for(let i=4;i<=64;i++){
   frame(i/4)
   if(crab.activity==='Scavenging')scavenged=true
  }
  assert.ok(body.settled&&body.pos.y>=ground.bed(body.pos.x,body.pos.z))
  assert.ok(scavenged&&body.remaining<initial,'The crab did not eat the settled catch')
  // Moving the observer alongside the hidden route must not delay recruitment.
  frame(prey.returnAt-.25)
  assert.equal(prey.dead,true)
  if(near){
   camera.position.copy(prey.pos)
   camera.position.z+=2
   camera.updateMatrixWorld()
  }
  frame(prey.returnAt+.25)
  assert.equal(prey.dead,false)
  assert.equal(!!prey.level,near)
  assert.equal(prey.shoal.out,0)
  return {falling,landed:body.landed,pos:body.pos,remaining:body.remaining,
   fedUntil:cod.fedUntil,arrivedAt:prey.arrivedAt,positions:life.items.map(a=>a.pos)}
 }finally{
  life.dispose()
  assert.equal(ground.group.children.length,0)
 }
}

test('Observer distance and detail leave the catch, scavenging and recruitment unchanged',()=>{
 assert.deepEqual(replay(true),replay(false))
})
