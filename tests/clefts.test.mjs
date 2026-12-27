import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {random,sites,heightField,depthPath} from '../src/sites.js'
import {cleft} from '../src/fjord/colonies/cleft.js'
import {retreat} from '../src/fjord/colonies/retreat.js'
import {shoals} from '../src/schools.js'
import {reef} from '../src/reef.js'
import {waterSystem} from '../src/water.js'

function occluded(eye,point,stone){
 const ray=new T.Raycaster(eye,point.clone().sub(eye).normalize(),0,eye.distanceTo(point)-.0001)
 return ray.intersectObject(stone).length>0
}

test('The two lips join at the back, leaving water and a solid sill on every route',()=>{
 const material=new T.MeshBasicMaterial({side:T.DoubleSide})
 for(const seed of [0,342,21691,21692,74191]){
  const rand=random(seed)
  const {geometry,routes,growth,eye}=cleft(new T.Vector3(-16,-8,31),rand()*6.28,rand)
  const stone=new T.Mesh(geometry,material)
  const ids=geometry.index.array,edges=new Set()
  for(let i=0;i<ids.length;i+=3)for(let k=0;k<3;k++){
   const a=ids[i+k],b=ids[i+(k+1)%3]
   edges.add(a+','+b)
  }
  assert.equal(edges.size,ids.length)
  for(const edge of edges)assert.ok(edges.has(edge.split(',').reverse().join(',')),'open edge')
  assert.ok(growth.length>8)
  for(const {p,n} of growth){
   const ray=new T.Raycaster(p.clone().addScaledVector(n,.003),n.clone().negate())
   const hit=ray.intersectObject(stone)[0]
   assert.ok(hit&&hit.point.distanceTo(p)<.00001,'detached from the facet')
  }
  for(const {perch,hide,normal,peek,size} of routes){
   const forward=perch.clone().sub(hide).normalize()
   for(let j=0;j<=12;j++){
    const p=perch.clone().lerp(hide,j/12).addScaledVector(normal,.035)
    const ray=new T.Raycaster(p,normal.clone().negate())
    const floor=ray.intersectObject(stone)[0]
    assert.ok(floor&&Math.abs(floor.distance-.035)<1e-5,'unsupported shrimp')
    ray.set(p,normal)
    const roof=ray.intersectObject(stone)[0]
    if(j===0)assert.ok(!roof,'feeding perch is covered')
    if(j===12)assert.ok(roof&&roof.distance>.018&&roof.distance<.08,'missing recess')
   }
   const eyes=t=>perch.clone().lerp(hide,t).addScaledVector(forward,.286*size).addScaledVector(normal,.192*size)
   assert.ok(!occluded(eye,eyes(0),stone))
   assert.ok(!occluded(eye,eyes(peek),stone))
   assert.ok(occluded(eye,eyes(1),stone))
  }
 }
})

test('Shrimp peer over the lip, freeze on pause, and reverse if approached again',()=>{
 const rand=random(1616),{routes,eye}=cleft(new T.Vector3(),.53,rand)
 for(const route of routes){
  const {perch,hide,normal,size,peek}=route
  const step=retreat(route,size,rand),matrix=new T.Matrix4(),p=new T.Vector3()
  const near=perch.clone().addScaledVector(normal,.32)
  const lip=perch.clone().lerp(hide,peek)
  let watch=0
  for(let i=0;i<540;i++){
   const t=i/60
   const motion=step(t,i===0?eye:i<=60?near:eye,matrix)
   assert.ok(motion>=0,'model was switched off')
   assert.ok(Math.abs(matrix.getMaxScaleOnAxis()-size)<1e-7)
   p.setFromMatrixPosition(matrix)
   if(i>=30&&i<=120)assert.ok(p.distanceTo(hide)<1e-6)
   if(p.distanceTo(lip)>1e-6)continue
   const paused=matrix.clone()
   step(t,near,matrix)
   assert.ok(paused.equals(matrix))
   if(++watch===30){
    step(t+1/60,near,matrix)
    p.setFromMatrixPosition(matrix)
    assert.ok(p.distanceTo(hide)<lip.distanceTo(hide)&&p.distanceTo(lip)<.04)
    step(t+.5,near,matrix)
    assert.ok(p.setFromMatrixPosition(matrix).distanceTo(hide)<1e-6)
    step(t+8,eye,matrix)
    assert.ok(p.setFromMatrixPosition(matrix).distanceTo(perch)<1e-6)
    break
   }
  }
  assert.equal(watch,30)
 }
})

for(const index of [0,1])test(sites[index].title+' has a clear approach to an inhabited crevice',async()=>{
 const chart=sites[index],file=new URL('../'+depthPath(chart),import.meta.url)
 const site={...chart,index,...heightField(JSON.parse(readFileSync(file)))}
 const water=waterSystem(),life=shoals(water),ground=await reef(site,water,life)
 try{
  const [[,x,z,heading,pitch,lift]]=ground.creviceSpots
  const camera=new T.PerspectiveCamera(61,1.6,.026,220)
  camera.position.set(x,site.floor(x,z)+lift,z)
  camera.rotation.set(pitch*Math.PI/180,-heading*Math.PI/180,0,'YXZ')
  camera.updateMatrixWorld()
  const eye=camera.position,dir=camera.getWorldDirection(new T.Vector3())
  let visitor
  for(let i=0;i<=14;i++){
   visitor=eye.clone().addScaledVector(dir,i*.05)
   assert.ok(visitor.y>ground.swimBed(visitor.x,visitor.z)+.21)
  }
  const layer=ground.group.getObjectByName('Living rock')
  const shrimp=layer.getObjectByName('Striped shrimp'),stone=layer.getObjectByName('Split gneiss')
  for(const mesh of layer.children.filter(m=>m.name==='Split gneiss')){
   const p=mesh.geometry.attributes.position
   for(let i=0;i<p.count;i++)
    assert.ok(ground.bed(p.getX(i),p.getZ(i))>=p.getY(i),'rock protrudes through clearance')
  }
  for(const [t,position,hidden] of [[0,eye,false],[.5,visitor,true],[2,visitor,true],[10,eye,false]]){
   ground.update(camera,t,'high',position)
   assert.ok(shrimp.count>=3)
   for(let i=0;i<3;i++){
    const m=new T.Matrix4()
    shrimp.getMatrixAt(i,m)
    const eyes=new T.Vector3(.286,.192,.053).applyMatrix4(m)
    assert.equal(occluded(eye,eyes,stone),hidden)
    assert.ok(eyes.project(camera).lengthSq()<1.1)
   }
  }
 }finally{ground.dispose();life.dispose()}
})
