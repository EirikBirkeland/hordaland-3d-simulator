import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {loadSite,sites} from '../src/sites.js'
import {shoals,populate} from '../src/schools.js'
import {reef} from '../src/reef.js'
import {waterSystem} from '../src/water.js'

// DIVE_STRESS=1 extends each stop to ten simulated seconds.
const fps=30,frames=process.env.DIVE_STRESS?10*fps:20
const swimming=new Set(['cruise','shoal','shark','eel','hover'])
const worldState=a=>[a.id,...a.pos.toArray(),...a.mat.elements,...(a.pose??[]),
 ...(a.vel?.toArray()??[]),a.speed,a.fear,a.hunt,a.absent,a.visibility,a.dead,a.fedUntil]

function view(site,[,x,z,h,p,lift,depth],reverse=false){
 const camera=new T.PerspectiveCamera(61,16/9,.026,220)
 camera.position.set(x,depth?-depth:site.floor(x,z)+(lift??2.13),z)
 camera.rotation.set(p*Math.PI/180,((reverse?180:0)-h)*Math.PI/180,0,'YXZ')
 camera.updateMatrixWorld()
 return camera
}

function dispose(ground,life){
 // Animal geometry is shared across dives. The draw batches and materials
 // are owned by this site, as are the terrain and particle geometries.
 const pending=new Set()
 for(const group of [ground.group,life.group])group.traverse(o=>{
  if(o.material)pending.add(o.material)
  if(o.isInstancedMesh)pending.add(o)
  if(group===ground.group&&o.geometry)pending.add(o.geometry)
 })
 for(const resource of pending)resource.addEventListener('dispose',()=>pending.delete(resource))
 ground.dispose()
 life.dispose()
 assert.equal(life.group.children.length,0)
 assert.deepEqual([...pending].map(o=>o.type),[],'Unreleased site resources')
}

async function dive(index,run){
 const site=await loadSite(index),water=waterSystem(),life=shoals(water)
 const ground=await reef(site,water,life)
 try{
  populate(site,ground,life)
  const fish=life.items.filter(a=>swimming.has(a.profile?.style))
  assert.ok(fish.some(a=>!a.absent),site.title+' has no free-swimming fish')
  return run(site,ground,life,fish)
 }finally{
  dispose(ground,life)
 }
}

function checkFrame(items,ground,previous,time){
 const forward=new T.Vector3()
 for(const a of items){
  const {x,y,z}=a.pos
  const where=()=>a.id+' at '+time.toFixed(3)+' s, xyz '+a.pos.toArray().map(x=>x.toFixed(3))
  if(!a.mat.elements.every(Number.isFinite)||!Number.isFinite(x+y+z+a.scale)||
     (a.vel&&!Number.isFinite(a.vel.lengthSq()))||
     (a.pose&&(a.pose.length!==4||!a.pose.every(Number.isFinite))))
   assert.fail('Invalid transform, velocity or pose for '+where())
  if(Math.max(Math.abs(x),Math.abs(z))>50)assert.fail('Outside site for '+where())
  const prev=previous.get(a)
  if(!prev||a.absent||a.alive===false)continue
  const gap=y-ground.bed(x,z)
  if(!(gap>=.05*a.length&&y<0))assert.fail('Clearance '+gap+' m for '+where())
  const phase=a.pose[0],advance=phase-prev.phase
  // Include vertical clearance corrections in the displacement budget.
  const speed=fps*Math.hypot(x-prev.x,y-prev.y,z-prev.z)
  if(speed>2*a.profile.burst+.3)assert.fail('Jump of '+speed+' m/s for '+where())
  if(!(advance>0&&advance<=6*a.profile.beat*2*Math.PI/fps))
   assert.fail('Tail phase advanced '+advance+' rad for '+where())
  forward.setFromMatrixColumn(a.mat,0).normalize()
  if(forward.dot(prev.forward)<.85)assert.fail('Discontinuous heading for '+where())
  prev.forward.copy(forward)
  prev.x=x;prev.y=y;prev.z=z;prev.phase=phase
 }
}

function checkBatches(life,fish,name){
 // A scene can advance on the CPU while leaving stale poses on screen.
 // The instance buffer stores the tail phase at single precision.
 const phases=new Set(fish.filter(a=>a.level).map(a=>Math.fround(a.pose[0])))
 for(const mesh of life.group.children){
  if(!mesh.count)continue
  const pose=mesh.geometry.attributes.pose
  assert.ok(pose?.count>=mesh.count,name+' has a missing or undersized pose buffer')
  assert.ok(pose.array.subarray(0,4*mesh.count).every(Number.isFinite),name+' has invalid instance poses')
  for(let i=0;i<mesh.count;i++)phases.delete(pose.getX(i))
 }
 assert.equal(phases.size,0,name+' has stale or missing tail phases')
}

function localData(t){
 t.mock.method(globalThis,'fetch',async path=>({
  ok:true,json:async()=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
 }))
 t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture())
}

for(const diving of [false,true])for(const [index,{title}] of sites.entries())test(title+(diving?' diving':' observer')+' motion, clearance, pause and disposal',async t=>{
 localData(t)
 await dive(index,(site,ground,life,fish)=>{
  const previous=new Map(fish.map(a=>[a,{x:a.pos.x,y:a.pos.y,z:a.pos.z,phase:a.pose[0],
   forward:new T.Vector3().setFromMatrixColumn(a.mat,0).normalize()}]))
  const start=fish.map(a=>a.pos.clone())
  let tick=0
  for(const [i,spot] of site.spots.entries()){
   const camera=view(site,spot)
   for(let j=0;j<frames;j++){
    const time=++tick/fps
    life.update(camera,time,'high',null,diving)
    checkFrame(life.items,ground,previous,time)
   }
   assert.ok(life.visible,spot[0]+' is empty')
   checkBatches(life,fish,spot[0])
   const frozen=life.items.map(worldState)
   const next=view(site,site.spots[(i+1)%site.spots.length])
   for(const [eye,detail] of [[next,'low'],[camera,'high']]){
    life.update(eye,tick/fps,detail,null,diving)
    assert.equal(life.items.length,frozen.length)
    life.items.forEach((a,k)=>assert.deepEqual(worldState(a),frozen[k],a.id+' moved while paused at '+spot[0]))
   }
  }
  assert.ok(fish.some((a,k)=>a.pos.distanceTo(start[k])>.1),'Fish stayed at their initial positions')
 })
})

test('Duesund fish keep the same time on and off screen',async t=>{
 localData(t)
 // The diver's position affects flight responses. Only change the view
 // direction and mesh detail between these seeded replays.
 const replay=reverse=>dive(sites.findIndex(s=>s.id==='duesund'),(site,ground,life,fish)=>{
  const camera=view(site,site.spots[0],reverse)
  for(let i=0;i<=fps;i++)life.update(camera,i/fps,reverse?'low':'high',null,true)
  return fish.map(a=>({visible:!!a.level,state:worldState(a)}))
 })
 const front=await replay(false),back=await replay(true)
 assert.equal(front.length,back.length)
 assert.ok(front.some((a,i)=>a.visible!==back[i].visible),'Expected a change in visible fish')
 front.forEach((a,i)=>assert.deepEqual(a.state,back[i].state,a.state[0]+' changed with the view'))
})

test('Strike at mouth, protection for followed animals and offscreen recruitment',async()=>{
 const {feeding}=await import('../src/fjord/feeding.js')
 const school=Array.from({length:16},()=>({
  schoolId:1,id:'herring',pos:new T.Vector3(-.43,0,0),length:.29,seed:.28
 }))
 const hunter={pos:new T.Vector3(),length:1,mat:new T.Matrix4(),scale:1,seed:.1,hunt:.8,fear:0}
 const events=feeding(school)
 const a=school[0]
 assert.equal(events.strike(hunter,a,1),false)
 a.pos.x=.43
 assert.equal(events.strike(hunter,a,1,a),false)
 assert.equal(events.strike(hunter,a,1),true)
 assert.equal(a.dead,true)
 assert.ok(hunter.fedUntil>1)
 const near=new T.Vector3(),far=new T.Vector3(14,0,0)
 events.update(2,far)
 assert.equal(a.dead,true)
 events.update(90,near)
 assert.equal(a.dead,true)
 events.update(91,far)
 assert.equal(a.dead,false)
 assert.equal(a.shoal.out,0)
})

test('Seafloor shadow follows a fish and clears when it departs',async()=>{
 const {contactMap}=await import('../src/fjord/contacts.js')
 const a={id:'plaice',awake:true,length:.5,pos:new T.Vector3(0,.03,0),mat:new T.Matrix4(),profile:{style:'flat'}}
 const u=waterSystem().uniforms,mask=contactMap({floor:()=>0},[a],u)
 mask.update(new T.Vector3())
 const data=u.contacts.value.image.data
 assert.ok(data.some(x=>x>130))
 a.pos.y=2
 mask.update(new T.Vector3())
 assert.ok(data.every(x=>x===0))
 mask.dispose()
 assert.equal(u.contacts.value,null)
})

test('Only a diver disturbs the wrasse, including when it is selected',async t=>{
 localData(t)
 const replay=(near,diving)=>dive(sites.findIndex(s=>s.id==='duesund'),(site,ground,life,fish)=>{
  const camera=view(site,site.spots[0])
  const a=fish.find(a=>a.id==='cuckoo-wrasse'&&!a.absent)
  assert.ok(a)
  for(let i=1;i<=fps;i++){
   if(near){
    camera.position.copy(a.pos)
    camera.position.x+=.13
   }else camera.position.set(42,-3,40)
   camera.lookAt(a.pos);camera.updateMatrixWorld()
   life.update(camera,i/fps,'low',a,diving)
  }
  return {animals:life.items.map(worldState),fear:a.fear,action:a.activity}
 })
 const normal=await replay(false,false),close=await replay(true,false)
 assert.deepEqual(close,normal)
 const diver=await replay(true,true)
 assert.equal(diver.action,'Evading')
 assert.ok(diver.fear>close.fear+.3,'Expected the diver to cause a flight response')
})
