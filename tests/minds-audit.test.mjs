import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {heightField,sites,depthPath} from '../src/sites.js'
import {anchor} from '../src/reef.js'
import {shoals} from '../src/schools.js'
import {waterSystem} from '../src/water.js'

// Use Vågen's floor and featured den, isolating the two residents from
// passing predators and placing the cod well away from the den.
const grid=JSON.parse(readFileSync(new URL('../'+depthPath(sites[0]),import.meta.url)))
function visit(t,seed,memories){
 const site={...sites[0],index:0,...heightField(grid),seed,memories}
 const ground={group:new T.Group(),bed:site.floor,swimBed:site.floor,rocks:[]}
 const life=shoals(waterSystem())
 const jordan=life.add('lobster',anchor(site,1,2.52,4,1.12))
 const cod=life.add('cod',new T.Matrix4().makeTranslation(-8,site.floor(-8,3)+3,3))
 life.start(site,ground)
 t.after(()=>life.dispose())
 const camera=new T.PerspectiveCamera(61,1.6,.026,220)
 const eye=camera.position.copy(cod.pos)
 eye.z+=1.77
 function frame(tick,diving){
  camera.updateMatrixWorld()
  life.update(camera,tick/30,'low',null,diving)
 }
 const save=()=>JSON.parse(JSON.stringify(ground.saveResidents()))
 return {cod,jordan,eye,frame,save,site}
}

test('Vågen remembers a rushed cod and a startled den resident together across dives',t=>{
 const {cod,jordan,eye,frame,save,site}=visit(t,71)
 for(let i=1;i<=9;i++)frame(i,true)
 assert.ok(cod.memory.interest,'The undisturbed cod investigates a still diver')
 const calmSpeed=cod.speed
 for(let i=10;i<=18;i++){
  eye.z-=.1
  frame(i,true)
 }
 assert.ok(cod.fear>.2)
 const [name,x,z,,,lift]=jordan.den.spot
 assert.equal(name,'Jordan’s den')
 eye.set(x,site.floor(x,z)+lift,z)
 const before=save(),start=jordan.pos.clone()
 assert.ok(before['cod/0'].trust<0)
 assert.equal(before['lobster/0'],undefined)
 for(let i=19;i<=30;i++)frame(i,false)
 frame(30,true)
 assert.deepEqual(save(),before,'Neither Observer nor a paused dive counts as an encounter')
 assert.deepEqual(jordan.pos,start)

 for(let i=31;i<=60;i++)frame(i,true)
 assert.ok(jordan.den.along(jordan.pos)<.1,'Jordan backs under the rock')
 const state=save()
 assert.equal(state['lobster/0'].encounters,1)
 assert.ok(state['lobster/0'].caution>0)
 assert.equal(state['cod/0'].trust,before['cod/0'].trust)

 const again=visit(t,509,state)
 assert.deepEqual(again.save(),state)
 for(let i=1;i<=9;i++)again.frame(i,true)
 assert.equal(again.cod.memory.interest,null)
 assert.ok(again.cod.fear>0&&again.cod.speed>calmSpeed,
  'On the same approach the wary cod accelerates instead of investigating')
})
