import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {crustaceans} from '../src/fjord/crustaceans.js'

// No overhangs or carrion. Only the first resident is near either cue.
function scene(memories){
 const floor=()=>-6
 const [a,b]=[0,10].map(x=>({id:'lobster',scale:1,size:.32,
  pos:new Vector3(x,-6,0),mat:new Matrix4()}))
 const fish={profile:{prey:['lobster']},length:.74,pos:new Vector3(5,-6,5)}
 const sim=crustaceans({floor,memories},{bed:floor},[a,fish,b],random(90))
 const eye=new Vector3()
 let time=0
 function visit(count,distance){
  for(let i=0;i<count;i++){
   eye.copy(a.pos)
   eye.y+=distance??0
   sim.update(time+=1/30,1/30,distance==null?null:eye)
  }
 }
 return {a,b,fish,sim,visit}
}

test('A sustained encounter counts once and the returning lobster braces sooner',()=>{
 const {a,fish,sim,visit}=scene()
 visit(240,.2)
 const saved=sim.save()
 assert.deepEqual(Object.keys(saved),['lobster/0'])
 assert.equal(saved['lobster/0'].encounters,1)
 assert.notEqual(a.activity,'On guard')
 // The lingering visitor must not mask a predator arriving from the side.
 fish.pos.copy(a.pos)
 visit(7,.2)
 assert.equal(a.activity,'On guard')
 assert.deepEqual(sim.save(),saved)
 fish.pos.set(5,-6,5)
 visit(120)
 assert.ok(sim.save()['lobster/0'].caution<saved['lobster/0'].caution)
 visit(1,.2)
 assert.equal(sim.save()['lobster/0'].encounters,2)
 const returning=scene(saved),naive=scene()
 for(const s of [naive,returning])s.visit(1,1.85)
 assert.equal(naive.a.activity,'Exploring')
 assert.equal(returning.a.activity,'On guard')
})

test('Pilot and pause do not change the resident’s learned response',()=>{
 const {a,sim,visit}=scene()
 sim.update(10,0,a.pos)
 a.pilot={drive:1}
 a.memoryNote='previous activity'
 visit(45,.2)
 assert.equal(a.memoryNote,null)
 assert.deepEqual(sim.save(),{})
 delete a.pilot
 visit(120)
 visit(1,.2)
 assert.equal(sim.save()['lobster/0'].encounters,1)
})

test('Resident snapshots retain only bounded personal memories and never share references',()=>{
 const record={caution:.8,encounters:255,reach:1.88}
 const input={'lobster/0':{...record,extra:[1,2]},'lobster/1':{caution:Infinity,encounters:2.5,reach:-2}}
 const {a,sim,visit}=scene(input)
 input['lobster/0'].reach=0
 const copy=sim.save()
 assert.deepEqual(copy,{'lobster/0':record})
 copy['lobster/0'].caution=0
 assert.deepEqual(sim.save(),{'lobster/0':record})
 visit(1,.2)
 assert.equal(sim.save()['lobster/0'].encounters,255)
 a.dead=true
 assert.deepEqual(sim.save(),{})
})
