import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {wreck} from '../src/coast/wreck/index.js'
import {createField} from '../src/coast/terrain/field.js'
import {waterSystem} from '../src/water.js'

test('D/S Masfjord on the Duesund slope, exterior viewpoints and collision',()=>{
 const data=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
 const terrain=createField(data)
 const subsea=new T.Group(),spots=[],water=waterSystem()
 const w=wreck({terrain,subsea,spots,water})
 subsea.updateMatrixWorld()
 const group=subsea.children[0],ship=group.children[0]
 const structure=group.children.filter(o=>o.isMesh)
 assert.equal(structure.length,4)
 let tris=0
 for(const mesh of structure){
  const g=mesh.geometry
  assert.ok(g.index.count>0)
  tris+=g.index.count/3
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
 }
 // The original exterior, tackle and encrusting fauna share four batches.
 assert.ok(tris<255000,`Wreck with all fittings and colonies: ${tris} triangles`)
 assert.ok(group.children[0].geometry.index.count/3<120000)
 const shader={vertexShader:ship.material.vertexShader,fragmentShader:ship.material.fragmentShader}
 ship.material.onBeforeCompile(shader)
 assert.match(shader.vertexShader,/rockLocal=position;/)
 assert.match(shader.fragmentShader,/float rimOxide=/)
 const station=(...p)=>new T.Vector3(...p).applyMatrix4(group.matrixWorld)
 const garden=group.getObjectByName('Masfjord · bloom')
 const draws=garden.children.filter(o=>o.isInstancedMesh)
 const total=()=>draws.reduce((sum,o)=>sum+o.geometry.index.count/3*o.count,0)
 const cost=total()
 assert.ok(draws.length<=12&&draws.reduce((sum,o)=>sum+o.count,0)>1000)
 assert.ok(cost<6200000)
 for(const mesh of draws){
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  assert.ok(mesh.instanceColor.array.every(Number.isFinite))
  const g=mesh.geometry
  for(const k of ['position','normal','color','glow','flex']){
   assert.equal(g.attributes[k].count,g.attributes.position.count)
   assert.ok(g.attributes[k].array.every(Number.isFinite),mesh.name+' '+k)
  }
  assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
 }
 const volume=water.uniforms.wreckGlow.value
 assert.ok(volume.isData3DTexture&&volume.image.data.some(v=>v>0))
 const uv=station(0,0,0).applyMatrix4(water.uniforms.wreckUV.value)
 assert.ok(uv.distanceTo(new T.Vector3(8/52,9/20,.5))<1e-5)
 for(const z of [42,23,7]){
  w.update({camera:{position:station(18,1,z)},air:false,near:'high'})
  if(z===42)assert.ok(total()<cost/2)
  if(z===23)assert.ok(total()<cost)
  if(z===7)assert.equal(total(),cost)
 }
 w.update({camera:{position:station(18,0,85)},air:false,near:'low'})
 assert.ok(!garden.visible)
 w.update({camera:{position:station(18,0,185),userData:{fullRange:true}},air:false,near:'low'})
 assert.ok(group.visible&&garden.visible)
 assert.equal(total(),cost)
 const bow=station(2,3,0),stern=station(34.49,-2.04,0)
 assert.ok(bow.y<-75&&stern.y>-95&&bow.y>stern.y+8)
 for(const x of [8,18,31]){
  const centre=station(x,0,0),foot=station(x,-2.9,0)
  assert.ok(terrain.height(foot.x,foot.z)>foot.y)
  assert.ok(terrain.height(foot.x,foot.z)<foot.y+.85)
  assert.ok(w.contains(...centre.toArray()))
  assert.ok(w.roof(centre.x,centre.z)>centre.y+2)
 }
 assert.equal(w.roof(0,0),-Infinity)
 const p=station(11,0,3),prev=station(11,0,3.5)
 assert.equal(w.constrain(p,prev,.21,terrain.height),true)
 assert.equal(w.contains(...p.toArray(),.21),false)
 assert.deepEqual(spots.map(s=>s.id),['masfjord','wheelhouse','funnel'])
 for(const s of spots){
  const eye=new T.Vector3(s.x,s.y,s.z)
  assert.ok(s.y-terrain.height(s.x,s.z)>.65)
  assert.equal(w.contains(s.x,s.y,s.z,.3),false)
  const axis=new T.Vector3(0,0,-1).applyEuler(new T.Euler(s.tilt*Math.PI/180,-s.heading*Math.PI/180,0,'YXZ'))
  assert.ok(new T.Raycaster(eye,axis,.3,14).intersectObject(ship).length,s.id)
  w.update({camera:{position:eye},air:false,near:'high'})
  assert.ok(group.visible&&group.children.every(o=>o.visible))
  assert.ok(water.uniforms.wreckSpill.value>.99)
 }
 w.update({camera:{position:new T.Vector3(200,0,200)},air:false,near:'low'})
 assert.ok(!group.visible)
 assert.equal(water.uniforms.wreckSpill.value,0)
 w.update({camera:{position:bow},air:false,near:'high'})
 w.dispose()
 assert.equal(water.uniforms.wreckSpill.value,0)
 assert.equal(water.uniforms.wreckGlow.value,null)
})
