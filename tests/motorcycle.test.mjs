import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createField} from '../src/coast/terrain/field.js'
import {roads} from '../src/coast/village/roads.js'
import {alignments} from '../src/coast/village/plan.js'
import {roadNetwork,motorcycleDrive,acceleration} from '../src/coast/bike/drive.js'

const terrain=createField(JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url))))
const v={ctx:{decks:[]},roads:alignments(),height:terrain.height,g:{quad(){}}}
roads(v)
const base=roadNetwork(v.roads,v.height)
const ride=(bike,seconds,...codes)=>{
 const keys=new Set(codes)
 for(let i=0;i<Math.round(60*seconds);i++)bike.step(1/60,keys)
}
const road=(id,points,w=6.1)=>({id,points,w,ys:points.map(()=>5)})
const simple=roadNetwork([road(7,[[0,0],[0,-1800]],9.2),road(500,[[0,-1800],[0,-2000]]),
 road(501,[[0,-2000],[-500,-2000]]),road(502,[[0,-2000],[800,-2000]])],()=>0)

test('The motorcycle starts on the ferry road in manual mode and crosses both mapped decks',()=>{
 const bike=motorcycleDrive(base)
 assert.equal(bike.assisted,false)
 assert.equal(bike.speed,0)
 assert.ok(bike.x>340&&bike.x<350&&bike.z>130&&bike.z<145)
 assert.ok(bike.toggleAssist())
 ride(bike,1,'KeyW')
 assert.ok(bike.speed>8&&bike.speed<11)
 assert.equal(bike.turn(),false)
 ride(bike,11,'KeyW')
 assert.ok(bike.speed>300/3.6&&bike.speed<600/3.6)
 assert.equal(base.sample(585).y,5.85)
 assert.equal(base.sample(740).y,6.25)
 ride(bike,12,'KeyW')
 assert.ok(bike.atEnd)
 assert.ok(bike.turn())
 ride(bike,25,'KeyW')
 assert.equal(bike.s,base.start)
 assert.equal(bike.speed,0)
 bike.reset()
 assert.equal(bike.assisted,false)
})

test('Throttle builds to 1200 in sixth and clears a narrow inlet in free flight',()=>{
 const straight=roadNetwork([road(7,[[0,0],[0,-13000]],9.2)],(_,z)=>z< -13007&&z> -13007.65?0:5)
 const bike=motorcycleDrive(straight)
 ride(bike,10,'KeyW')
 assert.ok(bike.speed>250/3.6&&bike.speed<400/3.6)
 ride(bike,4,'KeyW')
 assert.equal(bike.gear,5)
 ride(bike,1,'KeyW')
 assert.equal(bike.gear,6)
 assert.ok(bike.speed<460/3.6)
 ride(bike,45,'KeyW')
 assert.equal(bike.speed,1200/3.6)
 assert.equal(bike.braking,false)
 assert.equal(bike.gear,6)
 assert.ok(bike.rpm>13000&&bike.rpm<=14200)
 const throttle=new Set(['KeyW'])
 for(let i=0;i<250&&bike.z>-13010;i++)bike.step(.1,throttle)
 assert.ok(bike.z< -13007.65)
 assert.ok(bike.contact,'the inlet was sampled and the bike touched back down')
 assert.ok(!bike.airborne&&bike.speed>300)
})

test('Either Shift triples engine acceleration only on throttle, never braking or raising top speed',()=>{
 for(const v of [0,55,110,180,300])assert.equal(acceleration(v,true),3*acceleration(v))
 const straight=roadNetwork([road(7,[[0,0],[0,-8000]],9.2)],()=>5)
 for(const key of ['ShiftLeft','ShiftRight']){
  const b=motorcycleDrive(straight)
  ride(b,1,key)
  assert.equal(b.speed,0)
  ride(b,3,'KeyW',key)
  assert.ok(b.nitro&&b.speed>285/3.6)
  const v=b.speed
  ride(b,.1,'KeyW',key,'Space')
  assert.ok(!b.nitro&&b.braking&&b.speed<v)
  ride(b,20,'KeyW',key)
  assert.equal(b.speed,1200/3.6)
  b.reset()
  assert.equal(b.nitro,false)
 }
})

test('Manual lane tracking stays on the current deck of a grade-separated crossing',()=>{
 const overpass=road(600,[[-100,-90],[100,-90]])
 overpass.ys=[13,13]
 const n=roadNetwork([road(7,[[0,0],[0,-180]],9.2),overpass],()=>5)
 assert.equal(n.surface(2,-90,5).y,5)
 assert.equal(n.surface(0,-89,13).y,13)
 const bike=motorcycleDrive(n)
 for(let i=0;i<300;i++){
  bike.step(1/60,new Set(['KeyW']))
  assert.equal(bike.y,5)
 }
 assert.ok(bike.z< -90)
})

test('Manual steering can leave the road, cross a grassy slope and rejoin the road',()=>{
 const network=roadNetwork([road(7,[[0,0],[0,-260]],9.2)],x=>5+.12*(x-4.6))
 const bike=motorcycleDrive(network)
 ride(bike,1.4,'KeyW','KeyD')
 assert.ok(bike.offroad)
 assert.ok(bike.x>6)
 assert.ok(bike.y>5)
 assert.equal(bike.toggleAssist(),false)
 ride(bike,1,'KeyS')
 assert.ok(bike.turn())
 const from=bike.x
 ride(bike,1,'KeyW')
 assert.ok(bike.x<from)
 const before=bike.x
 ride(bike,1,'KeyW')
 assert.ok(bike.x<before)
 assert.equal(bike.offroad,false)
 assert.ok(bike.toggleAssist())
})

test('A water boundary stops free riding and Q recovers without teleporting',()=>{
 const net=roadNetwork([road(7,[[0,0],[0,-80]],9.2)],x=>x<12?5:-2)
 const bike=motorcycleDrive(net)
 bike.heading=Math.PI/2
 ride(bike,3,'KeyW')
 assert.ok(bike.x<12&&bike.x>11.75)
 assert.ok(bike.atEnd)
 assert.equal(bike.speed,0)
 const from=bike.x
 assert.ok(bike.turn())
 ride(bike,1,'KeyW')
 assert.ok(bike.x<from)
 assert.ok(!bike.atEnd)
})

test('Destination changes on the common road preserve position. Q can return via the other branch',()=>{
 const bike=motorcycleDrive(simple)
 assert.ok(bike.toggleAssist())
 ride(bike,15,'KeyW')
 const pos=[bike.x,bike.z]
 assert.ok(bike.choose('Matre'))
 assert.deepEqual([bike.x,bike.z],pos)
 ride(bike,40,'KeyW')
 assert.equal(bike.branch,'Matre')
 assert.ok(bike.atEnd)
 assert.equal(bike.remaining,0)
 assert.ok(bike.choose('Hosteland'))
 assert.equal(bike.mustTurn,true)
 assert.ok(bike.turn())
 assert.equal(bike.mustTurn,false)
 ride(bike,25,'KeyW')
 assert.equal(bike.branch,'Hosteland')
 assert.equal(bike.remaining,0)
 assert.ok(bike.atEnd)
 assert.ok(bike.turn())
 ride(bike,50,'KeyW')
 assert.equal(bike.branch,null)
 assert.equal(bike.s,simple.start)
})

test('Changing to a destination behind the rider decelerates before Q, without snapping backwards',()=>{
 const bike=motorcycleDrive(simple)
 assert.ok(bike.choose('Matre'))
 assert.ok(bike.toggleAssist())
 ride(bike,23,'KeyW')
 const before=bike.x
 assert.ok(before>0)
 assert.ok(bike.choose('Hosteland'))
 assert.equal(bike.x,before)
 assert.ok(bike.mustTurn)
 assert.equal(bike.turn(),false)
 ride(bike,12,'KeyW')
 assert.ok(bike.x>before)
 assert.equal(bike.speed,0)
 assert.ok(bike.turn())
 assert.ok(!bike.mustTurn)
 ride(bike,25,'KeyW')
 assert.ok(bike.atEnd)
 assert.equal(bike.branch,'Hosteland')
})

test('Regional routing takes the shorter leg of a loop and follows a reversed road to a ferry gate',()=>{
 const graph=roadNetwork([
  road(7,[[0,0],[0,-1500]],9.2),road(500,[[0,-1500],[0,-1600]]),
  road(501,[[0,-1600],[-400,-1600],[-600,-1600]]),road(502,[[0,-1600],[700,-1600]]),
  road(600,[[-400,-1600],[-400,-1800],[-400,-2300]]),
  road(601,[[-400,-2300],[200,-2450],[0,-1600]]),
  road(602,[[-1600,-1800],[-400,-1800]])
 ],()=>5,[{name:'North',x:-400,z:-2300},{name:'Rutledal',x:-1600,z:-1800}])
 const bike=motorcycleDrive(graph)
 assert.ok(bike.toggleAssist())
 assert.ok(bike.choose('North'))
 assert.equal(bike.remaining,2700-16)
 const highlight=bike.routePoints
 assert.deepEqual(highlight.at(-2),[-400,-1800])
 ride(bike,40,'KeyW')
 assert.equal(bike.routePoints,highlight)
 assert.ok(bike.atEnd)
 assert.equal(bike.choose('Unknown'),false)
 assert.equal(bike.destination,'North')
 assert.ok(bike.choose('Rutledal'))
 assert.ok(bike.mustTurn)
 assert.ok(bike.turn())
 ride(bike,35,'KeyW')
 assert.ok(bike.atEnd)
 assert.equal(bike.remaining,0)
 assert.ok(bike.x>-1599&&bike.x< -1597)
 assert.ok(graph.surface(bike.x,bike.z))
 assert.equal(graph.surface(-1599,-1800),null)
 assert.ok(graph.surface(-1600,-1810))
})

const highway=JSON.parse(readFileSync(new URL('../public/data/hosteland.json',import.meta.url)))
const expanded=roadNetwork([...v.roads,...highway.roads],v.height,highway.destinations)
for(const [name,x,z] of [['Hosteland',-2370,-2940],['Matre',15268,-7300]]){
 test('Ride from the ferry to '+name+' with continuous road elevations',()=>{
  const bike=motorcycleDrive(expanded)
  assert.ok(bike.choose(name))
  assert.ok(bike.toggleAssist())
  const keys=new Set(['KeyW'])
  for(let i=0;i<12000&&!bike.atEnd;i++){
   // Keep the elevation probes at most 8.34 m apart at 1,200 km/h.
   const oldY=bike.y
   bike.step(.025,keys)
   assert.ok(Math.abs(bike.y-oldY)<1.5)
  }
  assert.ok(bike.atEnd)
  assert.equal(bike.branch,name)
  assert.ok(Math.hypot(bike.x-x,bike.z-z)<200)
 })
}

test('The shipped region connects every pin to Duesund and stops before the ferry arms',()=>{
 const data=JSON.parse(readFileSync(new URL('../public/data/hosteland.json',import.meta.url)))
 const network=roadNetwork([...v.roads,...data.roads],terrain.height,data.destinations)
 assert.ok(data.destinations.length>=26)
 assert.equal(network.goals.size,data.destinations.length)
 const terminals=new Set(['Sløvåg','Ytre Oppedal','Rutledal'])
 for(const {name,x,z} of data.destinations){
  const route=network.plan(name)
  assert.ok(route,name)
  assert.ok(Math.hypot(route.points.at(-1)[0]-x,route.points.at(-1)[1]-z)<.02,name)
  if(terminals.has(name)){
   const stop=route.sample(route.end)
   assert.ok(network.surface(stop.x,stop.z),name)
   assert.equal(network.surface(x,z),null,name)
   assert.ok(Math.abs(stop.y-1.6)<.02,name)
   terminals.delete(name)
  }
 }
 assert.equal(terminals.size,0)
})

test('Riding across the old Duesund chart edge follows the ground on either side',()=>{
 const network=roadNetwork([road(7,[[0,0],[0,-160]],9)],()=>15)
 for(const [x,z] of [[-799,-615],[-801,-615],[-810,-801]]){
  assert.deepEqual(network.surface(x,z),{offroad:true,y:15})
 }
})

function cliff(ground=2){
 const strip=road(7,[[0,0],[0,-100]],9.2)
 strip.ys=[62,62]
 const bike=motorcycleDrive(roadNetwork([strip],(_,z)=>z< -120?ground:62))
 bike.speed=1000/3.6
 return bike
}

test('A 1,000 km/h cliff launch carries momentum and lands without a speed gate or a reset',()=>{
 for(const hz of [20,60,165]){
  const b=cliff(),keys=new Set(['KeyW','ShiftLeft'])
  for(let i=0;i<hz;i++)b.step(1/hz,keys)
  assert.ok(b.airborne&&!b.nitro&&b.y>58&&b.y<62)
  assert.ok(Math.abs(b.pitch)<.1)
  assert.equal(b.toggleAssist(),false)
  for(let i=0;i<4*hz;i++)b.step(1/hz,keys)
  assert.ok(!b.airborne&&b.contact&&b.z< -1100)
  assert.ok(b.speed>150&&b.y===2&&!b.deadEnd)
 }
})

test('Free flight supports a full flip, steering, splash recovery and reset',()=>{
 const bike=cliff()
 ride(bike,.55,'KeyW')
 ride(bike,2.5,'KeyS','KeyD')
 assert.ok(bike.airborne&&bike.pitch>2*Math.PI&&bike.x>15)
 ride(bike,1.4)
 assert.ok(bike.speed>50&&!bike.airborne&&bike.y===2)
 const water=cliff(-2)
 ride(water,1,'KeyW')
 assert.ok(water.airborne)
 ride(water,4)
 assert.ok(water.atEnd&&!water.airborne&&water.y===62&&water.z>=-120)
 assert.ok(water.turn())
 const retry=cliff()
 ride(retry,1,'KeyW')
 retry.reset()
 assert.ok(!retry.airborne&&retry.flight===0&&retry.speed===0)
})

test('A fast rider lifts off a convex road crest, a slow rider follows it',()=>{
 const slopes=road(7,[[0,0],[0,-95],[0,-100],[0,-110],[0,-160],[0,-960]],9.2)
 slopes.ys=[25,34.5,35,34,29,29]
 const n=roadNetwork([slopes],()=>15)
 const slow=motorcycleDrive(n),fast=motorcycleDrive(n)
 fast.speed=115
 ride(fast,1,'KeyW')
 assert.ok(fast.airborne&&fast.y>35)
 slow.speed=6
 let lift=false
 for(let i=0;i<1070;i++){
  slow.speed=6;slow.step(1/60,new Set())
  lift||=slow.airborne
 }
 assert.ok(slow.z< -111&&!lift)
})

test('Tunnel pavement and the mountain above it remain separate landing surfaces',()=>{
 const tunnel=road(7,[[0,0],[0,-120]],9.2)
 tunnel.flags=[1]
 const n=roadNetwork([tunnel],()=>87)
 assert.equal(n.surface(0,-60,5).y,5)
 assert.equal(n.surface(0,-60,88,true).y,87)
 assert.equal(n.surface(0,-60,87).y,87)
})
