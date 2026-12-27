import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from '../vendor/three/three.module.js'
import {deepField} from '../src/coast/deep/field.js'
import {offshore} from '../src/coast/deep/navigation.js'
import {nav} from '../src/coast/nav/index.js'

const data=JSON.parse(readFileSync(new URL('../public/data/deep.json',import.meta.url)))
function setup(){
 const terrain={bounds:[-180,-640,600,300],height:()=>-6,normal:()=>new Vector3(0,1,0)}
 const field=offshore(deepField(data),terrain)
 const island=nav({terrain,ground:{swimBed:()=>-4},blocks:[],decks:[]})
 return {terrain,field,navigate:field.navigation(island)}
}

test('A separate outer basin leaves the island rectangle and reef floor unchanged',()=>{
 const {field,terrain,navigate}=setup()
 assert.deepEqual(terrain.bounds,[-180,-640,600,300])
 assert.equal(navigate.floor(0,0),-4)
 assert.equal(navigate.floor(80,-168),-6)
 assert.equal(terrain.height(0,0),-6)
 assert.deepEqual(terrain.normal(8,14).toArray(),[0,1,0])
 assert.equal(field.contains(990,-628),false)
 assert.equal(field.contains(1920,-1270,.1),false)
 const p=new Vector3(700,1,-168)
 navigate.constrain(p,new Vector3(599,.4,-168),1/60)
 assert.ok(p.x<600&&p.x>599)
 const {x,z}=field.center
 assert.ok(field.contains(x,z,139))
 assert.equal(terrain.height(x,z),field.height(x,z))
 assert.deepEqual(terrain.normal(x,z),field.normal(x,z))
 assert.equal(navigate.subBed(x,z),navigate.floor(x,z))
})

test('Diver and sub use the same dropstones, bounds and sounding',()=>{
 const {field,navigate}=setup()
 const {x,z}=field.center
 const y=field.height(x,z)
 assert.ok(Math.abs(y+298)<.1)
 field.reserve(x,z,2)
 assert.ok(!field.clear(x+2.1,z,.2))
 assert.equal(navigate.floor(x,z),y)
 const p=new Vector3(x,-340,z),previous=new Vector3(x,y+1,z)
 navigate.constrain(p,previous)
 assert.ok(p.y>=y+.209&&p.y<y+.235)
 field.reserve(x+4,z,1,.65)
 assert.equal(navigate.subBed(x+4,z),field.height(x+4,z)+.65)
 p.set(x+4,-340,z)
 navigate.constrain(p,new Vector3(x+4,y+2,z))
 assert.ok(p.y>=navigate.subBed(x+4,z)+.209)
 const [west,north,east,south]=field.bounds
 for(const u of [west,east])for(const v of [north,south]){
  p.set(2*u-x,3,2*v-z)
  navigate.constrain(p,new Vector3(u,-1,v))
  assert.ok(field.contains(p.x,p.z,.20))
  assert.equal(p.y,-.30)
 }
})

test('Contact clearance follows the steep face through a normal change',()=>{
 const {field,navigate}=setup()
 const p=new Vector3(2128,-275,-1290)
 navigate.constrain(p,new Vector3(2128,-205,-1290))
 assert.ok((p.y-field.height(p.x,p.z))*field.normal(p.x,p.z).y>.15)
 for(let i=0;i<100;i++){
  const old=p.clone()
  p.add(new Vector3(.03,-.04,.12))
  navigate.constrain(p,old)
  assert.ok(p.y>navigate.floor(p.x,p.z)+.2)
 }
})
