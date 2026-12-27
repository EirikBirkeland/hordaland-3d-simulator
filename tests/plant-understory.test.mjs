import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {flora} from '../src/fjord/flora.js'
import {juvenile} from '../src/fjord/flora/juvenile.js'
import {understory} from '../src/fjord/flora/understory.js'
import {red} from '../src/fjord/flora/red.js'
import {turf} from '../src/fjord/flora/turf.js'

test('Each small blade has its own coordinate from attachment to tip',()=>{
 for(const [build,count] of [[juvenile,2],[understory,7],[red,7],[turf,10]]){
  const {attributes:{position,uv},index}=build(42)
  assert.equal(uv.count,position.count)
  const roots=new Set(),tips=new Set()
  for(let i=0;i<uv.count;i++){
   const x=uv.getX(i),id=Math.round(x/4),t=uv.getY(i)
   assert.ok(Math.abs(x-4*id)<=1&&t>=0&&t<=1)
   if(id&&t===0)roots.add(id)
   if(id&&t>.85)tips.add(id)
  }
  assert.equal(roots.size,count)
  assert.deepEqual(roots,tips)
  // A triangle spanning two blades would stretch as they moved apart.
  for(let j=0;j<index.count;j+=3){
   const ids=[0,1,2].map(k=>Math.round(uv.getX(index.getX(j+k))/4))
   assert.equal(new Set(ids).size,1)
  }
 }
})

test('Shortening the draw distance trims distant growth with the camera still and leaves the nearby root in place',()=>{
 const group=new T.Group()
 const plane=new T.Mesh(new T.PlaneGeometry(8,10).rotateX(-Math.PI/2).translate(0,-5,0))
 plane.userData.ledge=true
 group.add(plane)
 const site={index:1,floor:()=>-8,normal:()=>new T.Vector3(0,1,0)}
 const uniforms={sun:{value:new T.Vector3(1,2,3).normalize()}}
 const water={uniforms,material:mode=>new T.ShaderMaterial({uniforms:{...uniforms,mode:{value:mode}}})}
 const pos=new T.Vector3(0,-5,4.25)
 const stipe={id:'forest-kelp',kind:'kelp',size:2.79,scale:1,pos,mat:new T.Matrix4().setPosition(pos)}
 const garden=flora({site,group,water,ao:{shade(){}},rocks:[],animals:{items:[stipe]}})
 const camera=new T.PerspectiveCamera(61,1.6,.026,220)
 camera.position.set(0,-4.7,5.5)
 camera.updateMatrixWorld()
 function visible(metres){
  garden.update(camera,0,'high',metres)
  const batches=group.children.filter(m=>m.isInstancedMesh&&m.visible)
  const roots=batches.filter(m=>m.material.uniforms.mode.value===0)
  assert.equal(roots.length,1)
  const matrix=new T.Matrix4()
  roots[0].getMatrixAt(0,matrix)
  assert.ok(new T.Vector3().setFromMatrixPosition(matrix).distanceTo(pos)<.005)
  return batches.reduce((n,m)=>n+m.count*m.geometry.index.count/3,0)
 }
 const high=visible(16),medium=visible(7),low=visible(3)
 assert.ok(high>medium&&medium>low)
 assert.equal(visible(16),high)
})
