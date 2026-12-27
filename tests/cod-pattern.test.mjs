import test from 'node:test'
import assert from 'node:assert/strict'
import {asset,build,levels} from '../src/library.js'
import {diveSkin} from '../src/surface/skin.js'
import {waterSystem} from '../src/water.js'
import {modelGLB} from '../tools/export.mjs'

test('The same cod markings survive changes of geometry and swim shader',()=>{
 const water=waterSystem()
 let pigment
 for(const level of levels){
  const model=asset('cod',level),body=model.parts[0]
  const {uv,position}=body.geometry.attributes
  assert.equal(uv.count,position.count)
  assert.ok(uv.array.every(t=>t>=0&&t<=1))
  assert.ok(uv.array.includes(1),'neutral UVs for fins and eyes')
  const mat=water.material(1,model.size)
  diveSkin('cod',body,model.size,mat,level)
  assert.equal(mat.defines.FLANK_MAP,1)
  const map=mat.uniforms.pattern.value
  assert.equal(map,body.material.map)
  pigment??=map.image
  assert.equal(map.image,pigment)
  assert.ok(map.generateMipmaps)
 }
 const {data,width,height}=pigment
 const row=v=>Array.from({length:800},(_,i)=>data[4*(Math.floor(v*height)*width+600+i)+1])
 assert.ok(Math.max(...row(.1))<120,'dark back')
 assert.ok(Math.min(...row(.4))>210,'continuous lateral line')
 assert.ok(Math.max(...row(.5))-Math.min(...row(.5))>100,'mottled flank')
 assert.ok(Math.min(...row(.8))>200,'pale belly')
 assert.equal(data.at(-4),255)
 assert.ok(!asset('saithe','low').parts[0].material.map)
})

test('Cod GLB separates full-length pigment from repeating scale relief',()=>{
 for(const level of ['low','high']){
  const b=modelGLB(build('cod',level),'cod',level)
  const d=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
  const {attributes,material}=d.meshes[0].primitives[0]
  const {pbrMetallicRoughness:pbr,normalTexture}=d.materials[material]
  assert.equal(pbr.baseColorTexture.texCoord??0,0)
  assert.equal(d.accessors[attributes.TEXCOORD_0].count,d.accessors[attributes.POSITION].count)
  if(level==='high'){
   assert.equal(normalTexture.texCoord,1)
   assert.equal(pbr.metallicRoughnessTexture.texCoord,1)
   assert.equal(d.accessors[attributes.TEXCOORD_1].count,d.accessors[attributes.POSITION].count)
  }else assert.equal(d.images.length,1)
 }
})
