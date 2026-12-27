import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {createField} from '../src/coast/terrain/field.js'
import {roads} from '../src/coast/village/roads.js'
import {alignments} from '../src/coast/village/plan.js'
import {southRoads,southDestinations} from '../src/coast/highway/places/masfjordnes/land.js'
import {boats} from '../src/coast/boats/index.js'
import {boardingTime,halfPeriod,ferryPeriod} from '../src/coast/boats/crossing.js'
import {motorcycle} from '../src/coast/bike/index.js'
import {nav} from '../src/coast/nav/index.js'

const data=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
const close=(n,target,epsilon=.001)=>assert.ok(Math.abs(n-target)<epsilon,n+' expected near '+target)

function setup(t){
 const camera=new T.PerspectiveCamera(61,1.7)
 const ctx={camera,water:{material:()=>new T.MeshBasicMaterial({vertexColors:true})},
  terrain:createField(data),coast:new T.Group(),subsea:new T.Group(),
  ground:{},spots:[],blocks:[],decks:[]}
 const v=ctx.village={ctx,roads:alignments(),height:ctx.terrain.height,g:{quad(){}}}
 roads(v)
 const fleet=ctx.boats=boats(ctx),ship=fleet.ferry
 t.after(()=>fleet.dispose())
 // Keep the sea under the southern apron. Only the actual linkspan,
 // hardstanding and road surfaces can support an arriving rider.
 ctx.highway={height:(x,z)=>z>800?-5:v.height(x,z),roads:[...v.roads,...southRoads],destinations:southDestinations}
 const bike=ctx.motorcycle=motorcycle(ctx),b=bike.drive
 const walk=ctx.nav=nav(ctx),previous=new T.Vector3()
 const frame={camera,clock:0,dt:.05,near:'high',detailMeters:28,air:true,motorcycle:b}
 function local(p=b){
  const x=p.x-ship.x,z=p.z-ship.z
  return {x:x*ship.cos-z*ship.sin,z:x*ship.sin+z*ship.cos}
 }
 function run(seconds,...codes){
  const keys=new Set(codes)
  for(let i=0;i<Math.round(seconds/frame.dt);i++){
   frame.clock+=frame.dt
   fleet.beforeMove(frame)
   if(frame.motorcycle)bike.step(camera,keys,frame.dt)
   else walk.constrain(camera.position,previous.copy(camera.position),frame.dt,frame)
   bike.update(frame)
  }
 }
 function park(){
  bike.park()
  frame.motorcycle=null
  camera.position.copy(bike.spot)
 }
 function ride(){
  bike.mount()
  frame.motorcycle=b
 }
 ride()
 assert.ok(b.turn())
 bike.center()
 return {camera,bike,b,ship,fleet,frame,run,local,ride,park}
}

test('Q and W board from the road, Esc parks on deck, E remounts and both exits join pavement',t=>{
 const {camera,bike,b,ship,frame,run,local,ride,park}=setup(t)
 const approach=local()
 assert.ok(approach.z< -35&&!b.aboard&&!b.assisted)
 run(2.2,'KeyW')
 run(1.8,'Space')
 assert.ok(b.aboard&&Math.abs(local().z)<3&&!b.airborne)
 assert.equal(b.speed,0)
 assert.equal(b.toggleAssist(),false)
 park()
 const initial=local(),eye=local(camera.position),spin=b.spin
 close(camera.position.y,3.2)
 for(const clock of [31,50,78,120,halfPeriod+.5]){
  run(clock-frame.clock)
  for(const p of [b,bike.root.position,bike.position]){
   close(local(p).x,initial.x)
   close(local(p).z,initial.z)
  }
  for(const p of [camera.position,bike.spot]){
   close(local(p).x,eye.x)
   close(local(p).z,eye.z)
  }
  assert.equal(b.spin,spin)
  assert.equal(b.aboard,true)
 }
 assert.equal(ship.open,'masfjordnes')
 ride()
 run(2.7,'KeyW')
 assert.ok(!b.aboard&&b.south&&!b.assisted&&!b.offroad)
 assert.equal(b.destination,'Austfjordvegen')
 run(2,'Space')
 assert.ok(b.z>916&&b.speed===0&&b.y>=2.1&&!b.airborne)
 assert.ok(b.turn())
 run(5,'KeyW')
 assert.ok(b.aboard&&!b.assisted)
 close(local().z,-13.82,.03)
 const start=local(),chase=local(camera.position)
 for(const clock of [halfPeriod+78,ferryPeriod+.5]){
  run(clock-frame.clock)
  close(local().z,start.z)
  close(local(camera.position).z,chase.z,.08)
 }
 assert.equal(ship.open,'duesund')
 run(2,'KeyW')
 assert.ok(!b.south&&!b.aboard&&!b.offroad&&b.y>1.7)
 assert.ok(b.toggleAssist())
})

test('A closed arm stops nitro, a late rider holds departure and a parked bike cannot skip service',t=>{
 const {b,ship,fleet,frame,run,local,park,ride}=setup(t)
 run(50)
 run(3,'KeyW','ShiftLeft')
 assert.ok(!b.aboard&&!b.airborne&&b.waiting&&b.speed===0)
 const shore=[b.x,b.z]
 assert.equal(fleet.waitForFerry('duesund',frame),true)
 run(boardingTime-1)
 assert.deepEqual([b.x,b.z],shore)
 run(1.35,'KeyW')
 assert.ok(b.aboard&&local().z< -15)
 park()
 run(9)
 assert.equal(ship.open,'duesund')
 assert.equal(fleet.waitForFerry('masfjordnes',frame),false)
 ride()
 run(3,'KeyW')
 assert.ok(local().z>13&&local().z<13.94&&b.waiting)
 run(28)
 assert.ok(ship.distance>0&&b.aboard)
 assert.equal(fleet.waitForFerry('masfjordnes',frame),false)
 assert.ok(b.turn())
 const front=local()
 run(.5,'KeyW')
 close(local().x,front.x)
 close(local().z,front.z-1.21,.02)
 assert.ok(b.speed>4&&!b.airborne)
})

test('Southern routes start on the apron and optional assist returns to the same slip',t=>{
 const {b,ship,run,local,frame}=setup(t)
 run(4,'KeyW')
 run(halfPeriod+.5-frame.clock)
 assert.equal(ship.open,'masfjordnes')
 run(2.35,'KeyW')
 assert.ok(b.south&&!b.aboard&&!b.assisted)
 assert.equal(b.choose('Hosteland'),false)
 for(const {name,x,z} of southDestinations){
  assert.ok(b.choose(name))
  assert.deepEqual(b.routePoints.at(-1),[x,z])
  assert.ok(b.routePoints[0][1]>=892)
 }
 assert.ok(b.toggleAssist())
 const on=new Set(['KeyW'])
 b.step(60,on)
 assert.ok(b.atEnd&&b.south)
 assert.ok(b.turn())
 b.step(60,on)
 assert.ok(b.atEnd&&b.south&&!b.aboard)
 close(local().z,37.8)
 assert.ok(b.toggleAssist())
 run(4,'KeyW')
 assert.ok(b.aboard&&!b.assisted)
})
