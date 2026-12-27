import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sites} from '../src/sites.js'
import {chartLabels,minimap} from '../src/minimap.js'

test('All chart destinations have distinct tap targets even above the same seabed point',()=>{
 for(const site of sites){
  const pins=site.spots.map(([,x,z])=>[200+3.46*x,200+3.46*z])
  for(const [x,z] of [...pins,[200,200],[373,27],[27,373]]){
   const labels=chartLabels(pins,x,z)
   assert.equal(labels.length,site.spots.length)
   for(const [i,[a,b]] of labels.entries()){
    assert.ok(a>=45&&a<=355&&b>=45&&b<=355)
    assert.ok(Math.hypot(a-x,b-z)>=36,site.title+' marker over arrow')
    for(const [u,v] of labels.slice(i+1))assert.ok(Math.hypot(a-u,b-v)>=42,site.title+' marker overlap')
   }
  }
 }
})

test('North-up position, heading and jump coordinates survive display scaling and map toggles',t=>{
 const makeCanvas=width=>{
  const output={width,height:width,labels:[],origin:[],rotations:[]}
  const ctx=new Proxy({
   canvas:output,createImageData:(x,y)=>({data:new Uint8ClampedArray(x*y*4)}),
   translate:(x,y)=>output.origin=[x,y],rotate:r=>output.rotations.push(r),
   fillText:(label,x,y)=>output.labels.push([label,x,y]),
   createRadialGradient:()=>({addColorStop(){}})
  },{get:(obj,key)=>obj[key]??(()=>{})})
  output.getContext=()=>ctx
  output.getBoundingClientRect=()=>({left:51,top:70,width:275,height:275})
  return output
 }
 globalThis.document={createElement:()=>makeCanvas(400)}
 t.after(()=>delete globalThis.document)
 for(const site of sites){
  const small=makeCanvas(400),large=makeCanvas(720)
  const button={querySelector:()=>small}
  const map=minimap({...site,data:{depths:[1,3]},floor:(x,z)=>-2+x*.01+z*.005},button,{aspect:1.6,fov:61})
  const p={x:25,z:-25}
  map.update(p,Math.PI/2)
  assert.deepEqual(small.origin,[286.5,113.5])
  assert.equal(small.rotations.at(-1),Math.PI/2)
  const calls=[]
  button.hidden=true
  const close=map.expand(large,p,0,i=>calls.push(i))
  assert.equal(large.labels.length,site.spots.length)
  for(const [,x,y] of large.labels)large.onclick({clientX:51+x*275/400,clientY:70+(y-7)*275/400})
  assert.deepEqual(calls,site.spots.map((_,i)=>i))
  map.update({x:0,z:0},0)
  assert.deepEqual(large.origin,[200,200])
  assert.deepEqual(small.origin,[286.5,113.5])
  close()
  button.hidden=false
  map.update({x:0,z:0},0)
  assert.deepEqual(small.origin,[200,200])
 }
})
