import test from 'node:test'
import assert from 'node:assert/strict'
import {sites} from '../src/sites.js'
import {forecast} from '../src/fjord/weather/forecast.js'

const clear={cover:0,occlusion:0,rain:0,roughness:0,flash:0}
const channels=Object.keys(clear)
const presets=['overcast','rain','storm','drift']
const times=[0,1/60,59.99,60,301.5,3600,86400,365*86400+.25]

function sampleAt(t,site,preset){
 const sample={...forecast(t,site,preset)}
 for(const key of channels){
  const value=sample[key]
  assert.ok(Number.isFinite(value)&&value>=0&&value<=1,`${preset} site ${site} at ${t}s, ${key} = ${value}`)
 }
 return sample
}

test('Clear skies preserve the original lighting and water by default',()=>{
 for(const site of sites.keys())for(const t of times){
  assert.deepEqual(forecast(t,site),clear)
  assert.deepEqual(forecast(t,site,'clear'),clear)
  assert.deepEqual(forecast(t,site,'unknown'),clear)
 }
})

test('All weather channels stay bounded and replay exactly after time and site changes',()=>{
 for(const preset of presets)for(const site of sites.keys()){
  const samples=times.map(t=>sampleAt(t,site,preset))
  for(const i of times.keys()){
   const t=times[i]
   forecast(t+30,(site+1)%sites.length,'storm')
   assert.deepEqual(forecast(t,site,preset),samples[i])
  }
 }
})

test('Overcast stays dry, rain wets the surface and storms bring rougher seas and brief flashes',()=>{
 for(const site of sites.keys()){
  let lit=0
  for(let i=0;i<600;i++){
   const t=i/4
   const cloud=forecast(t,site,'overcast'),rain=forecast(t,site,'rain'),storm=forecast(t,site,'storm')
   assert.ok(cloud.cover>0&&cloud.occlusion>0)
   assert.equal(cloud.rain,0)
   assert.equal(cloud.flash,0)
   assert.ok(rain.rain>0&&storm.rain>0)
   assert.equal(rain.flash,0)
   assert.ok(storm.roughness>rain.roughness)
   if(storm.flash>0)lit++
  }
  assert.ok(lit>0&&lit<60,`site ${site} lit in ${lit} of 600 samples`)
 }
})

test('Drifting weather changes over minutes and follows a different course at each site',()=>{
 const tracks=sites.map((_,site)=>Array.from({length:61},(_,i)=>forecast(10*i,site,'drift')))
 for(const [site,track] of tracks.entries()){
  const cover=track.map(sample=>sample.cover)
  assert.ok(Math.max(...cover)-Math.min(...cover)>.1,`site ${site} has little change in ten minutes`)
  assert.ok(track.some(sample=>sample.rain===0)&&track.some(sample=>sample.rain>.1),`site ${site} needs dry spells and showers`)
  for(const other of tracks.slice(0,site))assert.notDeepEqual(track,other)
 }
})

test('Weather changes smoothly across second and minute boundaries',()=>{
 for(const preset of presets)for(const site of sites.keys())for(let t=1;t<=600;t++){
  const before=sampleAt(t-1/120,site,preset),after=sampleAt(t+1/120,site,preset)
  for(const key of channels){
   const delta=Math.abs(before[key]-after[key])
   assert.ok(delta<(key==='flash' ? .1 : .01),`${preset} site ${site} at ${t}s, ${key} jumped by ${delta}`)
  }
 }
})
