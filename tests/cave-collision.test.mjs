import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {collisions} from '../src/fjord/geology/cliffs/collisions.js'

function near(actual,expected,tolerance=.003){
 assert.ok(Math.abs(actual-expected)<=tolerance,`Expected ${expected} ± ${tolerance}, got ${actual}`)
}

test('Fast swimming cannot cross either face of a thin wall',()=>{
 const wall=new T.PlaneGeometry(6,4).rotateY(Math.PI/4).translate(0,-4,0)
 const constrain=collisions([wall])
 const normal=new T.Vector3(1,0,1).normalize()
 const tangent=new T.Vector3(1,0,-1).normalize()
 // At sprint speed both ends of one frame can be clear of the wall.
 for(const side of [-1,1])for(const radius of [.35,.2]){
  const previous=tangent.clone().setY(-4).addScaledVector(normal,side*.4)
  const p=previous.clone().addScaledVector(normal,-side*8*.08)
  constrain(p,previous,radius)
  near(p.dot(normal),side*radius)
  near(p.dot(tangent),1)
  near(p.y,-4)
 }
})

test('A sphere grazes the exposed edge and can swim around it',()=>{
 const wall=new T.PlaneGeometry(4,4).translate(0,-4,0)
 const constrain=collisions([wall.toNonIndexed()])
 const p=new T.Vector3(2.2,-4,.2)
 constrain(p,new T.Vector3(2.3,-4,.3))
 near(Math.hypot(p.x-2,p.z),.35)
 assert.ok(p.x>2.2&&p.z>.2)
 const clear=new T.Vector3(2.4,-4,-.2)
 constrain(clear,new T.Vector3(2.4,-4,.2))
 near(clear.x,2.4)
 near(clear.z,-.2)
})

test('A camera fits under an arch but cannot rise into its ceiling or enter a pillar',()=>{
 // The passage is one metre wide and the underside is at y = -3.5.
 const constrain=collisions([
  new T.BoxGeometry(1,3,2).translate(-1,-5,0),
  new T.BoxGeometry(1,3,2).translate(1,-5,0),
  new T.BoxGeometry(3,1,2).translate(0,-3,0)
 ])
 const p=new T.Vector3(.1,-3.9,2)
 for(let i=1;i<=40;i++){
  const previous=p.clone()
  p.z-=.1
  constrain(p,previous)
  near(p.x,.1)
  near(p.y,-3.9)
  near(p.z,2-i*.1)
 }
 p.set(0,-3.7,0)
 constrain(p,new T.Vector3(0,-3.9,0))
 near(p.y,-3.85)
 for(const side of [-1,1]){
  p.set(side*.44,-5,0)
  constrain(p,new T.Vector3(side*.2,-5,0),.2)
  near(p.x,side*.3)
 }
})

test('Swimming diagonally into a cliff preserves sideways motion across the triangle seam',()=>{
 const constrain=collisions([new T.PlaneGeometry(8,4).translate(0,-4,0)])
 const p=new T.Vector3(-1.95,-4,.8),step=1.95/30
 for(let i=0;i<60;i++){
  const previous=p.clone()
  p.x+=step
  p.z-=step
  constrain(p,previous)
  assert.ok(p.z>=.349&&p.x>previous.x,'Clipped through or snagged on the wall')
  near(p.y,-4,.03)
 }
 near(p.x,1.95,.05)
 near(p.z,.35)
})
