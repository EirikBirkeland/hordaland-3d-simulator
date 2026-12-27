import test from 'node:test'
import assert from 'node:assert/strict'
import {asset,family,ids} from '../src/library.js'
import {anatomy} from '../src/surface/anatomy.js'
import {bindMotion} from '../src/fjord/articulation.js'
import {Matrix4,PerspectiveCamera,Vector3} from '../vendor/three/three.module.js'
import {shoals} from '../src/schools.js'
import {waterSystem} from '../src/water.js'
import {swim} from '../src/fjord/helm/fish.js'
import rabbitfish from '../src/species/rabbitfish.js'

const free=new Set(['swimmers','cold','deepfish','eels','gadoids','pelagic','silvers','twilight','wrasse'])
const material=()=>({defines:{},uniforms:{}})

function check(id,level){
 const {parts,size}=asset(id,level)
 const count=[0,0,0,0,0,0]
 for(const part of parts){
  const g=part.geometry,p=g.attributes.position,m=material()
  // Same input as the dive skin pass and the medium untextured pass.
  if(level!=='medium')g.setAttribute('tissue',anatomy(id,part,size))
  bindMotion(m,id,part,size,level)
  assert.equal(m.defines.FISH_MOTION,1)
  const {ventilation,kinetics}=m.uniforms
  assert.ok(ventilation.value.toArray().every(v=>Number.isFinite(v)&&v>0))
  assert.ok(kinetics.value.toArray().every(Number.isFinite))
  const weights=g.attributes.fishWeights
  assert.equal(weights.normalized,true)
  assert.equal(weights.array.byteLength,p.count*4)
  bindMotion(material(),id,part,size,level)
  assert.equal(g.attributes.fishWeights,weights)
  for(let i=0;i<p.count;i++){
   const side=p.getZ(i)>0?1:0
   const eye=weights.getX(i),jaw=weights.getY(i),gill=weights.getZ(i),muscle=weights.getW(i)
   if(eye>0)assert.equal(jaw+gill+muscle,0,id+' eye socket')
   if(jaw>0)assert.ok(p.getX(i)>size*kinetics.value.x,id+' jaw behind hinge')
   if(muscle>0)assert.ok(p.getX(i)<size*(.5-kinetics.value.z),id+' skull contraction')
   if(eye>.5)count[side]++
   if(jaw>.5)count[2]++
   if(gill>.5)count[3+side]++
   if(muscle>.5)count[5]++
  }
 }
 assert.ok(count.every(n=>n>=2),id+' '+level+' left/right eye, jaw, gills and muscle '+count)
}

test('Each swimmer has anchored eye sockets, a jaw hinge and bilateral gill weights',()=>{
 for(const id of ids)if(free.has(family(id))){
  check(id,'medium')
  check(id,'high')
 }
})

test('Master detail keeps both eyes on joined pelagic meshes and detached grenadier orbits',()=>{
 check('herring','master')
 check('grenadier','master')
})

test('Each wolffish canine remains attached to one jaw from root to tip',()=>{
 for(const level of ['medium','high','master']){
  const {size,parts:[part]}=asset('wolffish',level)
  bindMotion(material(),'wolffish',part,size,level)
  const {userData:{canines},attributes:{fishWeights}}=part.geometry
  assert.equal(canines.length,level==='medium'?8:16)
  for(const {first,end,lower} of canines){
   assert.ok(end>first+1)
   for(let i=first;i<end;i++)assert.equal(fishWeights.getY(i),lower?1:0)
  }
 }
})

test('A fanning rabbitfish has room to bank under the surface',()=>{
 const a={id:'rabbitfish',profile:rabbitfish,length:1.13,scale:1,speed:0,pose:[0,.039,1,1],
  heading:0,pitch:0,bank:0,pos:new Vector3(0,-1.9,0),vel:new Vector3(),mat:new Matrix4(),
  pilot:{turn:1,act:true,rise:1}}
 const effect={pitch:0,roll:0,fin:1,beat:1,bend:1}
 for(let i=0;i<480;i++){
  if(i===210)a.pilot.rise=0
  swim(a,1/30,()=>-320,{x:0,y:0,z:0},effect,{x:0,z:0})
  assert.ok(-a.pos.y>=.31*a.length)
 }
 assert.ok(a.pos.y>-.4&&a.pose[3]>1.9)
})

test('Distant fish and animals with their own motion do not acquire the rig',()=>{
 for(const id of ids){
  const m=material()
  bindMotion(m,id,null,1,free.has(family(id))?'low':'high')
  assert.deepEqual(m,material())
 }
})

test('A swallow stays with its hunter after another fish leaves the draw batch',()=>{
 const scene=shoals(waterSystem()),camera=new PerspectiveCamera(61,1,.026,110)
 const first=scene.add('cod',new Matrix4().makeTranslation(.75,0,-4))
 const hunter=scene.add('cod',new Matrix4().makeTranslation(-.75,0,-4))
 camera.updateMatrixWorld()
 hunter.lastMeal=2
 function ages(t,quality){
  scene.update(camera,t,quality)
  const mesh=scene.group.children.find(m=>m.visible)
  const gulp=mesh.geometry.attributes.gulp
  assert.ok(gulp.isInstancedBufferAttribute&&gulp.version>0)
  return [...gulp.array.slice(0,mesh.count)]
 }
 try{
  assert.deepEqual(ages(2.125,'medium'),[10,.125])
  first.absent=true
  assert.deepEqual(ages(2.25,'medium'),[.25])
  assert.deepEqual(ages(2.25,'high'),[.25])
  first.absent=false
  assert.deepEqual(ages(2.5,'high'),[10,.5])
 }finally{scene.dispose()}
})
