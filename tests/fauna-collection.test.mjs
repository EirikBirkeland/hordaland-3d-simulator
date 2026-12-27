import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {fauna,ids} from '../src/models/fauna.js'
import {asset,rangeFor} from '../src/library.js'
import {profiles} from '../src/species/index.js'
import {categories} from '../src/sites.js'
import {recipe} from '../src/surface/recipes.js'
import {locations} from '../src/locations.js'
import {motionWeights} from '../src/fjord/articulation/weights.js'
import {shoals} from '../src/schools.js'
import {waterSystem} from '../src/water.js'
import {pilotInvertebrate,releaseInvertebrate} from '../src/fjord/helm/invertebrates.js'

const read=file=>readFileSync(new URL('../research/'+file,import.meta.url),'utf8')
const records=Object.keys(categories).flatMap(group=>JSON.parse(read(group+'.json')))

test('The second collection has 32 documented, distinct species in live dives',()=>{
 const fresh=records.filter(r=>r.edition===2)
 assert.equal(fresh.length,32)
 assert.deepEqual(fresh.map(r=>r.id).sort(),ids.slice().sort())
 const notes=read('fauna.md')
 for(const r of fresh){
  assert.equal(records.filter(s=>s.latin===r.latin).length,1,r.latin)
  assert.ok(locations[r.id]?.length,r.id)
  assert.ok(recipe(r.id),r.id)
  assert.equal(new URL(r.photo).protocol,'https:')
  assert.ok(notes.includes('`'+r.id+'`')&&notes.includes(r.photo),r.id)
  if(profiles[r.id])assert.equal(profiles[r.id].photo,r.photo,r.id)
 }
 assert.equal(rangeFor('basking-shark'),125)
 assert.equal(rangeFor('porbeagle'),50)
})

test('New models preserve scale and pigmentation from silhouette to close inspection',()=>{
 for(const [id,family] of fauna){
  let count=0,L
  for(const level of ['low','medium','high','master']){
   const mesh=asset(id,level)
   const label=id+' '+level
   assert.equal(mesh.parts.length,1,label)
   const {geometry:g}=mesh.parts[0]
   const {position,color,normal}=g.attributes
   assert.equal(position.count,color.count,label)
   assert.ok(g.index.array.every(i=>i<position.count),label)
   assert.ok([normal,color,position].every(v=>v.array.every(Number.isFinite)),label)
   assert.ok(color.array.some(v=>v>.17)&&color.array.some(v=>v<.09),label)
   assert.ok(mesh.triangles>count,label)
   if(level==='master')assert.ok(mesh.triangles>30000,label)
   if(level==='low')assert.ok(mesh.triangles<650,label)
   count=mesh.triangles
   L??=mesh.size
   assert.equal(mesh.size,L,label)
   g.computeBoundingBox()
   const span=g.boundingBox.getSize(new T.Vector3())
   assert.ok(Math.max(...span.toArray())>.66*L&&Math.max(...span.toArray())<1.85*L,label)
   if(family!=='swimmers'||level==='low')continue
   assert.equal(profiles[id].id,id,label)
   const weights=motionWeights(id,mesh.parts[0],mesh.size,level)
   // Each side of the animal has its own breathing and eye movements.
   const present=new Set()
   for(let i=0;i<weights.count;i++){
    const side=position.getZ(i)>0?1:0
    if(weights.getX(i)>.5)present.add(1+side)
    if(weights.getY(i)>.5)present.add(3)
    if(weights.getZ(i)>.5)present.add(4+side)
    if(weights.getW(i)>.5)present.add(6)
   }
   assert.equal(present.size,6,label+' active channels '+[...present].sort())
  }
 }
})

test('Tube anemones respond only to a physical visitor and preserve the withdrawal on pause',()=>{
 const life=shoals(waterSystem()),eye=new T.PerspectiveCamera(61,1,.01,12)
 const tube=life.add('burrowing-anemone',new T.Matrix4().makeTranslation(0,-3,0))
 eye.position.set(0,-2.9,.08)
 eye.lookAt(tube.pos)
 eye.updateMatrixWorld()
 try{
  life.update(eye,1,'low')
  assert.equal(tube.pose[3],0)
  life.update(eye,1.25,'low',null,true)
  assert.ok(tube.pose[3]>.64)
  const saved=tube.pose.slice()
  life.update(eye,1.25,'medium')
  assert.deepEqual(tube.pose,saved)
  life.update(eye,8,'low')
  assert.ok(tube.pose[3]<.1)
 }finally{life.dispose()}
})

test('New invertebrate actions release the original anchor or settle the mobile animal',()=>{
 const life=shoals(waterSystem())
 try{
  for(const [id,family] of fauna){
   if(family==='swimmers')continue
   const a=life.add(id,new T.Matrix4().makeTranslation(0,-3,0))
   const pose=a.pose,anchor=a.mat.clone()
   a.pilot={drive:.5,rise:1,turn:.37,act:true}
   pilotInvertebrate(a,1,.12,{}, {bed:()=>-3})
   assert.ok(a.pilot.label&&!a.pilot.label.includes('undefined'),id)
   assert.ok(a.pose[2]<0&&a.pose[3]>0,id)
   const fixed=a.pilot.fixed
   releaseInvertebrate(a,1)
   delete a.pilot
   a.move(8)
   assert.equal(a.pose,pose,id)
   if(fixed)assert.deepEqual(a.mat.elements,anchor.elements,id)
   assert.ok(a.mat.elements.every(Number.isFinite),id)
  }
 }finally{life.dispose()}
})
