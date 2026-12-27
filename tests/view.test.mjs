import test from 'node:test'
import assert from 'node:assert/strict'
import {viewOptions,drawingScale} from '../src/view.js'
import {presenceAt,contactMap} from '../src/fjord/contacts.js'
import {chartLabels} from '../src/minimap.js'
import {loadSite} from '../src/sites.js'
import {readFileSync} from 'node:fs'
import {reef} from '../src/reef.js'
import {shoals} from '../src/schools.js'
import {waterSystem} from '../src/water.js'
import * as T from '../vendor/three/three.module.js'

test('Only supported camera and weather settings survive a link',()=>{
 const parse=x=>viewOptions(new URLSearchParams(x))
 assert.deepEqual(parse(''),{weather:'clear',cinematic:false,focus:0,supersample:1})
 assert.deepEqual(parse('weather=constructor&focus=Infinity&dof=false&ss=8'),parse(''))
 assert.deepEqual(parse('weather=storm&focus=.64&dof=1&ss=1.5'),{weather:'storm',focus:.64,cinematic:true,supersample:1.5})
})

test('Sampling respects the texture and pixel budgets at high DPI',()=>{
 assert.deepEqual(drawingScale(1280,720,1,2,8192),{ratio:2,gain:2})
 for(const [w,h,dpr,limit] of [[390,844,3,4096],[3840,2160,2,8192],[8000,480,1,4096]]){
  const {ratio,gain}=drawingScale(w,h,dpr,2,limit)
  assert.ok(w*h*ratio**2<=12582912.01)
  assert.ok(Math.max(w,h)*ratio<=limit)
  assert.ok(gain>=1&&gain<=2)
 }
})

test('A new arrival and its contact shadow fade in together',()=>{
 const u={contacts:{},contactCentre:{value:new T.Vector2()},sun:{value:new T.Vector3(0,1,0)},day:{value:1}}
 const a={awake:true,arrivedAt:10,pos:new T.Vector3(0,-5,0),length:.4,visibility:.8,mat:new T.Matrix4()}
 const mask=contactMap({floor:()=>-5},[a],u)
 const peak=t=>{
  mask.update(a.pos,t)
  return u.contacts.value.image.data.reduce((v,p)=>Math.max(v,p),0)
 }
 assert.equal(peak(10),0)
 assert.equal(presenceAt(a,11),.4)
 assert.ok(Math.abs(2*peak(11)-peak(12))<=1)
 assert.ok(peak(12)>0)
 mask.dispose()
})

test('All twelve Duesund destinations have distinct, unobstructed map labels',async t=>{
 t.mock.method(globalThis,'fetch',async path=>({ok:true,json:async()=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))}))
 const site=await loadSite(1),w=waterSystem(),life=shoals(w)
 const ground=await reef(site,w,life)
 t.after(()=>{life.dispose();ground.dispose()})
 const pins=[...site.spots,...ground.caverns.spots].map(([,x,z])=>[200+3.46*x,200+3.46*z])
 assert.equal(pins.length,12)
 for(const [x,y] of [...pins,[200,200]]){
  const labels=chartLabels(pins,x,y)
  labels.forEach(([a,b],i)=>{
   assert.ok(Math.hypot(a-x,b-y)>=36)
   labels.forEach(([u,v],j)=>assert.ok(i===j||Math.hypot(u-a,v-b)>=42))
   pins.forEach(([u,v],j)=>assert.ok(i===j||Math.hypot(u-a,v-b)>=23))
  })
 }
})
