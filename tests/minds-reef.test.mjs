import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {reef} from '../src/coast/wildlife/reef.js'
import {path} from '../src/coast/wildlife/path.js'

function resident(){
 const fish=[]
 const terrain={height:()=>-5,bounds:[-500,-500,500,500]}
 const env={rand:random(52),height:terrain.height,near:()=>!env.far,...path({terrain,blocks:[]}),
  add(id,x,y,z,scale){
   const a={id,scale,coast:true,pos:new T.Vector3(x,y,z),pose:[],mat:new T.Matrix4()}
   fish.push(a)
   return a
  }}
 const bed={x:122,y:-5,z:0,orient:0,residents:['ballan-wrasse']}
 const step=reef(env,[[[bed],1]])
 const [a]=fish,position=new T.Vector3()
 const frame={camera:{position},dt:.05,clock:0,diving:false}
 function run(n,gap){
  for(let i=0;i<n;i++){
   if(gap!=null){
    position.copy(a.pos)
    position.x+=gap*a.profile.alert
   }
   frame.clock+=frame.dt
   step(frame)
  }
 }
 return {env,a,frame,run}
}

test('A patient diver can get closer to a wrasse, but a rush reverses that response',()=>{
 const {frame,a,run,env}=resident()
 run(160,.1)
 assert.equal(a.fear,0)
 assert.equal(a.memory.caution,0)
 frame.diving=true
 run(160,1.4)
 run(10,.82)
 assert.ok(a.memory.caution<-.7&&a.fear<.02)
 assert.match(a.memoryNote,/quiet diver/)
 const other=resident()
 other.frame.diving=true
 other.run(10,.82)
 assert.ok(other.a.fear>.2)
 frame.diverSpeed=1.6
 run(14,.75)
 assert.ok(a.memory.caution>.7&&a.fear>.35)
 frame.diverSpeed=0
 run(20,1.04)
 assert.ok(a.fear>.19)
 assert.match(a.memoryNote,/scare/)
 const frozen=a.pos.clone(),memory=a.memory.caution
 frame.paused=true
 run(2,1.5)
 frame.paused=false
 env.far=true
 frame.clock+=95
 run(1,.2)
 assert.ok(a.pos.equals(frozen))
 assert.equal(a.memory.caution,memory)
 env.far=false
 frame.diving=false
 run(1,.2)
 assert.equal(a.memory.caution,0)
 assert.equal(a.memoryNote,null)
})

test('Kelp cover is reserved once per alarm, reached and then relinquished',()=>{
 const {env,frame,a,run}=resident()
 const home={...a.home}
 const target={...home,x:home.x-.65}
 let calls=0
 env.kelpRefuge=(actor,danger,clear,fish)=>{
  calls++
  assert.equal(fish[0],actor)
  assert.equal(danger,frame.camera.position)
  assert.ok(clear(target.x,target.y,target.z,a.length,Math.PI,0))
  return target
 }
 frame.diving=true
 run(6,.37)
 assert.equal(a.activity,'Evading')
 frame.diving=false
 run(88)
 assert.equal(calls,1)
 assert.equal(a.activity,'Sheltering in kelp')
 assert.ok(a.pos.distanceTo(target)<.17)
 assert.deepEqual(a.home,home)
 run(80)
 assert.equal(a.refuge,null)
 assert.ok(!a.sheltering)
})

test('A predator cutting off cover cancels the route and hulls are sensed without diver learning',()=>{
 const {env,a,frame,run}=resident()
 const refuge={...a.home,x:a.home.x-.7}
 const predator={pos:a.pos.clone()}
 predator.pos.x+=.55
 env.kelpRefuge=()=>refuge
 env.seals=[predator]
 run(5)
 assert.equal(a.refuge,refuge)
 predator.pos.copy(a.pos).lerp(refuge,.35)
 run(2)
 assert.equal(a.refuge,null)
 assert.equal(a.activity,'Evading')
 predator.absent=true
 run(68)
 assert.equal(a.activity,'Sheltering')
 assert.equal(a.memory.caution,0)
 frame.sub={pos:a.pos.clone(),radius:1}
 frame.sub.pos.x+=1.65
 run(6)
 assert.ok(a.fear>.35)
 assert.equal(a.memory.caution,0)
})

test('When a diver blocks the home ledge a wrasse waits instead of repeatedly charging back',()=>{
 const {frame,a,run}=resident()
 frame.camera.position.copy(a.home)
 frame.camera.position.x+=.35
 frame.diving=true
 run(260)
 assert.equal(a.activity,'Watching from a distance')
 assert.ok(a.speed<.01)
 const distance=a.pos.distanceTo(a.home)
 assert.ok(distance>a.profile.alert*.8)
 frame.diving=false
 run(56)
 assert.ok(a.pos.distanceTo(a.home)<distance-.3)
})
