import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {asset} from '../src/library.js'
import {profiles} from '../src/species/index.js'
import {individual} from '../src/fjord/pelagic.js'
import {crustaceans} from '../src/fjord/crustaceans.js'
import {floorfish} from '../src/fjord/floorfish.js'
import {shingle} from '../src/fjord/geology/drift.js'
import {silt,wakes} from '../src/fjord/silt.js'
import {tracks} from '../src/fjord/tracks.js'

const water={uniforms:{field:{value:null}}}
const eye=new T.Vector3(0,-7,0)
function scene(){
 const floor=()=>-8,site={floor,normal:()=>new T.Vector3(0,1,0)}
 const ground={bed:floor,group:new T.Group()}
 const puffs=[],dust={emit(...args){puffs.push(args)}}
 return {site,ground,puffs,dust}
}
function walker(id){
 const {site,ground,dust}=scene(),size=asset(id,'low').size
 const a={id,size,scale:1,mat:new T.Matrix4(),pos:new T.Vector3(0,-8,0)}
 const sim=crustaceans(site,ground,[a],random(1580))
 const trace=tracks(site,ground,[a],water,dust)
 a.pilot={}
 let t=0
 function advance(drive,frames,after){
  a.pilot.drive=drive
  for(let i=0;i<frames;i++){
   t+=1/60
   sim.update(t,1/60,null)
   trace.update(t,eye,null)
   after?.(t)
  }
 }
 return {site,ground,a,advance,trace}
}

test('Sidesteps leave separate marks at planted toes, fixed in the sand and fading after passage',()=>{
 const {ground,advance,trace,a}=walker('edible-crab')
 const {geometry:g}=ground.group.getObjectByName('Walking tracks')
 advance(0,60)
 assert.equal(g.drawRange.count,0)
 advance(1,120)
 const count=g.drawRange.count/6
 assert.ok(count>4&&count<32)
 const p=g.attributes.position,first=p.array.slice(0,12)
 const tips=asset(a.id,'low').parts[0].geometry.attributes.position,xs=[]
 for(let i=0;i<tips.count;i++)if(tips.getY(i)===0)xs.push(tips.getX(i))
 for(let i=0;i<count;i++){
  const centre=.5*(p.getX(4*i)+p.getX(4*i+3))
  assert.ok(xs.some(x=>Math.abs(x-centre)<.00001))
  assert.ok(Math.abs(p.getY(4*i)+8)<.001)
 }
 advance(-1,120)
 assert.ok(g.drawRange.count>6*count)
 assert.deepEqual(p.array.slice(0,12),first)
 trace.update(15,eye,null)
 assert.equal(g.drawRange.count,0)
 trace.dispose()
 assert.equal(ground.group.children.length,0)
})

test('Rock, swimming and inactive animals leave no footprints',()=>{
 const {a,ground,advance,site}=walker('harbour-crab')
 const prints=ground.group.getObjectByName('Walking tracks')
 site.normal=()=>new T.Vector3(.8,.6,0)
 advance(1,60)
 a.pilot.rise=1
 advance(0,45)
 assert.ok(a.pos.y>site.floor(0,0)+a.length*.3)
 site.normal=()=>new T.Vector3(0,1,0)
 advance(1,60)
 a.absent=true
 advance(1,60)
 assert.equal(prints.visible,false)
})

test('Sampling the same uphill stride at 12 and 60 Hz plants the toes at the same places',()=>{
 function sample(hz){
  const {site,ground,dust}=scene()
  site.floor=ground.bed=(x,z)=>-8+.12*x+.31*z
  site.normal=()=>new T.Vector3(-.12,1,-.31).normalize()
  const a={id:'edible-crab',size:.18,scale:1,mat:new T.Matrix4(),pos:new T.Vector3(0,-8,0)}
  crustaceans(site,ground,[a],random(1580))
  const trace=tracks(site,ground,[a],water,dust)
  const phase=a.pose[0],start=a.pos.clone(),axis=new T.Vector3().setFromMatrixColumn(a.mat,2)
  a.pose[1]=1
  for(let frame=1;frame<=hz;frame++){
   const cycles=4*frame/hz
   a.pos.copy(start).addScaledVector(axis,.32*a.length*cycles)
   a.mat.setPosition(a.pos)
   a.pose[0]=phase+2*Math.PI*cycles
   trace.update(frame/hz,eye,null)
  }
  const g=ground.group.getObjectByName('Walking tracks').geometry
  const p=g.attributes.position,centres=[]
  for(let i=0;i<g.drawRange.count/6;i++){
   const v=new T.Vector3().fromBufferAttribute(p,4*i)
   v.lerp(new T.Vector3().fromBufferAttribute(p,4*i+3),.5)
   assert.ok(Math.abs(v.y-site.floor(v.x,v.z))<.001)
   centres.push(v)
  }
  trace.dispose()
  return centres.sort((a,b)=>a.z-b.z)
 }
 const slow=sample(12),fast=sample(60)
 assert.ok(slow.length>5)
 assert.equal(slow.length,fast.length)
 slow.forEach((p,i)=>assert.ok(p.distanceTo(fast[i])<.00001))
})

test('Lobster legs move local stones while the camera holds still and the stones settle again',()=>{
 const {site,ground,advance}=walker('lobster')
 const camera=new T.PerspectiveCamera(61,1.6,.026,220)
 camera.position.copy(eye);camera.rotation.x=-Math.PI/2;camera.updateMatrixWorld()
 const gravel=shingle(site,ground.group,new T.MeshBasicMaterial())
 ground.nudge=gravel.nudge
 const meshes=ground.group.children.filter(m=>m.userData.grit)
 const matrices=()=>meshes.map(m=>m.instanceMatrix.array.slice(0,m.count*16))
 gravel(camera,'high',0)
 const first=matrices()
 advance(1,120,t=>gravel(camera,'high',t))
 gravel(camera,'high',3)
 const after=matrices()
 let moved=0
 for(let i=0;i<2;i++)for(let j=12;j<after[i].length;j+=16){
  const d=Math.hypot(first[i][j]-after[i][j],first[i][j+2]-after[i][j+2])
  if(d>0){
   moved++
   assert.ok(d<.06)
   assert.equal(after[i][j+1],first[i][j+1])
  }
 }
 assert.ok(moved>0)
 assert.deepEqual(after[2],first[2])
 gravel(camera,'high',4)
 assert.deepEqual(matrices(),after)
})

test('Flatfish push grains out from the fins on takeoff and back across the body when burying',()=>{
 const {site,ground,dust,puffs}=scene()
 const a={id:'plaice',size:.41,scale:1,pos:new T.Vector3(0,-8,0),mat:new T.Matrix4()}
 const rand=random(105)
 individual(a,profiles[a.id],rand)
 const sim=floorfish(site,ground,[a],null,rand)
 const trace=tracks(site,ground,[a],water,dust)
 const hollow=ground.group.getObjectByName('Fin impressions')
 let t=0
 function advance(frames){
  for(let i=0;i<frames;i++){
   t+=1/60
   sim.update(t,1/60,null)
   trace.update(t,eye,null)
  }
 }
 advance(30)
 assert.equal(hollow.visible,false)
 a.pilot={drive:1}
 advance(40)
 assert.ok(hollow.visible&&puffs.length===4)
 assert.ok(puffs.every(([,,z,,,dz])=>z*dz>0))
 puffs.length=0
 a.pilot={act:true}
 advance(120)
 assert.ok(a.buried&&puffs.length===4)
 assert.ok(puffs.every(([,,z,,,dz])=>z*dz<0))
 trace.update(18,eye,null)
 assert.equal(hollow.visible,false)
})

test('Sub wash depends on hull clearance, with no swimmer kicks or observer wake',()=>{
 const {site,ground,dust,puffs}=scene()
 const trace=tracks(site,ground,[],water,dust),stir=wakes(site,ground,[],dust)
 const p=new T.Vector3(0,-7.26,0)
 function tick(t,vehicle){
  p.x+=.2
  trace.update(t,p,vehicle,.65)
  stir(t,p,vehicle,.65)
 }
 tick(0,null);tick(.2,null);tick(.4,p);tick(.6,p)
 assert.equal(puffs.length,1)
 const [x,y,,amount,dx]=puffs[0]
 assert.ok(x<p.x&&y===-8&&amount>0&&amount<.15&&dx<0)
 p.y=-5
 tick(1.6,p);tick(2,p)
 ground.bed=()=>-7.75
 p.y=-7.26
 tick(3,p);tick(4,p)
 assert.equal(puffs.length,1)
})

test('Silt reuses a bounded pool and clears directional kicks on ordinary plumes',()=>{
 const dust=silt(water),g=dust.group.children[0].geometry
 dust.update(1)
 for(let i=0;i<100;i++)dust.emit(0,-8,0,.24,-.21,.32,.49)
 assert.equal(g.instanceCount,g.attributes.seed.count)
 dust.update(6)
 assert.ok(!dust.group.visible)
 dust.emit(0,-8,0)
 assert.deepEqual([...g.attributes.kick.array.slice(0,3)],[0,0,0])
 dust.dispose()
 assert.equal(dust.group.children.length,0)
})
