import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {gneiss} from '../src/fjord/gneiss.js'
import {rockBudget} from '../src/fjord/budget.js'
import {details} from '../src/fjord/geology/details.js'
import {reef} from '../src/reef.js'
import {readRockDistance,saveRockDistance} from '../src/fjord/rock-range.js'
import {waterSystem} from '../src/water.js'
import {loadSite} from '../src/sites.js'
import {shoals,populate} from '../src/schools.js'
import {guestSites} from '../src/fjord/helm/guests.js'
import {locations} from '../src/locations.js'
import {family,ids} from '../src/library.js'

test('Every rock tier is closed, indexed and smoothly shaded across all six cube faces',()=>{
 const v=new T.Vector3()
 for(let k=0;k<8;k++){
  let previous=0
  for(let t=0;t<=2;t++){
   const g=gneiss(k,t),{normal,position}=g.attributes
   const edges=new Map()
   for(let i=0;i<normal.count;i++){
    assert.ok(Math.abs(v.fromBufferAttribute(normal,i).length()-1)<.001)
    assert.ok(v.dot(new T.Vector3().fromBufferAttribute(position,i))>0)
   }
   const a=g.index.array
   for(let i=0;i<a.length;i++){
    const m=a[i],n=a[i%3===2?i-2:i+1]
    const key=Math.min(m,n)*position.count+Math.max(m,n)
    edges.set(key,(edges.get(key)||0)+1)
   }
   assert.ok([...edges.values()].every(n=>n===2))
   assert.ok(a.length/3>previous)
   previous=a.length/3
   g.dispose()
  }
  assert.ok(previous>=(k<6?3500:900))
 }
})

test('An approaching stone moves between exactly one draw tier at a time',()=>{
 const group=new T.Group(),mat=waterSystem().material(7)
 const stone=new T.InstancedMesh(gneiss(3),mat,1)
 stone.userData.stone=3;stone.setMatrixAt(0,new T.Matrix4())
 group.add(stone)
 const update=rockBudget(group,mat),camera=new T.PerspectiveCamera(61,1,.03,220)
 for(const [d,name] of [[3,'near'],[30,'middle'],[94,'far'],[130,null],[3,'near']]){
  camera.position.z=d;camera.updateMatrixWorld()
  update(camera)
  const shown=group.children.filter(m=>m.count&&m.visible)
  assert.deepEqual(shown.map(m=>m.geometry.name.split(' · ')[1]),name?[name]:[])
 }
})

test('The detail distance remembers valid metres and tolerates unavailable browser storage',()=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 try{
  let stored,key
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
   getItem:k=>k===key?stored:null,setItem:(k,v)=>{key=k;stored=v}
  }})
  assert.equal(readRockDistance(),16)
  for(const d of [1,24,50]){
   saveRockDistance(d)
   assert.equal(readRockDistance(),d)
  }
  for(stored of ['0','-1','1.5','51','broken','Infinity'])assert.equal(readRockDistance(),16)
  Object.defineProperty(globalThis,'localStorage',{get(){throw new Error('storage blocked')}})
  assert.equal(readRockDistance(),16)
  assert.doesNotThrow(()=>saveRockDistance(25))
 }finally{
  if(old)Object.defineProperty(globalThis,'localStorage',old)
  else delete globalThis.localStorage
 }
})

test('Changing the shell fade distance crosses cell boundaries without extending or trimming gravel',()=>{
 const group=new T.Group(),mat=new T.MeshBasicMaterial(),shape=new T.BoxGeometry()
 const {layer,finish}=details(group,()=>1)
 const origin=new T.Vector3(),up=new T.Vector3(0,1,0)
 for(const reach of [undefined,109]){
  layer([shape],mat,reach)(0,origin,up,.11,0,0,1)
 }
 const update=finish(),cam=new T.PerspectiveCamera(61,1,.026,220)
 const [shell,gravel]=group.children[0].children
 for(const [distance,cutoff,count,stones] of [[10,1,0,1],[10,16,1,1],[40,16,0,0],[40,50,1,0],[47,50,1,0],[50,50,0,0],[1,1,0,1],[.6,1,1,1]]){
  cam.position.z=distance;cam.updateMatrixWorld();update(cam,0,cutoff)
  assert.equal(shell.count,count)
  assert.equal(gravel.count,stones)
  if(count){
   const size=shell.instanceMatrix.array[0]
   assert.ok(distance===47?size>0&&size<.11:Math.abs(size-.11)<1e-6)
  }
 }
})

test('A boulder retains its attachment surface while growth is in range',()=>{
 const group=new T.Group(),mat=waterSystem().material(7)
 const stone=new T.InstancedMesh(gneiss(3),mat,2)
 stone.userData.stone=3
 stone.userData.hasDetails=new Uint8Array([1,0])
 stone.setMatrixAt(0,new T.Matrix4().makeTranslation(-2,0,0))
 stone.setMatrixAt(1,new T.Matrix4().makeTranslation(2,0,0))
 group.add(stone)
 const update=rockBudget(group,mat),cam=new T.PerspectiveCamera(61,1,.03,220)
 for(const [distance,cutoff,count] of [[30,16,0],[30,50,1],[30,1,0],[21,24,1],[4,24,2],[21,24,1],[30,24,0]]){
  cam.position.z=distance;cam.updateMatrixWorld();update(cam,cutoff)
  assert.equal(stone.count,count)
  if(count===1)assert.equal(stone.instanceMatrix.array[12],-2)
 }
})

test('The Vågen shell bed streams rock growth, mussels and small plants to the slider distance at a fixed pose',async t=>{
 t.mock.method(globalThis,'fetch',async path=>({ok:true,json:async()=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))}))
 const site=await loadSite(0),water=waterSystem(),life=shoals(water)
 const ground=await reef(site,water,life)
 try{
  const camera=new T.PerspectiveCamera(61,5120/2160,.026,220)
  const [,x,z,h,p,lift]=site.spots.find(([name])=>name==='Shell bed')
  camera.position.set(x,site.floor(x,z)+lift,z)
  camera.rotation.set(p*Math.PI/180,-h*Math.PI/180,0,'YXZ')
  camera.updateMatrixWorld()
  const bed=ground.group.getObjectByName('Blue mussel')
  const barnacles=ground.group.getObjectByName('Chalk barnacles')
  const plants=ground.group.children.filter(m=>m.name.startsWith('Understory '))
  assert.ok(plants.length>0)
  const pos=new T.Vector3(),mat=new T.Matrix4()
  function farthest(meshes){
   let far=0
   for(const mesh of meshes)for(let j=0;j<mesh.count;j++){
    mesh.getMatrixAt(j,mat)
    far=Math.max(far,pos.setFromMatrixPosition(mat).distanceTo(camera.position))
   }
   return far
  }
  ground.update(camera,0,'high',null)
  const initial=bed.count
  assert.ok(initial>400)
  for(const quality of ['high','medium','low']){
   for(const distance of [16,1,32,50,16]){
    ground.update(camera,0,quality,null,distance)
    for(const meshes of [[bed],[barnacles],plants]){
     const far=farthest(meshes)
     assert.ok(far<=distance,meshes[0].name+' outside '+distance+' m')
     if(distance>=16)assert.ok(far>.85*distance,quality+' '+meshes[0].name+' ended at '+far+' of '+distance+' m')
    }
    if(distance===16&&quality==='high')assert.equal(bed.count,initial)
    if(distance===50&&quality==='high')assert.ok(bed.count>3600,'expanded colony budget')
    const version=bed.instanceMatrix.version
    ground.update(camera,1,quality,null,distance)
    assert.equal(bed.instanceMatrix.version,version)
   }
  }
 }finally{ground.dispose();life.dispose()}
})

test('The coastal beds have rooted, reachable plants and the deep encounters stay separate',async t=>{
 t.mock.method(globalThis,'fetch',async path=>({ok:true,json:async()=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))}))
 for(const id of ids.filter(id=>['kelp','wrack'].includes(family(id)))){
  assert.ok(locations[id]?.length,id)
  assert.ok(locations[id].every(i=>i<2),id)
  assert.equal(guestSites[id],undefined)
 }
 assert.deepEqual(locations.kvikksolvmonsteret,[2])
 for(const index of [0,1]){
  const site=await loadSite(index),water=waterSystem(),life=shoals(water)
  const ground=await reef(site,water,life)
  try{
   populate(site,ground,life)
   const [name,x,z,h,p,,depth]=site.spots.at(-1)
   const camera=new T.PerspectiveCamera(61,1.6,.026,220)
   camera.position.set(x,-depth,z)
   assert.ok(camera.position.y>ground.bed(x,z)+.21)
   camera.rotation.set(p*Math.PI/180,-h*Math.PI/180,0,'YXZ')
   camera.updateMatrixWorld()
   life.update(camera,0,'high')
   for(const a of life.items.filter(a=>a.kind==='wrack'||a.kind==='kelp')){
    assert.ok(ground.bed(a.pos.x,a.pos.z)<=a.pos.y+.002,a.id+' buried')
   }
   for(const id of ['bladderwrack','knotted-wrack','toothed-wrack']){
    const specimens=life.items.filter(a=>a.id===id)
    assert.ok(specimens.length>4,id)
    for(const a of specimens){
     assert.ok(a.pos.y< -a.scale*a.size,id)
     assert.ok(Math.abs(ground.bed(a.pos.x,a.pos.z)-a.pos.y)<.002,id+' holdfast')
    }
   }
   const focal=life.items.find(a=>a.id===(index?'bladderwrack':'knotted-wrack'))
   const centre=focal.pos.clone().addScaledVector(T.Object3D.DEFAULT_UP,.48*focal.size*focal.scale).project(camera)
   assert.ok(Math.abs(centre.x)<.2&&Math.abs(centre.y)<.5&&focal.level==='high',name)
  }finally{life.dispose();ground.dispose()}
 }
})
