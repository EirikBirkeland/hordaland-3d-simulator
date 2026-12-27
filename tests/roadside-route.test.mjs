import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import * as T from '../vendor/three/three.module.js'
import {heights} from '../src/coast/highway/index.js'
import {estuaries} from '../src/coast/highway/places/channels.js'
import {asphalt} from '../src/coast/highway/asphalt.js'
import {signs} from '../src/coast/highway/signs.js'
import {section} from '../src/coast/highway/roadside/registry.js'
import {roadside} from '../src/coast/highway/roadside/index.js'

const json=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)))

function region(){
 const data=json('hosteland')
 function load(key,Type){
  const bytes=inflateSync(Buffer.from(data[key],'base64'))
  const a=new Type(bytes.buffer,bytes.byteOffset,bytes.byteLength/4)
  if(data.delta)for(let i=3;i<a.length;i++)a[i]+=a[i-3]
  return a
 }
 const xyz=load('xyz',Int32Array)
 const base=new Float32Array(xyz.buffer,xyz.byteOffset,xyz.length)
 for(let i=0;i<xyz.length;i++)base[i]=xyz[i]*.01
 const {pos,idx}=estuaries(base,load('index',Uint32Array),data)
 const height=heights(pos,idx)
 // Only footprints are needed for roadside placement. Skip building the village meshes.
 const objects=json('hosteland-houses').buildings.map(([x,z,w,d,yaw,kind,levels,id,distance])=>
  ({x,z,w,d,yaw,kind,levels,id,y:height(x,z),r:Math.hypot(w,d)/2,compact:distance>45}))
 return {roads:data.roads,destinations:data.destinations,height,objects}
}

test('Regional roadside detail stays local and releases geometry between rides',()=>{
 const {roads,destinations,height,objects}=region()
 const ctx={coast:new T.Group()}
 asphalt(ctx,roads,height)
 signs(ctx,roads,height,destinations)
 assert.ok(roads.some(r=>section(r).markers.length),'reflector posts registered')
 assert.ok(roads.some(r=>section(r).signs.length),'road signs registered')
 // Keep the surveyed widths, guardrails and signs, but count only the new scenery.
 ctx.coast=new T.Group()
 const detail=roadside(ctx,roads,height,destinations,objects)
 const camera=new T.PerspectiveCamera()
 const frame={camera,near:'high',paused:true,fullRange:false}
 const live=new Set()
 let stops=0,within100m=0,visible=0,peakDraws=0,peakTriangles=0,peakResident=0
 for(const road of roads){
  if(section(road).s.at(-1)<800)continue
  // The middle of 608 is inside Jernfjelltunnelen. Use its open approach.
  const i=road.id===608?40:road.points.length>>1
  const [x,z]=road.points[i]
  camera.position.set(x,road.ys[i]+1.42,z)
  detail.update(frame)
  stops++
  const name='road '+road.id
  ctx.coast.traverse(({geometry})=>{
   if(!geometry||live.has(geometry))return
   live.add(geometry)
   geometry.addEventListener('dispose',()=>live.delete(geometry))
   for(const [key,{array}] of Object.entries(geometry.attributes)){
    if(array instanceof Float32Array)assert.ok(array.every(Number.isFinite),name+' '+key)
   }
  })
  // Count all visible batches, even those outside the camera frustum.
  let draws=0,triangles=0,close=false
  ctx.coast.traverseVisible(({geometry:g})=>{
   if(!g)return
   draws++
   triangles+=(g.index?.count??g.attributes.position.count)/3
   if(close)return
   const p=g.attributes.position.array
   for(let j=0;j<p.length;j+=3){
    const d=(p[j]-x)**2+(p[j+1]-camera.position.y)**2+(p[j+2]-z)**2
    if(d<100**2){close=true;break}
   }
  })
  if(close)within100m++
  if(triangles>0)visible++
  assert.ok(draws<=35,name+' draws '+draws)
  assert.ok(triangles<=50000,name+' triangles '+triangles)
  assert.ok(live.size<=64,name+' resident geometries '+live.size)
  peakDraws=Math.max(peakDraws,draws)
  peakTriangles=Math.max(peakTriangles,triangles)
  peakResident=Math.max(peakResident,live.size)
 }
 camera.position.set(0,5000,0)
 detail.update(frame)
 assert.equal(live.size,0,'leaving the region must dispose of the last tile geometries')
 console.log({stops,visible,within100m,peakDraws,peakTriangles,peakResident})
 // Allow stretches of unbuilt coastline between settlements.
 assert.ok(stops>=37)
 assert.ok(visible>=stops*.8,'roadside coverage across the region')
 assert.ok(within100m>=stops*2/3,'detail visible close to the rider')
})
