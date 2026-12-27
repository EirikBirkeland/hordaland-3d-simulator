import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {createField} from '../src/coast/terrain/field.js'
import {horizon} from '../src/coast/terrain/horizon.js'
import {roadNetwork} from '../src/coast/bike/drive.js'
import {heights} from '../src/coast/highway/index.js'
import {southRoads,southDestinations,cleared} from '../src/coast/highway/places/masfjordnes/land.js'
import {southScenery} from '../src/coast/highway/places/masfjordnes/south.js'
import {austfjordRoad,destinations} from '../src/coast/highway/places/austfjord/route.js'
import {bergenRoad} from '../src/coast/highway/places/bergen/route.js'

const [village,...branches]=southRoads

test('The original branches stay on grade and close unfinished ends when loaded alone',()=>{
 const network=roadNetwork(southRoads,()=>-2,southDestinations)
 for(const road of branches){
  const {points,distances,length,id,ys,flags}=road
  const entry=id===441?0:-1
  assert.deepEqual(points[0],village.points.at(entry))
  assert.equal(ys[0],village.ys.at(entry))
  assert.ok(length>(id===441?9273:3282))
  assert.equal(flags.filter(f=>f===2).length,3)
  const pin=southDestinations.find(p=>p.id===id)
  assert.ok(length-pin.s>15&&length-pin.s<=20)
  const route=network.plan(pin.name)
  assert.deepEqual(route.points.at(-1),[pin.x,pin.z])
  assert.ok(route.length>road.length)
  assert.ok(network.blocked(...points.at(-1)))
  for(let i=1;i<points.length;i++){
   const d=distances[i]-distances[i-1]
   assert.ok(d>0&&d<4.4)
   assert.ok(Math.abs(ys[i]-ys[i-1])<d*.115)
  }
  for(let s=0;s<route.end;s+=.8){
   const {x,y,z}=route.sample(s)
   const tyre=network.surface(x,z,y)
   assert.ok(tyre&&!tyre.offroad&&Math.abs(tyre.y-y)<.04)
  }
 }
})

test('Fv570 opens Hope, meets E39 at grade and routes both ways via Andåskrysset',()=>{
 const link=austfjordRoad(),e39=bergenRoad()
 const network=roadNetwork([...southRoads,link,e39],()=>-2,southDestinations.concat(destinations(link)))
 const hope=link.points[0],crossing=link.points.at(-1)
 assert.deepEqual(hope,branches[0].points.at(-1))
 assert.equal(link.ys[0],branches[0].ys.at(-1))
 assert.deepEqual(crossing,e39.points[3181])
 assert.equal(link.ys.at(-1),e39.ys[3181])
 assert.equal(network.blocked(...hope),false)
 assert.equal(network.blocked(...branches[1].points.at(-1)),true)
 const out=network.plan('Bergen',undefined,false,true)
 const back=network.plan('Masfjordnes',network.closest(...e39.points.at(-1),true))
 const at=(route,[x,z])=>route.points.findIndex(([u,v])=>Math.hypot(u-x,v-z)<.001)
 assert.ok(at(out,hope)>0&&at(out,hope)<at(out,crossing))
 assert.ok(at(back,crossing)>0&&at(back,crossing)<at(back,hope))
 assert.ok(Math.abs(out.length-back.length)<.01)
})

test('The two southern roads stay above the rendered relief and roadside objects clear both lanes',async t=>{
 const json=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
 t.mock.method(globalThis,'fetch',async file=>({ok:true,json:async()=>json(file)}))
 const ctx={coast:new T.Group()}
 await horizon(ctx,createField(json('public/data/masland.json')))
 const ridge=ctx.coast.getObjectByName('Duesund · Masfjorden ridges')
 const g=ridge.geometry,idx=g.index.array,p=g.attributes.position.array
 const height=heights(p,idx),network=roadNetwork(southRoads,height,southDestinations)
 const replaced=new Set(json('public/data/fv570.json').remove.rim)
 // Normal views draw a contiguous prefix followed by frustum tiles.
 // Full-range captures use the complete index and skip the tile draws.
 let cursor=g.drawRange.count
 assert.ok(ridge.children.length>1)
 for(const part of ridge.children){
  const tile=part.geometry
  assert.equal(tile.index,g.index)
  assert.equal(tile.drawRange.start,cursor)
  cursor+=tile.drawRange.count
  for(let i=tile.drawRange.start;i<cursor;i+=3){
   const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
   if(replaced.has(i)){
    assert.ok(a===b&&b===c)
    continue
   }
   assert.ok((p[b+2]-p[a+2])*(p[c]-p[a])>(p[b]-p[a])*(p[c+2]-p[a+2]))
  }
 }
 assert.ok(cursor<=idx.length)
 for(const fullRange of [true,false]){
  const camera={userData:{fullRange}}
  let drawn=0
  ridge.traverse(node=>{
   node.onBeforeRender(null,null,camera)
   drawn+=Math.min(node.geometry.drawRange.count,idx.length)
  })
  assert.equal(drawn,fullRange?idx.length:cursor)
 }
 for(const {points,ys,w} of branches){
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[X,Z]=points[i],len=Math.hypot(X-x,Z-z)
   for(let s=0;s<len;s+=.71){
    const a=x+s*(X-x)/len,b=z+s*(Z-z)/len,y=ys[i-1]+s*(ys[i]-ys[i-1])/len
    assert.ok(cleared(a,b))
    const edge=w/2+.4
    for(const u of [-edge,-w/2,0,w/2,edge]){
     const h=height(a-u*(Z-z)/len,b+u*(X-x)/len)
     if(!(h<y-.06))assert.fail('Exposed terrain at '+[a,b,u,y,h])
    }
   }
  }
 }
 // All vehicle lanes, stairs, buildings, stream crossings and signs
 // share the rendered terrain. Only cones and terminal gates enter a lane.
 const scene=southScenery(ctx,height)
 const scenery=ctx.coast.children.filter(m=>m!==ridge)
 let trees=0
 for(const {geometry} of scenery){
  if(geometry.attributes.stem){trees+=geometry.instanceCount;continue}
  const pos=geometry.attributes.position
  assert.ok(pos.array.every(Number.isFinite))
  assert.ok(geometry.index.array.every(k=>k<pos.count))
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i)
   const near=network.closest(x,z,false,true)
   if(!near||near.d>near.width||y<near.y+.06||y>near.y+3.4)continue
   const road=branches.find(r=>r.id===near.seg.id)
   if(!road)continue
   const [X,Z]=road.points.at(-1)
   if(Math.hypot(x-X,z-Z)>15)assert.fail('Scenery in roadway at '+[x,y,z])
  }
 }
 assert.ok(trees>5000&&trees<40000)
 const camera=new T.PerspectiveCamera()
 function visible(x,z){
  camera.position.set(x,30,z)
  scene.update({camera,near:'high',treeReach:1500})
  return scenery.filter(mesh=>mesh.visible).length
 }
 assert.ok(visible(-282,1880)>0)
 assert.equal(visible(12000,16000),0)
})
