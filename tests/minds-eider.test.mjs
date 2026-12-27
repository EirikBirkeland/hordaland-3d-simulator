import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {raft} from '../src/coast/wildlife/raft.js'

function cove(){
 const ctx={spots:[],water:{material:()=>new T.MeshBasicMaterial()},coast:new T.Group(),subsea:new T.Group()}
 const camera={position:new T.Vector3(75,-4.5,-43)}
 const frame={camera,clock:0,dt:.05,near:'low',air:false,diving:false,paused:false}
 // Offset both clusters from the centre of the cove so probing the
 // nominal waypoint cannot count as a successful dive.
 const items=[[75.7,-42.2],[75.35,-42.5]].map(([x,z])=>({id:'mussel',pos:new T.Vector3(x,-4.5,z)}))
 const step=raft({ctx,items,rand:random(52811+8*7423),height:()=>-4.5,
  valid:(x,y,z)=>Math.hypot(x-75,z+43)<6,near:()=>true})
 const [body,head]=ctx.subsea.children
 const matrix=new T.Matrix4(),bill=new T.Vector3()
 function advance(){
  if(!frame.paused)frame.clock+=frame.dt
  step(frame)
  // The first drake dives first. Follow the end of his bill in world
  // coordinates, including the independently posed neck and body.
  head.getMatrixAt(0,matrix)
  bill.set(.182,.036,0).applyMatrix4(matrix)
  body.getMatrixAt(0,matrix)
  return -matrix.elements[13]
 }
 return {frame,items,advance,bill}
}

test('An eider moves between mussel clusters in one dive beside an invisible Observer',()=>{
 const {frame,advance,items,bill}=cove()
 const visited=new Set()
 let returned=false
 for(let i=0;i<450;i++){
  const depth=advance()
  for(const a of items)if(a.lastProbe===frame.clock){
   assert.ok(a.pos.distanceTo(bill)<.121)
   assert.ok(!visited.has(a))
   visited.add(a)
  }
  if(visited.size&&depth<.2){returned=true;break}
 }
 assert.equal(visited.size,2)
 assert.ok(returned)
})

test('An eider can change targets mid-descent without marking the abandoned cluster',()=>{
 const {frame,items,advance}=cove()
 while(frame.clock<10&&advance()<2){}
 assert.ok(frame.clock<10)
 assert.ok(items.every(a=>a.lastProbe===undefined))
 items[0].absent=true
 while(frame.clock<18)advance()
 assert.equal(items[0].lastProbe,undefined)
 assert.ok(items[1].lastProbe>0)
})

test('A diver or a sub interrupts an eider feeding bout only while time advances',()=>{
 for(const diving of [true,false]){
  const {frame,items,advance,bill}=cove()
  for(let i=0;i<240&&bill.distanceTo(items[0].pos)>.12;i++)advance()
  assert.ok(bill.distanceTo(items[0].pos)<=.12)
  const frozen=bill.clone()
  frame.paused=true
  frame.diving=diving
  if(!diving){
   frame.sub={pos:frame.camera.position.clone(),radius:1}
   frame.camera.position.set(67,-3,-43)
  }
  for(let i=0;i<40;i++)advance()
  assert.ok(bill.equals(frozen))
  frame.paused=false
  for(let i=0;i<40;i++)advance()
  assert.ok(advance()<3)
 }
})
