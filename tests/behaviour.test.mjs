import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4} from '../vendor/three/three.module.js'
import {profiles} from '../src/species/index.js'
import {individual,pelagic} from '../src/fjord/pelagic.js'
import {territories} from '../src/fjord/ecology/territory.js'
import {groupHunt} from '../src/fjord/ecology/group-hunt.js'
import {schooling} from '../src/fjord/ecology/schooling.js'

const h=1/30,floor=()=>-5
function fish(id,size,x,z,schoolId=-1,seed=.5){
 const pos=new Vector3(x,-4,z)
 const a={id,size,schoolId,scale:1,pos,mat:new Matrix4().setPosition(pos)}
 individual(a,profiles[id],()=>seed)
 a.heading=0
 a.speed=a.profile.cruise
 a.vel.set(a.speed,0,0)
 return a
}

test('A resident wrasse challenges a smaller intruder and vacates its claim when absent',()=>{
 const owner=fish('ballan-wrasse',.4,0,0),visitor=fish('ballan-wrasse',.32,2,0)
 const turf=territories([owner,visitor],{bed:floor})
 visitor.pos.x=.6
 turf.update(0,h)
 assert.ok(!owner.territory)
 turf.update(9,h)
 assert.ok(owner.territory?.radius>visitor.pos.x)
 function steer(a,t){
  const n=new Vector3()
  turf.steer(a,t,n,{speed:1,beat:1,bend:1,fin:1})
  return n
 }
 assert.ok(steer(owner,9).x>0,'defender should approach the intruder')
 assert.ok(steer(visitor,9).x>0,'intruder should turn away from the defender')
 assert.equal(owner.activity,'Defending territory')
 assert.equal(visitor.activity,'Yielding ground')
 assert.ok(!visitor.dead&&!owner.dead)
 visitor.pos.x=3
 owner.pos.x=2
 turf.update(9+h,h)
 assert.ok(steer(owner,9+h).x<0,'defender should turn back to its territory')
 owner.absent=true
 turf.update(9+2*h,h)
 assert.ok(!owner.territory)
})

test('A returning wrasse waits until fully visible before defending a patch',()=>{
 const owner=fish('ballan-wrasse',.4,0,0),visitor=fish('ballan-wrasse',.32,2,0)
 const turf=territories([owner,visitor],{bed:floor})
 visitor.pos.x=.6
 owner.arrivedAt=10
 for(let i=0;i<60;i++){
  turf.update(10+i*h,h)
  assert.equal(owner.territory,null)
 }
 turf.update(12,h)
 assert.ok(owner.territory)
})

test('A turn into a vertical wall cannot rotate a fish through the face',()=>{
 const cod=fish('cod',.81,0,0)
 const advance=pelagic({floor},{bed:(x,z)=>z<-.01?-3:floor()},[cod])
 const before=cod.pos.clone(),heading=cod.heading
 advance(h,h,new Vector3(.1,-4,.11))
 assert.equal(cod.heading,heading)
 assert.equal(cod.pitch,0)
 assert.equal(cod.pos.z,before.z)
 assert.ok(cod.pos.y>before.y&&cod.pos.y-before.y<h*cod.profile.burst)
})

test('An off-axis obstruction under the conger tail triggers clearance',()=>{
 const conger=fish('conger',1.64,0,0)
 const advance=pelagic({floor},{bed:(x,z)=>z>.2&&x<-.6?-3:floor()},[conger])
 advance(h,h,null)
 assert.ok(conger.pos.y>-3)
})

test('An eel flees the diver, then swims back to the same refuge',()=>{
 const eel=fish('eel',.75,0,0)
 const ground={bed:floor,rocks:[{x:-.8,y:-5,z:0,r:.4,h:.45}]}
 const advance=pelagic({floor},ground,[eel])
 assert.ok(eel.refuge?.cover,'the eel should choose rock cover')
 const refuge=new Vector3().copy(eel.refuge)
 for(let i=1;i<=45;i++){
  const diver=eel.pos.clone()
  diver.x-=.1
  advance(i*h,h,diver)
 }
 assert.ok(eel.fear>.25&&!eel.sheltering)
 assert.ok(eel.pos.distanceTo(refuge)>eel.length)
 for(let i=46;i*h<=20;i++){
  advance(i*h,h,null)
  if(eel.activity==='Sheltering'&&eel.speed<.25*eel.profile.cruise){
   assert.ok(eel.pos.distanceTo(refuge)<eel.length)
   return
  }
 }
 assert.fail('The eel never returned to shelter')
})

function bait(){
 return Array.from({length:16},(_,i)=>fish('herring',.29,3+(i%4)*.4,Math.floor(i/4)*.5-.75,2,i/16))
}

test('Saithe take different approaches to the same shoal and break off when isolated',()=>{
 const hunters=[-1,0,1].map((z,i)=>fish('saithe',.8,0,z,1,.1+.02*i)),prey=bait()
 const pack=groupHunt([...hunters,...prey])
 const t=9
 pack.update(t,h)
 const plans=hunters.map(a=>pack.plan(a,t,0))
 for(const p of plans){
  assert.ok(p&&prey.includes(p.prey))
  assert.ok(p.drive>0&&p.drive<=1&&p.aim.toArray().every(Number.isFinite))
 }
 assert.equal(new Set(plans.map(p=>p.prey)).size,3)
 assert.ok(new Set(plans.map(p=>p.role)).size>1)
 assert.ok(plans.some(p=>p.aim.z<p.prey.pos.z-.5))
 assert.ok(plans.some(p=>p.aim.z>p.prey.pos.z+.5))
 const [remaining,piloted,fed]=hunters
 assert.equal(pack.plan(remaining,t,1),null)
 piloted.pilot={}
 fed.fedUntil=t+10
 assert.equal(pack.plan(piloted,t,0),null)
 assert.equal(pack.plan(fed,t,0),null)
 pack.update(t+h,h)
 assert.equal(pack.plan(remaining,t+h,0),null)
})

test('Herring turn away as the alarm spreads and steer back when separated',()=>{
 const prey=bait(),hunter=fish('saithe',.8,2,0,1)
 const schools=schooling(prey,[...prey,hunter])
 const neighbour=prey[4]
 schools.update(0,h)
 assert.equal(schools.steer(neighbour,new Vector3()),0)
 hunter.groupHunt={prey:prey[0],drive:.8,aim:prey[0].pos}
 schools.update(h,h)
 assert.equal(schools.steer(neighbour,new Vector3()),0,'alarm should take time to spread')
 for(let i=2;i<=24;i++)schools.update(i*h,h)
 const n=new Vector3()
 assert.ok(schools.steer(neighbour,n)>0)
 assert.ok(n.x>0,'the second herring should turn away from the approaching saithe')
 hunter.absent=true
 neighbour.pos.x+=4
 for(let i=25;i<=180;i++)schools.update(i*h,h)
 const rejoin=new Vector3()
 assert.equal(schools.steer(neighbour,rejoin),0)
 assert.ok(rejoin.x<0,'a separated herring should steer back to its school')
})
