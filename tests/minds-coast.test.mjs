import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {waterSystem} from '../src/water.js'
import {createField} from '../src/coast/terrain/field.js'
import {path} from '../src/coast/wildlife/path.js'
import {wildlife} from '../src/coast/wildlife/index.js'
import {zones} from '../src/coast/habitat/zones.js'
import {sessile} from '../src/coast/wildlife/sessile.js'
import {random} from '../src/sites.js'

test('Swimmers avoid moving hulls, outcrops and unsampled water between chart areas',()=>{
 const hull={x:60,z:65,yaw:0,w:4,d:18,bottom:-2,top:1,dynamic:true}
 const ctx={terrain:{bounds:[-500,-500,600,600],height:()=>-200},blocks:[hull],
  deep:{contains:(x,z,pad)=>Math.hypot(x-1500,z)<80-pad}}
 const {valid}=path(ctx)
 assert.equal(valid(60,-1,71),false)
 assert.equal(valid(60,-3,71),true)
 hull.x=80
 hull.yaw=Math.PI/2
 assert.equal(valid(60,-1,71),true)
 assert.equal(valid(74,-1,65),false)
 const {x,z,r,top}=zones[0]
 assert.equal(valid(x,top-.1,z),false)
 assert.equal(valid(x+r+.2,top-.1,z,.3),false)
 assert.equal(valid(1050,-100,0),false)
 assert.equal(valid(1500,-100,0),true)
 assert.equal(valid(1500,-204,0),false)
 assert.equal(valid(1579,-100,0,2),false)
 ctx.deep.bed=()=>-198
 assert.equal(valid(1500,-199,0),false)
})

test('A probing bill shuts just the mussels it reached while a distant camera stays invisible',()=>{
 const shells=[]
 const step=sessile({sites:{},height:()=>-4,valid:()=>true,rand:random(52811),
  add(id,x,y,z){
   const a={id,mat:new T.Matrix4(),pos:new T.Vector3(x,y,z),pose:[0,0,0,0]}
   if(id==='mussel')shells.push(a)
   return a
  }})
 const [cluster,other]=shells
 const frame={camera:{position:cluster.pos.clone()},dt:.05,diving:false,diverSpeed:1}
 cluster.lastProbe=0
 for(let i=1;i<=7;i++)step({...frame,clock:i*.05})
 assert.ok(cluster.pose[3]>.7)
 assert.equal(other.pose[3],0)
 step({...frame,clock:35})
 assert.ok(cluster.pose[3]<.05)
 frame.camera.position.x+=4
 frame.sub={pos:other.pos.clone(),radius:.6}
 frame.sub.pos.x++
 step({...frame,clock:35.05})
 assert.ok(other.pose[3]>.1)
})

test('New communities share wildlife, visitor motion and site records without advancing a paused dive',()=>{
 const camera=new T.PerspectiveCamera(),water=waterSystem()
 const chart=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
 const terrain=createField(chart),saveResidents=()=>({reef:{wins:1}}),ground={saveResidents}
 const world=wildlife({camera,terrain,water,ground,coast:new T.Group(),subsea:new T.Group(),blocks:[],decks:[],spots:[]})
 const ticks=[]
 let actor,record
 world.community(env=>{
  actor=env.add('cod',1200,-190,0)
  record=env.recall.example={encounters:2}
  return frame=>{if(frame.dt>0)ticks.push([frame.dt,frame.diverSpeed])}
 },873)
 assert.ok(world.brushItems.includes(actor)&&world.items.includes(actor))
 const saved=ground.saveResidents()
 assert.equal(saved.reef.wins,1)
 record.encounters++
 assert.equal(saved.coast.example.encounters,2)
 const frame={camera,dt:.1,clock:0,paused:true,diving:false,air:false,near:'low',weather:{roughness:0}}
 camera.position.set(1200,-100,0)
 world.update(frame)
 assert.equal(ticks.length,0)
 frame.paused=false
 function advance(){
  camera.position.x+=.4
  frame.clock+=frame.dt
  world.update(frame)
 }
 advance()
 advance()
 assert.deepEqual(ticks.slice(-2),[[.05,0],[.05,0]])
 frame.sub={pos:new T.Vector3(1200,-100,0),radius:1}
 advance()
 frame.sub.pos.z+=.2
 advance()
 for(const [dt,speed] of ticks.slice(-2)){
  assert.ok(Math.abs(dt-.05)<1e-6)
  assert.ok(Math.abs(speed-2)<1e-6)
 }
 world.dispose()
 assert.equal(ground.saveResidents,saveResidents)
})
