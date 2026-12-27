import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import { random } from '../src/sites.js'
import { crustaceans } from '../src/fjord/crustaceans.js'
import { crab } from '../src/fjord/crust/crab.js'

// Follow the first excursion on a flat bed, including the ordinary yaw,
// velocity and collision integration for each gait.
for (const id of ['shore-crab','great-spider-crab','hermit-crab']) {
  for (const blocked of [false,true]) test(`${id} ${blocked ? 'abandons a blocked return' : 'returns to feed at a familiar patch'}`,t=>{
    const L=.1, floor=()=>-8, ground={bed:floor}
    const a={id,size:L,scale:1,pos:new T.Vector3(0,-8,0),mat:new T.Matrix4()}
    const sim=crustaceans({floor},ground,[a],random(1580))
    t.after(()=>sim.dispose())
    let patch, returning=false
    for(let frame=1;frame<45*30;frame++){
      sim.update(frame/30,1/30,null)
      if(!patch && a.activity==='Feeding')patch=a.pos.clone()
      if(!returning && a.memoryNote?.startsWith('Returning')){
        returning=true
        const start=a.pos.clone(),course=patch.clone().sub(start)
        assert.ok(course.length()>.8*L)
        course.normalize()
        if(blocked)ground.bed=(x,z)=>(x-start.x)*course.x+(z-start.z)*course.z>.15*L?-7:-8
      }else if(returning && !a.memoryNote){
        if(blocked){
          assert.notEqual(a.activity,'Feeding')
          assert.ok(a.pos.distanceTo(patch)>.6*L)
        }else{
          assert.equal(a.activity,'Feeding')
          assert.ok(a.pos.distanceTo(patch)<.6*L)
        }
        return
      }
    }
    assert.fail('No completed return attempt')
  })
}

test('A scent trail cannot establish a patch, and a scare spoils one',()=>{
  const s={phase:'feed',left:6}
  const c={id:'edible-crab',mode:14,L:.2,state:s,rand:()=>.5,x:0,z:0,homeX:0,homeZ:0,
    yaw:0,seed:0,dangerYaw:0,safeX:0,safeZ:0,threat:0,scent:true}
  for(let i=1;i<=60;i++)crab(c,i/30,1/30)
  assert.equal(s.patchUntil,undefined)
  c.scent=false
  for(let i=61;i<=120;i++)crab(c,i/30,1/30)
  assert.ok(s.patchUntil>4)
  c.threat=.8
  crab(c,4,0)
  assert.equal(s.phase,'feed')
  crab(c,4.1,.1)
  assert.equal(s.phase,'brace')
  assert.ok(s.patchUntil<=4.1)
  c.threat=0
  for(let i=124;i<=270;i++)crab(c,i/30,1/30)
  assert.equal(s.phase,'walk')
  assert.ok(s.x>0,'walks away from danger instead of the usual negative X bearing')
  assert.match(s.patchNote,/Avoiding/)
  for(let i=271;i<=1050;i++)crab(c,i/30,1/30)
  assert.equal(s.patchNote,null)
})
