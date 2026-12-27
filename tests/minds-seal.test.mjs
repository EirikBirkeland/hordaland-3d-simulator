import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {path} from '../src/coast/wildlife/path.js'
import {seal} from '../src/coast/wildlife/seal.js'
import {feeding} from '../src/fjord/feeding.js'

function station(){
 const terrain={height:()=>-80,bounds:[-200,-200,200,200]}
 const ctx={terrain,coast:new T.Group(),blocks:[],spots:[]}
 // A lone fish in reach, with another member of its school well outside.
 const fish=[-100,-140].map(x=>({id:'herring',pos:new T.Vector3(x,-8,0),
  length:.25,seed:.3,vel:new T.Vector3(.01,0,0)}))
 const env={ctx,...path(ctx),height:terrain.height,near:()=>true,
  add:(id,x,y,z,scale)=>({id,pos:new T.Vector3(x,y,z),mat:new T.Matrix4(),pose:[],size:1.58,scale}),
  shoals:[{x:-100,y:-8,z:0,fish}],sites:{open:[]},strike:feeding(fish).strike}
 const frame={camera:{position:new T.Vector3(-100,0,0)},clock:0,dt:.05,near:'low'}
 const update=seal(env)
 function step(){
  if(!frame.paused)frame.clock+=frame.dt
  update(frame)
 }
 return {a:env.seals[0],bait:fish[0],step,frame}
}

test('A seal leaves its catch, revisits the original depth, then abandons an empty patch',()=>{
 const {a,bait,step,frame}=station(),site=bait.pos.clone()
 while(!bait.dead&&frame.clock<30)step()
 assert.ok(bait.dead)
 bait.pos.x-=40
 let farthest=0,closest=Infinity
 while(frame.clock<60){
  step()
  const distance=a.pos.distanceTo(site)
  if(a.memoryNote){
   assert.equal(a.activity,'Searching for prey')
   assert.ok(farthest>5)
   closest=Math.min(closest,distance)
  }else farthest=Math.max(farthest,distance)
 }
 assert.ok(closest<2)
 assert.ok(!a.memoryNote&&a.pos.distanceTo(site)>5)
})

test('A protected fish cannot teach the seal a successful feeding site',()=>{
 const {a,bait,step,frame}=station()
 frame.focus=bait
 while(frame.clock<60){
  step()
  assert.ok(!bait.dead&&!a.memoryNote)
 }
})

test('The seal senses a submersible hull and ignores Observer motion even while startled',()=>{
 const left=station(),right=station()
 for(const {frame,a,step} of [left,right]){
  frame.sub={pos:new T.Vector3(-95,0,0),radius:3}
  for(let i=0;i<10;i++)step()
  assert.ok(a.fear>.5)
  frame.sub=null
  frame.paused=true
  const frozen=a.mat.clone()
  step()
  assert.ok(a.mat.equals(frozen))
  frame.paused=false
 }
 left.frame.camera.position.x-=2
 right.frame.camera.position.x+=2
 for(let i=0;i<40;i++){left.step();right.step()}
 assert.ok(left.a.pos.equals(right.a.pos))
})
