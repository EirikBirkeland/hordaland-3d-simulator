import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {cables} from '../src/coast/boats/cables.js'
import {yard,world} from '../src/coast/boats/yard.js'
import {createField} from '../src/coast/terrain/field.js'

const yaw=Math.atan2(-.28,.96)
const at=(dx,dz)=>world(336.7,152.8,yaw,dx,dz)
function crossing(terrain){
 const ctx={coast:new T.Group(),subsea:new T.Group(),terrain,
  water:{material:()=>new T.MeshBasicMaterial({vertexColors:true})}}
 const [x,z]=at(0,24.8),ferry={x,z,yaw,distance:0}
 const boats=yard(ctx),wire=cables(ctx,boats,ferry)
 const air=ctx.coast.getObjectByName('Ferry cables'),wet=ctx.subsea.getObjectByName('Ferry cables')
 const camera=new T.PerspectiveCamera()
 function move(distance,station=24.8+distance,near='low'){
  const [x,z]=at(0,24.8+distance),[cx,cz]=at(0,station)
  Object.assign(ferry,{distance,x,z})
  camera.position.set(cx,1,cz)
  const frame={near,camera}
  boats.update(frame)
  wire.update(frame)
 }
 return {air,wet,move}
}

test('Both ferry wires stay in their sockets and rollers through the out-and-back run',()=>{
 const terrain=createField(JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url))))
 const {air,wet,move}=crossing(terrain)
 assert.ok(wet.userData.submergedOnly)
 assert.ok(wet.position.equals(air.position)&&wet.quaternion.equals(air.quaternion))
 air.updateMatrixWorld()
 const {position,normal}=air.geometry.attributes,under=wet.geometry.attributes.position
 const initial=position.array.slice(),p=new T.Vector3(),q=new T.Vector3()
 const [west,north,east,south]=terrain.bounds
 const dryStart=wet.geometry.drawRange.start
 assert.ok(dryStart>0)
 for(const d of [0,12,21.8,24,54,55,64,96,360.2,665.4,666.4,696.4,698.6,708.4,720.4,697,360.2,32.3,0]){
  move(d)
  assert.ok(air.visible&&wet.visible)
  const ends=[]
  for(const u of [-5.83,5.83]){
   for(const [station,y] of [[0,1.25],[24.8+d-16.23,.91],[24.8+d+16.23,.91],[770,1.25]]){
    const [x,z]=at(u,station)
    ends.push({point:new T.Vector3(x,y,z),hits:0})
   }
  }
  let submergedAft=false,submergedAhead=false
  const [fx,fz]=at(0,24.8+d)
  for(let i=0;i<position.count;i++){
   assert.ok(Math.abs(p.fromBufferAttribute(normal,i).length()-1)<1e-5)
   p.fromBufferAttribute(position,i)
   q.fromBufferAttribute(under,i)
   assert.ok(air.geometry.boundingSphere.containsPoint(p)&&wet.geometry.boundingSphere.containsPoint(q))
   assert.ok(q.y<=0)
   if(p.y<0)assert.ok(p.equals(q))
   else assert.equal(q.y,0)
   if(i>=8&&p.y*position.getY(i-8)<0){
    // A cut lands on the tube edge, even if only its underside is wet.
    const t=p.y/(p.y-position.getY(i-8))
    const cut=p.z+(position.getZ(i-8)-p.z)*t
    assert.ok(Math.abs(under.getZ(p.y>0?i:i-8)-cut)<.00002)
   }
   p.applyMatrix4(air.matrixWorld)
   if(p.x>=west&&p.x<=east&&p.z>=north&&p.z<=south)assert.ok(p.y>terrain.height(p.x,p.z))
   for(const end of ends)if(Math.abs(p.distanceTo(end.point)-.021)<1e-4)end.hits++
   if(p.y<0){
    if((p.x-fx)*Math.sin(yaw)+(p.z-fz)*Math.cos(yaw)<0)submergedAft=true
    else submergedAhead=true
   }
  }
  for(const end of ends)assert.equal(end.hits,8)
  assert.equal(submergedAhead,720.4-d>54.5)
  assert.equal(submergedAft,d>54.5)
  const {start,count}=wet.geometry.drawRange
  assert.equal(start,submergedAft?0:dryStart)
  assert.equal(start+count,submergedAhead?wet.geometry.index.count:dryStart)
 }
 assert.deepEqual(position.array,initial)
})

test('The long span clears a 12 m channel at both berths without sampling off-chart land',()=>{
 const {air,wet,move}=crossing({bounds:[-650,-640,600,300],height(x,z){
  assert.ok(x>=-650&&x<=600&&z>=-640&&z<=300)
  return -90
 }})
 const p=air.geometry.attributes.position.array,q=wet.geometry.attributes.position.array
 const index=wet.geometry.index.array
 let shortest=Infinity,longest=0
 for(const d of [0,360.2,720.4]){
  for(const near of ['low','medium','high'])for(const station of [0,385,770]){
   move(d,station,near)
   assert.ok(air.visible&&wet.visible)
  }
  assert.equal(air.geometry.attributes.position.array,p)
  assert.equal(wet.geometry.attributes.position.array,q)
  assert.equal(wet.geometry.index.array,index)
  air.geometry.computeBoundingBox()
  const depth=-air.geometry.boundingBox.min.y
  assert.ok(Math.abs(depth-(d===360.2?5.16:11.31))<.1)
  // The first vertex on every ring follows the centreline at fixed X.
  const stride=8*3,span=p.length/4
  for(const offset of [0,span]){
   let length=0
   for(const first of [offset,offset+2*span]){
    for(let i=first+stride;i<first+span;i+=stride){
     length+=Math.hypot(p[i+1]-p[i+1-stride],p[i+2]-p[i+2-stride])
    }
   }
   shortest=Math.min(shortest,length)
   longest=Math.max(longest,length)
  }
 }
 assert.ok(longest-shortest<.02)
})

test('Cable geometry clears shallows, skips stale uploads and catches up on re-entry',()=>{
 const {air,wet,move}=crossing({height:()=>-1.3})
 const p=air.geometry.attributes.position,version=p.version
 move(0)
 assert.equal(p.version,version)
 move(96,-500)
 assert.ok(!air.visible&&!wet.visible)
 assert.equal(p.version,version)
 move(96,0)
 assert.ok(air.visible&&wet.visible)
 assert.equal(p.version,version+1)
 move(96,150)
 assert.ok(air.visible&&wet.visible)
 assert.equal(p.version,version+1)
 air.geometry.computeBoundingBox()
 assert.ok(air.geometry.boundingBox.min.y> -1.3&&air.geometry.boundingBox.min.y< -1.1)
})
