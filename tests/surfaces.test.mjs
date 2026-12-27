import {test,before} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import * as T from '../vendor/three/three.module.js'
import {build,ids} from '../src/library.js'
import {loadSurfaces,maps} from '../src/surface/maps.js'
import {recipe,skinTiles} from '../src/surface/recipes.js'
import {diveSkin,dress} from '../src/surface/skin.js'
import {waterSystem} from '../src/water.js'
const source=name=>new URL('../'+name,import.meta.url)
const raw=tile=>readFileSync(source('public/skin/'+tile+'.bin'))
const names=[...skinTiles(),'bed_sand','bed_rock']

before(async()=>{
 // Use the production decoder and browser-compatible streams for local files.
 const original=globalThis.fetch
 try{
  globalThis.fetch=async p=>new Response(readFileSync(source(p)))
  await loadSurfaces()
 }finally{globalThis.fetch=original}
})
test('Every model references a baked, repeating material',()=>{
 assert.equal(skinTiles().length,30)
 assert.deepEqual(names.map(t=>t+'.bin').sort(),readdirSync(source('public/skin')).sort())
 for(const id of ids){
  const r=recipe(id)
  assert.ok(r&&r.repeats>0&&r.bump>0&&r.strength>0,id)
  assert.ok([...r.bright,...r.dark,r.pearl,r.scatter].every(x=>x>=0&&x<=1),id)
 }
 for(const name of names){
  const {map,normal}=maps(name)
  assert.equal(map.wrapS,T.RepeatWrapping)
  assert.equal(map.wrapT,T.RepeatWrapping)
  assert.equal(map.generateMipmaps,true)
  assert.ok(Buffer.from(map.image.data).equals(inflateSync(raw(name))),name)
  if(!normal)assert.ok(name.startsWith('bed_'))
  else {
   const {data,width,height}=normal.image
   assert.equal(width, height)
   assert.equal(data.length,2*width*width)
   assert.ok(data.some(v=>v<115)&&data.some(v=>v>141),name)
  }
 }
})
test('Field guide and animated meshes share maps and masks at high detail',()=>{
 const water=waterSystem()
 for(const id of ids){
  const model=dress(id,build(id,'high'),'high')
  model.traverse(mesh=>{
   if(!mesh.isMesh)return
   const g=mesh.geometry,mat=mesh.material
   const stub={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
   mat.onBeforeCompile(stub)
   assert.ok(stub.fragmentShader.includes('Finish finish=textureSkin('),id)
   assert.ok(stub.vertexShader.includes('placeSkin(mat3(modelViewMatrix))'),id)
   for(const key of ['tissue','shelter']){
    assert.equal(g.attributes[key].count,g.attributes.position.count,id)
    assert.ok(g.attributes[key].normalized,id)
   }
   const part={geometry:g.clone().applyMatrix4(mesh.matrixWorld),material:mat,name:mesh.name}
   part.geometry.deleteAttribute('tissue')
   part.geometry.deleteAttribute('shelter')
   const dive=water.material(1,model.userData.size)
   diveSkin(id,part,model.userData.size,dive,'high')
   assert.equal(dive.defines.SKIN,1,id)
   for(const key of ['surfaceData','surfaceGradient'])assert.ok(dive.uniforms[key].value===stub.uniforms[key].value,id)
   const scale=mesh.matrixWorld.getMaxScaleOnAxis()
   assert.ok(Math.abs(stub.uniforms.weave.value.x-scale*dive.uniforms.weave.value.x)<.0001,id)
   const a=g.attributes.tissue.array,b=part.geometry.attributes.tissue.array
   assert.ok(a.every((v,i)=>Math.abs(v-b[i])<=1),id)
  })
 }
})
test('Crab master has local shadow, protected lenses and textured cuticle',()=>{
 const obj=dress('edible-crab',build('edible-crab','master'),'master')
 const {shelter,tissue}=obj.children[0].geometry.attributes
 assert.ok(shelter.array.every(x=>x>=128))
 assert.ok(shelter.array.some(x=>x<205)&&shelter.array.some(x=>x>250))
 let eye=0,shield=0
 for(let i=0;i<tissue.count;i++){
  if(tissue.getY(i)>.8&&tissue.getX(i)<.05)eye++
  if(tissue.getX(i)>.96)shield++
 }
 assert.ok(eye>100&&shield>10000)
 const low=dress('edible-crab',build('edible-crab','low'),'low')
 assert.ok(!low.children[0].geometry.hasAttribute('tissue'))
})
test('Scales stay on the cod flank and off its dorsal fin',()=>{
 for(const level of ['high','master']){
  const group=dress('cod',build('cod',level),level)
  const {position,tissue}=group.children[0].geometry.attributes
  let flank=0,web=0
  for(let i=0;i<position.count;i++){
   const x=position.getX(i)/group.userData.size
   const y=position.getY(i)/group.userData.size
   const z=Math.abs(position.getZ(i))/group.userData.size
   if(y>.12&&z<.006){
    assert.equal(tissue.getX(i),0,level+' dorsal web')
    web++
   }
   if(Math.abs(x)<.05&&Math.abs(y)<.025&&z>.038&&tissue.getX(i)>.95)flank++
  }
  assert.ok(web&&flank,level+' missing sample')
 }
})
