import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../vendor/three/three.module.js'
import {carry,onRamp} from '../src/coast/boats/ride.js'
import {ferryRun,ferryPeriod} from '../src/coast/boats/crossing.js'
import {nav} from '../src/coast/nav/index.js'

const yaw=Math.atan2(-.28,.96)
function point(x,z,y=3.2){
 return new Vector3(329.756+.96*x-.28*z,y,176.608+.28*x+.96*z)
}
function trip(x,z,y){
 const ferry={...point(0,0),yaw,gate:0}
 const camera={position:point(x,z,y)}
 return {ferry,frame:{camera,diving:true},p:camera.position}
}

test('A walking passenger retains the same deck offset over a return crossing',()=>{
 const {ferry,frame,p}=trip(-2.85,11.7)
 const deck={...ferry,y:1.55,w:10.94,d:35,dynamic:true,thickness:2.55}
 const world=nav({ferry,ground:{},terrain:{bounds:[-180,-640,600,300],height:()=>-40},
  decks:[deck],blocks:[]})
 const previous=new Vector3(),schedule=ferryRun({})
 let walked=0
 for(let i=1;i<=ferryPeriod*60;i++){
  const {distance:run,gate}=schedule(i/60)
  ferry.gate=gate
  const centre=point(0,run)
  const dx=centre.x-ferry.x,dz=centre.z-ferry.z
  deck.x=ferry.x=centre.x
  deck.z=ferry.z=centre.z
  if(dx||dz)assert.equal(carry(frame,ferry,dx,dz),true)
  previous.copy(p)
  if(i>3000&&i<=3100){
   p.x+=.96*.03
   p.z+=.28*.03
   walked+=.03
  }
  world.constrain(p,previous,1/60,frame)
  assert.ok(p.distanceTo(point(-2.85+walked,11.7+run))<1e-9)
 }
})

test('A chart jump to a moving deck takes effect immediately and leaving detaches',()=>{
 const {ferry,frame,p}=trip(0,50)
 const translate=()=>{
  ferry.x-=14
  ferry.z+=48
  return carry(frame,ferry,-14,48)
 }
 assert.equal(translate(),false)
 p.copy(point(-2.85,61.7))
 assert.equal(translate(),true)
 assert.ok(p.distanceTo(point(-2.85,111.7))<1e-10)
 p.copy(point(0,-30))
 assert.equal(translate(),false)
 assert.deepEqual(p,point(0,-30))
})

test('Carry requires a deck contact, including a lowered apron, with no flight or pilot',()=>{
 function rides(x,z,y,options={},gate=0){
  const {ferry,frame,p}=trip(x,z,y)
  const old=p.clone()
  ferry.gate=gate
  ferry.x+=.1
  const moved=carry({...frame,...options},ferry,.1,0)
  if(moved)old.x+=.1
  assert.deepEqual(p,old)
  return moved
 }
 assert.ok(rides(5.46,10,3.2,{diving:false}))
 assert.ok(rides(-3.3,-23,3.2))
 assert.ok(rides(-2,0,3.2,{ascend:true}))
 assert.ok(!rides(-3.3,-23,3.2,{},.2))
 for(const [x,z] of [[5.48,10],[-3.56,-19],[0,-24.81],[0,17.51]])
  assert.ok(!rides(x,z,3.2))
 for(const y of [-8,.4,3.19,3.201,30])assert.ok(!rides(0,0,y))
 for(const state of [{sub:{}},{player:{}},{paused:true},{diving:false,ascend:true}])
  assert.ok(!rides(0,0,3.2,state))
})

test('Only a visible walker in the boarding area holds the gate',()=>{
 function hold(x,z,y,state){
  const {frame,ferry}=trip(x,z,y)
  return onRamp({...frame,...state},ferry)
 }
 assert.ok(hold(0,-25.6,3.222))
 assert.ok(hold(4.8,-25.6,3.297))
 assert.ok(hold(-4.8,-14.8,3.2))
 for(const [x,z,y] of [[0,-25.7,3.2],[0,-14.7,3.2],[5,-18,3.2],[0,-22,3.24],[0,-22,-1]])
  assert.ok(!hold(x,z,y))
 for(const state of [{diving:false},{sub:{}},{player:{}}])
  assert.ok(!hold(0,-18,3.2,state))
})
