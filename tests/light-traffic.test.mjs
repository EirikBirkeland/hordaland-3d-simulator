import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {routes} from '../src/coast/highway/traffic/routes.js'
import {traffic} from '../src/coast/highway/traffic/index.js'

const {roads,destinations}=JSON.parse(readFileSync(new URL('../public/data/hosteland.json',import.meta.url)))
const lines=routes(roads)
const {cos,sin,hypot,abs}=Math

test('Rural through roads stay clear of the ferry slips, use the right lane and follow the deck',()=>{
 const slips=destinations.filter(d=>['Ytre Oppedal','Rutledal','Sløvåg'].includes(d.name))
 slips.push({x:337,z:153},{x:112,z:920})
 assert.ok(lines.reduce((sum,r)=>sum+r.length,0)>1e5)
 for(const route of lines){
  for(const {x,z} of route.rows)for(const p of slips)assert.ok(hypot(x-p.x,z-p.z)>300)
  for(let s=8;s<route.length-8;s+=7){
   const middle=route.lane(s,0),next=route.lane(s+1,0)
   const dx=next.x-middle.x,dz=next.z-middle.z
   for(const dir of [1,-1]){
    const p=route.pose(s,dir)
    const right=dir*((p.z-middle.z)*dx-(p.x-middle.x)*dz)/hypot(dx,dz)
    assert.ok(right>1.28&&right<1.9)
    assert.ok(-dir*(sin(p.yaw)*dx+cos(p.yaw)*dz)>.97)
    assert.ok(abs(p.y-middle.y)<.09)
    assert.ok(abs(p.pitch)<.17&&abs(p.steer)<.22)
   }
  }
 }
})

test('Trips brake before bends and cross survey joins with continuous speed and heading',()=>{
 let braking=0,tunnel=0
 for(const {duration,station,pose} of lines){
  for(let t=1;t<duration-1;t+=.67){
   const a=pose(station(t),1),b=pose(station(t+.1),1)
   const metres=hypot(a.x-b.x,a.z-b.z)
   assert.ok(metres>.46&&metres<2.2)
   assert.ok(cos(a.yaw-b.yaw)>.997)
   assert.ok(abs(a.speed-b.speed)<.14)
   if(a.brake)braking++
   if(a.dark>.9)tunnel++
  }
 }
 assert.ok(braking>100&&tunnel>100)
})

function scene(){
 const coast=new T.Group(),camera=new T.PerspectiveCamera()
 const {update}=traffic({coast},roads)
 const fleet=coast.children[0].children
 return {camera,visible:()=>fleet.filter(m=>m.visible),update:frame=>update({camera,near:'high',...frame})}
}

test('Sparse two-way traffic pauses, slows in rain, rolls at close range and culls at a distance',()=>{
 const {camera,update,visible}=scene()
 camera.position.copy(lines[0].lane(1100,0))
 camera.position.y+=6
 update({clock:0})
 const cars=visible()
 assert.equal(cars.length,2)
 assert.ok(cos(cars[0].rotation.y-cars[1].rotation.y)<0)
 const car=cars[0],position=car.position.clone()
 assert.ok(car.geometry.drawRange.count>3000)
 const version=car.geometry.attributes.position.version
 update({clock:.5,paused:true})
 assert.ok(car.position.equals(position))
 assert.equal(car.geometry.attributes.position.version,version)
 update({clock:.6})
 const dry=car.position.distanceTo(position)
 assert.ok(dry>1&&dry<2)
 assert.ok(car.geometry.attributes.position.version>version)
 position.copy(car.position)
 update({clock:.7,weather:{rain:1}})
 const wet=car.position.distanceTo(position)
 assert.ok(wet>.82*dry&&wet<.92*dry)
 camera.position.y+=220
 update({clock:.7})
 assert.equal(visible().length,2)
 assert.ok(visible().every(m=>m.geometry.index.count<=1000))
 camera.position.set(337,4,153)
 update({clock:.7,near:'low'})
 assert.equal(visible().length,0)
})

test('A fast motorcycle meets oncoming cars in both directions without sharing a lane or being stopped',()=>{
 const {camera,update,visible}=scene()
 const line=lines[0]
 for(const dir of [-1,1]){
  let near=Infinity,passes=0
  for(let s=610;s<line.length-610;s+=4){
   const p=line.pose(dir===1?s:line.length-s,dir)
   const motorcycle=Object.freeze({...p,heading:-p.yaw,speed:320})
   camera.position.copy(p)
   camera.position.y+=1.6
   update({clock:s/320,motorcycle})
   for(const m of visible()){
    const d=m.position.distanceTo(p)
    near=Math.min(near,d)
    if(d<20){
     assert.ok(cos(m.rotation.y-p.yaw)<-.5)
     passes++
    }
   }
  }
  assert.ok(near>2.7&&near<5)
  assert.ok(passes>20)
 }
})

test('With room to pass, a car steers around a walker and comes back to its own lane',()=>{
 const {camera,update,visible}=scene()
 const line=lines[0]
 camera.position.copy(line.lane(2000,1))
 camera.position.y+=1.7
 let closest=Infinity,before=false,after=false
 for(let i=0;i<=320;i++){
  update({clock:54+i*.05})
  for(const m of visible()){
   const d=hypot(camera.position.x-m.position.x,camera.position.z-m.position.z)
   if(d>65)continue
   assert.equal(m.material.opacity,1)
   const {s,offset}=line.locate(m.position)
   closest=Math.min(d,closest)
   if(s<1948&&offset>1.45)before=true
   if(s>2052&&offset>1.45)after=true
  }
 }
 assert.ok(before&&after)
 assert.ok(closest>1.6&&closest<1.85)
})
