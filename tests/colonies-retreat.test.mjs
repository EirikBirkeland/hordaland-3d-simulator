import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {retreat} from '../src/fjord/colonies/retreat.js'

function crevice(normal=new T.Vector3(0,1,0)){
 const perch=new T.Vector3(6,-4,3)
 const inward=new T.Vector3(-1,-1,1).projectOnPlane(normal).normalize()
 const hide=perch.clone().addScaledVector(inward,.23)
 const diver=perch.clone().addScaledVector(normal,.4)
 const step=retreat({perch,hide,normal},.09,random(782))
 const mat=new T.Matrix4()
 function frame(t,eye){
  const activity=step(t,eye,mat)
  assert.ok(Number.isFinite(activity)&&mat.elements.every(Number.isFinite))
  return activity
 }
 return {perch,hide,inward,diver,mat,frame}
}

test('Observer, distant diver and paused approach leave a perched shrimp alone',()=>{
 const {perch,diver,mat,frame}=crevice()
 const far=perch.clone().add(new T.Vector3(0,3,0))
 assert.equal(frame(0,null),0)
 const resting=mat.clone()
 assert.ok(new T.Vector3().setFromMatrixPosition(mat).distanceTo(perch)<1e-6)
 for(let i=1;i<=90;i++){
  const t=i/30
  assert.equal(frame(t,i<45?null:far),0)
  assert.equal(frame(t,diver),0)
  assert.ok(mat.equals(resting))
 }
})

for(const [surface,normal] of [['shelf',new T.Vector3(0,1,0)],['wall',new T.Vector3(1,0,0)]]){
 test('A shrimp on a '+surface+' backs into cover and returns after the diver leaves',()=>{
  const {perch,hide,inward,diver,mat,frame}=crevice(normal)
  const pos=new T.Vector3(),front=new T.Vector3()
  const progress=()=>pos.setFromMatrixPosition(mat).sub(perch).dot(inward)/perch.distanceTo(hide)
  frame(0,null)
  let backing=false,emerging=false
  for(let i=1;i<=6*60;i++){
   const t=i/60,activity=frame(t,diver)
   const distance=progress()
   if(distance>.1&&distance<.9){
    assert.ok(activity>0)
    assert.ok(front.setFromMatrixColumn(mat,0).normalize().dot(inward)<-.5,'head first into cover')
    backing=true
    const frozen=mat.clone()
    assert.equal(frame(t,null),activity)
    assert.ok(mat.equals(frozen))
   }
   if(t>=.5){
    assert.ok(activity<0,'visible with diver still nearby')
    assert.ok(pos.setFromMatrixPosition(mat).distanceTo(hide)<1e-6)
   }
  }
  assert.ok(backing,'skipped the backward burst')
  for(let i=1;i<=6*60;i++){
   const activity=frame(6+i/60,null)
   if(i<=60)assert.ok(activity<0,'left cover as soon as the diver moved away')
   const distance=progress()
   if(activity>0&&distance>.1&&distance<.9)emerging=true
  }
  assert.ok(emerging,'jumped straight back to perch')
  assert.equal(frame(12,null),0)
  assert.ok(pos.setFromMatrixPosition(mat).distanceTo(perch)<1e-6)
 })
}

test('A second approach interrupts the return without snapping back into cover',()=>{
 const {perch,hide,diver,mat,frame}=crevice()
 const pos=new T.Vector3()
 frame(0,null)
 for(let i=1;i<=30;i++)frame(i/60,diver)
 for(let i=31;i<360;i++){
  if(frame(i/60,null)<=0)continue
  const distance=pos.setFromMatrixPosition(mat).distanceTo(hide)
  if(distance<perch.distanceTo(hide)/2)continue
  assert.ok(frame((i+1)/60,diver)>0)
  const next=pos.setFromMatrixPosition(mat).distanceTo(hide)
  assert.ok(next<distance&&next>distance/2,'expected a short step towards shelter')
  for(let k=2;k<=30;k++)frame((i+k)/60,diver)
  assert.ok(pos.setFromMatrixPosition(mat).distanceTo(hide)<1e-6)
  return
 }
 assert.fail('shrimp never crossed the midpoint on the way out')
})
