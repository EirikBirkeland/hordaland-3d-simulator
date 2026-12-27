import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {ids,asset,levelAt,build} from '../src/library.js'
import {heightField,categories,trenchGrid,sites,depthPath} from '../src/sites.js'
import {withVagen} from '../src/bergen-modern.js'
const json=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
const records=Object.keys(categories).filter(k=>k!=='fiction').flatMap(k=>json('research/'+k+'.json'))
test('All species have a field reference and corresponding model',()=>{
 const registered=records.map(s=>s.id==='northern-stone-crab'?'troll-crab':s.id)
 assert.equal(new Set(registered).size,139)
 assert.equal(new Set(records.map(s=>s.latin)).size,139)
 const fiction=json('research/fiction.json')
 assert.deepEqual(fiction.map(s=>s.id),['kvikksolvmonsteret'])
 assert.deepEqual([...registered,'red-wrasse',...fiction.map(s=>s.id)].sort(),ids.slice().sort())
 for(const s of records)assert.ok(s.en&&s.latin&&s.no&&s.habitat&&s.note&&new URL(s.source).protocol==='https:',s.id)
})
test('Near, far and culling boundaries',()=>{
 for(const id of ids){
  assert.equal(levelAt(id,9.99),'high')
  assert.equal(levelAt(id,9.99,'medium'),'medium')
  if(id==='kvikksolvmonsteret'){
   assert.equal(levelAt(id,21.99),'high')
   assert.equal(levelAt(id,22),'medium')
   assert.equal(levelAt(id,30,'low'),'low')
   assert.equal(levelAt(id,38),'low')
   assert.equal(levelAt(id,85.01),null)
   continue
  }
  assert.equal(levelAt(id,10),'low')
  assert.equal(levelAt(id,50),'low')
  assert.equal(levelAt(id,50.01),['minke','orca','fin-whale','humpback','pilot-whale','basking-shark'].includes(id)?'low':null)
  assert.equal(levelAt(id,126),null)
 }
})
test('All site grids align with their coordinate samples',()=>{
 for(const s of sites){
  const d=s.id==='trench'?trenchGrid():json(depthPath(s))
  const {floor}=heightField(d)
  for(let i=0;i<d.rows;i++)for(let j=0;j<d.cols;j++)
   assert.ok(Math.abs(floor(j*100/(d.cols-1)-50,i*100/(d.rows-1)-50)+d.depths[i*d.cols+j])<1e-6)
  for(const [,x,z,,,,depth] of s.spots)assert.ok((depth??1)<-floor(x,z))
 }
})
test('All field meshes have a sensible size and detail progression',()=>{
 for(const id of ids){
  let prev=0
  for(const level of ['low','medium','high']){
   const a=asset(id,level)
   assert.ok(a.triangles>prev&&a.size>0,id+' '+level);prev=a.triangles
   for(const {geometry} of a.parts){
    assert.equal(geometry.attributes.position.count,geometry.attributes.color.count,id)
    assert.ok(geometry.attributes.position.array.every(Number.isFinite))
   }
  }
 }
})
test('Master meshes have additional geometry', {skip:!process.env.MASTER},()=>{
 for(const id of ids){
  let t=0
  build(id,'master').traverse(o=>{
   if(!o.isMesh)return
   const g=o.geometry
   t+=(g.index?.count||g.attributes.position.count)/3
   for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),id)
  })
  assert.ok(t>=30_000,`${id} master has only ${t} triangles`)
  assert.ok(t>asset(id,'high').triangles,id)
 }
})
test('Bergen integration, real file read-only', {skip:!process.env.BERGEN},()=>{
 const read=name=>readFileSync(join(process.env.BERGEN,'public/data',name))
 const host=new Float32Array(gunzipSync(read('heightmap.bin.gz')).buffer)
 const meta=JSON.parse(read('meta.json'))
 const grid=json(depthPath(sites[0])),a=withVagen(host,meta,grid)
 assert.deepEqual(a.shift.toArray(),[-1560,.15,-2142])
 const k=(a.shift.x+meta.half)/2+meta.gridCount*(meta.half+a.shift.z)/2
 assert.ok(Math.abs(a.heights[k]-(-9.60))<.0001)
 assert.notEqual(a.heights[k],host[k])
 assert.ok(a.count>2200)
})
test('Field guide destinations match every seeded dive',async()=>{
 const {locations}=await import('../tools/locations.mjs')
 const reference=await import('../src/locations.js')
 assert.deepEqual(await locations(),reference.locations)
})
test('Master detail follows exactly one nearby specimen and releases on movement',()=>{
 return Promise.all([
  import('../vendor/three/three.module.js'),import('../src/schools.js'),import('../src/water.js')
 ]).then(([T,{shoals},{waterSystem}])=>{
  const life=shoals(waterSystem()),camera=new T.PerspectiveCamera(60,1,.05,150)
  const a=life.add('cod',new T.Matrix4().makeTranslation(0,0,-1))
  const b=life.add('cod',new T.Matrix4().makeTranslation(1,0,-2))
  camera.updateMatrixWorld()
  life.update(camera,0,'high')
  const regular=life.group.children.length
  life.update(camera,0,'high',a)
  assert.equal(a.level,'master')
  assert.equal(b.level,'high')
  assert.ok(life.group.children.length>regular)
  life.update(camera,0,'high')
  assert.equal(life.group.children.length,regular)
  life.update(camera,0,'medium',a)
  assert.equal(a.level,'medium')
  life.dispose()
  assert.equal(life.group.children.length,0)
 })
})
