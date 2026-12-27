import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {crustaceans} from '../src/fjord/crustaceans.js'
import {random} from '../src/sites.js'

const floor=()=>-8
const diver=new Vector3(.25,floor(),0)
function patch(t,{id='rockpool-prawn',yaw=Math.PI,bed=floor,rocks=[]}={}){
  const pos=new Vector3(0,floor(),0)
  const a={id,size:.065,scale:1,pos,mat:new Matrix4().makeRotationY(yaw).setPosition(pos)}
  const sim=crustaceans({floor},{bed,rocks},[a],random(1580))
  t.after(()=>sim.dispose())
  let frame=0
  function advance(steps,eye=null){
    for(let i=0;i<steps;i++)sim.update(++frame/60,1/60,eye)
  }
  return {a,advance,sim}
}

// After a single close pass this individual settles, then leaves to feed.
function excursion(t){
  const {a,advance,sim}=patch(t)
  advance(6,diver)
  advance(114)
  const landing=a.pos.clone()
  assert.ok(landing.x<-2*a.length)
  advance(240)
  const offset=a.pos.clone().sub(landing)
  assert.ok(offset.length()>4*a.length)
  // A second, oblique approach leaves a choice of escape bearings.
  const approach=a.pos.clone().add(offset.applyAxisAngle(new Vector3(0,1,0),-.9))
  return {a,advance,landing,approach,sim}
}

test('A returning prawn steers its next escape to its previous landing',t=>{
  const {a,advance,landing,approach,sim}=excursion(t)
  advance(12,approach)
  assert.ok(a.memoryNote)
  const pos=a.pos.clone(),note=a.memoryNote
  sim.update(6.2,0,landing)
  assert.ok(a.pos.equals(pos))
  assert.equal(a.memoryNote,note)
  advance(108)
  assert.ok(a.pos.distanceTo(landing)<a.length)
  assert.ok(!a.memoryNote)
})

test('An approach from the old landing rules it out as a refuge',t=>{
  const {a,advance,landing}=excursion(t)
  const before=a.pos.distanceTo(landing)
  advance(12,landing)
  assert.ok(!a.memoryNote)
  advance(108)
  assert.ok(a.pos.distanceTo(landing)>before+2*a.length)
})

test('A new occupant does not inherit the previous escape route',t=>{
  const {a,advance,landing,approach}=excursion(t)
  a.arrivedAt=6
  advance(12,approach)
  assert.ok(!a.memoryNote)
  advance(108)
  assert.ok(a.pos.distanceTo(landing)>2*a.length)
})

test('A striped shrimp aims its tail at nearby cover while a brown shrimp settles on sand',t=>{
  const rock={x:-.35,y:floor(),z:.26,r:.095,h:.17}
  const bed=(x,z)=>floor()+(Math.hypot(x-rock.x,z-rock.z)<rock.r?rock.h:0)
  for(const id of ['striped-shrimp','brown-shrimp']){
    const {a,advance}=patch(t,{id,yaw:0,bed,rocks:[rock]})
    advance(6,diver)
    advance(114)
    assert.ok(a.pos.x<0 && Math.abs(a.pos.y-floor())<.01*a.length)
    if(id==='striped-shrimp')assert.ok(a.pos.z>2*a.length)
    else assert.ok(Math.abs(a.pos.z)<a.length)
  }
})

test('A blocked tail stroke deflects along a wall and then stops',t=>{
  const wall=-.07
  const {a,advance}=patch(t,{id:'striped-shrimp',yaw:0,bed:x=>floor()+(x<wall?.35:0)})
  advance(6,diver)
  advance(114)
  assert.ok(a.pos.x>wall && a.pos.x<0)
  assert.ok(Math.abs(a.pos.z)>.5*a.length)
  assert.ok(a.vel.length()<.001 && Math.abs(a.pose[3])<.01)
})
