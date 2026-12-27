import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {school} from '../src/coast/wildlife/school.js'
import {path} from '../src/coast/wildlife/path.js'
import {random} from '../src/sites.js'

function reef(seed=2){
 const height=()=>-20
 const ctx={terrain:{bounds:[90,-10,120,10],height},blocks:[],spots:[]}
 const env={ctx,height,...path(ctx),rand:random(seed),near:()=>true,
  sites:{reef:[{x:100,z:0,y:-20}]},
  add(id,x,y,z,scale){
   const size=id==='herring'?.315:id==='saithe'?.79:.66
   return {id,size,scale,pos:new Vector3(x,y,z),mat:new Matrix4(),pose:[]}
  }
 }
 const frame={clock:0,dt:.05,camera:{position:new Vector3(100,-5,0)},diving:false}
 const update=school(env),fish=env.shoals[0].fish,hunter=fish.find(a=>a.hunter)
 return {frame,update,fish,hunter}
}

test('A lone hunter anticipates the same shoal’s turn and forgets it over time',()=>{
 for(const side of [-1,1]){
  const {frame,update,fish,hunter}=reef()
  const prey=fish[0],L=hunter.length
  for(const a of fish)a.pos.set(114,-5,0)
  // Repeat a level approach with only the direction of the dodge changed.
  function approach(clock,x,z){
   frame.clock=clock
   for(const a of [hunter,prey]){
    a.heading=a.pitch=a.speed=a.fear=0
    a.pos.set(100,-5,0)
    a.vel.set(0,0,0)
   }
   prey.pos.x+=x*L
   prey.pos.z+=z*L
   hunter.hunt=1
   hunter.state.phase=Math.PI/2-.31*clock
   update(frame)
  }
  approach(.1,1.6,0)
  approach(.2,.35,.46*side)
  assert.ok(!prey.dead)
  approach(.3,2.2,0)
  assert.ok(hunter.memoryNote&&-side*hunter.heading>.04)
  const pos=hunter.pos.clone(),note=hunter.memoryNote
  update({...frame,paused:true,clock:80})
  assert.ok(hunter.pos.equals(pos)&&hunter.memoryNote===note)
  approach(80,2.2,0)
  assert.ok(!hunter.memoryNote&&Math.abs(hunter.heading)<.03)
 }
})

test('Culling breaks off an active team chase',()=>{
 const {frame,update,fish}=reef(1)
 const hunters=fish.filter(a=>a.hunter)
 update(frame)
 assert.ok(hunters.length===2&&hunters.every(a=>a.groupHunt))
 frame.camera.position.y=120
 frame.clock+=frame.dt
 update(frame)
 assert.ok(hunters.every(a=>!a.groupHunt))
})
