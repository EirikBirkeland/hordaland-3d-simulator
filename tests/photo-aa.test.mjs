import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {photoAA} from '../src/photo-aa.js'
import {profile} from '../src/tuning.js'
import {preferences} from '../src/preferences.js'

function fixture(hdr){
 const camera=new T.PerspectiveCamera(61,5120/2160,.12,12000)
 const destination={},draws=[]
 const renderer={
  autoClear:false,current:destination,
  extensions:{has:()=>hdr},getDrawingBufferSize:v=>v.set(5120,2160),
  getRenderTarget(){return this.current},
  setRenderTarget(v){this.current=v},
  render(mesh){
   const {uniforms}=mesh.material
   draws.push([this.current,uniforms.scale.value,uniforms.weight.value])
  }
 }
 const aa=photoAA(renderer)
 return {camera,renderer,destination,aa,draws}
}
test('Photo samples cover one pixel symmetrically and preserve the camera and target',()=>{
 for(const hdr of [true,false]){
  for(let n=2;n<=8;n++){
   const {camera,renderer,destination,aa,draws}=fixture(hdr)
   const orig=camera.projectionMatrix.clone(),inv=camera.projectionMatrixInverse.clone()
   const lens={focus:6,supersample:1},x=[],y=[]
   let sample
   aa.render(camera,lens,n,opts=>{
    assert.equal(opts.focus,6)
    assert.equal(opts.photoIndex,x.length)
    assert.equal(opts.photoTarget.width,5120)
    assert.equal(opts.photoTarget.height,2160)
    if(sample)assert.equal(opts.photoTarget,sample)
    sample=opts.photoTarget
    const p=camera.projectionMatrix.elements
    x.push(p[8]*2560)
    y.push(p[9]*1080)
    assert.ok(camera.projectionMatrixInverse.equals(camera.projectionMatrix.clone().invert()))
   })
   for(const offsets of [x,y]){
    assert.ok(Math.abs(offsets.reduce((a,b)=>a+b))<1e-8)
    assert.ok(offsets.every(v=>Math.abs(v)<.5))
    assert.equal(new Set(offsets).size,n)
   }
   assert.equal(draws.length,n+1)
   assert.deepEqual(draws.at(-1),[destination,hdr?1/n:1,1])
   if(!hdr)assert.equal(draws[n-1][2],1/n)
   assert.equal(renderer.current,destination)
   assert.equal(renderer.autoClear,false)
   assert.ok(camera.projectionMatrix.equals(orig))
   assert.ok(camera.projectionMatrixInverse.equals(inv))
   let direct=0
   aa.render(camera,lens,1,opts=>{direct++;assert.equal(lens,opts)})
   assert.equal(direct,1)
   assert.equal(sample.width,1)
   aa.dispose()
  }
 }
})

test('A failed draw restores the original projection and canvas',()=>{
 const {camera,renderer,destination,aa}=fixture(true)
 const orig=camera.projectionMatrix.clone()
 assert.throws(()=>aa.render(camera,{},8,opts=>{
  if(opts.photoIndex===3)throw Error('test abort')
 }),/test abort/)
 assert.ok(camera.projectionMatrix.equals(orig))
 assert.equal(renderer.current,destination)
 assert.equal(renderer.autoClear,false)
 aa.dispose()
})

test('Coast and screenshot controls clamp and round-trip through stored preferences',()=>{
 const defaults=profile()
 assert.equal(defaults.photoSamples,8)
 assert.equal(defaults.treeDistance,200)
 const values=profile({treeDistance:999,photoSamples:3.8,mirrorScale:105,shadowRange:20,cloudShade:120,relief:140})
 assert.deepEqual(values,{...defaults,treeDistance:500,photoSamples:4,mirrorScale:100,shadowRange:96,cloudShade:120,relief:140})
 let item
 const scope={localStorage:{getItem(){return item},setItem(_,v){item=v}}}
 const prefs=()=>preferences(new URLSearchParams(),scope)
 assert.equal(prefs().save(values),true)
 assert.deepEqual(profile(prefs().initial),values)
})
