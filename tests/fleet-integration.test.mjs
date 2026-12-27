import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {createField} from '../src/coast/terrain/field.js'
import {village} from '../src/coast/village/index.js'
import {boats} from '../src/coast/boats/index.js'
import {ferryPeriod,halfPeriod,boardingTime,southLandingGate} from '../src/coast/boats/crossing.js'
import {world} from '../src/coast/boats/yard.js'
import {nav} from '../src/coast/nav/index.js'
import {batch} from '../src/coast/village/batch.js'
import {quay} from '../src/coast/highway/places/masfjordnes/quay.js'

const data=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
function setup(landing=false){
 const camera=new T.PerspectiveCamera()
 const ctx={camera,water:{material:()=>new T.MeshBasicMaterial({vertexColors:true})},
  terrain:createField(data),coast:new T.Group(),subsea:new T.Group(),
  ground:{},spots:[],blocks:[],decks:[]}
 if(landing)ctx.village=village(ctx)
 const fleet=ctx.boats=boats(ctx)
 if(landing){
  const {g}=batch(ctx)
  quay({ctx,g,height:ctx.terrain.height})
 }
 const walk=ctx.nav=nav(ctx)
 const frame={camera,clock:0,dt:.05,near:'high',detailMeters:28,diving:true,air:true,paused:false}
 const p=camera.position,prev=new T.Vector3()
 const [ferry]=fleet.vessels
 const spot=ctx.spots.find(s=>s.id==='ferry-deck')
 function step(clock,dx=0,dz=0){
  frame.clock=clock
  fleet.beforeMove(frame)
  prev.copy(p)
  p.x+=dx
  p.z+=dz
  walk.constrain(p,prev,frame.dt,frame)
 }
 return {ctx,frame,p,fleet,ferry,walk,spot,step}
}
const close=(v,target,eps=.001)=>assert.ok(Math.abs(v-target)<eps,v+' should be '+target)

test('Walk from shore, ride the deck in Diving, disembark and leave the landing clear',()=>{
 const {ctx,frame,p,fleet,ferry,walk,spot,step}=setup(true)
 const landing=ctx.spots.find(s=>s.id==='ferry-landing')
 p.set(landing.x,landing.y,landing.z)
 const heading=landing.heading*Math.PI/180,dx=Math.sin(heading)*.1,dz=-Math.cos(heading)*.1
 for(let i=0;i<230;i++){
  step(i*.05,dx,dz)
  assert.ok(p.y>=3.19,'Continuous support from ramp to deck')
 }
 close(p.x,landing.x+230*dx)
 close(p.z,landing.z+230*dz)
 const start=p.clone(),home={...spot}
 for(let i=230;i<=ferryPeriod*20;i++){
  step(i*.05)
  close(p.x-start.x,ferry.distance*ferry.sin)
  close(p.z-start.z,ferry.distance*ferry.cos)
  close(p.y,3.2)
  close(spot.x-home.x,p.x-start.x)
  close(spot.z-home.z,p.z-start.z)
  if(i===1850){
   assert.ok(ferry.distance>90)
   close(walk.standing(start.x,start.z),.4)
   close(walk.standing(spot.x,spot.z),3.2)
   frame.paused=true
   const pos=p.clone()
   fleet.update(frame)
   fleet.update(frame)
   assert.deepEqual(p,pos)
   frame.paused=false
  }
 }
 assert.equal(ferry.distance,0)
 for(let i=1;i<=230;i++)step(ferryPeriod+i*.05,-dx,-dz)
 close(p.x,landing.x)
 close(p.z,landing.z)
 close(p.y,landing.y,.02)
 fleet.dispose()
})

test('The ramp interlock holds for a late pedestrian, traffic keeps running',()=>{
 const {p,fleet,ferry,step}=setup()
 const ramp=world(ferry.x,ferry.z,ferry.yaw,0,-20)
 p.set(ramp[0],3.2,ramp[1])
 const launch=fleet.vessels.find(s=>s.kind==='launch')
 step(29.9)
 const initial=launch.x
 for(let i=0;i<=200;i++)step(30+i*.05)
 assert.notEqual(launch.x,initial)
 assert.equal(ferry.gate,0)
 assert.equal(ferry.distance,0)
 for(let i=1;i<=90;i++)step(40+i*.05,.1*ferry.sin,.1*ferry.cos)
 step(70)
 assert.equal(ferry.gate,1)
 assert.ok(ferry.distance>20)
 close(p.y,3.2)
 fleet.dispose()
})

test('Aboard waypoint, moving hulls and their submerged twins share a pose',()=>{
 const {p,frame,fleet,ferry,spot,step}=setup()
 p.set(300,-20,220)
 step(55)
 p.set(spot.x,spot.y,spot.z)
 step(74)
 close(p.x,spot.x)
 close(p.z,spot.z)
 close(p.y,3.2)
 assert.ok(ferry.distance>50)
 for(const ship of fleet.vessels){
  p.set(ship.x,-4,ship.z)
  frame.air=false
  fleet.update(frame)
  assert.ok(ship.main.position.equals(ship.dive.position))
  assert.ok(ship.main.quaternion.equals(ship.dive.quaternion))
  for(const {item,dx,dz} of ship.contacts){
   const [x,z]=world(ship.x,ship.z,ship.yaw,dx,dz)
   assert.ok(item.dynamic)
   close(item.x,x)
   close(item.z,z)
  }
  if(ship.kind!=='ferry'){
   const a=ship.main.getObjectByName('Propeller'),b=ship.dive.getObjectByName('Propeller')
   assert.ok(a.visible&&b.visible)
   assert.ok(a.quaternion.equals(b.quaternion))
  }
 }
 fleet.dispose()
})

test('Exit onto Masfjordnes, hold its shore arms, reboard and return through Duesund',()=>{
 const {frame,p,fleet,ferry,step}=setup(true)
 const {x,z,yaw}=southLandingGate
 const at=(u,v)=>world(x,z,yaw,u,v)
 const [u,v]=world(ferry.x,ferry.z,yaw,-2.2,10)
 p.set(u,3.2,v)
 step(0)
 step(halfPeriod)
 assert.equal(ferry.open,'masfjordnes')
 const dx=.1*ferry.sin,dz=.1*ferry.cos
 for(let i=1;i<=170;i++)step(halfPeriod+i*.05,dx,dz)
 const [sx,sz]=at(-2.2,2.2)
 close(p.x,sx)
 close(p.z,sz)
 close(p.y,3.2+.55/12.5*2.2)
 step(halfPeriod+boardingTime+4)
 assert.equal(ferry.open,'masfjordnes')
 for(let i=1;i<=80;i++)step(halfPeriod+boardingTime+4+i*.05,dx,dz)
 const ashore=p.clone()
 step(halfPeriod+boardingTime+36)
 assert.ok(ferry.speed>0)
 assert.ok(p.distanceTo(ashore)<.001)
 assert.ok(fleet.waitForFerry('masfjordnes',frame))
 const clock=frame.clock
 for(let i=1;i<=250;i++)step(clock+i*.05,-dx,-dz)
 close(p.y,3.2)
 step(clock+halfPeriod)
 assert.equal(ferry.open,'duesund')
 for(let i=1;i<=362;i++)step(clock+halfPeriod+i*.05,-dx,-dz)
 const [nx,nz]=world(336.7,152.8,yaw,-2.2,-1.4)
 close(p.x,nx)
 close(p.z,nz)
 close(p.y,3.2+.8/28.32*1.4)
 fleet.dispose()
})

test('Waiting advances only the service, never a passenger, parked bike or passing launch',()=>{
 const {ctx,frame,p,fleet,ferry,spot,step}=setup()
 p.set(338,3.5,144)
 step(50)
 const launch=fleet.vessels.find(s=>s.kind==='launch')
 const start=p.clone(),boat=launch.main.position.clone()
 assert.equal(fleet.ferry,ctx.ferry)
 assert.equal(ferry.waitTime('masfjordnes'),halfPeriod-50)
 assert.equal(fleet.canWaitForFerry('invalid'),false)
 assert.equal(fleet.waitForFerry('masfjordnes'),true)
 assert.equal(ferry.open,'masfjordnes')
 assert.equal(ferry.service,halfPeriod)
 assert.ok(launch.main.position.equals(boat))
 assert.ok(p.equals(start))
 assert.equal(fleet.waitForFerry('masfjordnes'),false)
 p.set(spot.x,spot.y,spot.z)
 assert.equal(fleet.waitForFerry('duesund'),false)
 p.copy(start)
 const drive={x:spot.x,y:1.55,z:spot.z}
 ctx.motorcycle={drive}
 assert.equal(fleet.waitForFerry('duesund'),false)
 const [x,z]=world(ferry.x,ferry.z,ferry.yaw,-2.2,20)
 Object.assign(drive,{x,z})
 step(90)
 assert.equal(ferry.elapsed,boardingTime)
 assert.equal(ferry.open,'masfjordnes')
 assert.equal(fleet.waitForFerry('duesund'),false)
 const [a,b]=world(ferry.x,ferry.z,ferry.yaw,-2.2,29)
 Object.assign(drive,{x:a,z:b,y:1.74})
 step(110)
 assert.ok(ferry.speed>0)
 assert.ok(fleet.waitForFerry('duesund',frame))
 assert.equal(ferry.open,'duesund')
 assert.equal(ferry.waitTime('duesund'),0)
 assert.equal(ferry.waitTime('masfjordnes'),halfPeriod)
 step(110.1)
 close(ferry.elapsed,.1)
 assert.ok(p.equals(start))
 fleet.dispose()
})
