import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {Builder} from '../src/coast/boats/build.js'
import {yard,world,steer} from '../src/coast/boats/yard.js'
import {gates} from '../src/coast/boats/gate.js'
import {ferrydeck} from '../src/coast/boats/ferrydeck.js'
import {approachSignal,crossingLength,ferryDistance,halfPeriod,ferryRun} from '../src/coast/boats/crossing.js'
import {quay} from '../src/coast/highway/places/masfjordnes/quay.js'
import {batch} from '../src/coast/village/batch.js'
import {alignments} from '../src/coast/village/plan.js'
import {ramp} from '../src/coast/village/ramp.js'
import {nav} from '../src/coast/nav/index.js'
import {support,ceiling} from '../src/coast/nav/decks.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function setup(south=false){
 const ctx={coast:new T.Group(),subsea:new T.Group(),blocks:[],decks:[],ground:{},
  water:{material:()=>new T.MeshBasicMaterial()},terrain:{height:()=>-10,bounds:[0,0,600,1000]}}
 const {g}=batch(ctx)
 ramp({ctx,g,roads:alignments()})
 const {x,z,yaw}=ctx.landingGate
 const at=(dx,dz)=>world(x,z,yaw,dx,dz)
 const b=new Builder(),y=yard(ctx)
 ferrydeck(b)
 const ship=y.install('Ferry',b,...at(0,24.8),yaw)
 Object.assign(ship,{contacts:[],gate:0})
 y.deck(ship,0,0,10.94,35,-1,1.55)
 const gear=gates(ctx,y,ship)
 if(south)quay({ctx,g,height:ctx.terrain.height})
 const walk=nav(ctx)
 function set(gate,metres=0,doors){
  const [u,v]=at(0,24.8+metres)
  steer(ship,{x:u,z:v,yaw,speed:0})
  ship.gate=gate
  Object.assign(ship,doors)
  gear.update()
  ship.main.updateMatrixWorld(true)
 }
 // Start on the road or vehicle deck. Cross either gate using the same
 // precomputed cell index, even after the ferry has moved many cells.
 function cross(dx,from,to){
  const [u,v]=at(dx,from),[endX,endZ]=at(dx,to)
  const start=new T.Vector3(u,walk.standing(u,v),v)
  const p=new T.Vector3(endX,start.y,endZ)
  walk.constrain(p,start,.08,{diving:true})
  return (p.x-x)*Math.sin(yaw)+(p.z-z)*Math.cos(yaw)
 }
 return {ctx,main:ship.main,at,set,cross}
}

test('Shore and deck stops interlock, travel with their mounts and release on return',()=>{
 const {ctx,main,set,cross}=setup()
 const signal=ctx.coast.getObjectByName('Duesund stop signal')
 const arm=main.getObjectByName('Ferry stop arm')
 const ramp=main.getObjectByName('Loading apron')
 near(cross(0,-2,10),10)
 near(signal.geometry.drawRange.start,0)
 for(const travel of [.02,.4,.7,1]){
  set(travel)
  for(const dx of [-3,0,3]){
   assert.ok(cross(dx,-2,1)<-.55)
   assert.ok(cross(dx,11,8)>9.66)
  }
  assert.ok(signal.geometry.drawRange.start>0)
  if(travel<.42)near(ramp.rotation.x,0)
  else near(arm.rotation.z,0)
 }
 set(1,96)
 assert.ok(cross(0,107,104)>105.66)
 assert.ok(cross(0,-2,1)<-.55)
 set(.2)
 assert.ok(cross(0,-2,1)<-.55)
 set(0)
 near(cross(0,11,-1),-1)
 near(signal.geometry.drawRange.start,0)
})

test('Only the berthed end opens, with Masfjordnes arms guarding both approaches',()=>{
 const {ctx,main,at,set,cross}=setup(true)
 const run=ferryRun()
 const north=ctx.coast.getObjectByName('Duesund stop signal')
 const south=ctx.coast.getObjectByName('Masfjordnes stop signal')
 const bow=main.getObjectByName('Duesund apron').getObjectByName('Loading apron')
 const stern=main.getObjectByName('Masfjordnes apron').getObjectByName('Loading apron')
 const walk=(dx,from,to)=>cross(dx,crossingLength+from,crossingLength+to)-crossingLength
 function seek(clock){
  const {gate,distance,northGate,southGate}=run(clock)
  set(gate,distance,{northGate,southGate})
 }
 near(north.geometry.drawRange.start,0)
 assert.ok(south.geometry.drawRange.start>0)
 assert.ok(stern.rotation.x<0)
 assert.ok(walk(0,4,1)>2.677)
 for(const clock of [halfPeriod/2,halfPeriod-4,halfPeriod-1]){
  seek(clock)
  assert.ok(north.geometry.drawRange.start>0&&south.geometry.drawRange.start>0)
  assert.ok(bow.rotation.x<0)
  for(const dx of [-3,0,3]){
   assert.ok(walk(dx,4,1)>2.677)
   if(clock>halfPeriod-5)assert.ok(walk(dx,-11,-8)<-9.66)
  }
 }
 seek(halfPeriod)
 near(stern.rotation.x,0)
 assert.ok(bow.rotation.x<0)
 near(south.geometry.drawRange.start,0)
 assert.ok(north.geometry.drawRange.start>0)
 assert.ok(cross(0,-2,1)<-.55)
 for(const dx of [-3,0,3]){
  near(walk(dx,4,-11),-11)
  near(walk(dx,-11,4),4)
 }
 near(support(...at(0,crossingLength),Infinity,ctx.decks,0),1.55)
 near(support(...at(0,crossingLength+4),Infinity,ctx.decks,0),1.55+4*.55/12.5)
 // The signal must face the approach road even though the stop arm
 // pivots and the active lenses belong to the same slipway mesh.
 south.geometry.computeBoundingBox()
 const p=south.localToWorld(south.geometry.boundingBox.getCenter(new T.Vector3()))
 const [x,z]=world(approachSignal.x,approachSignal.z,approachSignal.yaw,0,.3)
 near(p.x,x)
 near(p.z,z)
 near(p.y,approachSignal.y+(2.373+2.746)/2)
 seek(0)
 near(north.geometry.drawRange.start,0)
 assert.ok(south.geometry.drawRange.start>0)
 assert.ok(walk(0,4,1)>2.677)
 assert.equal(support(...at(0,crossingLength-4),Infinity,ctx.decks,0),-Infinity)
})

for(const name of ['Duesund','Masfjordnes'])test(name+' apron, supporting surface and hydraulic eyes stay coincident',()=>{
 const {ctx,main,at,set:move}=setup()
 const south=name==='Masfjordnes'
 const set=(gate,offset=0)=>south?move(gate,ferryDistance-offset,{northGate:1,southGate:gate}):move(gate,offset)
 const root=main.getObjectByName(name+' apron')
 const plate=root.getObjectByName('Loading apron')
 const piston=root.getObjectByName('Lift rods')
 const cylinder=root.getObjectByName('Lift cylinders')
 const supportAt=p=>support(p.x,p.z,Infinity,ctx.decks,0)
 let last=0
 for(let i=0;i<=20;i++){
  set(i/20)
  const toe=plate.localToWorld(new T.Vector3(0,0,7.3))
  near(supportAt(toe),toe.y)
  const tread=plate.localToWorld(new T.Vector3(0,0,2.3))
  near(supportAt(tread),tread.y)
  near(ceiling(tread.x,tread.z,0,ctx.decks),tread.y-.25)
  assert.ok(toe.y>=last)
  last=toe.y
  const eye=plate.localToWorld(new T.Vector3(3.91,.124,4.25))
  const ram=piston.localToWorld(new T.Vector3(3.91,0,0))
  near(eye.distanceTo(ram),0)
  const tip=cylinder.worldToLocal(ram)
  near(tip.x,3.91)
  near(tip.y,0)
  assert.ok(tip.z>2.48&&tip.z<2.48+2.70)
 }
 assert.ok(last>4)
 set(1,96)
 const toe=plate.localToWorld(new T.Vector3(0,0,7.3))
 near(supportAt(toe),last)
 const socket=at(0,south?crossingLength-4:4)
 assert.equal(support(...socket,Infinity,ctx.decks,0),-Infinity)
 set(0)
 near(support(...socket,Infinity,ctx.decks,0),1.55)
})
