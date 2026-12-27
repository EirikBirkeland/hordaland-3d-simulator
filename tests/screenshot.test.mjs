import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {wholeScene,setDrawRange} from '../src/screenshot.js'
import {growInstances} from '../src/fjord/instances.js'
import {rockRange} from '../src/fjord/rock-range.js'
import {relief} from '../src/coast/terrain/relief.js'
import {createField} from '../src/coast/terrain/field.js'
import {readFileSync} from 'node:fs'

test('Manual draw override reaches beyond the scene and restores the current camera',()=>{
 const camera=new T.PerspectiveCamera(63,2,.026,220)
 const old=camera.projectionMatrix.clone()
 setDrawRange(camera,false,true)
 assert.ok(wholeScene>camera.far&&camera.far>2000&&Number.isFinite(wholeScene))
 assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
 assert.equal(camera.userData.fullRange,true)
 setDrawRange(camera,true,false)
 assert.equal(camera.near,.12)
 assert.equal(camera.far,12000)
 setDrawRange(camera,false,false)
 assert.ok(old.equals(camera.projectionMatrix))
 assert.equal(camera.userData.fullRange,false)
 assert.equal(rockRange.max,50)
})

test('Distant Duesund seabed tiles respond even when the camera stays still',()=>{
 const field=createField(JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url))))
 const camera=new T.PerspectiveCamera(),subsea=new T.Group()
 const terrain=relief({coast:new T.Group(),subsea,water:{material:()=>new T.MeshBasicMaterial()}},field)
 const count=full=>{
  setDrawRange(camera,false,full)
  terrain.update({camera})
  return subsea.children.filter(m=>m.visible).length
 }
 const normal=count(false)
 assert.ok(normal>0&&normal<subsea.children.length)
 assert.equal(count(true),subsea.children.length)
 assert.equal(count(false),normal)
})

test('Full range gravel batches retain colour and transforms when growing',()=>{
 const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),2)
 batch.setColorAt(1,new T.Color(.5,.25,1))
 batch.setMatrixAt(1,new T.Matrix4().makeTranslation(12,-4,8))
 growInstances(batch)
 assert.equal(batch.instanceMatrix.count,4)
 assert.equal(batch.instanceColor.count,4)
 assert.equal(batch.count,2)
 assert.deepEqual([...batch.instanceColor.array.slice(3,6)],[.5,.25,1])
 assert.deepEqual([...batch.instanceMatrix.array.slice(28,31)],[12,-4,8])
})
