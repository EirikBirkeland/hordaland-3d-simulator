import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createField} from '../src/coast/terrain/field.js'
import {courses} from '../src/coast/boats/courses.js'
import {shaftAngle} from '../src/coast/boats/sound.js'

const data=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
const terrain=createField(data)
const routes=courses({terrain})
const period={launch:304,netter:400}

test('Propeller revolutions follow the blade pulse across the course seam',()=>{
 for(const route of routes){
  const angle=shaftAngle(route)
  const [cruise,hz]=route.kind==='launch'?[6,72]:[2.5,25]
  for(let t=-1;t<route.period+1;t+=.25){
   const actual=3*4*(angle(t+.25)-angle(t))/(2*Math.PI)
   const target=hz*(.5+.5*route.pose(t+.125).speed/cruise)
   assert.ok(Math.abs(actual-target)<1e-8)
   assert.equal(angle(t),angle(t))
  }
 }
})

test('Passing boats face along their course through every bend and loop seam',()=>{
 assert.deepEqual(routes.map(r=>r.kind).sort(),['launch','netter'])
 const h=.01
 for(const {kind,pose} of routes){
  const loop=period[kind]
  for(let t=0;t<loop;t+=.25){
   const p=pose(t),a=pose(t-h),b=pose(t+h)
   // The wake needs prehistory at t=0. Seeking or pausing must be repeatable.
   assert.deepEqual(pose(t-loop),p)
   assert.deepEqual(pose(t+loop),p)
   assert.deepEqual(pose(t),p)
   assert.ok(p.speed>=1&&p.speed<=(kind==='launch'?5.1:2.6))
   const vx=(b.x-a.x)/(2*h),vz=(b.z-a.z)/(2*h)
   assert.ok(Math.hypot(vx+p.speed*Math.sin(p.yaw),vz+p.speed*Math.cos(p.yaw))<1e-5)
   const ax=(a.x-2*p.x+b.x)/(h*h),az=(a.z-2*p.z+b.z)/(h*h)
   assert.ok(Math.hypot(ax,az)<.25)
  }
 }
})

test('Both hulls have depth and berth clearance for every relative phase',()=>{
 const {values,xmin,zmin,step,cols}=terrain.grid
 const shelters=[
  [-80,-75.5,45],[-100,-82,40], // wreck and seal station
  [75,-43,20],[78,-231,20],[130,-444,20],[274,99,20], // eiders
  [55,-330,24],[128,-376,24], // herring runs in the open and built-up chart
  [73.5,-237,20],[111,16,20],[-111,88,20],[-33,-193,10], // kelp, scallops, ledge, gallery
  [71,-43,15],[-40,-236,15],[126,-229,15],[62,-411,15],[88,-436,15] // floats
 ]
 for(const {kind,pose} of routes){
  for(let t=0;t<period[kind];t+=.25){
   const {x,z}=pose(t)
   assert.ok(terrain.isClear(x,z,8))
   // Independent of timetables. Leave a gap between the two courses
   // and stay west of the full cable line, including beyond the ferry.
   assert.ok(kind==='launch'?z>30:z< -110)
   assert.ok((336.7-x)*.96-(z-152.8)*.28>40)
   for(const [cx,cz,r] of shelters)assert.ok(Math.hypot(x-cx,z-cz)>r)
   // Check every vertex of every chart triangle touching a 14 m square.
   // This covers the full turning hull and travel between samples.
   for(let j=Math.floor((z-zmin-7)/step);j<=Math.ceil((z-zmin+7)/step);j++)
    for(let i=Math.floor((x-xmin-7)/step);i<=Math.ceil((x-xmin+7)/step);i++)
     assert.ok(values[j*cols+i]< -5)
  }
 }
})
