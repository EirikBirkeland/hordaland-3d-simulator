import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {asset} from '../src/library.js'
import {waterSystem} from '../src/water.js'
import {shoals} from '../src/schools.js'
import {createField} from '../src/coast/terrain/field.js'
import {wildlife} from '../src/coast/wildlife/index.js'
import {path} from '../src/coast/wildlife/path.js'

test('Coastal animals stay in the extension, react to a diver and leave the original reef intact',()=>{
 const chart=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
 const terrain=createField(chart),water=waterSystem()
 const camera=new T.PerspectiveCamera(58,1.9,.03,230)
 const y=terrain.height(71,-43)
 const blocks=[{pot:true,x:71,z:-43,w:.92,d:.6,yaw:0,bottom:y-.14,top:y+.45}]
 terrain.waterContacts={...water.uniforms,contacts:{value:null},contactCentre:{value:new T.Vector2()}}
 const ctx={camera,terrain,water,coast:new T.Group(),subsea:new T.Group(),blocks,decks:[],spots:[]}
 const {valid}=path(ctx)
 const reef=shoals(water)
 camera.updateMatrixWorld()
 reef.add('saithe',new T.Matrix4().makeTranslation(0,0,-2))
 reef.update(camera,0,'low')
 const original=asset('saithe','low').parts[0].geometry.attributes.pose
 assert.ok(original)
 const coast=wildlife(ctx)
 const frame={camera,clock:0,dt:1/30,paused:true,air:false,diving:false,near:'low',weather:{roughness:.77}}
 const inspect=()=>{
  for(const a of coast.items){
   const {x,y,z}=a.pos
   assert.ok(a.coast&&a.pose.every(Number.isFinite)&&a.mat.determinant()>0)
   assert.ok(valid(x,y,z,0),a.id+' at '+a.pos.toArray())
  }
 }
 inspect()
 // Check what a player finds at each new waypoint, not just the button.
 for(const [id,species] of [
  ['crab-shelf','lobster'],['herring-run','herring'],['kelp-forest','forest-kelp'],
  ['scallop-bank','scallop'],['deep-ledge','wolffish']
 ]){
  const spot=ctx.spots.find(p=>p.id===id)
  assert.ok(spot&&valid(spot.x,spot.y,spot.z,0),id)
  assert.ok(coast.items.some(a=>a.id===species&&a.pos.distanceTo(spot)<10),id+' missing '+species)
 }
 const kelp=coast.items.filter(a=>a.kind==='kelp')
 assert.ok(kelp.some(a=>a.pos.z< -200)&&kelp.some(a=>a.pos.z>50))
 assert.ok(coast.items.some(a=>a.id==='tusk'&&a.pos.y< -110))
 assert.ok(coast.items.some(a=>a.id==='scallop'&&a.pos.y< -14))
 const school=coast.items.filter(a=>a.id==='saithe'&&a.pos.y< -70)
 assert.ok(school.length>10)
 const fish=school[0],first=fish.pos.clone()
 camera.position.copy(first).add(new T.Vector3(0,0,.9))
 camera.updateMatrixWorld()
 coast.update(frame)
 const hit=coast.pick(new T.Raycaster(camera.position,new T.Vector3(0,0,-1)))
 assert.ok(hit?.coast)
 assert.equal(asset('saithe','low').parts[0].geometry.attributes.pose,original)
 assert.equal(water.uniforms.contacts.value,null)
 frame.diving=true
 frame.paused=false
 for(let i=0;i<24;i++){
  frame.clock+=frame.dt
  coast.update(frame)
 }
 assert.ok(fish.pos.distanceTo(first)>.05)
 assert.ok(school.some(a=>a.fear>.05))
 assert.ok(coast.items.some(a=>a.id==='edible-crab'&&a.pos.distanceTo(new T.Vector3(71,y,-43))<1.2))
 inspect()
 const frozen=fish.mat.clone()
 frame.paused=true
 frame.air=true
 for(const id of ['eider-cove','seal-watch','oystercatchers']){
  const spot=ctx.spots.find(p=>p.id===id)
  assert.ok(spot)
  camera.position.copy(spot)
  camera.updateMatrixWorld()
  coast.update(frame)
  if(id==='eider-cove')assert.ok(ctx.coast.children.some(m=>m.name==='Common eiders'&&m.count))
  if(id==='seal-watch'){
   const seal=coast.items.find(a=>a.id==='harbour-seal')
   const direction=seal.pos.clone().sub(camera.position).normalize()
   assert.equal(coast.pick(new T.Raycaster(camera.position,direction))?.id,seal.id)
  }
  if(id==='oystercatchers')assert.ok(ctx.coast.children.some(m=>m.isSkinnedMesh&&m.visible))
 }
 assert.ok(frozen.equals(fish.mat))
 camera.position.set(0,130,0)
 camera.updateMatrixWorld()
 coast.update(frame)
 assert.equal(coast.visible,0)
 assert.ok(terrain.waterContacts.contacts.value)
 coast.dispose()
 assert.equal(terrain.waterContacts.contacts.value,null)
 reef.dispose()
})
