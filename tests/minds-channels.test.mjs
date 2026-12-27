import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {profiles} from '../src/species/index.js'
import {createField} from '../src/coast/terrain/field.js'
import {channels} from '../src/coast/wildlife/channels.js'
import {path} from '../src/coast/wildlife/path.js'

const chart=createField(JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url))))
const ledge={height:chart.height,bounds:[-118,81,-104,95]}

function dive(terrain=ledge,rand=random(52811+14*7423)){
 const ctx={terrain,spots:[],blocks:[]},fish=[]
 const {valid,swim}=path(ctx)
 function add(id,x,y,z,scale){
  const a={id,scale,pos:new Vector3(x,y,z),mat:new Matrix4(),pose:[]}
  fish.push(a)
  return a
 }
 const camera={position:new Vector3()}
 const near=(x,z,r)=>(x-camera.position.x)**2+(z-camera.position.z)**2<r*r
 const update=channels({ctx,add,height:terrain.height,swim,valid,near,rand})
 camera.position.copy(fish[0].pos)
 const frame={camera,dt:1/30,clock:0,diving:false}
 function tick(n){
  for(let i=0;i<n;i++){
   if(!frame.paused)frame.clock+=frame.dt
   update(frame)
   for(const {pos:{x,y,z}} of fish)assert.ok(valid(x,y,z,0))
  }
 }
 return {frame,fish,eye:camera.position,tick}
}

test('A ledge resident waits out a disturbance and retraces its route when the spot clears',()=>{
 const {frame,fish:[wolf],eye,tick}=dive()
 tick(150)
 const start=wolf.pos.clone()
 eye.copy(start).y+=.18
 assert.equal(wolf.fear,0)
 frame.diving=true
 tick(30)
 assert.equal(wolf.activity,'Evading')
 tick(270)
 assert.equal(wolf.activity,'Keeping clear')
 assert.ok(wolf.pos.distanceTo(start)>1.2)
 const still=wolf.mat.clone(),note=wolf.memoryNote
 frame.diving=false
 frame.paused=true
 tick(120)
 assert.ok(wolf.mat.equals(still))
 assert.equal(wolf.memoryNote,note)
 frame.paused=false
 tick(90)
 assert.equal(wolf.activity,'Returning')
 tick(450)
 assert.ok(wolf.pos.distanceTo(start)<.5)
 assert.ok(!wolf.memoryNote)
})

test('A close pass briefly widens flight distance, and the submarine has a physical radius',()=>{
 const {frame,fish:[wolf],eye,tick}=dive()
 const edge=profiles.wolffish.alert*1.08
 frame.diving=true
 eye.copy(wolf.pos).y+=edge
 tick(1)
 assert.equal(wolf.fear,0)
 frame.diving=false
 frame.sub={pos:eye.clone(),radius:1}
 tick(12)
 assert.ok(wolf.fear>.35)
 frame.sub=null
 tick(120)
 assert.ok(wolf.fear<.01)
 frame.diving=true
 eye.copy(wolf.pos).y+=edge
 tick(3)
 assert.ok(wolf.fear>.05)
 frame.diving=false
 tick(45*30)
 frame.diving=true
 eye.copy(wolf.pos).y+=edge
 tick(1)
 assert.ok(wolf.fear<.001)
})

test('Haddock outside direct flight distance respond to close companions, with no alarm feedback',()=>{
 const {frame,fish:[first,second],eye,tick}=dive({height:()=>-90,bounds:[90,80,123,113]},()=>.85)
 assert.equal(second.id,'haddock')
 eye.copy(first.pos).x+=1.3
 assert.ok(eye.distanceTo(second.pos)>profiles.haddock.alert)
 tick(3)
 assert.equal(second.fear,0)
 frame.diving=true
 tick(6)
 assert.ok(second.fear>.1)
 frame.diving=false
 tick(90)
 assert.ok(second.fear<.01)
})
