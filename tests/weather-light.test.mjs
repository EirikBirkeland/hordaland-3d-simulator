import test from 'node:test'
import assert from 'node:assert/strict'
import {forecast} from '../src/fjord/weather/forecast.js'
import {lightTransfer} from '../src/fjord/weather/light.js'

const clear=Object.freeze(forecast(0,0,'clear'))
const storm=Object.freeze({cover:1,occlusion:1,rain:1,roughness:1,flash:0})
const neutral={direct:1,ambient:1,blue:1,visibility:1}

test('Clear weather preserves the existing light at every depth',()=>{
 for(const day of [0,.01,.25,.5,1])assert.deepEqual(lightTransfer(clear,day),neutral)
})

test('Overcast, rain and storm presets progressively dim the shallows',()=>{
 let previous=neutral
 for(const preset of ['overcast','rain','storm']){
  const light=lightTransfer(forecast(0,0,preset),1)
  assert.ok(light.direct<previous.direct,preset)
  assert.ok(light.ambient<previous.ambient,preset)
  assert.ok(light.visibility<previous.visibility,preset)
  previous=light
 }
})

test('Cloud shadows soften the direct sun more than diffuse light',()=>{
 const cloudy=lightTransfer({...clear,cover:.8},1)
 const shadow=lightTransfer({...clear,cover:.8,occlusion:1},1)
 assert.ok(shadow.direct<cloudy.direct)
 assert.ok(shadow.direct<shadow.ambient)
})

test('Rain and waves reduce visibility while lightning lifts direct and diffuse light',()=>{
 const wet=lightTransfer(storm,1)
 const dry=lightTransfer({...storm,rain:0},1)
 const smooth=lightTransfer({...storm,roughness:0},1)
 const lit=lightTransfer({...storm,flash:1},1)
 assert.ok(wet.visibility<dry.visibility)
 assert.ok(wet.visibility<smooth.visibility)
 assert.ok(lit.direct>wet.direct)
 assert.ok(lit.ambient>wet.ambient)
 assert.equal(lit.visibility,wet.visibility)
})

test('Storm effects fade with depth and vanish beyond the reach of daylight',()=>{
 let previous=lightTransfer(storm,0)
 assert.deepEqual(previous,neutral)
 for(const day of [.01,.1,.25,.5,.75,1]){
  const light=lightTransfer(storm,day)
  assert.ok(light.direct<=previous.direct)
  assert.ok(light.ambient<=previous.ambient)
  assert.ok(light.visibility<=previous.visibility)
  assert.ok(light.blue>=previous.blue)
  previous=light
 }
 assert.ok(previous.direct<.25&&previous.ambient<.8)
 assert.ok(previous.visibility<.85&&previous.blue>1)
})

test('Weather extremes retain diffuse light, visibility and a bounded colour shift',()=>{
 const range=[0,.5,1]
 for(const cover of range)for(const occlusion of range)for(const rain of range)
 for(const roughness of range)for(const flash of range)for(const day of range){
  const weather={cover,occlusion,rain,roughness,flash}
  const {direct,ambient,blue,visibility}=lightTransfer(weather,day)
  const context=JSON.stringify({...weather,day})
  // Only lightning can lift the scene above clear-sky illumination.
  assert.ok(direct>=.05&&direct<=1+.15*flash,`direct ${direct} at ${context}`)
  assert.ok(ambient>=.45&&ambient<=1+.6*flash,`ambient ${ambient} at ${context}`)
  assert.ok(blue>=1&&blue<=1.15,`blue ${blue} at ${context}`)
  assert.ok(visibility>=.5&&visibility<=1,`visibility ${visibility} at ${context}`)
 }
})
