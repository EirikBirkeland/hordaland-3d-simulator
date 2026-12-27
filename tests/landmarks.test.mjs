import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {horizon} from '../src/coast/terrain/horizon.js'
import {createField} from '../src/coast/terrain/field.js'
import {heights} from '../src/coast/highway/index.js'
import {motorcycle} from '../src/coast/bike/index.js'
import {approachTerrain,southRoad} from '../src/coast/highway/places/masfjordnes/land.js'
import {landmarks} from '../src/coast/highway/places/views.js'
import {batch} from '../src/coast/village/batch.js'
import {church} from '../src/coast/highway/places/masfjordnes/church.js'
import {shore} from '../src/coast/highway/places/masfjordnes/shore.js'
import {quay} from '../src/coast/highway/places/masfjordnes/quay.js'
import {waterfront} from '../src/coast/highway/places/masfjordnes/waterfront.js'
import {build as centre} from '../src/coast/highway/places/hosteland/index.js'
import {build as hotel} from '../src/coast/highway/places/brekkestranda/index.js'

test('Refining the shore leaves no cracks between coarse and fine triangles',()=>{
 const base=new Float32Array([255,0,910,255,0,963,312,0,910,312,0,963,364,0,910,364,0,963])
 const index=new Uint32Array([0,1,2,2,1,3,2,3,4,4,3,5])
 const {triangles,position,air}=approachTerrain(base,index,9)
 assert.equal(air,triangles.length-3)
 const edges=new Map()
 for(let i=0;i<triangles.length;i+=3)for(let j=0;j<3;j++){
  const a=triangles[i+j],b=triangles[i+(j+1)%3],key=Math.min(a,b)+','+Math.max(a,b)
  edges.set(key,(edges.get(key)||0)+1)
 }
 for(const [key,n] of edges){
  const [a,b]=key.split(',').map(Number)
  const boundary=[0,2].some(k=>position[3*a+k]===position[3*b+k]&&
   (k===0?[255,364]:[910,963]).includes(position[3*a+k]))
  assert.equal(n,boundary?1:2,key)
 }
})

test('Masfjordnes pavement clears actual relief across both lanes and supports a manual start',async t=>{
 const json=file=>JSON.parse(readFileSync(new URL('../'+file,import.meta.url)))
 t.mock.method(globalThis,'fetch',async file=>({ok:true,json:async()=>json(file)}))
 const ctx={coast:new T.Group(),spots:[]}
 await horizon(ctx,createField(json('public/data/masland.json')))
 const geom=ctx.coast.children[0].geometry
 const height=heights(geom.attributes.position.array,geom.index.array)
 const stub={id:7,w:6,points:[[0,0],[0,-600]],ys:[1,1]}
 ctx.highway={roads:[stub,southRoad],height,destinations:[]}
 const bike=motorcycle(ctx)
 const {points,ys}=southRoad
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[X,Z]=points[i],len=Math.hypot(X-x,Z-z)
  for(let j=0;j<len;j+=.7){
   const u=x+(X-x)*j/len,v=z+(Z-z)*j/len,y=ys[i-1]+(ys[i]-ys[i-1])*j/len
   assert.ok(Math.abs(bike.surface(u,v).y-y)<.001)
   for(const side of [-3,0,3])assert.ok(height(u-side*(Z-z)/len,v+side*(X-x)/len)<y)
  }
 }
 assert.ok(height(119,892)<0)
 assert.ok(Math.abs(height(112,915)-2.05)<.01)
 bike.southStart()
 const x=bike.drive.x
 bike.drive.step(1,new Set(['KeyW']))
 assert.ok(bike.drive.x<x-2&&!bike.drive.offroad&&!bike.drive.assisted)
 bike.reset()
 assert.equal(bike.drive.z,-16)
})

test('Original village scenery fits the per-location geometry budget',()=>{
 assert.equal(new Set(landmarks.map(p=>p.id)).size,landmarks.length)
 for(const p of landmarks)assert.ok([p.x,p.y,p.z,p.heading,p.tilt].every(Number.isFinite))
 for(const [x,z,builders] of [[7780,-24087,[hotel]],[-2158,-2784,[centre]],[30,970,[church,shore,quay,waterfront]]]){
  const ctx={coast:new T.Group()},b=batch(ctx)
  for(const build of builders)build({g:b.g,x,z,height:()=>3})
  b.finish()
  let total=0
  for(const {geometry} of ctx.coast.children){
   assert.ok(geometry.attributes.position.array.every(Number.isFinite))
   total+=geometry.index.count/3
  }
  assert.ok(total>10000&&total<1e7,String(total))
 }
})
