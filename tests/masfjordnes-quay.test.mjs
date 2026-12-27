import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {world} from '../src/coast/boats/yard.js'
import {support} from '../src/coast/nav/decks.js'
import {batch} from '../src/coast/village/batch.js'
import {quay} from '../src/coast/highway/places/masfjordnes/quay.js'
import {southRamp,southApron} from '../src/coast/highway/places/masfjordnes/slip.js'

const ctx={coast:new T.Group(),blocks:[],decks:[]}
const {g,finish}=batch(ctx)
quay({ctx,g,height:()=>-4})
finish()
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
function visible(x,z,y){
 ray.ray.origin.set(x,10,z)
 const hit=ray.intersectObject(ctx.coast)[0]
 assert.ok(hit&&Math.abs(hit.point.y-y)<.04,`Surface at ${x}, ${z} was ${hit?.point.y}, expected ${y}`)
}
const at=(u,v)=>world(southRamp.x,southRamp.z,southRamp.yaw,u,v)

test('Masfjordnes linkspan contact follows the rendered steelwork to the hinge',()=>{
 for(const u of [-3.6,-2.2,0,1.7,3.6]){
  for(let i=0;i<=55;i++){
   const v=i/4,[x,z]=at(u,v)
   const y=1.55+.55*Math.min(1,v/12.5)
   assert.ok(Math.abs(support(x,z,Infinity,ctx.decks,0)-y)<1e-6)
   visible(x,z,y)
  }
 }
 for(const u of [-4.86,4.86]){
  const [x,z]=at(u,southRamp.gateZ-.277)
  assert.ok(ctx.blocks.some(b=>Math.hypot(b.x-x,b.z-z)<1e-6&&b.top>southRamp.gateY))
 }
})

test('Three open queues, the exit, service loop and pier fork have pavement under their wheels',()=>{
 function drive(x,z){
  assert.equal(southApron(x,z),2.1,`Off pavement at ${x}, ${z}`)
  visible(x,z,2.1)
 }
 for(const lane of [-1.67,1.67,4.93]){
  for(let dx=lane>3?-14:-22;dx<=-1;dx+=1.4){
   for(const side of [-.83,.83])drive(...world(100.5,918.1,Math.atan2(2,37.7),dx,lane+side))
  }
 }
 for(const [x,z] of [[65,917],[97,916.5],[104,916],[111,917],[114,927],[118,927.4],
  [121,927.1],[131,925.1],[155,919],[161,913],[160,904],[158,901],
  [166,896],[172.97,892.07],[186,878],[197,866],[152,896],[140,903],[128,910]])drive(x,z)
 for(const [x,z] of [[91,911],[119,889],[131,890],[143,911],[157,928],[163,895],[121,940]])
  assert.equal(southApron(x,z),undefined,`Unexpected pavement at ${x}, ${z}`)
})
