import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {mussel} from '../src/fjord/colonies/mussel.js'
import {limpet} from '../src/fjord/colonies/limpet.js'
import {anemone} from '../src/fjord/colonies/anemone.js'
import {hydroid} from '../src/fjord/colonies/hydroid.js'
import {shrimpModel} from '../src/fjord/colonies/shrimp-model.js'

function checkMesh(g,limit,shell,label){
 const {position,normal,color}=g.attributes
 for(const a of [position,normal,color]){
  assert.equal(a?.itemSize,3,label)
  assert.equal(a.count,position.count,label)
  assert.ok(a.array.every(Number.isFinite),label)
 }
 assert.ok(color.array.every(c=>c>=0),label+' pigment')
 const a=new Vector3(),b=new Vector3(),c=new Vector3()
 for(let i=0;i<position.count;i++)
  assert.ok(Math.abs(a.fromBufferAttribute(normal,i).lengthSq()-1)<1e-5,label+' normal '+i)
 const indices=g.index.array,triangles=indices.length/3
 assert.ok(Number.isInteger(triangles)&&triangles>0&&triangles<=limit,label+' triangles '+triangles)
 assert.ok(indices.every(i=>i>=0&&i<position.count),label+' index')
 const edges=new Set()
 let volume=0
 for(let i=0;i<indices.length;i+=3){
  a.fromBufferAttribute(position,indices[i])
  b.fromBufferAttribute(position,indices[i+1]).sub(a)
  c.fromBufferAttribute(position,indices[i+2]).sub(a)
  const face=b.cross(c)
  assert.ok(face.lengthSq()>1e-16,label+' collapsed triangle '+i/3)
  if(!shell)continue
  volume+=face.dot(a)/6
  for(let j=0;j<3;j++){
   const from=indices[i+j],to=indices[i+(j+1)%3]
   edges.add(from*position.count+to)
  }
 }
 // Even a gaping mussel has a continuous surface around the mantle.
 if(shell){
  assert.equal(edges.size,indices.length,label+' repeated directed edge')
  for(const k of edges){
   const from=Math.floor(k/position.count),to=k%position.count
   assert.ok(edges.has(to*position.count+from),label+' open shell')
  }
  assert.ok(volume>0,label+' inside-out shell')
 }
}

const budgets=[[mussel,60],[limpet,90],[anemone,260],[hydroid,170],[shrimpModel,600]]
for(const [build,limit] of budgets)test(build.name+' has repeatable, correctly scaled colony geometry',()=>{
 const shell=build===mussel||build===limpet
 const first=build(random(0))
 for(const seed of [0,1580,69497,0xffffffff]){
  const label=build.name+' seed '+seed,g=build(random(seed))
  checkMesh(g,limit,shell,label)
  if(seed===0){
   for(const key of ['position','normal','color'])
    assert.deepEqual(g.attributes[key].array,first.attributes[key].array,label)
   assert.deepEqual(g.index.array,first.index.array,label)
  }else{
   // The shrimp keeps fixed joints for animation and varies in colour.
   const key=build===shrimpModel?'color':'position'
   assert.notDeepEqual(g.attributes[key].array,first.attributes[key].array,label)
  }
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  const width=max.x-min.x,depth=max.z-min.z
  assert.ok(min.x<0&&max.x>0&&min.z<0&&max.z>0,label+' horizontal centre')
  assert.ok(min.y>=-.1&&min.y<=0&&max.y>.18,label+' attachment to rock')
  if(shell){
   assert.ok(Math.abs(width-1)<1e-5,label+' shell length')
   assert.ok(build===mussel?depth>.35&&depth<.6:depth>.7&&depth<.95,label+' shell outline')
  }else if(build===anemone){
   assert.ok(width>.7&&width<1.05&&depth>.7&&depth<1.05,label+' crown')
   assert.ok(max.y>.36&&max.y<.6,label+' tentacles')
  }else if(build===hydroid){
   assert.ok(Math.abs(max.y-1)<1e-5,label+' shoot height')
   assert.ok(min.x<-.25&&max.x>.25,label+' flanking shoots')
  }else if(build===shrimpModel){
   // Measure tail to rostrum on the centreline, excluding the antennae.
   const p=g.attributes.position
   let tip=-Infinity
   for(let i=0;i<p.count;i++)if(Math.abs(p.getZ(i))<1e-5)tip=Math.max(tip,p.getX(i))
   assert.ok(Math.abs(min.x+.5)<1e-5&&Math.abs(tip-.5)<1e-5,label+' body length')
   assert.ok(max.x>1&&min.y===0,label+' antennae and feet')
  }
 }
})

test('Striped shrimp store one pose and visibility value per instance',()=>{
 const {pose,presence}=shrimpModel(random(1580),7).attributes
 assert.ok(pose.isInstancedBufferAttribute&&presence.isInstancedBufferAttribute)
 assert.equal(pose.itemSize,4)
 assert.equal(presence.itemSize,1)
 assert.equal(pose.count,7)
 assert.equal(presence.count,7)
 assert.ok(pose.array.every(v=>v===0)&&presence.array.every(v=>v===1))
})
