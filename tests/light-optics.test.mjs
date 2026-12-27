import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {plankton,waterSystem} from '../src/water.js'
import {finish} from '../src/fjord/optics/finish.js'
import {sunPass} from '../src/fjord/optics/sun.js'
import {updateWeather} from '../src/fjord/optics.js'
import {coastWater} from '../src/coast/water/index.js'
import {render} from '../src/coast/wildlife/render.js'
import {asset,build} from '../src/library.js'
import {anatomy} from '../src/surface/anatomy.js'
import {loadSurfaces} from '../src/surface/maps.js'
import {dress} from '../src/surface/skin.js'

test('Suspended matter has repeatable positions, slow settling and buoyant grains',()=>{
 const {position,grain,driftShape}=plankton().geometry.attributes
 const repeat=plankton().geometry.attributes
 for(const [key,attr] of Object.entries({position,grain,driftShape})){
  assert.equal(attr.count,position.count)
  assert.deepEqual(attr.array,repeat[key].array)
 }
 let rises=false,sinks=false
 for(let i=0;i<position.count;i++){
  const speed=driftShape.getX(i),aspect=driftShape.getY(i)
  assert.ok(Math.abs(speed)<.003&&aspect>=0&&aspect<=1)
  rises||=speed>0
  sinks||=speed<0
  const radius=grain.getX(i)
  assert.ok(grain.getZ(i)>0)
  assert.ok(Math.max(Math.abs(position.getX(i)),Math.abs(position.getY(i)),Math.abs(position.getZ(i)))<=radius)
 }
 assert.ok(rises&&sinks)
})

test('Particle and clarity controls can stop and resume the same cloud while paused',()=>{
 const {uniforms:u}=waterSystem(),cloud=plankton(u)
 const {geometry,material}=cloud,p=material.uniforms
 assert.equal(material.depthWrite,false)
 assert.equal(cloud.frustumCulled,false)
 for(const key of ['clock','field','clarity','causticGain'])assert.equal(p[key],u[key],key)
 u.clock.value=317
 const count=geometry.attributes.position.count
 for(const [density,clarity,height,expected] of [[.2,.6,720,count],[0,.6,720,0],[.2,1,900,0],[.2,.96,1440,count]]){
  p.density.value=density
  u.clarity.value=clarity
  cloud.onBeforeRender({getDrawingBufferSize:v=>v.set(1920,height)})
  assert.equal(geometry.drawRange.count,expected)
  assert.equal(p.screenHeight.value,height)
  assert.equal(p.density.value,density)
  assert.equal(u.clock.value,317)
 }
})

test('The shared caustic texture retains gradation in the brightest wave crossings',()=>{
 const {data}=waterSystem().uniforms.field.value.image
 const highlights=new Set()
 for(let i=3;i<data.length;i+=4)if(data[i]>192)highlights.add(data[i])
 assert.ok(highlights.size>16)
 assert.ok(!highlights.has(255))
})

test('A shared shadow caster tracks its light camera and is released with its source',()=>{
 const water=waterSystem(),u=water.uniforms,scene=new T.Scene(),camera=new T.PerspectiveCamera()
 const material=water.material(1),a=new T.Mesh(new T.BoxGeometry(),material),b=a.clone()
 const bell=new T.Mesh(a.geometry,water.material(4,1,{}))
 scene.add(a,b,bell)
 let target,caster,disposed=0,passes=0
 const draw=sunPass({
  setRenderTarget:t=>{target=t},
  render(root,light){
   passes++
   assert.equal(bell.visible,false)
   assert.notEqual(a.material,material)
   assert.equal(a.material,b.material)
   if(!caster){
    caster=a.material
    caster.addEventListener('dispose',()=>disposed++)
   }
   assert.equal(a.material,caster)
   const point=camera.position.clone().add(new T.Vector3(.6,-1,-3))
   const projected=point.clone().applyMatrix4(u.solar.value)
   assert.ok(projected.distanceTo(point.project(light))<1e-10)
   assert.equal(target.depthTexture.compareFunction,T.LessEqualCompare)
  }
 },u)
 for(const quality of ['high','medium','high']){
  camera.position.add(new T.Vector3(11,-3,5))
  draw(scene,camera,quality)
  assert.equal(bell.visible,true)
  assert.equal(disposed,0)
 }
 assert.equal(passes,3)
 material.dispose()
 assert.equal(disposed,1)
})

test('Live ray and caustic controls survive changes of weather, quality and surface view',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1.5,.03,220)
 const water=waterSystem(),u=water.uniforms,coast=new T.Group()
 const fish=new T.Mesh(new T.BoxGeometry(),water.material(1))
 scene.add(coast,water.sky,fish)
 let surface,screen
 const renderer={
  extensions:{has:()=>false},getContext:()=>({getInternalformatParameter:()=>[]}),
  getDrawingBufferSize:v=>v.set(960,640),setRenderTarget(){},info:{render:{triangles:0}},
  render(object,eye){
   if(eye!==camera)return
   if(object===scene)surface=water.sky.material
   else screen=object.material
  }
 }
 const tide=coastWater(renderer,water,finish(renderer,u))
 camera.position.y=-5
 for(const [quality,pitch,weather,rays,caustics] of [
  ['high',.9,'clear',0,1.7],['medium',-.9,'storm',.6,0],['high',-.9,'rain',1.2,.4]
 ]){
  surface=screen=null
  camera.rotation.x=pitch
  u.rayGain.value=rays
  u.causticGain.value=caustics
  updateWeather(u,52,1,weather)
  tide.render(scene,camera,quality,{},{coast})
  assert.equal(surface===water.sky.material,pitch<0)
  const materials=[surface,fish.material]
  if(quality==='high')materials.push(screen)
  for(const {uniforms} of materials){
   assert.equal(uniforms.rayGain.value,rays)
   assert.equal(uniforms.weatherDirect,u.weatherDirect)
  }
  assert.equal(fish.material.uniforms.causticGain.value,caustics)
 }
 tide.dispose()
})

test('Plaice tail webs and skate wing tips transmit more light than the trunk',()=>{
 for(const id of ['plaice','thornback-ray']){
  const {size,parts}=asset(id,'high')
  let edge=0,core=0,edgeCount=0,coreCount=0
  for(const part of parts){
   const p=part.geometry.attributes.position,tissue=anatomy(id,part,size)
   for(let i=0;i<p.count;i++){
    const x=p.getX(i)/size,z=Math.abs(p.getZ(i)/size)
    if(id==='plaice'?x<-.42:z>.32){
     if(id==='plaice')assert.equal(tissue.getX(i),0,'scales on tail web')
     edge+=tissue.getZ(i)
     edgeCount++
    }else if(Math.abs(x)<.08&&z<.04){
     core+=tissue.getZ(i)
     coreCount++
    }
   }
  }
  assert.ok(edgeCount&&coreCount,id)
  assert.ok(edge/edgeCount>core/coreCount+.25,id)
 }
})

test('Coastal batches and the field guide restrict scale reflections to scaled fish',async t=>{
 t.mock.method(globalThis,'fetch',async path=>new Response(readFileSync(new URL('../'+path,import.meta.url))))
 await loadSurfaces()
 const water=waterSystem(),camera=new T.PerspectiveCamera()
 camera.position.y=-5
 camera.updateMatrixWorld()
 for(const [id,scales] of [['herring',1],['plaice',1],['thornback-ray',0],['edible-crab',0],['moon-jelly',0]]){
  const guide=dress(id,build(id,'high'),'high')
  guide.traverse(mesh=>{
   if(!mesh.isMesh)return
   const shader={...T.ShaderLib.standard,uniforms:{}}
   mesh.material.onBeforeCompile(shader)
   assert.equal(shader.uniforms.scaleCoverage.value,scales,id)
  })
  const subsea=new T.Group(),life=render({subsea,water})
  const animal=life.add(id,0,-5,-1.3)
  life.update({camera,clock:10,near:'high',detailMeters:10})
  assert.equal(life.visible,1,id)
  let parts=0
  subsea.traverseVisible(mesh=>{
   if(!mesh.isInstancedMesh)return
   parts++
   assert.equal(mesh.material.uniforms.scaleCoverage.value,scales,id)
   assert.equal(mesh.material.uniforms.rayGain,water.uniforms.rayGain,id)
  })
  assert.ok(parts>0,id)
  animal.absent=true
  life.update({camera,clock:10,near:'high',detailMeters:10})
  assert.equal(life.visible,0,id)
  life.dispose()
 }
})
