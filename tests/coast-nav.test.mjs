import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {collisions} from '../src/fjord/geology/cliffs/collisions.js'
import {nav} from '../src/coast/nav/index.js'

const bounds=[-180,-640,600,300]
function coast(height=()=>-8,extra={}){
 return nav({terrain:{height,bounds},ground:{swimBed:height},blocks:[],decks:[],...extra})
}
function near(actual,expected,tolerance=.02){
 assert.ok(Math.abs(actual-expected)<=tolerance,`Expected ${expected} ± ${tolerance}, got ${actual}`)
}

// Like the camera, supply a proposed eye position and the previous accepted pose.
function move(world,p,frames,dx,dy,dz,diving=true,dt=.05){
 const options={diving,ascend:dy>0,descend:dy<0,inspection:false,clearance:.21}
 const step=new T.Vector3(dx,dy,dz),previous=new T.Vector3()
 for(let i=0;i<frames;i++){
  previous.copy(p)
  p.add(step)
  world.constrain(p,previous,dt,options)
 }
}

test('The original reef still constrains swimmers below a vault and opens into the wider sea',()=>{
 const roof=new T.PlaneGeometry(4,4).rotateX(Math.PI/2).translate(0,-6,0)
 const ground={swimBed:()=>-8,caverns:{constrain:collisions([roof])}}
 const world=coast(()=>-10,{ground}),p=new T.Vector3(0,-7,0)
 move(world,p,15,0,.1,0)
 near(p.y,-6.21)
 move(world,p,20,0,-.1,0)
 near(p.y,-7.79)
 const previous=p.clone()
 p.y=-7.99
 world.constrain(p,previous,.05,{inspection:true,clearance:.094})
 near(p.y,-7.906)
 p.set(49,-4,0)
 move(world,p,40,.1,0,0)
 near(p.x,53)
 near(p.y,-4)
})

test('A diver can wade up a beach, walk back down, swim at the surface and descend',()=>{
 const world=coast(x=>(x-100)/4),p=new T.Vector3(90,.4,0)
 move(world,p,140,.1,0,0)
 near(p.x,104)
 near(p.y,2.65)
 move(world,p,140,-.1,0,0)
 near(p.x,90)
 near(p.y,.4)
 move(world,p,10,0,.1,0)
 near(p.y,.4)
 move(world,p,10,0,-.1,0)
 near(p.y,-.6)
})

test('A low pier leads onto a ramp and leaves a passage open underneath',()=>{
 const decks=[
  {x:100,z:0,w:4,d:3,yaw:0,y:.8},
  {x:106,z:0,w:8,d:3,yaw:0,y:1.8,height:x=>.8+(x-102)/4}
 ]
 const world=coast(undefined,{decks}),p=new T.Vector3(96,.4,0)
 move(world,p,40,.1,0,0)
 near(p.x,100)
 near(p.y,2.45)
 move(world,p,60,.1,0,0)
 near(p.x,106)
 near(p.y,3.45)
 move(world,p,100,-.1,0,0)
 near(p.y,.4)
 move(world,p,14,0,-.1,0)
 move(world,p,100,.1,0,0)
 near(p.x,106)
 near(p.y,-1)
})

test('A quay has a solid side underwater and a gradual climb and drop at the surface',()=>{
 const world=coast(undefined,{decks:[{x:100,z:0,w:4,d:10,y:1.25,thickness:3.75}]})
 const p=new T.Vector3(96,-.4,0)
 move(world,p,32,.1,0,.05)
 assert.ok(p.x<98)
 near(p.y,-.4)
 near(p.z,1.6)
 p.set(97.72,.4,0)
 move(world,p,1,.1,0,0)
 assert.ok(p.y>.4&&p.y<2,'The view should rise over the quay edge')
 move(world,p,10,.1,0,0)
 near(p.y,2.9)
 move(world,p,11,-.1,0,0)
 assert.ok(p.y>.4&&p.y<2.9,'A step off the quay starts a fall')
 move(world,p,16,0,0,0)
 near(p.y,.4)
})

test('A steep bank stops a climb but preserves travel along its contour',()=>{
 const world=coast(x=>2+Math.max(0,x-100)*3)
 const p=new T.Vector3(99.9,3.65,0)
 move(world,p,20,.1,0,.05)
 near(p.x,100)
 near(p.z,1)
 near(p.y,3.65)
})

test('A walker slides along a thin rotated wall without tunnelling through it',()=>{
 const yaw=Math.PI/6,c=Math.cos(yaw),s=Math.sin(yaw)
 const wall={x:100,z:0,yaw,w:.08,d:12,bottom:2,top:6}
 const world=coast(()=>2,{blocks:[wall]})
 const p=new T.Vector3(100-.3*c,3.65,.3*s)
 // At sprint speed both ends of the proposed move lie clear of the wall.
 for(let i=0;i<12;i++){
  move(world,p,1,.6*c+.2*s,0,-.6*s+.2*c,false,.08)
  assert.ok((p.x-100)*c-p.z*s<-.04,'Crossed the wall')
 }
 near((p.x-100)*s+p.z*c,2.4)
 near(p.y,3.65)
})

test('A moving hull blocks ascent but a diver can swim under it',()=>{
 const hull={x:150,z:0,w:6,d:3,yaw:0,bottom:-1.1,top:1.2,dynamic:true}
 const world=coast(undefined,{blocks:[hull]}),p=new T.Vector3(96,-2,0)
 hull.x=100
 move(world,p,40,.1,0,0)
 near(p.x,100)
 near(p.y,-2)
 move(world,p,20,0,.1,0)
 assert.ok(p.y<hull.bottom,'Swam up through the hull')
 hull.x=150
 move(world,p,30,0,.1,0)
 near(p.y,.4)
})

test('Landing heights include structures while submersibles pass below a bridge and clear wreckage',()=>{
 const decks=[{x:100,z:0,w:8,d:3,yaw:0,y:4}]
 const blocks=[
  {x:110,z:0,w:4,d:3,yaw:0,bottom:-8,top:-5},
  {x:120,z:0,w:4,d:3,yaw:0,bottom:0,top:3}
 ]
 const wreck={roof:(x,z)=>Math.hypot(x-111,z)<.5?-3:-Infinity}
 const world=coast(undefined,{decks,blocks,wreck})
 near(world.standing(100,0),5.65)
 near(world.standing(110,0),.4)
 near(world.standing(120,0),4.65)
 near(world.subBed(100,0),-8)
 near(world.subBed(110,0),-5)
 near(world.subBed(111,0),-3)
})

test('Observers can fly above land, reach opposite map boundaries and land again',()=>{
 const world=coast(()=>2)
 for(const [x,z,sign] of [[bounds[0],bounds[1],-1],[bounds[2],bounds[3],1]]){
  const p=new T.Vector3(x-2*sign,3.65,z-2*sign)
  move(world,p,20,0,.1,0,false)
  move(world,p,40,.1*sign,0,.1*sign,false)
  near(p.y,5.65)
  assert.ok((p.x-x)*sign<=0&&(p.z-z)*sign<=0,'Left the playable area')
  near(p.x,x,1)
  near(p.z,z,1)
  move(world,p,30,0,-.1,0,false)
  near(p.y,3.65)
 }
})
