import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {waterSystem} from '../src/water.js'
import {createField} from '../src/coast/terrain/field.js'
import {relief} from '../src/coast/terrain/relief.js'
import {sandFlatMap} from '../src/coast/terrain/grunnevika.js'

const data=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
const field=createField(data)
const y=field.height

test('Both road bridges span water. The ferry can approach its berth.',()=>{
 for(const [x,z,X,Z,h] of [
  [160.6,-448.9,134,-484.5,6.2],[212,-319.8,211.5,-341.2,5.8]
 ]){
  const length=Math.hypot(X-x,Z-z),dx=(X-x)/length,dz=(Z-z)/length
  assert.ok(y((x+X)/2,(z+Z)/2)<0)
  for(const [a,b] of [[x,z],[X,Z]])for(let s=-2.5;s<=2.5;s+=.5){
   assert.ok(Math.abs(y(a+s*dz,b-s*dx)-h)<.35)
  }
 }
 for(let t=0;t<=32;t++)for(let s=-4.5;s<=4.5;s++){
  assert.ok(y(336.7-.28*t+.96*s,152.8+.96*t+.28*s)<=-2.5)
 }
 assert.ok(y(343.9,125.4)>2)
})

test('The model distinguishes the shallow reference pin from the interpreted wreck site',()=>{
 const [west,north,east,south]=field.bounds
 for(const [x,z]of[[86.1,-439.3],[-80,-75.5],[336.7,152.8],[-50,-50],[50,50]]){
  assert.ok(x>west&&x<east&&z>north&&z<south)
 }
 assert.ok(y(86.1,-439.3)>-16&&y(86.1,-439.3)<0)
 const hyp=Math.hypot(12,35),dx=-12/hyp,dz=35/hyp
 for(let t=-19;t<=19;t++)for(let s=-4;s<=4;s++){
  const h=y(-80+dx*t-dz*s,-75.5+dz*t+dx*s)
  assert.ok(Math.abs(h+90+Math.tan(Math.PI/15)*t)<.015)
 }
})

test('Dry and submerged terrain meet at sea level, covering the chart once',()=>{
 const ctx={coast:new T.Group(),subsea:new T.Group(),water:waterSystem()}
 relief(ctx,{...field,stone:new T.MeshBasicMaterial()})
 const seams=[new Set(),new Set()]
 let twiceArea=0
 for(const [side,parent] of [ctx.coast,ctx.subsea].entries())for(const {geometry:g} of parent.children){
  const p=g.attributes.position.array,idx=g.index.array
  for(let i=0;i<idx.length;i+=3){
   const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2]
   const area=(p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2])
   assert.ok(area>0)
   twiceArea+=area
   for(let k=i;k<i+3;k++){
    const u=3*idx[k]
    assert.ok(side?p[u+1]<=0:p[u+1]>=0)
    if(!p[u+1])seams[side].add(p[u]+','+p[u+2])
   }
  }
 }
 assert.ok(seams[0].size>1000)
 assert.ok([...seams[0]].filter(key=>seams[1].has(key)).length>.98*seams[0].size)
 const total=(data.cols-1)*(data.rows-1)*data.step**2-100**2
 assert.ok(Math.abs(twiceArea/2-total)<.02)
})

test('The reef connects to the eastern mouth below Grunnevikholmen',()=>{
 const [w,n,e,s]=field.bounds
 assert.ok(y(-476.73,-233.54)>0)
 let x=0,z=0
 for(const [u,v] of [[-170,-32],[-330,-70],[-389,-136],[-389,-243],[-397,-244]]){
  assert.ok(u>w&&u<e&&v>n&&v<s)
  for(let t=0;t<=1;t+=.002)assert.ok(y(x+(u-x)*t,z+(v-z)*t)<-2.6)
  x=u;z=v
 }
})

test('Grunnevika has an ankle-deep sand flat between two darker channel edges',()=>{
 let previous=0
 for(let z=-425;z<=-281;z+=1){
  const depth=-y(-445,z)
  assert.ok(depth>0&&depth<=.4,'shallow at '+z)
  if(previous)assert.ok(Math.abs(depth-previous)<.03,'gentle beach at '+z)
  previous=depth
 }
 for(const [x,z] of [[-490,-329],[-464,-370],[-420,-304],[-516,-298],[-442.8,-392]]){
  assert.ok(-y(x,z)>0&&-y(x,z)<=.4)
 }
 assert.ok(y(-445,-310)<y(-445,-404)-.12)
 for(const [x,z] of [[-539,-280],[-401,-260]])assert.ok(y(x,z)<-.4&&y(x,z)>-2)
 assert.ok(y(-546,-272)<-3&&y(-400,-246)<-3)
})

test('The sand mask fades at both mouths and cannot repeat along the rocky coast',()=>{
 const map=sandFlatMap()
 const {data,width,height}=map.image
 const flat=(x,z)=>data[Math.floor((z+480)/2)*width+Math.floor((x+608)/2)]
 assert.equal(map.wrapS,T.ClampToEdgeWrapping)
 assert.equal(map.wrapT,T.ClampToEdgeWrapping)
 for(let i=0;i<width;i++)assert.equal(data[i]+data[data.length-1-i],0)
 for(let j=0;j<height;j++)assert.equal(data[j*width]+data[(j+1)*width-1],0)
 for(const [x,z] of [[-445,-405],[-450,-310],[-516,-298]])assert.equal(flat(x,z),255)
 for(const [x,z] of [[-539,-280],[-401,-260]])assert.ok(flat(x,z)>0&&flat(x,z)<255)
 for(const [x,z] of [[-570,-270],[-395,-240],[-477,-232]])assert.equal(flat(x,z),0)
})
