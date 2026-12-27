import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {profiles} from '../src/species/index.js'
import {individual} from '../src/fjord/pelagic.js'
import {feeding} from '../src/fjord/feeding.js'
import {floorfish} from '../src/fjord/floorfish.js'

const floor=()=>-5,rand=()=>.5
function shrimp(x,z=0,y=.125,id='northern-shrimp'){
 return {id,length:.06,schoolId:1,pos:new Vector3(x,-5+y,z),awake:true,visibility:1,vel:new Vector3()}
}
function pool(t,prey=[],id='anglerfish',size=1){
 const a={id,size,scale:1,mat:new Matrix4(),pos:new Vector3(0,-5,0)}
 individual(a,profiles[id],rand)
 const meals=feeding(prey)
 const sim=floorfish({floor},{bed:floor},[a],null,rand,prey,meals.strike)
 t.after(()=>sim.dispose())
 let frame=0
 function swim(frames,diver=null,radius=0){
  for(let i=0;i<frames;i++)sim.update(++frame/30,1/30,diver,radius)
 }
 return {a,swim,sim}
}

test('Food near the tail, a hidden shrimp and oversized prey cannot mask an open strike',t=>{
 const target=shrimp(.55)
 const decoys=[shrimp(-.30),{...shrimp(.45),buried:true},{...shrimp(.46),length:.9}]
 const {a,swim}=pool(t,[...decoys,target])
 swim(30)
 assert.ok(target.dead&&a.fedUntil>1)
 assert.ok(decoys.every(n=>!n.dead))
})

test('A resting angler turns into a side approach, then holds fire when the prey hides',t=>{
 const target=shrimp(0,-.54)
 const {a,swim,sim}=pool(t,[target,shrimp(8)])
 swim(30)
 assert.ok(a.heading>.35&&a.heading<.7&&a.pos.x===0&&a.pos.z===0)
 const pose=a.mat.clone()
 sim.update(30,0,a.pos)
 assert.deepEqual(a.mat,pose)
 target.buried=true
 swim(90)
 assert.equal(a.activity,'Luring')
 assert.ok(!target.dead)
 target.buried=false
 swim(90)
 assert.ok(target.dead&&a.heading>1)
})

test('An angler leads a crossing shrimp but misses if the shrimp veers away',t=>{
 const target=shrimp(.53,.48)
 target.vel.z=-2
 const {a,swim}=pool(t,[target,shrimp(9)])
 for(let i=0;i<3;i++){
  target.pos.addScaledVector(target.vel,1/30)
  swim(1)
 }
 target.vel.z=2
 target.pos.addScaledVector(target.vel,1/30)
 swim(1)
 assert.ok(a.activity==='Striking'&&Math.abs(a.heading)<.01)
 swim(30)
 assert.ok(!target.dead&&!a.meal)
})

test('Small flatfish and skates make low feeding passes, then settle',t=>{
 for(const [id,size] of [['plaice',.41],['thornback-ray',.76]]){
  const target=shrimp(.8*size,0,.02,'brown-shrimp')
  const {a,swim}=pool(t,[target,shrimp(9,0,.02,'brown-shrimp')],id,size)
  swim(6)
  assert.equal(a.activity,'Foraging')
  for(let i=0;i<86;i++){
   swim(1)
   assert.ok(a.state.alt>=0&&a.state.alt<.12*size,id)
  }
  assert.ok(target.dead&&a.pos.x>.25*size,id)
  assert.equal(a.activity,id==='plaice'?'Concealed':'Resting')
 }
})

test('After flight and digestion an angler returns to the last catch once the area is clear',t=>{
 const target=shrimp(.55)
 const {a,swim}=pool(t,[target,shrimp(9)])
 swim(30)
 assert.ok(target.dead)
 const patch=target.pos.clone()
 target.pos.set(30,-5,5)
 swim(1,new Vector3(-.2,-5,0))
 swim(450,patch)
 const away=a.pos.distanceTo(patch)
 assert.ok(away>2&&!a.memoryNote)
 swim(85)
 assert.ok(a.memoryNote&&a.activity==='Returning')
 swim(510)
 assert.ok(a.pos.distanceTo(patch)<.7&&!a.memoryNote)
})

test('Hull clearance triggers escape and a recent scare briefly extends the flight distance',t=>{
 const {a,swim}=pool(t)
 const near=()=>a.pos.clone().add(new Vector3(-1.3,0,0))
 swim(2,null,.65)
 swim(2,near())
 assert.equal(a.activity,'Luring')
 swim(1,near(),.65)
 assert.equal(a.activity,'Escaping')
 swim(180)
 assert.equal(a.activity,'Luring')
 swim(1,near())
 assert.ok(a.activity==='Escaping'&&a.memoryNote)
 swim(1300)
 swim(1,near())
 assert.ok(a.activity==='Luring'&&!a.memoryNote)
})
