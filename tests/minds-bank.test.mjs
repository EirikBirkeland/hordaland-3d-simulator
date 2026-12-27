import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import { random } from '../src/sites.js'
import { crust } from '../src/coast/wildlife/crust.js'

// A flat ledge with one occupied den, or a single crab at a bait pot.
function scene(den=false,coast={}){
  const height=()=>-8
  const ctx={site:{memories:{coast}},terrain:{height,bounds:[0,0,1,1],isClear:()=>false},
    water:{material:()=>new T.MeshBasicMaterial()},subsea:new T.Group(),
    blocks:den?[]:[{pot:true,x:0,z:0}]}
  const env={ctx,height,rand:random(2),recall:{},sites:den?{reef:[{x:0,z:0}]}:{},
    near:()=>true,valid:x=>Math.abs(x)<5,
    add:(id,x,y,z)=>({id,size:id==='lobster'?.31:.18,
      pos:new T.Vector3(x,y,z),mat:new T.Matrix4(),pose:[0,0,0,0]})}
  const update=crust(env),[a,...others]=env.crustaceans
  assert.equal(a.id,den?'lobster':'edible-crab')
  for(const b of others)b.absent=true
  const eye=new T.Vector3(),frame={camera:{position:eye},dt:1/30,clock:0,diving:false}
  function step(count=1,distance=0){
    for(let i=0;i<count;i++){
      eye.copy(a.pos)
      eye.y+=distance
      frame.clock+=frame.dt
      update(frame)
    }
  }
  return {env,a,frame,step}
}

test('Coastal crabs learn to tolerate a quiet diver, then react to sudden movement',()=>{
  const familiar=scene(),fresh=scene()
  familiar.frame.diving=true
  const span=.66+4.8*familiar.a.length-.28
  for(const sim of [fresh,familiar]){
    sim.step(360,.28+.75*span)
    sim.frame.diving=true
    sim.step(1,.28+.64*span)
  }
  assert.equal(fresh.a.activity,'Raising its claws')
  assert.notEqual(familiar.a.activity,'Raising its claws')
  familiar.frame.diverSpeed=1
  familiar.step(1,.28+.64*span)
  assert.equal(familiar.a.activity,'Raising its claws')
})

for(const source of ['predator','submersible']){
  test('A lingering diver does not mask a new '+source,()=>{
    const {env,a,frame,step}=scene()
    frame.diving=true
    step(360,.24)
    assert.notEqual(a.activity,'Raising its claws')
    if(source==='predator')env.bottomPredators=[{pos:a.pos.clone().add(new T.Vector3(.55,0,0))}]
    else{
      frame.diving=false
      frame.sub={pos:a.pos.clone().add(new T.Vector3(0,1.75,0)),radius:1.2}
    }
    step(1,.24)
    assert.equal(a.activity,'Raising its claws')
  })
}

test('The coastal den responds to the hull and ignores the observer and paused frames',()=>{
  const {a,frame,step,env}=scene(true)
  const [memory]=Object.values(env.recall.lobsters)
  step()
  const pose=a.pose.slice()
  frame.paused=frame.diving=true
  step(4)
  frame.paused=false
  step(1,46)
  assert.deepEqual(a.pose,pose)
  assert.equal(a.activity,'Watching')
  assert.equal(memory.encounters,0)
  frame.diving=false
  frame.sub={pos:a.pos.clone().add(new T.Vector3(0,2.45,0)),radius:1.8}
  step(1,8)
  assert.equal(a.activity,'Backing into its den')
  step(90,8)
  assert.equal(memory.encounters,1)
})

test('A remembered close pass makes a later approach prompt an earlier retreat',()=>{
  const first=scene(true)
  first.frame.diving=true
  first.step(60,.3)
  const wary=scene(true,first.env.recall),naive=scene(true)
  for(const sim of [wary,naive]){
    sim.frame.diving=true
    sim.step(1,.28+.73*(.66+4.8*sim.a.length-.28))
  }
  assert.equal(naive.a.activity,'Watching')
  assert.equal(wary.a.activity,'Backing into its den')
})

test('A lobster returns to the place where it finished a meal on a previous dive',()=>{
  function feed(sim){
    for(let i=0;i<600&&sim.a.activity!=='Feeding';i++)sim.step()
    assert.equal(sim.a.activity,'Feeding')
    return sim.a.pos.clone()
  }
  const first=scene(true),spot=feed(first)
  const [record]=Object.values(first.env.recall.lobsters)
  assert.equal(record.reach,0)
  first.step(210)
  assert.ok(record.reach>1&&record.reach<2)
  const next=scene(true,first.env.recall)
  assert.ok(feed(next).distanceTo(spot)<.12*next.a.length)
  assert.ok(next.a.memoryNote)
  next.frame.diving=true
  next.step()
  assert.equal(next.a.activity,'Backing into its den')
  assert.equal(next.a.memoryNote,null)
})

test('Coastal den memory only restores known, bounded fields for existing dens',()=>{
  const {env}=scene(true)
  const [key]=Object.keys(env.recall.lobsters)
  const record={caution:.55,encounters:2,reach:1.63}
  const saved={lobsters:{[key]:{...record,extra:'ignored'},other:{}}}
  const restored=scene(true,saved).env.recall
  assert.deepEqual(restored,{lobsters:{[key]:record}})
  saved.lobsters[key]={caution:Infinity,encounters:1.2,reach:-5}
  assert.deepEqual(scene(true,saved).env.recall,env.recall)
})
