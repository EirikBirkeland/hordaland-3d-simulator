import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {loadSite,sites} from '../src/sites.js'
import {ids} from '../src/library.js'
import {shoals,populate} from '../src/schools.js'
import {reef} from '../src/reef.js'
import {waterSystem} from '../src/water.js'
import {guestSites} from '../src/fjord/helm/guests.js'
import {pilotView} from '../src/fjord/helm/camera.js'
import {releaseInvertebrate} from '../src/fjord/helm/invertebrates.js'
import {fork} from '../src/fjord/fork.js'
import {tracks} from '../src/playlist.js'

function prepare(t){
 t.mock.method(globalThis,'fetch',async path=>({
  ok:true,json:async()=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
 }))
 t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture())
}
async function visit(index,guest,run){
 const site=await loadSite(index),water=waterSystem(),life=shoals(water)
 const ground=await reef(site,water,life)
 try{
  populate(site,ground,life,guest)
  assert.equal(life.items.filter(a=>a.guest).length,guest?1:0)
  run(site,ground,life,water)
 }finally{life.dispose();ground.dispose()}
}
function input(){
 return {drive:1,turn:.5,rise:.6,fast:false,act:true,manualAct:true,attack:false,lookX:.22,lookY:.04,zoom:1}
}

test('All designs can be inhabited, seen from within and released',async t=>{
 prepare(t)
 const seen=new Set(),cam=new T.PerspectiveCamera(61,1.6,.026,220)
 function drive(site,ground,life){
  let time=0
  for(const a of life.items){
   if(seen.has(a.id)||a.dead)continue
   if(a.guest)assert.equal(a.absent,true)
   a.absent=false;a.visibility=1
   const p=a.pilot=input()
   for(let j=0;j<6;j++){
    p.eyes=j>2
    p.fast=j%2===0
    p.rise=j>2?-.4:.42
    life.sim.update(time+=1/25,null,a)
    pilotView(cam,a,ground,1/25)
    assert.ok(a.mat.elements.every(Number.isFinite)&&a.pos.toArray().every(Number.isFinite),a.id)
    assert.ok(cam.matrixWorld.elements.every(Number.isFinite),a.id)
    // A lobster's eye can be under the rock. In that view check the
    // sediment below it and the near plane against the actual overhang.
    const under=p.eyes&&a.den?.inside(a.pos)
    const bed=under?ground.swimBed:ground.bed
    assert.ok(cam.position.y>bed(cam.position.x,cam.position.z)-.003&&cam.position.y<0,a.id)
    if(under){
     const ray=new T.Ray(cam.position,cam.getWorldDirection(new T.Vector3()))
     assert.equal(ground.caverns.limit(ray,cam.near),cam.near,a.id)
    }
    assert.ok(!a.dead&&!a.absent,a.id)
    assert.ok(p.label,a.id+' has no E action')
   }
   life.sim.release()
   if(!a.awake)releaseInvertebrate(a,time)
   delete a.pilot
   if(a.guest)a.absent=true
   life.sim.update(time+=.04,null)
   assert.ok(a.mat.elements.every(Number.isFinite),a.id)
   seen.add(a.id)
  }
 }
 for(const i of sites.keys())await visit(i,undefined,drive)
 assert.equal(seen.size,132)
 for(const [id,i] of Object.entries(guestSites))await visit(i,id,drive)
 assert.deepEqual([...seen].sort(),[...ids].sort())
})

test('A challenge ends on release, without removing either animal',async t=>{
 prepare(t)
 await visit(1,null,(site,ground,life)=>{
  const fish=life.items.find(a=>a.id==='herring'),cod=life.items.find(a=>a.id==='cod')
  const p=fish.pilot={...input(),drive:0,turn:0,rise:0,attack:true,manualAct:false}
  fish.pos.copy(cod.pos);fish.pos.x-=.20
  fish.mat.makeRotationY(0).setPosition(fish.pos)
  fish.heading=0
  life.sim.update(.016,null,fish)
  assert.equal(p.encounterTarget,'cod')
  assert.ok(cod.pilot?.defensive)
  p.attack=false
  life.sim.update(.216,null,fish)
  life.sim.release()
  assert.ok(!cod.pilot&&!fish.dead&&!cod.dead&&!p.encounter)
 })
})

test('Lobster can yield and parry, with no remote or repeat hit',async t=>{
 prepare(t)
 await visit(1,null,(site,ground,life,water)=>{
  const a=life.items.filter(a=>a.id==='lobster').sort((a,b)=>Math.abs(a.pos.x-34.5)-Math.abs(b.pos.x-34.5))[0]
  const camera=new T.PerspectiveCamera(61,1.6,.026,220),ray=new T.Raycaster()
  const tool=fork(camera,water.uniforms),results=new Set()
  tool.equip(true,0)
  const tick=(time)=>{
   camera.position.set(.42,.43,0).applyMatrix4(a.mat)
   camera.lookAt(a.pos);camera.updateMatrixWorld()
   ray.setFromCamera({x:0,y:0},camera)
   tool.update(time)
   assert.ok(camera.children[0].quaternion.toArray().every(Number.isFinite))
  }
  tick(.8)
  assert.ok(!life.sim.challenge(a,new T.Vector3(8,9,55),.8))
  const contact={pick(_,pt){pt.copy(a.pos);return a},sim:life.sim}
  let time=1
  for(let i=0;i<6;i++){
   tick(time)
   results.add(tool.use(time,ray,contact,ground))
   assert.equal(tool.use(time+.02,ray,contact,ground),undefined)
   for(let j=0;j<30;j++){
    time+=1/30
    life.sim.update(time,camera.position,a,true)
    tick(time)
   }
  }
  assert.ok(results.has('parry')&&results.has('yield'),[...results].join(','))
  tool.equip(false,time)
  assert.ok(!tool.equipped&&!camera.children[0].visible)
 })
})
test('All soundtrack slots have unique titles and local MP3 audio',()=>{
 const ids=tracks.map(([id])=>id)
 const files=new URL('../public/music/',import.meta.url)
 assert.equal(new Set(tracks.map(([,title])=>title)).size,tracks.length)
 assert.deepEqual(ids,Array.from({length:18},(_,i)=>String(i+3).padStart(2,'0')))
 assert.deepEqual(ids.map(id=>id+'.mp3').sort(),readdirSync(files).filter(f=>f.endsWith('.mp3')).sort())
 for(const id of ids){
  const b=readFileSync(new URL(id+'.mp3',files))
  assert.ok(b.length>100000&&b.toString('ascii',0,3)==='ID3')
 }
})
