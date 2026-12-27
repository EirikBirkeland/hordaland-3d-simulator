import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaults,profile,waveWind} from '../src/tuning.js'
import {chartProjection,chartLabels} from '../src/minimap.js'

test('Live settings accept partial saves, clamp malformed values and leave defaults unchanged',()=>{
 const old={weather:'storm',rays:0,caustics:182,fov:0,ambient:Infinity,speed:6}
 const saved=profile(old)
 assert.deepEqual(saved,{...defaults,weather:'storm',rays:0,caustics:182,fov:35,speed:5})
 assert.equal(profile(null).fov,61)
 assert.equal(profile({weather:'constructor'}).weather,'clear')
 assert.equal(saved.haze,100)
 assert.equal(saved.reflection,100)
 assert.equal(profile(saved).rays,0)
})
test('Live waves preserve weather at default and can roughen a clear sea',()=>{
 for(const wind of [0,.17,.6,.96,1]){
  assert.equal(waveWind(wind,100),wind)
  assert.equal(waveWind(wind,0),0)
  assert.equal(waveWind(wind,200),1)
  for(let i=1;i<=200;i++)assert.ok(waveWind(wind,i)>=waveWind(wind,i-1))
 }
 assert.equal(waveWind(0,150),.5)
})
test('Coast chart keeps true bearings, square units and separate wreck destinations',()=>{
 const {project,k}=chartProjection([-180,-640,600,300])
 assert.deepEqual(project(210,-170),[200,200])
 assert.equal(project(210,300)[1],373)
 assert.equal(project(210,-640)[1],27)
 const [a,b]=project(0,0),[x,z]=project(200,-200)
 assert.ok(Math.abs(x-a-200*k)<1e-6)
 assert.ok(Math.abs(b-z-200*k)<1e-6)
 const pins=[project(-79,-95),project(-77,-72),project(-75,-65),project(-99,-62)]
 const labels=chartLabels(pins,a,b)
 for(const [i,[u,v]] of labels.entries()){
  assert.ok(Math.hypot(u-a,v-b)>=36)
  for(const [w,j] of labels.slice(i+1))assert.ok(Math.hypot(u-w,v-j)>=42)
 }
})
