import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {sites,heightField,depthPath} from '../src/sites.js'
import {shoals,populate} from '../src/schools.js'
import {waterSystem} from '../src/water.js'
import {pelagic} from '../src/fjord/pelagic.js'
import {cleaning} from '../src/fjord/ecology/cleaning.js'

const h=1/30
function setup(t,index=0){
 const path=new URL('../'+depthPath(sites[index]),import.meta.url)
 const site={...sites[index],index,...heightField(JSON.parse(readFileSync(path)))}
 const ground={group:new T.Group(),bed:site.floor,rocks:[]}
 const life=shoals(waterSystem())
 t.after(()=>life.dispose())
 populate(site,ground,life)
 const [client,cleaner]=life.sim.fish.filter(a=>a.station)
 return {site,ground,life,client,cleaner}
}

for(const index of [0,1])test(sites[index].title+' has a visible cleaning visit from the opening map',t=>{
 const {life,ground,client,cleaner}=setup(t,index)
 assert.equal(cleaner.id,'goldsinny')
 assert.equal(client.id,'ballan-wrasse')
 assert.ok(client.length>2*cleaner.length)
 const [[name,x,z,yaw,pitch,,depth]]=ground.cleaningSpots
 assert.match(name,/cleaning/i)
 const camera=new T.PerspectiveCamera(61,16/9,.026,220)
 camera.position.set(x,-depth,z)
 camera.rotation.set(pitch*Math.PI/180,-yaw*Math.PI/180,0,'YXZ')
 camera.updateMatrixWorld()
 assert.ok(-depth>ground.bed(x,z))
 const jaw=new T.Vector3(),inverse=new T.Matrix4()
 let remaining=client.parasites,previous=-Infinity,withdrawn=true,parted=false
 assert.ok(remaining>=3)
 for(let frame=1;frame<=15/h;frame++){
  life.sim.update(frame*h,camera.position)
  if(cleaner.activity==='Leaving cleaning station')parted=true
  if(cleaner.activity!=='Cleaning parasites')continue
  assert.equal(client.activity,'Presenting flank')
  for(const a of [client,cleaner]){
   const p=a.pos.clone().project(camera)
   assert.ok(p.z>0&&p.z<1&&Math.abs(p.x)<.2&&Math.abs(p.y)<.2)
   assert.ok(a.cleaning&&!a.hunt&&!a.sheltering&&!a.dead)
   assert.ok(a.speed<.012&&a.pose[3]>1)
  }
  // Measure the mouth on the actual model at each removal. A clock
  // ticking next to the client without contacting it cannot pass.
  jaw.set(.495*cleaner.size,0,0).applyMatrix4(cleaner.mat)
     .applyMatrix4(inverse.copy(client.mat).invert()).divideScalar(client.size)
  if(jaw.z>.11)withdrawn=true
  if(client.parasites===remaining)continue
  assert.equal(client.parasites,remaining-1)
  assert.ok(withdrawn&&cleaner.lastMeal-previous>1)
  assert.ok(Math.abs(jaw.x)<.08&&Math.abs(jaw.y)<.09&&jaw.z>.05&&jaw.z<.095)
  remaining=client.parasites
  previous=cleaner.lastMeal
  withdrawn=false
 }
 assert.equal(remaining,0)
 assert.ok(parted&&!cleaner.cleaning&&!client.cleaning)
 assert.ok(cleaner.fedUntil>15)
 assert.ok(client.pos.distanceTo(cleaner.pos)>.32)
})

test('An interrupted cleaning visit yields immediately to control, alarm or disappearance',t=>{
 const {site,ground,life,client,cleaner}=setup(t)
 const controls=cleaning(site,ground,[client,cleaner])
 let time=0
 for(const [a,key,value] of [[client,'pilot',{}],[cleaner,'pilot',{}],[client,'fear',.7],
     [cleaner,'absent',true],[cleaner,'dead',true],[client,'sheltering',true]]){
  time+=10
  controls.update(time,h)
  assert.ok(client.cleaning&&cleaner.cleaning)
  const original=a[key]
  a[key]=value
  controls.update(time+h,h)
  assert.ok(!client.cleaning&&!cleaner.cleaning)
  assert.equal(controls.steer(cleaner,time+h,h,{}),null)
  a[key]=original
 }
 // The diver and submersible share a disturbance position. A predator
 // can also be sensed between the pair update and the local steering.
 controls.update(time+10,h)
 assert.ok(client.cleaning&&cleaner.cleaning)
 controls.update(time+10+h,h,client.pos)
 assert.ok(!client.cleaning&&!cleaner.cleaning)
 controls.update(time+20,h)
 assert.ok(client.cleaning&&cleaner.cleaning)
 assert.equal(controls.steer(client,time+20,h,{},cleaner.pos),null)
 assert.ok(!client.cleaning&&!cleaner.cleaning)
 assert.equal(controls.steer(life.sim.fish[0],time+20,h,{}),null)
})

test('After leaving, both wrasse can return up the slope for another visit',t=>{
 const {site,ground,client,cleaner}=setup(t,1)
 const advance=pelagic(site,ground,[client,cleaner])
 let visits=0,cleaned=false
 for(let i=1;i<=120/h;i++){
  advance(i*h,h)
  if(client.parasites>0)cleaned=false
  else if(!cleaned){
   visits++
   cleaned=true
   if(visits===2)return
  }
 }
 assert.fail('The wrasse did not both return and finish a second visit')
})
