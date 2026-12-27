import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {boats} from '../src/coast/boats/index.js'
import {createField} from '../src/coast/terrain/field.js'
import {support} from '../src/coast/nav/decks.js'
import {top} from '../src/coast/nav/obstacles.js'

test('Duesund ferry, moorings and submerged fishing gear',()=>{
 const data=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
 const water={material:()=>new T.MeshBasicMaterial({vertexColors:true})}
 const ctx={water,terrain:createField(data),coast:new T.Group(),subsea:new T.Group(),spots:[],blocks:[],decks:[]}
 const {update}=boats(ctx)
 const {subsea,coast,terrain,spots,blocks,decks}=ctx
 const wet=subsea.children,air=coast.children
 assert.equal(blocks.filter(b=>b.pot).length,2)
 assert.equal(wet.filter(m=>m.name==='Shellfish pot').length,2)
 const boatsByName=air.filter(m=>['Inshore netter','Cabin launch','Aluminium skiff'].includes(m.name))
 assert.equal(boatsByName.length,3)
 for(const mesh of [...wet,...air]){
  const geo=mesh.geometry
  for(const {array} of Object.values(geo.attributes))assert.ok(array.every(Number.isFinite),mesh.name)
  const v=geo.attributes.position.count
  assert.ok(geo.index.array.every(i=>i<v),mesh.name)
 }
 for(const mesh of wet){
  mesh.geometry.computeBoundingBox()
  assert.ok(mesh.geometry.boundingBox.max.y<=1e-5,`${mesh.name} crosses waterline`)
 }
 // A level walk from the village socket, across the apron to the first car row.
 for(let i=0;i<=132;i++){
  const x=336.7-.028*i,z=152.8+.096*i
  assert.equal(support(x,z,2,decks,0,.001),1.55)
  assert.equal(top(x,z,Infinity,blocks,.23,0),1.55)
 }
 for(const {id,x,y,z} of spots){
  const ground=Math.max(terrain.height(x,z),top(x,z,Infinity,blocks,.23,0))
  assert.ok(y-ground>(y>0?1.64:.25),id)
 }
 const camera=new T.PerspectiveCamera()
 const p=new T.Vector3()
 // Wind moves only the pennant vertices within the otherwise static ferry.
 // Repeating a simulation clock value must not advance wind or moorings.
 const ferry=air.find(m=>m.name==='Masfjordnes car ferry')
 camera.position.copy(ferry.position)
 const frame={camera,near:'high',clock:4.2,weather:{roughness:.72}}
 update(frame)
 const flag=ferry.geometry.attributes.position
 const {start,count}=flag.updateRanges[0]
 assert.ok(count>0&&count<flag.array.length*.01)
 const cloth=()=>flag.array.slice(start,start+count)
 const before=cloth()
 update({...frame,paused:true})
 assert.deepEqual(cloth(),before)
 update({...frame,clock:4.4})
 assert.notDeepEqual(cloth(),before)
 assert.ok(cloth().every(Number.isFinite))
 for(const m of boatsByName){
  const twin=wet.find(o=>o.name===m.name)
  assert.ok(twin?.userData.submergedOnly)
  camera.position.copy(m.position)
  let lo=Infinity,hi=-Infinity,clearance=Infinity
  const pos=twin.geometry.attributes.position
  for(let i=0;i<40;i++){
   update({camera,near:'high',clock:i*.235,weather:{roughness:1}})
   assert.ok(twin.position.equals(m.position)&&twin.quaternion.equals(m.quaternion))
   lo=Math.min(lo,m.position.y)
   hi=Math.max(hi,m.position.y)
   twin.updateMatrixWorld(true)
   for(let j=0;j<pos.count;j++){
    p.fromBufferAttribute(pos,j).applyMatrix4(twin.matrixWorld)
    clearance=Math.min(clearance,p.y-terrain.height(p.x,p.z))
   }
  }
  assert.ok(hi-lo>.015,`${m.name} should move with the waves`)
  assert.ok(clearance>.12,`${m.name} clearance ${clearance}`)
 }
})
