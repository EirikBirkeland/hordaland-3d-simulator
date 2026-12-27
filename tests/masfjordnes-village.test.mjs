import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {horizon} from '../src/coast/terrain/horizon.js'
import {createField} from '../src/coast/terrain/field.js'
import {heights} from '../src/coast/highway/index.js'
import {batch} from '../src/coast/village/batch.js'
import {church} from '../src/coast/highway/places/masfjordnes/church.js'
import {shore} from '../src/coast/highway/places/masfjordnes/shore.js'
import {village} from '../src/coast/highway/places/masfjordnes/village.js'
import {waterfront} from '../src/coast/highway/places/masfjordnes/waterfront.js'
import {towns,occupied,townClearance} from '../src/coast/highway/places/masfjordnes/town.js'
import {planting} from '../src/coast/highway/places/masfjordnes/planting.js'
import {laneClearance,paths} from '../src/coast/highway/places/masfjordnes/paths.js'
import {southApron} from '../src/coast/highway/places/masfjordnes/slip.js'
import {southRoad} from '../src/coast/highway/places/masfjordnes/land.js'

async function relief(t){
 const json=file=>JSON.parse(readFileSync(new URL('../'+file,import.meta.url)))
 t.mock.method(globalThis,'fetch',async file=>({ok:true,json:async()=>json(file)}))
 const ctx={coast:new T.Group()}
 await horizon(ctx,createField(json('public/data/masland.json')))
 const geom=ctx.coast.children[0].geometry
 return heights(geom.attributes.position.array,geom.index.array)
}

function drivingLane(x,y,z){
 const {points,ys,w}=southRoad
 let best=(w/2)**2,dy=0
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[A,B]=points[i],dx=A-a,dz=B-b
  const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  const d=(x-a-t*dx)**2+(z-b-t*dz)**2
  if(d<best){
   best=d
   dy=y-ys[i-1]-(ys[i]-ys[i-1])*t
  }
 }
 return dy>.08&&dy<3.4
}

test('Masfjordnes roofs, road clearance, planting and distance tiers follow the fitted terrain',async t=>{
 const height=await relief(t),coast=new T.Group(),{g,finish,update}=batch({coast})
 for(const build of [village,church,shore,waterfront])build({g:g.near(1600),height})
 finish()
 for(const mesh of coast.children){
  const {index,attributes}=mesh.geometry,p=attributes.position
  for(const attribute of Object.values(attributes))assert.ok(attribute.array.every(Number.isFinite))
  assert.ok(index.array.every(i=>i<p.count))
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
   if(drivingLane(x,y,z)||(y>2.15&&southApron(x,z)))assert.fail('Obstruction on road or pier approach at '+[x,y,z].join(', '))
  }
 }
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
 const ids=new Set()
 for(const {id,x,z} of towns){
  assert.ok(!ids.has(id))
  ids.add(id)
  assert.ok(townClearance(x,z))
  if(id===1534773561)continue // The substation belongs to the ferry terminal.
  ray.ray.origin.set(x,90,z)
  const first=ray.intersectObjects(coast.children,false)[0]
  assert.ok(first&&first.point.y>height(x,z)+1.9,'No roof at mapped centre '+id)
 }
 assert.ok(ids.size>=41)
 const gate=paths.find(path=>path.id===608336277).points.at(-1)
 assert.deepEqual(gate,[-1.67,952.94])
 let instances=0
 planting((name,variant,matrix)=>{
  const [x,y,z]=matrix.elements.slice(12,15)
  assert.ok(Number.isFinite(y)&&!occupied(x,z)&&laneClearance(x,z)>0,name)
  instances++
 },height)
 assert.ok(instances>500)
 function count(z,near){
  update({camera:{position:new T.Vector3(0,12,z)},near})
  return coast.children.reduce((n,m)=>m.visible?n+m.geometry.index.count/3:n,0)
 }
 const close=count(966,'high'),distant=count(-130,'high')
 assert.ok(close<200000&&close>50000,'local triangle count '+close)
 assert.ok(distant>0&&distant<close*.2,'distant triangle count '+distant)
 assert.equal(count(-220,'low'),0)
 assert.equal(count(-1000,'high'),0)
})
