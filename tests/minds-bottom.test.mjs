import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {bottom} from '../src/coast/wildlife/bottom.js'
import {path} from '../src/coast/wildlife/path.js'

// A single reef patch on a level shelf. A fixed draw gives the resting
// fish a heading along +X and three whiting beside the angler.
function patch(depth=20,blocks=[]){
 const terrain={bounds:[80,80,120,120],height:()=>-depth,isClear:()=>false}
 const ctx={terrain,blocks},fish=[],sizes={anglerfish:.93,whiting:.37,flounder:.34,cod:.8}
 const frame={camera:{position:new Vector3(100,-depth,100)},clock:0,dt:1/30}
 const {swim,valid}=path(ctx)
 const step=bottom({ctx,sites:{reef:[{x:100,z:100}]},height:terrain.height,swim,valid,
  rand:()=>0,near:()=>true,add(id,x,y,z,scale){
   const a={id,scale,size:sizes[id],pos:new Vector3(x,y,z),mat:new Matrix4(),pose:[]}
   fish.push(a)
   return a
  }})
 function tick(n=1){
  for(let i=0;i<n;i++){
   if(!frame.paused)frame.clock+=frame.dt
   step(frame)
  }
 }
 return {fish,frame,tick,valid}
}

test('A close witness scatters, a distant fish does not, and the target remembers longest',()=>{
 const {fish:[angler,target,witness,other],tick,frame}=patch()
 target.pos.set(100.4,-19.8,100)
 witness.pos.set(100.4,-19.6,100.7)
 other.pos.set(102,-19.6,100)
 tick()
 assert.equal(angler.activity,'Striking')
 assert.equal(target.activity,'Escaping')
 assert.equal(witness.activity,'Escaping')
 assert.equal(other.activity,'Following')
 other.absent=true
 tick(60)
 assert.ok(target.pos.distanceTo(angler.pos)>1.6)
 target.pos.set(99.15,-19.3,100)
 tick()
 assert.equal(target.activity,'Circling wide')
 assert.ok(target.memoryNote)
 const frozen=target.mat.clone()
 frame.paused=true
 tick(750)
 assert.ok(target.mat.equals(frozen))
 frame.paused=false
 tick(360)
 // Same lure, same place. Only the witness is ready to investigate.
 target.pos.set(101.8,-19.3,100)
 witness.pos.set(101.8,-19.3,101)
 frame.clock=20
 tick()
 assert.notEqual(target.activity,'Investigating')
 assert.equal(witness.activity,'Investigating')
 witness.absent=true
 tick(300)
 target.pos.set(101.8,-19.3,100)
 frame.clock=40
 tick()
 assert.equal(target.activity,'Investigating')
 assert.ok(!target.memoryNote)
})

test('The jaw stays shut for occluded, absent and dead prey',()=>{
 const wall={x:100.2,z:100,w:.08,d:1,bottom:-20,top:-19,dynamic:true}
 const {fish:[angler,target,left,right],tick}=patch()
 left.dead=true
 right.absent=true
 for(const prey of [target,left,right])prey.pos.set(100.4,-19.8,100)
 target.alive=false
 tick()
 assert.equal(angler.activity,'Luring')
 wall.x=105
 const blocked=patch(20,[wall])
 wall.x=100.2
 const [hunter,prey]=blocked.fish
 prey.pos.set(100.4,-19.8,100)
 blocked.tick()
 assert.equal(hunter.activity,'Luring')
 wall.x=105
 blocked.tick()
 assert.equal(hunter.activity,'Striking')
})

test('A sub flushes a flatfish around a pile while a nearby observer is invisible',()=>{
 const pile={x:101.1,z:100,w:.3,d:1,bottom:-6,top:-.1}
 const {fish:[flat,cod],frame,tick,valid}=patch(5,[pile])
 assert.equal(flat.id,'flounder')
 cod.absent=true
 const start=flat.pos.clone()
 frame.camera.position.x-=.2
 tick(30)
 assert.ok(flat.buried)
 frame.sub={pos:new Vector3(98.7,-4.9,100),radius:.6}
 for(let i=0;i<55;i++){
  tick()
  assert.ok(valid(flat.pos.x,flat.pos.y,flat.pos.z,0))
 }
 assert.equal(flat.activity,'Escaping')
 assert.ok(flat.pos.x>start.x)
 assert.ok(Math.abs(flat.pos.z-start.z)>1.1)
 frame.sub=null
 tick(60)
 assert.ok(flat.buried)
})
