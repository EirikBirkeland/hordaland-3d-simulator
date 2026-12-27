import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {createField} from '../src/coast/terrain/field.js'
import {path} from '../src/coast/wildlife/path.js'
import {banks} from '../src/coast/wildlife/banks.js'

const terrain=createField(JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url))))

function scene(crustaceans=[],bottomPredators=[]){
 const ctx={terrain,blocks:[],spots:[]},items=[]
 function add(id,x,y,z){
  const a={id,pos:new T.Vector3(x,y,z),mat:new T.Matrix4(),pose:[0,0,0,0]}
  items.push(a)
  return a
 }
 const step=banks({ctx,height:terrain.height,valid:path(ctx).valid,rand:random(52811+11*7423),
  add,crustaceans,bottomPredators})
 const eye=new T.Vector3(),frame={camera:{position:eye},dt:1/30,clock:0,diving:false}
 function tick(n){
  for(let i=0;i<n;i++){
   if(!frame.paused)frame.clock+=frame.dt
   step(frame)
  }
 }
 return {tick,eye,frame,find:id=>items.find(a=>a.id===id)}
}

test('Scallop bank responds to an approach and reopens beside a still diver',()=>{
 const cod={pos:new T.Vector3(),length:.64}
 const {find,eye,frame,tick}=scene([],[cod])
 const shell=find('scallop'),anchor=shell.mat.clone()
 // Match the existing benthic shader's lift factor for the upper valve.
 const gape=()=>Math.max(shell.pose[1],shell.pose[3])*(.5-.5*Math.sin(shell.pose[0]))
 eye.copy(shell.pos)
 eye.y+=.26
 const initial=gape()
 tick(1)
 assert.ok(Math.abs(gape()-initial)<.005)
 tick(11)
 const open=gape()
 assert.ok(open>.1)
 frame.diving=true
 frame.paused=true
 const frozen=shell.pose.slice()
 tick(15)
 frame.paused=false
 frame.dt=0
 tick(2)
 assert.deepEqual(shell.pose,frozen)
 frame.dt=1/30
 tick(12)
 assert.ok(gape()<open*.1)
 tick(390)
 assert.ok(gape()>open*.7)
 cod.pos.copy(shell.pos)
 cod.pos.y+=.55
 tick(12)
 assert.ok(gape()<open*.1)
 assert.ok(shell.mat.equals(anchor))
})

test('The hull can disturb a mussel independently of the camera, and old responses expire offscreen',()=>{
 const {find,eye,frame,tick}=scene()
 const mussel=find('horse-mussel')
 eye.copy(mussel.pos)
 eye.y+=.2
 frame.sub={pos:mussel.pos.clone(),radius:.8}
 frame.sub.pos.y+=5
 tick(15)
 assert.ok(mussel.pose[3]<=.24)
 eye.y+=5
 frame.sub.pos.y=mussel.pos.y+.95
 tick(15)
 assert.ok(mussel.pose[3]>.7)
 const hidden=mussel.pose.slice()
 eye.y+=30
 frame.sub=null
 tick(600)
 assert.deepEqual(mussel.pose,hidden)
 eye.y-=30
 tick(1)
 assert.ok(mussel.pose[3]<.25)
})

test('A nearby crab can elicit arm movement and contraction even in Observer mode',()=>{
 const crab={pos:new T.Vector3(),length:.18}
 const {find,eye,tick}=scene([crab])
 for(const id of ['brittle-star','sea-cucumber']){
  const a=find(id)
  eye.copy(a.pos)
  crab.pos.copy(a.pos)
  crab.pos.x+=.12
  crab.absent=true
  tick(15)
  assert.equal(a.pose[3],0)
  crab.absent=false
  tick(15)
  assert.ok(a.pose[3]>.1)
  const peak=a.pose[3]
  crab.pos.y+=1
  tick(180)
  assert.ok(a.pose[3]<peak*.1)
 }
})
