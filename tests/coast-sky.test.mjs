import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {sky} from '../src/coast/sky/index.js'
import {forecast} from '../src/fjord/weather/forecast.js'
import {shadows} from '../src/coast/sky/shadows.js'

test('nearby boats get matching shadows between the normal coast updates',()=>{
 const camera=new T.PerspectiveCamera(),sun=new T.DirectionalLight()
 const main=new T.Object3D(),shadowMap={}
 const ctx={renderer:{shadowMap},boats:{vessels:[{main,length:6.7}]}}
 const pass=shadows(ctx,sun,{sunDir:new T.Vector3(-.41,.84,.36).normalize(),occlusion:0})
 const update=clock=>{
  shadowMap.needsUpdate=false
  pass.update({camera,clock,air:true,near:'high'})
  return shadowMap.needsUpdate
 }
 assert.equal(update(0),true)
 assert.equal(update(.008),true)
 assert.equal(update(.008),false)
 main.position.x=90
 assert.equal(update(.016),false)
 assert.equal(update(.04),true)
 pass.dispose()
})

test('Air lighting follows the dive clock and leaves the original fog and shadows intact on exit',()=>{
 const camera=new T.PerspectiveCamera(),coast=new T.Group(),scene=new T.Scene()
 const originalFog=new T.Fog(0x224477,1,80)
 scene.fog=originalFog
 scene.add(coast)
 const shadowMap={enabled:false,autoUpdate:true,needsUpdate:false,type:T.BasicShadowMap}
 const originalMap={...shadowMap}
 const renderer={shadowMap,capabilities:{maxTextureSize:2048}}
 const air=sky({camera,coast,scene,renderer})
 const sun=coast.children.find(o=>o.isDirectionalLight)
 const fill=coast.children.find(o=>o.isHemisphereLight)
 const {airFog,airZenith,rain}=coast.userData
 const clear={camera,air:true,near:'high',clock:7,weather:forecast(7,1,'clear')}
 camera.position.set(344,1.65,125)
 air.update(clear)
 assert.equal(scene.fog,airFog)
 assert.equal(rain.visible,false)
 assert.ok(shadowMap.enabled&&shadowMap.needsUpdate&&sun.castShadow)
 assert.ok(sun.shadow.mapSize.x<=renderer.capabilities.maxTextureSize)
 const direction=sun.position.clone().sub(sun.target.position).normalize()
 assert.ok(direction.distanceTo(new T.Vector3(-.85,.49,.23).normalize())<1e-8)
 assert.equal(coast.userData.airSun,air.state.sunDir)
 const direct=sun.intensity,diffuse=fill.intensity,haze=airFog.density
 shadowMap.needsUpdate=false
 air.update({...clear,paused:true,sun:0,ambient:.5})
 assert.equal(sun.intensity,0)
 assert.equal(fill.intensity,diffuse*.5)
 assert.equal(shadowMap.needsUpdate,false)

 const storm={...clear,weather:forecast(7,1,'storm')}
 air.update(storm)
 assert.ok(airFog.density>haze&&sun.intensity<direct)
 assert.equal(air.state.rain,storm.weather.rain)
 assert.equal(airZenith,air.state.zenith)
 assert.ok(rain.visible&&rain.geometry.instanceCount>0)
 assert.ok(!camera.layers.test(rain.layers)&&rain.layers.isEnabled(29))
 camera.position.y=-5
 air.update({...storm,air:false})
 assert.equal(scene.fog,originalFog)
 assert.equal(shadowMap.enabled,false)
 assert.equal(rain.visible,false)
 assert.equal(coast.userData.airFog,airFog)
 assert.ok(airFog.color.equals(air.state.horizon))
 camera.position.y=1.65
 air.update(clear)
 assert.ok(shadowMap.needsUpdate)
 assert.equal(sun.intensity,direct)
 assert.equal(airFog.density,haze)
 air.dispose()
 assert.equal(scene.fog,originalFog)
 assert.deepEqual(shadowMap,originalMap)
 assert.equal(coast.userData.rain,undefined)
})
