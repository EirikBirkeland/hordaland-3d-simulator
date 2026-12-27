import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {drift} from '../src/coast/wildlife/drift.js'

function eddy(id='moon-jelly'){
  const sites={wreck:[{x:95,y:-8,z:0}],pier:[],shore:[],reef:[{x:180,y:-34,z:0}],open:[]}
  const items=[]
  const frame={camera:{position:new T.Vector3()},diving:true,diverSpeed:1.6,clock:0,dt:1/30,near:true}
  const tick=drift({sites,rand:random(319),near:()=>frame.near,valid:()=>true,
    add(id,x,y,z,scale){
      const a={id,scale,pos:new T.Vector3(x,y,z),mat:new T.Matrix4(),pose:[0,0,0,0]}
      items.push(a)
      return a
    }
  })
  const a=items.find(item=>item.id===id)
  frame.camera.position.copy(a.pos)
  frame.camera.position.x+=.4
  return {a,frame,step(count=1){
    for(let i=0;i<count;i++){
      frame.clock+=frame.dt
      tick(frame)
    }
  }}
}
const advance=(a,from)=>(1+a.pose[0]-from)%1

test('A passing diver quickens the ongoing stroke while an observer or still diver leaves it alone',()=>{
  const moving=eddy(),observer=eddy(),still=eddy()
  observer.frame.diving=false
  still.frame.diverSpeed=0
  for(let i=0;i<18;i++){
    const phase=moving.a.pose[0]
    moving.step()
    still.step()
    observer.step()
    const step=advance(moving.a,phase)
    assert.ok(step>0&&step<.04)
    assert.deepEqual(observer.a.pose,still.a.pose)
    assert.ok(observer.a.mat.equals(still.a.mat))
  }
  assert.equal(moving.a.activity,'Pulsing faster')
  const lead=advance(moving.a,still.a.pose[0])
  assert.ok(lead>.07&&lead<.3)
  assert.ok(moving.a.pos.x<still.a.pos.x-.01)
  moving.frame.diverSpeed=0
  moving.step(360)
  still.step(360)
  const a=moving.a.pose[0],b=still.a.pose[0]
  moving.step(12)
  still.step(12)
  assert.ok(Math.abs(advance(moving.a,a)-advance(still.a,b))<.00001)
})

test('A submerged hull can brush the long train even with its camera elsewhere',()=>{
  const close=eddy('lions-mane'),far=eddy('lions-mane')
  for(const {a,frame} of [close,far]){
    frame.diving=false
    frame.sub={pos:a.pos.clone().add(new T.Vector3(1.5,-2,0)),radius:1.2}
  }
  close.frame.camera.position.x+=20
  far.frame.sub.pos.x+=20
  close.step(30)
  far.step(30)
  const lead=advance(close.a,far.a.pose[0])
  assert.ok(lead>.025&&lead<.22)
  assert.ok(close.a.pos.x<far.a.pos.x-.01)
  assert.notEqual(far.a.activity,'Pulsing faster')
})

test('A paused bell freezes and the wake dissipates while the eddy is out of view',()=>{
  const visible=eddy(),away=eddy()
  for(const group of [visible,away]){
    group.step(15)
    group.frame.diverSpeed=0
  }
  const before=away.a.mat.clone(),phase=away.a.pose[0]
  away.frame.paused=true
  away.step()
  away.frame.paused=false
  away.frame.near=false
  away.step(179)
  assert.ok(before.equals(away.a.mat))
  assert.equal(away.a.pose[0],phase)
  away.frame.near=true
  away.step()
  visible.step(181)
  assert.ok(away.a.pos.distanceTo(visible.a.pos)<1e-9)
  assert.ok(Math.abs(away.a.pose[0]-visible.a.pose[0])<1e-9)
  assert.notEqual(away.a.activity,'Pulsing faster')
})
