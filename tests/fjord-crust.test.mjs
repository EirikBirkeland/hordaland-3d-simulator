import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {crustaceans} from '../src/fjord/crustaceans.js'
import {fork} from '../src/fjord/fork.js'
import {scavengers} from '../src/fjord/ecology/scavenge.js'

const flat=()=>-8
function scene(id,size,{floor=flat,bed=floor,rocks=[],yaw=0}={}){
 const pos=new T.Vector3(0,floor(0,0),0),scale=1.15
 const mat=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3().setScalar(scale)).setPosition(pos)
 const animal={id,size,scale,pos,mat}
 const sim=crustaceans({floor},{bed,rocks},[animal],random(1580))
 let frame=0
 function advance(frames){
  for(let i=0;i<frames;i++)sim.update(++frame/60,1/60,null)
 }
 return {animal,advance,sim}
}

// Body +X is forward and +Z leads a sidestep. The shader advances a whole
// cycle per stride, measured along the slope and signed on reversal.
for(const [id,size,axis,stride] of [
 ['lobster',.31,0,.24],['edible-crab',.19,2,.32],['long-clawed-porcelain-crab',.03,2,.32]
])test(`${id} keeps its feet in step uphill and downhill`,()=>{
 const floor=(x,z)=>-8+.53*x+.18*z
 const normal=new T.Vector3(-.53,1,-.18).normalize()
 const {animal:a,advance}=scene(id,size,{floor,yaw:.48})
 const course=new T.Vector3().setFromMatrixColumn(a.mat,axis).normalize()
 const clearance=a.pos.y-floor(a.pos.x,a.pos.z)
 a.pilot={}
 for(const drive of [1,-1]){
  const start=a.pos.clone(),phase=a.pose[0]
  a.pilot.drive=drive
  advance(120)
  const delta=a.pos.clone().sub(start),distance=delta.dot(course)
  assert.ok(distance*drive>.3*a.length)
  assert.ok(delta.addScaledVector(course,-distance).length()<1e-7)
  assert.ok(new T.Vector3().setFromMatrixColumn(a.mat,1).normalize().dot(normal)>.99999)
  assert.ok(Math.abs(a.pos.y-floor(a.pos.x,a.pos.z)-clearance)<1e-7)
  const cycles=(a.pose[0]-phase)/(2*Math.PI)
  assert.ok(Math.abs(cycles*stride*a.length-distance)<1e-7)
 }
})

test('A spider crab takes steps to pivot in place and freezes on pause',()=>{
 const {animal:a,advance,sim}=scene('great-spider-crab',.12)
 const start=a.pos.clone(),phase=a.pose[0]
 a.pilot={turn:1}
 advance(36)
 assert.ok(a.pos.equals(start))
 assert.ok(a.mat.elements[2]>.2)
 assert.ok(Math.abs(a.pose[0]-phase)>.5&&a.pose[1]>.5)
 const pose=a.pose.slice(),matrix=a.mat.clone()
 sim.update(1,0,null)
 assert.deepEqual(a.pose,pose)
 assert.ok(a.mat.equals(matrix))
})

test('A blocked crab stops stepping and can back out without turning',()=>{
 const wall=.24
 const {animal:a,advance}=scene('shore-crab',.07,{bed:(x,z)=>flat()+(z>=wall ? .3 : 0)})
 a.pilot={drive:1}
 advance(240)
 const stop=a.pos.clone(),phase=a.pose[0]
 assert.ok(stop.z>0&&stop.z<wall)
 advance(60)
 assert.ok(a.pos.equals(stop)&&a.vel.length()===0)
 assert.equal(a.pose[0],phase)
 assert.ok(a.pose[1]<.01)
 a.pilot.drive=-1
 advance(60)
 assert.ok(a.pos.z<stop.z&&a.pose[0]<phase)
 assert.ok(a.mat.elements[0]>0&&Math.abs(a.mat.elements[2])<1e-7)
})

test('A lobster spawned under overlapping boulders settles clear of both',()=>{
 const rocks=[-.2,.2].map(x=>({x,y:flat(),z:0,r:.42,h:.3}))
 const {animal:a}=scene('lobster',.32,{rocks})
 for(const rock of rocks){
  const gap=Math.hypot(a.pos.x-rock.x,a.pos.z-rock.z)-rock.r
  assert.ok(gap>=.4*a.length)
 }
 assert.ok(Math.hypot(a.pos.x,a.pos.z)<1)
 assert.ok(new T.Vector3().setFromMatrixPosition(a.mat).equals(a.pos))
})

test('A single prawn tail flick drives it backwards, then it settles',()=>{
 const {animal:a,advance}=scene('rockpool-prawn',.065)
 const bottom=a.pos.y
 a.pilot={act:true}
 advance(8)
 assert.ok(a.pos.x<-.25*a.length&&a.pos.y>bottom+.1*a.length)
 assert.ok(a.pose[3]<-.5)
 a.pilot.act=false
 advance(120)
 assert.ok(Math.abs(a.pos.y-bottom)<.01*a.length)
 assert.ok(Math.abs(a.pose[3])<.01)
})

test('A lobster flexes during a powered escape and unfolds before resuming its walk',()=>{
 const {animal:a,advance}=scene('lobster',.32)
 const start=a.pos.clone()
 a.pilot={rise:1}
 advance(11)
 assert.ok(a.pose[1]>1.6&&a.pos.x<start.x&&a.pos.y>start.y)
 a.pilot.rise=0
 advance(95)
 assert.ok(a.pose[1]<.02&&a.pos.y-start.y<.001)
 a.pilot.drive=1
 advance(45)
 assert.ok(a.pose[1]>.9&&a.pose[1]<=1)
})

test('Scavenging drives the same feeding appendages as autonomous foraging',()=>{
 for(const [id,size] of [['lobster',.32],['edible-crab',.18],['northern-shrimp',.12],['rockpool-prawn',.049]]){
  const a={id,size,scale:1,pos:new T.Vector3(0,-8,0),mat:new T.Matrix4()}
  const food={pos:new T.Vector3(1.85*size,-7.984,1.7*size),length:.29,heading:0,settled:true,remaining:.72}
  const scav=scavengers([food])
  const sim=crustaceans({floor:flat},{bed:flat},[a],random(820),scav)
  let followed=false,grasp=0
  for(let i=1;i<=180;i++){
   sim.update(i/30,1/30,null)
   if(a.activity==='Following scent')followed=true
   if(a.activity==='Scavenging')grasp=Math.max(grasp,a.pose[3])
  }
  assert.ok(followed&&grasp>.7&&food.remaining<.72,id)
  const remaining=food.remaining
  a.pilot={}
  sim.update(6.03,.03,null)
  assert.equal(food.remaining,remaining)
  sim.dispose()
  scav.dispose()
 }
})

test('A nearby lobster behind a ledge is out of reach of the fork',()=>{
 const {animal:a,sim}=scene('lobster',.3)
 const camera=new T.PerspectiveCamera(60,1,.01,10),ray=new T.Raycaster()
 camera.position.copy(a.pos).add(new T.Vector3(.62,.3,0))
 camera.lookAt(a.pos)
 camera.updateMatrixWorld()
 ray.setFromCamera({x:0,y:0},camera)
 const tool=fork(camera,{day:{value:1},beam:{value:0}})
 const life={sim,pick(_,hit){hit.copy(a.pos);return a}}
 tool.equip(true,0)
 tool.update(1)
 const ledge={bed:x=>flat()+(x>.25&&x<.35 ? .5 : 0)}
 assert.equal(tool.use(1,ray,life,ledge),null)
 tool.update(2)
 assert.ok(['yield','parry'].includes(tool.use(2,ray,life,{bed:flat})))
})
