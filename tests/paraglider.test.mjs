import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {paraglider} from '../src/coast/bike/glide.js'
import {motorcycle} from '../src/coast/bike/index.js'
import {course,deck,rampSurface} from '../src/coast/bike/jump.js'

const air={x:1,y:220,z:0,speed:300,heading:0,pitch:Math.PI,flightPitch:0,airborne:true,lean:0,spin:0}
const water=()=>null
const idle=new Set()
function run(p,t,key,hz=60){
 const keys=key?new Set([key]):idle
 for(let i=0;i<Math.round(t*hz);i++)p.step(1/hz,keys)
 return p
}
test('Release follows momentum during a flip, separates the bike and respects pause',()=>{
 const p=paraglider(air,water)
 p.step(0,idle)
 assert.equal(p.speed,300)
 assert.equal(p.x,1)
 assert.equal(p.open,0)
 p.step(.25,idle)
 assert.ok(p.open>0&&p.open<1&&p.z< -50)
 run(p,3)
 assert.equal(p.open,1)
 assert.ok(p.bike.z<p.z-500&&p.bike.y<p.y-25)
 assert.ok(Math.abs(p.speed-15)<1&&p.vy<0)
 assert.equal(air.speed,300)
})
test('Bank both ways, dive, brake and keep dropping to the fjord',()=>{
 const fly=key=>run(paraglider(air,water),3,key)
 const a=fly('KeyA'),b=fly('ArrowRight'),d=fly('KeyW'),s=fly('KeyS'),straight=fly()
 assert.ok(a.heading<0&&b.heading>0&&a.x<b.x)
 assert.ok(d.speed>straight.speed&&straight.speed>s.speed)
 assert.ok(s.vy<0&&s.vy>straight.vy&&straight.vy>d.vy)
 run(d,30,'KeyW')
 assert.ok(d.landed&&d.y===0&&d.bike.wet)
})
test('Road hop clears pavement and lands on the same deck at low and high frame rates',()=>{
 const takeoff={...air,y:8,speed:25,pitch:0,airborne:false}
 const land=hz=>{
  const p=paraglider(takeoff,()=>({y:8}))
  run(p,1,null,hz)
  assert.ok(!p.landed&&p.y>8.5)
  run(p,4,null,hz)
  assert.ok(p.landed&&p.y===8)
  return p.z
 }
 assert.ok(Math.abs(land(30)-land(165))<.4)
})
test('The jump deck catches a descending pilot but permits flight underneath',()=>{
 const start={...air,x:course.lipX+25,z:course.z,heading:-Math.PI/2,speed:10}
 const height=deck(-25).y
 const p=run(paraglider({...start,y:height+.1},rampSurface),1)
 assert.ok(p.landed)
 assert.equal(p.y,deck(course.lipX-p.x).y)
 const below=run(paraglider({...start,y:height-20},rampSurface),1)
 assert.ok(!below.landed&&below.y<height-20)
})
test('Release, chase and helmet views, stow and restart on a real jump trajectory',()=>{
 const {z}=course,roads=[{id:7,w:6,points:[[8100,z],[8000,z]],ys:[5,5]}]
 const ctx={highway:{roads,height:()=>-2},coast:new T.Group(),spots:[]}
 const sim=motorcycle(ctx),camera=new T.PerspectiveCamera(61,1.7)
 sim.mount()
 sim.challenge(true)
 const gas=new Set(['KeyW','ShiftLeft'])
 for(let i=0;i<2000&&!sim.drive.airborne;i++)sim.drive.step(1/60,gas)
 assert.ok(sim.drive.airborne)
 sim.drive.step(2,idle)
 sim.deploy()
 const p=sim.glider
 assert.equal(p.x,sim.drive.x)
 sim.step(camera,idle,1)
 assert.ok(sim.position.distanceTo(camera.position)>10&&sim.root.position.distanceTo(sim.position)>20)
 sim.view.cockpit=true
 sim.center()
 sim.step(camera,idle,0)
 assert.ok(sim.position.distanceTo(camera.position)<2)
 sim.park()
 assert.equal(sim.glider,null)
 assert.equal(ctx.coast.getObjectByName('Paraglider').visible,false)
 sim.mount()
 sim.deploy()
 assert.ok(sim.glider)
 assert.equal(ctx.coast.children.filter(c=>c.name==='Paraglider').length,1)
 sim.challenge(true)
 assert.equal(sim.glider,null)
 assert.equal(sim.drive.x,course.lipX-course.start)
 assert.ok(!sim.drive.airborne&&sim.drive.speed===0)
})
