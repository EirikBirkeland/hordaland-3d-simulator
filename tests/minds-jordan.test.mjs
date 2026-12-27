import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {crustaceans} from '../src/fjord/crustaceans.js'

// Use the featured den without nearby predators. Compare returning and
// naive animals under the same conditions on a second visit.
function jordan(t,memory,seed=300){
 const up=new T.Vector3(0,1,0)
 const site={index:0,floor:()=>-4,normal:()=>up,memories:{'lobster/0':memory}}
 const ground={group:new T.Group(),bed:site.floor,swimBed:site.floor,rocks:[]}
 const water={material:()=>new T.MeshBasicMaterial(),uniforms:{dim:{value:null}}}
 const a={id:'lobster',pos:new T.Vector3(1,-4,2.52),size:.32,scale:1,mat:new T.Matrix4()}
 const sim=crustaceans(site,ground,[a],random(seed),null,water)
 t.after(()=>sim.dispose())
 assert.equal(a.den.spot[0],'Jordan’s den')
 let tick=0
 function step(eye=null){sim.update(++tick/30,1/30,eye)}
 function until(activity){
  const start=tick
  while(a.activity!==activity&&tick-start<1200)step()
  assert.equal(a.activity,activity)
  return tick-start
 }
 function meal(){
  until('Feeding')
  const reach=a.den.along(a.pos),note=a.memoryNote
  const duration=until('Backing into its den')
  return {reach,note,duration}
 }
 return {a,step,until,meal,save:()=>sim.save()['lobster/0']}
}

test('Jordan revisits a completed meal but shortens the excursion after danger',t=>{
 const first=jordan(t)
 first.until('Feeding')
 assert.equal(first.save(),undefined)
 const spot=first.meal().reach
 const memory=first.save()
 assert.ok(Math.abs(memory.reach-spot)<.04)
 const fresh=jordan(t,undefined,17).meal()
 const safe=jordan(t,memory,17).meal()
 const wary=jordan(t,{...memory,caution:.85,encounters:4},17).meal()
 assert.ok(Math.abs(spot-fresh.reach)>.3)
 assert.ok(Math.abs(spot-safe.reach)<.06)
 assert.ok(wary.reach<safe.reach-.25)
 assert.ok(wary.duration<safe.duration)
 assert.ok(safe.note&&wary.note&&safe.note!==wary.note)
})

test('Jordan probes close to cover after an interrupted meal, then ranges farther again',t=>{
 const trip=jordan(t,{reach:2.3,encounters:0,caution:0})
 trip.until('Feeding')
 const {a}=trip,spot=a.den.along(a.pos)
 trip.step(a.pos.clone().add(new T.Vector3(0,.3,0)))
 assert.equal(a.activity,'Backing into its den')
 assert.equal(a.memoryNote,null)
 assert.equal(trip.save().reach,2.3)
 const short=trip.meal()
 assert.ok(short.reach>1.34&&short.reach<spot-.3)
 assert.equal(trip.save().reach,2.3,'A short probe keeps the original patch in memory')
 const longer=trip.meal()
 assert.ok(longer.reach>short.reach+.15)
 assert.ok(longer.duration>short.duration)
})
