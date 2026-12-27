import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {createField} from '../src/coast/terrain/field.js'
import {kelp} from '../src/coast/wildlife/kelp.js'
import {path} from '../src/coast/wildlife/path.js'
import {render} from '../src/coast/wildlife/render.js'
import {shallows} from '../src/coast/wildlife/shallows.js'

function lane(){
 const chart=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
 const terrain=createField(chart)
 const obstacle={x:0,z:0,w:.24,d:.24,bottom:-9,top:-5,dynamic:true}
 const ctx={terrain,subsea:new T.Group(),blocks:[obstacle],spots:[]}
 const {items,add}=render(ctx)
 const env={ctx,height:terrain.height,sites:{shore:[],reef:[]},add,near:()=>true,rand:random(52811+12*7423),...path(ctx)}
 kelp(env)
 const step=shallows(env)
 const a=items.find(b=>b.id==='cuckoo-wrasse')
 assert.ok(a)
 const plants=items.filter(b=>b.kind==='kelp'&&b.size>1)
 return {a,env,plants,obstacle,step}
}

test('Wrasse in the open lane can retreat behind a live stipe on either side of a threat',()=>{
 const {a,env,plants,obstacle}=lane()
 for(const side of [-1,1]){
  const danger=a.pos.clone()
  danger.x+=side
  const cover=env.kelpRefuge(a,danger)
  assert.ok(cover&&env.valid(cover.x,cover.y,cover.z,.22*a.length))
  assert.ok((cover.x-a.pos.x)*side<0)
  assert.ok(Math.hypot(cover.x-a.home.x,cover.z-a.home.z)<2.5)
  assert.ok(plants.some(({pos:p})=>{
   const dx=cover.x-p.x,dz=cover.z-p.z
   return Math.hypot(dx,dz)<a.length+.08&&cover.y>p.y&&dx*(p.x-danger.x)+dz*(p.z-danger.z)>0
  }))
  assert.deepEqual(env.kelpRefuge(a,danger),cover)
  const other={length:a.length,refuge:cover}
  const alternate=env.kelpRefuge(a,danger,null,[a,other])
  assert.ok(!alternate||new T.Vector3().copy(alternate).distanceTo(cover)>a.length)
  other.absent=true
  assert.deepEqual(env.kelpRefuge(a,danger,null,[a,other]),cover)
  obstacle.x=a.pos.x+.3*(cover.x-a.pos.x)
  obstacle.z=a.pos.z+.3*(cover.z-a.pos.z)
  assert.ok(env.valid(cover.x,cover.y,cover.z,.22*a.length))
  assert.notDeepEqual(env.kelpRefuge(a,danger),cover)
  obstacle.x=obstacle.z=0
  assert.equal(env.kelpRefuge(a,danger,()=>false),null)
 }
 for(const p of plants)p.absent=true
 assert.equal(env.kelpRefuge(a,null),null)
})

for(const [side,route] of [[-1,'downhill'],[1,'uphill']]){
 test(`A startled wrasse reaches kelp ${route} and releases it when calm`,()=>{
  const {a,env,step}=lane()
  const camera={position:a.pos.clone().add(new T.Vector3(side*.58,.1,0))}
  const frame={camera,dt:1/30,clock:0,diving:false}
  function tick(){
   frame.clock+=frame.dt
   step(frame)
   assert.ok(env.valid(a.pos.x,a.pos.y,a.pos.z,.22*a.length))
  }
  for(let n=0;n<5;n++)tick()
  assert.equal(a.refuge,null)
  frame.diving=true
  for(let n=0;n<12;n++)tick()
  const cover=a.refuge
  assert.ok(cover&&a.pos.distanceTo(cover)>a.length)
  frame.diving=false
  let reached=false
  for(let n=0;n<300;n++){
   tick()
   if(a.sheltering&&a.pos.distanceTo(cover)<a.length)reached=true
  }
  assert.ok(reached)
  assert.equal(a.refuge,null)
 })
}
