import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {registerSection,section} from '../src/coast/highway/roadside/registry.js'
import {signs} from '../src/coast/highway/signs.js'

function bend(turn,open=false,height=()=>5){
 const road={id:700,w:6,points:[],ys:[]},rows=[]
 let x=0,z=0
 for(let s=0;s<=320;s+=4){
  road.points.push([x,z])
  road.ys.push(5)
  rows.push({road,s,w:3,open:open&&Math.abs(s-160)<22})
  const angle=turn*Math.max(0,Math.min(1.6,(s-126)/40))
  x+=Math.sin(angle)*4
  z-=Math.cos(angle)*4
 }
 registerSection(rows,{1:[],'-1':[]})
 const coast=new T.Group()
 const {update}=signs({coast},[road],height)
 return {mounts:section(road).signs,coast,update}
}

test('Curve markers follow the outside of either turn and disappear at distance',()=>{
 for(const turn of [-1,1]){
  const {mounts,coast,update}=bend(turn)
  assert.ok(mounts.length>=3&&mounts.length<=5)
  for(const [i,{s,side}] of mounts.entries()){
   assert.equal(side,-turn)
   if(i)assert.ok(s-mounts[i-1].s>=8&&s-mounts[i-1].s<=12)
  }
  assert.ok(coast.children.length)
  for(const {geometry} of coast.children){
   assert.ok(geometry.boundingBox.min.y<5)
   assert.ok(Math.abs(geometry.boundingBox.max.y-7)<.01)
  }
  update({camera:{position:new T.Vector3(1200,7,0)}})
  assert.ok(coast.children.every(m=>!m.visible))
 }
})

test('No partial groups on straight roads, forks or steep embankments',()=>{
 assert.equal(bend(0).mounts.length,0)
 assert.equal(bend(1,true).mounts.length,0)
 assert.equal(bend(1,false,()=>9).mounts.length,0)
})
