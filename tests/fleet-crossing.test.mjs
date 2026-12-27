import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {boardingTime,ferryDistance,ferryPeriod,ferryRun,halfPeriod,southLandingGate} from '../src/coast/boats/crossing.js'
import {cables} from '../src/coast/boats/cables.js'
import {yard} from '../src/coast/boats/yard.js'
import {createField} from '../src/coast/terrain/field.js'
import {horizon} from '../src/coast/terrain/horizon.js'
import {offshoreHeight} from '../src/coast/highway/index.js'
import {alignments} from '../src/coast/village/plan.js'

const data=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
const terrain=createField(data)
const run=ferryRun({terrain})

test('Only the docked end opens, with time to lock the ramp before departure',()=>{
 for(const [offset,dock,start,end] of [[0,'duesund',0,ferryDistance],[halfPeriod,'masfjordnes',ferryDistance,0]]){
  const at=t=>run(t+offset)
  const outbound=dock==='duesund',next=outbound?'masfjordnes':'duesund'
  for(const t of [0,boardingTime-.01]){
   assert.equal(at(t).state,'boarding')
   assert.equal(at(t).distance,start)
   assert.equal(at(t).open,dock)
   assert.equal(at(t).northGate,+!outbound)
   assert.equal(at(t).southGate,+outbound)
  }
  assert.equal(at(32.5).state,'closing')
  assert.equal(at(32.5).gate,.5)
  assert.equal(at(35.5).gate,1)
  assert.equal(at(35.5).speed,0)
  assert.equal(at(63).state,outbound?'outbound':'inbound')
  assert.equal(at(136.5).distance,end)
  assert.equal(at(136.5).berth,next)
  assert.equal(at(136.5).gate,1)
  assert.equal(at(139.5).state,'opening')
  assert.equal(at(139.5).gate,.5)
  assert.equal(at(halfPeriod).open,next)
 }
 assert.deepEqual(run(ferryPeriod),run(0))
})

test('Cable motion repeats deterministically and speed matches the signed deck displacement',()=>{
 const dt=.001
 for(let t=0;t<ferryPeriod;t+=.125){
  const sample=run(t),{distance,gate,speed,northGate,southGate}=sample
  const before=run(t-dt),after=run(t+dt)
  assert.deepEqual(run(t),sample)
  assert.deepEqual(run(t+1000*ferryPeriod),sample)
  assert.ok(distance>=0&&distance<=ferryDistance&&gate>=0&&gate<=1)
  if(distance>0)assert.equal(northGate,1)
  if(distance<ferryDistance)assert.equal(southGate,1)
  if(distance>0&&distance<ferryDistance)assert.ok(t<halfPeriod?speed<0:speed>0)
  assert.ok(Math.abs(speed)<8.8)
  assert.ok(Math.abs((after.speed-before.speed)/(2*dt))<.74)
  assert.ok(Math.abs((after.distance-before.distance)/(2*dt)+speed)<1e-7)
 }
})

test('The whole beam, both ramps and wire spans clear the chart and the regional seabed',async t=>{
 const [[x0,z0]]=alignments().find(r=>r.id===114).points
 const ctx={coast:new T.Group(),subsea:new T.Group(),terrain,water:{material:()=>new T.MeshBasicMaterial()}}
 const path='public/data/masland-horizon.json'
 const prev=globalThis.__pack
 globalThis.__pack={[path]:JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))}
 t.after(()=>{if(prev)globalThis.__pack=prev;else delete globalThis.__pack})
 await horizon(ctx,terrain)
 const offshore=offshoreHeight(ctx)
 const {zmin,step,rows}=terrain.grid,seam=zmin+step*(rows-1)
 const bed=(x,z)=>z<=seam?terrain.height(x,z):offshore(x,z)
 // Sweep the full envelope from one lowered ramp tip to the other.
 const extent=49.6+ferryDistance,steps=Math.ceil(extent*2)
 assert.ok(Math.hypot(x0-.28*extent-southLandingGate.x,z0+.96*extent-southLandingGate.z)<1e-8)
 for(let i=0;i<=steps;i++)for(let s=-6.5;s<=6.5;s+=.5){
  const d=i*extent/steps
  const x=x0+.96*s-.28*d,z=z0+.28*s+.96*d
  const clearance=d>extent-7.3?1.55:2.5
  assert.ok(bed(x,z)<-clearance,`shallow at ${x},${z}`)
 }
 const ferry={x:x0-.28*24.8,z:z0+.96*24.8,yaw:southLandingGate.yaw,distance:0}
 const wire=cables(ctx,yard(ctx),ferry)
 const mesh=ctx.coast.getObjectByName('Ferry cables'),point=new T.Vector3()
 mesh.updateMatrixWorld()
 const position=mesh.geometry.attributes.position
 for(let i=0;i<=20;i++){
  ferry.distance=i*ferryDistance/20
  wire.update()
  for(let j=0;j<position.count;j+=8){
   point.fromBufferAttribute(position,j).applyMatrix4(mesh.matrixWorld)
   assert.ok(point.y>bed(point.x,point.z)+.1)
  }
 }
})
