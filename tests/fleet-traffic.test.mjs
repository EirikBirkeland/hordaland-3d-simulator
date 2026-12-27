import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {steer,world,yard} from '../src/coast/boats/yard.js'
import {nav} from '../src/coast/nav/index.js'
import {slide} from '../src/coast/nav/obstacles.js'
import {clearTraffic} from '../src/coast/nav/traffic.js'

function scene({yaw=0,speed=2.6,height=()=>-12,blocks=[],launch=false}={}){
 const terrain={bounds:[-180,-640,600,300],height}
 const ctx={blocks,terrain,ground:{},decks:[],water:{material:()=>null}}
 const ship={x:120,z:10,yaw,speed,main:new T.Group(),contacts:[],length:launch?6.7:35,beam:launch?2.4:11}
 const {deck,obstacle}=yard(ctx)
 if(launch){
  obstacle(ship,0,.49,2.32,5.61,-.44,.86)
  obstacle(ship,0,-2.81,1.18,1.02,-.22,.98)
 }else deck(ship,0,0,10.94,35,-1.06,1.55)
 ctx.nav=nav(ctx)
 const camera=new T.PerspectiveCamera(),frame={camera,dt:.08,diving:true}
 function local(x,y,z){
  const [u,v]=world(120,10,yaw,x,z)
  return camera.position.set(u,y,v)
 }
 return {ctx,ship,frame,local}
}

test('A stationary swimmer clears both ends of the moving ferry without a long tow',()=>{
 for(const speed of [-2.6,2.6]){
  const yaw=Math.atan2(-.28,.96)
  const {ship,ctx,frame,local}=scene({yaw,speed})
  const p=local(speed<0?.3:-.3,speed<0?.4:-.5,-Math.sign(speed)*18),start=p.clone()
  const r=p.y===.4?.23:.21
  for(let i=1;i<=120;i++){
   const [x,z]=world(120,10,yaw,0,-speed*i*.16)
   steer(ship,{x,z,yaw,speed})
   const prev=p.clone()
   clearTraffic(frame,[ship],ctx,.16)
   assert.ok(p.distanceTo(prev)<.6,'abrupt displacement')
   assert.ok(!slide(p.clone(),p,ctx.blocks,r,.21,.15),'overlapped submerged hull')
   ctx.nav.constrain(p,p.clone(),frame.dt,{diving:true})
   assert.equal(p.y,start.y)
  }
  const across=(p.x-120)*Math.cos(yaw)-(p.z-10)*Math.sin(yaw)
  assert.ok(-Math.sign(speed)*across>=5.47+r-1e-5)
  assert.ok(p.distanceTo(start)<10)
 }
})

test('At twice normal speed a launch passing head on keeps the swimmer ahead of its narrow stem',()=>{
 const {ship,ctx,frame,local}=scene({speed:4.9,launch:true})
 const p=local(0,.4,-3.55)
 for(let i=1;i<=20;i++){
  steer(ship,{x:120,z:10-ship.speed*i*.16,yaw:0,speed:ship.speed})
  clearTraffic(frame,[ship],ctx,.16)
  assert.ok(!slide(p.clone(),p,ctx.blocks,.23,.21,.15))
  if(i===1)assert.ok(p.z<=ship.z-3.55+1e-6)
 }
 assert.ok(Math.abs(p.x-120)>=1.39-1e-6)
})

test('A swimmer pinned against a bank or a pile can slip under the keel',()=>{
 const pile={x:120,z:-7.85,w:4,d:.06,top:2,bottom:-8}
 for(const options of [{height:(x,z)=>z< -7.55?2:-12},{blocks:[pile]}]){
  const {ship,ctx,frame,local}=scene(options)
  const p=local(0,-.3,-17.4)
  clearTraffic(frame,[ship],ctx)
  assert.ok(p.z> -7.55)
  assert.ok(p.y+.15<=-1.06)
  assert.ok(p.y>ctx.nav.floor(p.x,p.z))
 }
})

test('No displacement below the keel, aboard, during pause or while inhabiting an animal',()=>{
 const {ship,ctx,frame,local}=scene()
 for(const [y,mode] of [[-1.21,{}],[3.2,{}],[.4,{paused:true}],[.4,{player:{}}]]){
  const p=local(0,y,-17.4),prev=p.clone()
  clearTraffic({...frame,...mode},[ship],ctx)
  assert.ok(p.equals(prev))
 }
})

test('A shallow submersible ducks under the hull without moving its chase camera directly',()=>{
 const {ship,frame,ctx,local}=scene()
 const camera=local(0,-.15,-17.4),prev=camera.clone()
 const sub={pos:camera.clone(),radius:.85,width:1.7,length:3,velocity:new T.Vector3(0,.2,0)}
 sub.pos.y=-1
 clearTraffic({...frame,sub},[ship],ctx)
 assert.ok(sub.pos.y+sub.radius< -1.06)
 assert.ok(sub.pos.y-sub.radius>ctx.nav.subBed(sub.pos.x,sub.pos.z))
 assert.equal(sub.velocity.y,0)
 assert.ok(camera.equals(prev))
})

test('A submersible moves aside where there is too little water under the ferry',()=>{
 const {ship,frame,ctx,local}=scene({height:()=>-2.3})
 const sub={pos:local(0,-1,-18.8).clone(),radius:.85,width:1.7,length:3}
 clearTraffic({...frame,sub},[ship],ctx)
 assert.equal(sub.pos.y,-1)
 assert.ok(sub.pos.z<=ship.z-19)
})
