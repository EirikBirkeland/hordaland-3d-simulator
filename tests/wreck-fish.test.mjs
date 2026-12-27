import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {createField} from '../src/coast/terrain/field.js'
import {wreck} from '../src/coast/wreck/index.js'
import {path} from '../src/coast/wildlife/path.js'
import {render} from '../src/coast/wildlife/render.js'
import {waterSystem} from '../src/water.js'
import {random} from '../src/sites.js'

test('Masfjord residents are visible from the jumps and clear the wreck on patrol and retreat',t=>{
 const terrain=createField(JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url))))
 const camera=new T.PerspectiveCamera(58,1.6,.026,220),subsea=new T.Group(),spots=[]
 const ctx={camera,terrain,subsea,spots,water:waterSystem(),blocks:[]}
 const ship=ctx.wreck=wreck(ctx),structure=subsea.children[0]
 const draw=render(ctx),{items,add}=draw
 const step=ship.fish({ctx,add,swim:path(ctx).swim,rand:random(1944)})
 const frame={camera,clock:0,dt:1/20,diving:false,air:false,near:'high'}
 t.after(()=>draw.dispose())
 subsea.updateMatrixWorld()
 for(const id of ['ling','tusk','conger']){
  const sizes=items.filter(a=>a.id===id).map(a=>a.length)
  assert.ok(sizes.length>=3&&new Set(sizes).size>=3,id)
 }

 // Projection alone would accept a fish behind a plate or the telegraph.
 const deg=Math.PI/180
 let eel
 for(const id of ['masfjord','wheelhouse','funnel']){
  const s=spots.find(p=>p.id===id)
  camera.position.copy(s)
  camera.rotation.set(s.tilt*deg,-s.heading*deg,0,'YXZ')
  camera.updateMatrixWorld()
  draw.update(frame)
  const seen=new Set()
  for(const a of items){
   const d=a.pos.distanceTo(camera.position),p=a.pos.clone().project(camera)
   if(!a.level||d>10||Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>=1)continue
   const ray=new T.Raycaster(camera.position,a.pos.clone().sub(camera.position).normalize(),.026,d)
   if(ray.intersectObject(structure).length||draw.pick(ray)!==a)continue
   seen.add(a.id)
   if(id==='funnel'&&a.id==='conger')eel=a
  }
  assert.ok(seen.has('ling')&&seen.has('tusk'),id)
 }
 assert.ok(eel,'visible and selectable conger beside the funnel')

 const point=new T.Vector3()
 function tick(n){
  for(let i=0;i<n;i++){
   frame.clock+=frame.dt
   step(frame)
   if(i%5)continue
   for(const a of items){
    assert.ok(a.pose.every(Number.isFinite)&&a.mat.determinant()>0)
    // Snout to tail with a margin for the fins and swimming wave.
    for(let k=-4;k<=4;k++){
     point.set(k*a.size/8,0,0).applyMatrix4(a.mat)
     const {x,y,z}=point,r=.13*a.length
     assert.ok(y>terrain.height(x,z)+r&&!ship.contains(x,y,z,r),a.id+' at '+point.toArray())
    }
   }
  }
 }
 frame.diving=true
 tick(80)
 const out=eel.pos.clone()
 assert.equal(eel.activity,'Peering out')
 camera.position.copy(out).y+=.6
 tick(30)
 assert.ok(eel.sheltering&&eel.fear>.8&&eel.pos.distanceTo(out)>.4)
 frame.diving=false
 const start=items.map(a=>a.pos.clone())
 tick(1800)
 assert.ok(!eel.sheltering&&items.every((a,i)=>a.pos.distanceTo(start[i])>.025))

 const frozen=eel.mat.clone()
 frame.paused=true
 tick(5)
 camera.position.set(0,0,0)
 frame.paused=false
 tick(5)
 assert.ok(eel.mat.equals(frozen))
 frame.fullRange=true
 tick(5)
 assert.ok(!eel.mat.equals(frozen))
})
