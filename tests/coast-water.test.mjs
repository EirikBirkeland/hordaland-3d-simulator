import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {waterSystem} from '../src/water.js'
import {finish} from '../src/fjord/optics/finish.js'
import {coastWater} from '../src/coast/water/index.js'
import {mirrorCamera} from '../src/coast/water/mirror.js'
import {windowCamera} from '../src/coast/water/window.js'

test('Mirrored camera keeps the waterline aligned and clips the submerged half of the scenery',()=>{
 const camera=new T.PerspectiveCamera(61,5120/2160,.026,12000)
 const reflected=new T.PerspectiveCamera(),vp=new T.Matrix4()
 for(const level of [0,.0001,1.75,90])for(const tilt of [-1.56,-.4,0,.43,1.56]){
  camera.position.set(342,level,-416)
  camera.rotation.set(tilt,1.12,-.11,'YXZ')
  mirrorCamera(camera,reflected,vp)
  assert.ok(vp.elements.every(Number.isFinite))
  assert.ok(reflected.position.y<0)
  const shore=new T.Vector4(290,0,-271,1).applyMatrix4(vp)
  const hull=new T.Vector4(290,-.2,-271,1).applyMatrix4(vp)
  const house=new T.Vector4(290,3,-271,1).applyMatrix4(vp)
  assert.ok(Math.abs(shore.z+shore.w)<1e-8)
  assert.ok(hull.z+hull.w<0)
  assert.ok(house.z+house.w>0)
  const axis=camera.getWorldDirection(new T.Vector3())
  const mirrored=reflected.getWorldDirection(new T.Vector3())
  axis.y*=-1
  assert.ok(mirrored.distanceTo(axis)<1e-10)
 }
})

test('At the split the uncovered part of the dome looks straight into the real air view',()=>{
 const camera=new T.PerspectiveCamera(61,.64,.026,220)
 const out=new T.PerspectiveCamera(),vp=new T.Matrix4()
 for(const tilt of [-1.56,0,.34,1.56]){
  camera.position.set(318,-.001,162)
  camera.rotation.set(tilt,-2.1,.07,'YXZ')
  windowCamera(camera,out,vp)
  assert.ok(out.position.y>0&&out.position.y<.04)
  assert.ok(out.far>=12000)
  const axis=camera.getWorldDirection(new T.Vector3())
  const ray=new T.Vector4(axis.x,axis.y,axis.z,0).applyMatrix4(vp)
  assert.ok(ray.w>0&&Math.hypot(ray.x,ray.y)<1e-10)
 }
})

function frameProbe(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,5120/2160,.026,12000)
 const water=waterSystem(),coast=new T.Group(),ground=new T.Group(),life=new T.Group(),marine=new T.Group()
 const subsea=new T.Group(),duplicate=new T.Group()
 duplicate.userData.submergedOnly=true
 ground.add(subsea)
 subsea.add(duplicate)
 const hidden=new T.Group(),sky=water.sky.material
 hidden.visible=false
 camera.layers.enable(29)
 coast.userData.airFog=new T.FogExp2(0x9caeba,.00052)
 scene.add(camera,water.sky,ground,life,marine,hidden,coast)
 const size=new T.Vector2(5120,2160),calls=[]
 let target=null
 const renderer={
  shadowMap:{autoUpdate:true,needsUpdate:true},
  extensions:{has:()=>true},getContext:()=>({getInternalformatParameter:()=>[4,2]}),
  getDrawingBufferSize:out=>out.copy(size),setRenderTarget:t=>{target=t},
  info:{render:{triangles:0}},
  render(root,eye){
   this.info.render.triangles=root===scene?1215:1
   calls.push({root,eye,target,shore:coast.visible,ground:ground.visible,life:life.visible,
    sky:water.sky.visible&&water.sky.material,marine:marine.visible,duplicate:duplicate.visible,shadow:this.shadowMap.autoUpdate,
    fog:scene.fog,particles:eye.layers.isEnabled(29)})
  }
 }
 const dive=finish(renderer,water.uniforms)
 const tide=coastWater(renderer,water,dive)
 function frame(y,tilt,quality='high'){
  camera.position.set(10,y,100)
  camera.rotation.set(tilt,.56,0,'YXZ')
  calls.length=0
  tide.render(scene,camera,quality,{cinematic:true,focus:3},{coast,ground,life,marine,subsea})
  assert.equal(target,null)
  assert.equal(hidden.visible,false)
  assert.ok(ground.visible&&life.visible&&marine.visible&&coast.visible&&water.sky.visible&&duplicate.visible)
  assert.equal(water.sky.material,sky)
  assert.equal(scene.fog,null)
  assert.ok(renderer.shadowMap.autoUpdate&&renderer.shadowMap.needsUpdate)
  assert.equal(renderer.info.render.triangles,1215)
  return calls.filter(c=>!c.eye.isOrthographicCamera)
 }
 return {frame,tide,renderer,coast,sky,camera,size,water,scene,getTarget:()=>target}
}

test('The submerged window keeps its projection until the view needs refreshing',()=>{
 const {frame,tide,water,scene,size}=frameProbe()
 const clock=water.uniforms.clock
 const captures=(y,tilt)=>frame(y,tilt).filter(call=>call.eye.userData.waterCapture).length
 const first=frame(-8,.45)
 const shore=first.at(-1).sky.uniforms
 const vp=shore.shoreVP.value.clone()
 assert.ok(first.some(c=>c.eye.userData.waterCapture))
 clock.value+=.016
 assert.equal(captures(-8,.48),0)
 assert.ok(shore.shoreVP.value.equals(vp))
 assert.ok(shore.shoreAvailable.value)
 assert.equal(captures(-8,.9),1)
 assert.ok(!shore.shoreVP.value.equals(vp))
 clock.value+=.1
 assert.equal(captures(-8,.9),1)
 size.set(1280,720)
 assert.equal(captures(-8,.9),1)
 assert.equal(captures(-.05,.9),1)
 assert.equal(captures(-.05,.9),1)
 frame(.05,0)
 assert.equal(captures(-8,.9),1)
 assert.equal(scene.matrixWorldAutoUpdate,true)
 tide.dispose()
})

test('Only the active side draws in the auxiliary camera and both media share a capped HDR capture',()=>{
 const {frame,tide,coast,sky,camera,size}=frameProbe()
 const [primary,mirror,screen]=frame(1.6,0)
 assert.ok(primary.shore&&primary.life&&primary.ground&&primary.particles)
 assert.ok(!primary.sky&&!primary.marine&&!primary.duplicate)
 assert.ok(mirror.shore&&!mirror.ground&&!mirror.life&&!mirror.marine&&!mirror.sky)
 assert.ok(!mirror.shadow&&!mirror.particles)
 assert.ok(mirror.eye.userData.waterCapture)
 assert.ok(mirror.target.width*mirror.target.height<1_802_000)
 assert.equal(primary.target.samples,0)
 assert.equal(mirror.target.samples,0)
 assert.equal(screen.root.material.uniforms.zBuffer.value,primary.target.depthTexture)
 assert.equal(screen.root.material.uniforms.mirror.value,mirror.target.texture)
 assert.equal(screen.root.material.uniforms.coastDensity.value,coast.userData.airFog.density)
 assert.equal(screen.target,null)
 const [window,sub]=frame(-.05,.1)
 assert.equal(window.target,mirror.target)
 assert.equal(window.fog,coast.userData.airFog)
 assert.ok(window.shore&&!window.ground&&!window.shadow&&!window.particles)
 assert.ok(!sub.shore&&sub.ground&&sub.life&&sub.marine&&sub.sky&&sub.duplicate)
 assert.notEqual(sub.sky,sky)
 assert.equal(sub.sky.uniforms.shore.value,window.target.texture)
 assert.equal(sub.target,primary.target)
 const [level]=frame(-12,0)
 assert.equal(level.sky,sub.sky)
 assert.equal(level.sky.uniforms.shore.value,null)
 assert.equal(frame(-16,-1)[0].sky,sky)
 assert.equal(frame(-132,1)[0].sky,sky)
 assert.equal(frame(4,1.5).length,2) // No reflected scene above the horizon.
 size.set(900,640)
 camera.aspect=size.x/size.y
 camera.updateProjectionMatrix()
 assert.equal(frame(0,0)[0].target.samples,4)
 assert.equal(frame(.002,0,'low')[0].target.samples,0)
 assert.equal(frame(-10,-1,'low').length,1)
 tide.dispose()
})

test('A failed air capture restores the active target, scene visibility and shadow controls',()=>{
 const {frame,tide,renderer,coast,getTarget}=frameProbe()
 const draw=renderer.render
 renderer.render=function(object,camera){
  if(camera.userData.waterCapture)throw Error('capture interrupted')
  draw.call(this,object,camera)
 }
 for(const level of [-.01,1]){
  assert.throws(()=>frame(level,.1),/capture interrupted/)
  assert.equal(getTarget(),null)
  assert.equal(coast.visible,true)
  assert.ok(renderer.shadowMap.autoUpdate&&renderer.shadowMap.needsUpdate)
 }
 renderer.render=draw
 frame(-.1,.7)
 frame(2,-.2)
 tide.dispose()
})

test('Rain draws over the sea with the primary scene depth and stays out of underwater views',()=>{
 const {frame,coast,camera,renderer,water,tide}=frameProbe()
 camera.layers.disable(29)
 const mask=camera.layers.mask
 const rain=coast.userData.rain=new T.Points(new T.BufferGeometry(),
  new T.ShaderMaterial({uniforms:{rainDepth:{value:null}}}))
 rain.layers.set(29)
 coast.add(rain)
 renderer.autoClear=true
 water.uniforms.weatherRain.value=.94
 const [primary,mirror,screen,drops]=frame(1,-.1)
 assert.ok(!primary.particles&&!mirror.particles&&!screen.particles)
 assert.ok(drops.particles)
 assert.equal(drops.root,rain)
 assert.equal(drops.target,null)
 assert.equal(rain.material.uniforms.rainDepth.value,primary.target.depthTexture)
 assert.equal(camera.layers.mask,mask)
 assert.equal(renderer.autoClear,true)
 assert.ok(frame(-.02,.1).every(call=>call.root!==rain))
 tide.dispose()
})
