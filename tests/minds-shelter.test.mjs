import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4} from '../vendor/three/three.module.js'
import {individual,pelagic} from '../src/fjord/pelagic.js'
import {shelter} from '../src/fjord/ecology/shelter.js'
import {profiles} from '../src/species/index.js'

const floor=()=>-5,h=1/30
function dive(memories){
 const pos=new Vector3(0,-4.6,0)
 const a={id:'eel',size:.75,scale:1,pos,mat:new Matrix4().setPosition(pos)}
 individual(a,profiles.eel,()=>.5)
 const rocks=[{x:-.8,y:-5,z:0,r:.4,h:.45},{x:1.9,y:-5,z:.6,r:.4,h:.42}]
 function bed(x,z){
  let y=floor()
  for(const p of rocks){
   const r2=((x-p.x)**2+(z-p.z)**2)/(p.r*1.18)**2
   if(r2<1)y=Math.max(y,p.y+p.h*1.08*Math.sqrt(1-r2))
  }
  return y
 }
 const ground={bed,rocks}
 const advance=pelagic({floor,memories},ground,[a])
 let time=0
 const from=new Vector3()
 function step(danger=null){
  from.copy(pos)
  time+=h
  advance(time,h,danger)
  assert.ok(pos.distanceTo(from)<1.5*h*a.profile.burst,'must swim to the refuge')
  assert.ok(pos.y>bed(pos.x,pos.z))
 }
 function settle(){
  const until=time+50
  while((!a.sheltering||a.refuge.phase!=='rest'||a.speed>.04)&&time<until)step()
  for(let i=0;i<60;i++)step()
  assert.equal(a.activity,'Sheltering')
  assert.ok(pos.distanceTo(a.refuge)<a.length)
 }
 function scare(){
  const diver=pos.clone()
  diver.x-=.28
  for(let i=0;i<30;i++)step(diver)
  assert.ok(a.fear>.2&&!a.sheltering)
 }
 return {a,ground,settle,scare,step}
}

test('A second intrusion sends the eel swimming to new cover and a successful stay survives a dive change',()=>{
 const {a,ground,settle,scare,step}=dive()
 const first=new Vector3().copy(a.refuge)
 settle()
 scare()
 settle()
 assert.equal(first.distanceTo(a.refuge),0)
 assert.ok(a.memory.hiding)
 scare()
 assert.ok(first.distanceTo(a.refuge)>a.length)
 assert.ok(!a.memory.hiding,'the new refuge is still untested')
 for(let i=0;i<90&&!a.sheltering;i++)step()
 assert.equal(a.activity,'Returning to shelter')
 assert.equal(a.refuge.aim.hold,0)
 settle()
 const saved=JSON.parse(JSON.stringify(ground.saveResidents()))
 const restored=dive(saved).a.refuge
 assert.ok(new Vector3().copy(a.refuge).distanceTo(restored)<.001)
 assert.equal(restored.nx,a.refuge.nx)
 assert.equal(restored.nz,a.refuge.nz)
 assert.equal(restored.aim.y,restored.y)
 // A nearby point in clear water is not necessarily a usable pocket.
 saved['eel/0'].hiding[1]+=.3
 assert.equal(first.distanceTo(dive(saved).a.refuge),0)
})

test('A continuous threat counts once and old scares do not accumulate',()=>{
 const {a,ground}=dive()
 const steer=shelter({floor},ground,[a])
 const r=a.refuge,first=new Vector3().copy(r)
 const flow={x:0,z:0},o={yaw:0,pitch:0,roll:0}
 a.pos.copy(r)
 r.phase='rest'
 a.fear=1
 for(let i=0;i<120;i++)assert.equal(steer(a,i*h,h,1,flow,first,o),null)
 assert.equal(first.distanceTo(r),0)
 assert.equal(a.sheltering,false)
 a.fear=0
 steer(a,8,h,1,flow,null,o)
 a.fear=1
 steer(a,10,0,1,flow,first,o)
 assert.equal(r.phase,'rest')
 steer(a,70,h,1,flow,first,o)
 assert.equal(first.distanceTo(r),0)
})

test('Open sediment never counts as rock protection, even after relocation',()=>{
 const {a}=dive()
 const steer=shelter({floor},{bed:floor},[a])
 const r=a.refuge,first=new Vector3().copy(r)
 const flow={x:0,z:0},o={yaw:0,pitch:0,roll:0}
 a.pos.copy(r)
 for(const t of [1,4]){
  a.fear=1
  steer(a,t,h,1,flow,first,o)
  a.fear=0
  steer(a,t+1,h,1,flow,null,o)
 }
 assert.ok(first.distanceTo(r)>a.length)
 assert.equal(r.cover,false)
 assert.equal(a.activity,'Returning home')
 a.dead=true
 steer(a,6,h,1,flow,null,o)
 assert.equal(first.distanceTo(r),0)
 assert.equal(a.sheltering,false)
})

test('A shoaling goby stays with its group except for a short alarm retreat',()=>{
 const {ground}=dive()
 const a={id:'two-spotted-goby',phase:0,seed:.5,profile:profiles['two-spotted-goby'],
  length:.08,home:new Vector3(0,-4.6,0),pos:new Vector3(),fear:0}
 const steer=shelter({floor},ground,[a])
 const r=a.refuge
 assert.ok(r.cover)
 a.pos.copy(r)
 const flow={x:0,z:0},o={yaw:0,pitch:0,roll:0}
 assert.equal(steer(a,60,60,1,flow,null,o),null)
 a.fear=.8
 steer(a,61,h,1,flow,r,o)
 a.fear=0
 assert.ok(steer(a,62,h,1,flow,null,o))
 assert.equal(a.activity,'Sheltering')
 assert.equal(steer(a,65,3,1,flow,null,o),null)
 assert.equal(a.sheltering,false)
})
