import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {waterSystem} from '../src/water.js'
import {random} from '../src/sites.js'
import {createField} from '../src/coast/terrain/field.js'
import {deep,deepLife} from '../src/coast/deep/index.js'
import {render} from '../src/coast/wildlife/render.js'
import {path} from '../src/coast/wildlife/path.js'

const data=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)))
test('Outer-basin entries have working terrain, selection, detail culling and animal motion',async t=>{
 const before=globalThis.__pack
 globalThis.__pack={'public/data/deep.json':data('deep')}
 t.after(()=>{if(before)globalThis.__pack=before;else delete globalThis.__pack})
 const terrain=createField(data('masland')),camera=new T.PerspectiveCamera(61,16/9,.026,220)
 const water=waterSystem(),clouds=[]
 terrain.waterContacts={...water.uniforms,contacts:{value:null},contactCentre:{value:new T.Vector2()}}
 const ctx={camera,terrain,water,coast:new T.Group(),subsea:new T.Group(),blocks:[],spots:[],
  life:{sim:{dust:{emit:(...args)=>clouds.push(args)}}}}
 ctx.deep=await deep(ctx)
 const draw=render(ctx),travel=path(ctx)
 let step
 ctx.wildlife={...draw,community(build,seed){
  const near=(x,z,r=80)=>(x-camera.position.x)**2+(z-camera.position.z)**2<r*r
  step=build({ctx,items:draw.items,add:draw.add,rand:random(seed),near,height:terrain.height,...travel})
 }}
 const life=deepLife(ctx)
 t.after(()=>{life.dispose();draw.dispose();ctx.deep.dispose()})
 const frame={camera,clock:0,dt:1/30,near:'medium',air:false,diving:false,paused:true,detailMeters:16}
 function update(){
  camera.updateMatrixWorld()
  ctx.deep.update(frame)
  step(frame)
  draw.update(frame)
  life.update(frame)
  ctx.subsea.updateMatrixWorld()
 }
 function look(id){
  const p=ctx.spots.find(s=>s.id===id)
  assert.ok(p?.deep&&ctx.deep.contains(p.x,p.z))
  assert.ok(p.y>ctx.deep.bed(p.x,p.z)+.20)
  camera.position.copy(p)
  camera.rotation.set(T.MathUtils.degToRad(p.tilt),-T.MathUtils.degToRad(p.heading),0,'YXZ')
  update()
 }
 const ray=new T.Raycaster(),basin=ctx.subsea.getObjectByName('Masfjorden · Outer basin')
 look('trollkrabbe')
 assert.ok(basin.visible)
 assert.ok(basin.getObjectByName('Masfjorden · Shell hash and grit')?.visible)
 assert.ok(basin.getObjectByName('Deep fjord · tracks and burrows')?.visible)
 assert.ok(terrain.waterContacts.contacts.value.image.data.some(v=>v>0))
 ray.setFromCamera(new T.Vector2(),camera)
 const crab=draw.pick(ray)
 assert.equal(crab?.id,'troll-crab')
 const pose=crab.pose.slice(),place=crab.mat.clone()
 update()
 assert.deepEqual(crab.pose,pose)
 assert.ok(crab.mat.equals(place))
 frame.paused=false
 for(let i=0;i<20;i++){
  frame.clock+=frame.dt
  camera.position.x+=.035
  update()
 }
 assert.notDeepEqual(crab.pose,pose)
 assert.equal(clouds.length,0)
 frame.diving=true
 for(let i=0;i<20;i++){
  frame.clock+=frame.dt
  camera.position.x+=.035
  update()
 }
 assert.ok(clouds.length>0)
 assert.ok(clouds.every(([x,y,z])=>Math.abs(y-ctx.deep.height(x,z))<.01))
 frame.paused=true
 look('sea-pens')
 const pens=basin.children.find(o=>o.name.includes('Funiculina'))
 assert.ok(pens?.visible&&pens.geometry.drawRange.count>0)
 look('basin-wall')
 ray.setFromCamera(new T.Vector2(),camera)
 const fans=basin.children.filter(o=>o.name.includes('Fan sponges'))
 assert.ok(fans.some(o=>o.visible&&ray.intersectObject(o).length))
 frame.detailMeters=1
 update()
 assert.ok(fans.every(o=>!o.visible))
 frame.detailMeters=16
 look('twilight-shoal')
 assert.ok(draw.visible>0)
 for(const id of ['silvery-lightfish','blue-whiting']){
  assert.ok(draw.items.some(a=>a.id===id&&a.pos.distanceTo(camera.position)<2.5&&a.level),id)
 }
 look('kronemanet')
 assert.equal(camera.position.y,-250)
 ray.setFromCamera(new T.Vector2(),camera)
 const jelly=draw.pick(ray)
 assert.equal(jelly?.id,'helmet-jelly')
 const raised=jelly.pose.slice(),placeAtRest=jelly.mat.clone()
 update()
 assert.deepEqual(jelly.pose,raised)
 assert.ok(jelly.mat.equals(placeAtRest))
 const crowns=draw.items.filter(a=>a.id==='helmet-jelly')
 assert.ok(crowns.some(a=>a.pos.y>-210)&&crowns.some(a=>a.pos.y<-290))
 frame.paused=false
 for(const seconds of [2,14,25,55,108]){
  frame.clock=seconds
  update()
  assert.ok(!jelly.mat.equals(placeAtRest))
  assert.ok(jelly.level&&jelly.pos.distanceTo(camera.position)<1.1)
  assert.ok(crowns.every(a=>a.pos.y<=-200&&a.pos.y>=-300&&a.pose[2]>=-3&&a.pose[2]<=-2))
  assert.ok(crowns.every(a=>travel.valid(a.pos.x,a.pos.y,a.pos.z,a.radius)))
  if(seconds===25)assert.equal(jelly.pose[2],-3)
 }
 assert.equal(jelly.pose[2],-2)
 for(const a of draw.items){
  assert.ok(travel.valid(a.pos.x,a.pos.y,a.pos.z,0),a.id)
  assert.ok(a.pose.every(Number.isFinite)&&a.mat.determinant()>0,a.id)
 }
 camera.position.set(0,-8,0)
 update()
 assert.equal(draw.visible,0)
 assert.equal(basin.visible,false)
})
