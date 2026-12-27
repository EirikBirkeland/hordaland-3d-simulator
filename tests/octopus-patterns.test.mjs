import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from '../src/models/octopus.js'
import {book,initial,looks,octopus,restore,targets,zones} from '../src/octopus/patterns.js'
import {animateOctopus,bindOctopus,designs,holdMotion,updateOctopus} from '../src/octopus/skin.js'

test('Each octopus LOD carries the same ten skin regions, arm paths and protected tissue',()=>{
 for(const level of ['low','medium','high','master']){
  const mesh=build(octopus,level).children[0]
  const {position,octoRegion:r}=mesh.geometry.attributes
  assert.equal(r.count,position.count)
  const skin=zones.map(()=>({min:1,max:0,weight:0,bare:0}))
  for(let i=0;i<r.count;i++){
   const zone=skin[r.getX(i)],path=r.getY(i),weight=r.getZ(i)
   assert.ok(zone&&path>=0&&path<=1&&weight>=0&&weight<=1)
   if(!weight){zone.bare++;continue}
   zone.min=Math.min(path,zone.min)
   zone.max=Math.max(path,zone.max)
   zone.weight+=weight
  }
  for(const [id,s] of skin.entries()){
   assert.ok(s.weight>0)
   if(id<2||level!=='low')assert.ok(s.bare>0)
   if(id>=2)assert.deepEqual([s.min,s.max],[0,1])
  }
  mesh.geometry.dispose()
  mesh.material.dispose()
 }
})

test('First edit leaves every other region natural and grouped changes undo together',()=>{
 const b=book()
 assert.deepEqual(b.current,initial())
 b.preset('3',4)
 assert.deepEqual(b.current.regions.map(r=>r.painted),zones.map((_,i)=>i===3))
 b.apply('arms',s=>s.first.pitch=73)
 b.apply('arms',s=>s.first.pitch=98,false)
 for(const i of targets('arms'))assert.equal(b.current.regions[i].first.pitch,98)
 assert.equal(b.current.regions[0].painted,false)
 b.undo()
 assert.deepEqual(b.current.regions[3],looks[4].style)
 assert.equal(b.current.regions[2].painted,false)
 b.redo()
 assert.equal(b.current.regions[7].first.pitch,98)
 b.clear('3')
 assert.equal(b.current.regions[3].painted,false)
 assert.equal(b.current.regions[2].first.pitch,98)
 b.clear('arms')
 assert.deepEqual(b.current,initial())
 b.enable(true,'1')
 assert.deepEqual(b.current.regions.map(r=>r.painted),zones.map((_,i)=>i===1))
})

test('Quick saves, comparison and reload retain complete independent designs',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
 const b=book(storage)
 assert.equal(b.recall(3),false)
 for(let i=0;i<4;i++){
  b.preset('all',i)
  b.preset('arms',8+i)
  assert.equal(b.store(i),true)
 }
 b.enable(false)
 assert.ok(b.save())
 const restored=book(storage)
 assert.deepEqual(restored.current,b.current)
 restored.enable(true)
 assert.deepEqual(restored.current.regions,b.current.regions)
 for(let i=0;i<4;i++){
  assert.equal(restored.recall(i),true)
  restored.apply('2',s=>s.first.color='#00ffff')
  assert.deepEqual(restored.current.regions[0],looks[i].style)
  assert.deepEqual(restored.current.regions[3],looks[i+8].style)
  assert.deepEqual(restored.slots[i].regions[2],looks[i+8].style)
 }
 assert.equal(restore({regions:[]}),null)
 const malformed=initial()
 Object.assign(malformed.regions[4].second,{color:'red;',pitch:0,shape:300,rate:NaN})
 const safe=restore(malformed).regions[4].second
 assert.equal(safe.color,looks[0].style.second.color)
 assert.equal(safe.pitch,3)
 assert.equal(safe.shape,9)
 assert.equal(safe.rate,0)
 const tab=book({setItem(){throw Error('blocked')}})
 tab.preset('all',7)
 assert.equal(tab.store(0),false)
 assert.equal(tab.recall(0),true)
})

test('Guide and dive share uniform data and motion without updating untouched skin',()=>{
 const guide=bindOctopus({},1),dive=bindOctopus({},1000)
 assert.equal(guide.oPaint.value,dive.oPaint.value)
 assert.notEqual(guide.oMillimetres.value,dive.oMillimetres.value)
 assert.equal(animateOctopus(.1),false)
 designs.preset('9',7)
 updateOctopus()
 assert.ok(guide.oOn.value)
 for(let i=0;i<10;i++)assert.equal(dive.oPaint.value[36*i+3],i===9?1:0)
 assert.ok(animateOctopus(.25))
 holdMotion(true)
 assert.equal(animateOctopus(.5),false)
 assert.equal(guide.oTime.value,.25)
 holdMotion(false)
 for(const [i,look] of looks.entries()){
  designs.preset('all',i)
  updateOctopus()
  assert.ok(guide.oPaint.value.every(Number.isFinite))
  assert.equal(dive.oPaint.value[8],look.style.first.shape)
  assert.equal(dive.oPaint.value[20],look.style.second.shape)
 }
 designs.reset()
 updateOctopus()
 assert.equal(guide.oOn.value,false)
 assert.equal(animateOctopus(.1),false)
})
