import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {waterSystem} from '../src/water.js'
import {drawingScale} from '../src/view.js'
import {finish} from '../src/fjord/optics/finish.js'
import {contactGLSL,contactBody} from '../src/fjord/photo/contact.js'
import {lensGLSL,lensBody} from '../src/fjord/photo/lens.js'
import {transmissionGLSL,transmissionBody} from '../src/fjord/photo/transmission.js'
import {wetGLSL,wetBody} from '../src/fjord/photo/wet.js'
import {build} from '../src/library.js'
import {loadSurfaces} from '../src/surface/maps.js'
import {dress,diveSkin} from '../src/surface/skin.js'

const water=waterSystem()

// A duplicate declaration or a missing Three injection point can silently
// invalidate a material long before the renderer asks WebGL to compile it.
function shaderOrder(source,...chunks){
 let previous=-1
 for(const chunk of chunks){
  const token=chunk.trim(),index=source.indexOf(token)
  assert.ok(index>previous,'Missing or misplaced '+token.slice(0,48))
  assert.equal(source.lastIndexOf(token),index,'Duplicate '+token.slice(0,48))
  previous=index
 }
}

function cameraPass(samples=[],hdr=false){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,16/9,.026,220)
 const size=new T.Vector2(1280,720),draws=[]
 let active=null
 const renderer={
  extensions:{has:name=>hdr&&name==='EXT_color_buffer_float'},
  getContext:()=>({getInternalformatParameter:()=>samples}),
  getDrawingBufferSize:out=>out.copy(size),
  setRenderTarget:target=>{active=target},
  info:{render:{triangles:0}},
  render(object,eye){
   if(eye===camera)draws.push({object,target:active})
  }
 }
 const draw=finish(renderer,water.uniforms)
 function frame(quality,options){
  draws.length=0
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  draw(scene,camera,quality,options)
  assert.equal(active,null)
  assert.equal(draws[0].object,scene)
  if(quality!=='high'){
   assert.equal(water.uniforms.fullPass.value,0)
   assert.equal(draws.length,1)
   assert.equal(draws[0].target,null)
   return
  }
  assert.equal(water.uniforms.fullPass.value,1)
  assert.equal(draws.length,2)
  assert.equal(draws[1].target,null)
  return {target:draws[0].target,screen:draws[1].object.material}
 }
 return {camera,size,frame,renderer,getTarget:()=>active}
}

test('The depth and colour passes stay aligned after a change of quality, aspect or field of view',()=>{
 const {frame,camera,size}=cameraPass()
 function check(){
  const {target,screen}=frame('high'),u=screen.uniforms
  shaderOrder(screen.fragmentShader,'vec3 positionAt(',contactGLSL,'void main(')
  shaderOrder(screen.fragmentShader,'float depthM(',lensGLSL,'void main(',contactBody,lensBody,'#include <colorspace_fragment>')
  assert.deepEqual([target.width,target.height],size.toArray())
  assert.equal(u.rendered.value,target.texture)
  assert.equal(u.zBuffer.value,target.depthTexture)
  assert.deepEqual(u.texel.value.toArray(),[1/size.x,1/size.y])
  assert.deepEqual(u.clip.value.toArray(),[camera.near,camera.far])
  const corner=new T.Vector3(1,1,0).applyMatrix4(camera.projectionMatrixInverse)
  const ray=new T.Vector3(u.metres.value.x,u.metres.value.y,-1)
  assert.ok(ray.distanceTo(corner.divideScalar(-corner.z))<1e-10)
  assert.deepEqual(u.viewToWorld.value,new T.Matrix3().setFromMatrix4(camera.matrixWorld))
 }
 check()
 frame('medium')
 frame('low')
 size.set(563,901)
 camera.aspect=size.x/size.y
 camera.fov=43
 camera.near=.08
 camera.far=100
 camera.rotation.set(-.4,.7,.1)
 check()
})

test('Focus changes take effect immediately and supersampling suspends MSAA for that frame only',()=>{
 const {frame}=cameraPass([4,2],true)
 function lens(options,expectedFocus=0){
  const {target,screen}=frame('high',options)
  assert.equal(target.texture.type,T.HalfFloatType)
  const {x,y}=screen.uniforms.photoLens.value
  if(options?.cinematic){
   assert.ok(y>0&&y<=1)
   assert.equal(x,expectedFocus)
  }else assert.equal(y,0)
  if(options?.supersample>1)assert.equal(target.samples,0)
  else assert.equal(target.samples,4)
  return target
 }
 // Changing samples at a fixed canvas size must still rebuild the attachments.
 let released=0
 lens().addEventListener('dispose',()=>released++)
 lens({cinematic:true,focus:2.75},2.75)
 assert.equal(released,0)
 lens({cinematic:true,supersample:2})
 assert.equal(released,1)
 lens({cinematic:true,focus:.5},.5)
 assert.equal(released,2)
 lens({cinematic:true,focus:NaN})
 lens({cinematic:true,focus:-1})
 lens()
 assert.equal(released,2)
})

test('Large HDR targets skip MSAA and the lens uses the actual supersampling gain after capping',()=>{
 const {frame,size}=cameraPass([4],true)
 function draw(width,height,dpr,requested){
  const {ratio,gain}=drawingScale(width,height,dpr,requested,8192)
  size.set(Math.floor(width*ratio),Math.floor(height*ratio))
  const {screen,target}=frame('high',{cinematic:true,supersample:gain})
  assert.equal(screen.uniforms.photoLens.value.z,gain)
  return target.samples
 }
 assert.equal(draw(2048,2048,1,1),4)
 assert.equal(draw(2049,2048,1,1),0)
 assert.equal(draw(3840,2160,2,2),0)
 assert.equal(draw(2560,1440,1,2),0)
 assert.equal(draw(1280,720,1,1.5),0)
 assert.equal(draw(1280,720,1,1),4)
})

test('A failed high-resolution draw restores the canvas and the next frame can use ordinary detail',()=>{
 const {camera,renderer,getTarget,frame}=cameraPass([4])
 const render=renderer.render
 renderer.render=(scene,eye)=>{
  if(eye===camera&&getTarget())throw Error('abort')
  render(scene,eye)
 }
 assert.throws(()=>frame('high',{cinematic:true,supersample:2}),/abort/)
 assert.equal(getTarget(),null)
 renderer.render=render
 frame('medium')
 const {target}=frame('high')
 assert.equal(target.samples,4)
 assert.equal(target.texture.type,T.UnsignedByteType)
})

test('Cod eyes and thin fins retain separate wetness and transmission masks in both views',async t=>{
 t.mock.method(globalThis,'fetch',async path=>new Response(readFileSync(new URL('../'+path,import.meta.url))))
 await loadSurfaces()
 const cod=dress('cod',build('cod','high'),'high'),part=cod.children[0]
 const guide={...T.ShaderLib.standard,uniforms:{}}
 part.material.onBeforeCompile(guide)
 const dive=water.material(1,cod.userData.size)
 const geometry=part.geometry.clone().applyMatrix4(part.matrixWorld)
 geometry.deleteAttribute('tissue')
 diveSkin('cod',{geometry,material:part.material},cod.userData.size,dive,'high')
 assert.equal(dive.defines.SKIN,1)
 for(const {fragmentShader} of [guide,dive]){
  shaderOrder(fragmentShader,'struct Finish',wetGLSL,'Finish textureSkin(',wetBody,'vec3 platelet(','wetReflection(f,','void main(')
  shaderOrder(fragmentShader,'struct Finish',transmissionGLSL,'void main(')
 }
 shaderOrder(guide.fragmentShader,'void main(','textureSkin(diffuseColor','platelet(finish',transmissionBody,'#include <opaque_fragment>')
 shaderOrder(dive.fragmentShader,'void main(','textureSkin(base','tissueTransmission(coat','platelet(coat','transmit(distanceM)')
 for(const {position:p,tissue} of [part.geometry.attributes,geometry.attributes]){
  assert.equal(tissue.normalized,true)
  const length=cod.userData.size
  let eyes=0,fins=0
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)/length,y=p.getY(i)/length,z=Math.abs(p.getZ(i))/length
   // Select only the outer cornea. The skull extends behind each lens.
   if(Math.hypot(x-.391,y-.016)<.01&&z>.064){
    assert.ok(tissue.getY(i)>.9&&tissue.getZ(i)<.05)
    eyes++
   }
   if(y>.12&&z<.006){
    assert.ok(tissue.getY(i)<.3&&tissue.getZ(i)>.5)
    fins++
   }
  }
  assert.ok(eyes>0&&fins>0)
 }
})
