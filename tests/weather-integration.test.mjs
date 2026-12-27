import test from 'node:test'
import assert from 'node:assert/strict'
import {weatherUniforms,updateWeather,plankton} from '../src/fjord/optics.js'
import {waterSystem} from '../src/water.js'

test('Clouds, surface and drifting particles share one live light source',()=>{
 const water=waterSystem(),uni=water.uniforms
 const cells=weatherUniforms()
 const terrain=water.material(6),fish=water.material(2),particles=plankton(uni)
 const independent={...weatherUniforms(),day:{value:.8}}
 for(const key of Object.keys(cells)){
  assert.deepEqual(uni[key],cells[key])
  assert.notEqual(uni[key],independent[key])
  for(const material of [water.sky.material,terrain,fish]){
   assert.equal(material.uniforms[key],uni[key],key)
  }
 }
 for(const key of ['weatherDirect','weatherDiffuse','weatherVisibility']){
  assert.equal(particles.material.uniforms[key],uni[key])
 }
 const day=uni.day.value,beam=uni.beam.value,clarity=uni.clarity.value
 const report=updateWeather(uni,7,1,'storm')
 assert.equal(uni.weatherRain.value,report.rain)
 assert.equal(uni.weatherWind.value,report.roughness)
 assert.ok(terrain.uniforms.weatherDirect.value<.4)
 assert.ok(particles.material.uniforms.weatherDiffuse.value<.8)
 assert.equal(uni.day.value,day)
 assert.equal(uni.beam.value,beam)
 assert.equal(uni.clarity.value,clarity)
 assert.deepEqual(independent,{...weatherUniforms(),day:{value:.8}})
 updateWeather(uni,7,1,'clear')
 for(const key of Object.keys(cells))assert.deepEqual(uni[key],cells[key],key)
})

test('Pausing and revisiting a weather front recreate its exact illumination',()=>{
 const uni={...weatherUniforms(),day:{value:.87}}
 const state=()=>Object.fromEntries(Object.entries(uni).map(([key,cell])=>[key,cell.value]))
 updateWeather(uni,42,2,'drift')
 const sample=state()
 updateWeather(uni,42,2,'drift')
 assert.deepEqual(state(),sample)
 updateWeather(uni,118,2,'drift')
 assert.notEqual(uni.weatherDirect.value,sample.weatherDirect)
 updateWeather(uni,42,2,'drift')
 assert.deepEqual(state(),sample)
 uni.day.value=0
 updateWeather(uni,42,2,'storm')
 assert.equal(uni.weatherDirect.value,1)
 assert.equal(uni.weatherDiffuse.value,1)
 assert.equal(uni.weatherVisibility.value,1)
})
