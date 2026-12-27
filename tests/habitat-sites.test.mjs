import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {createField} from '../src/coast/terrain/field.js'
import {habitat} from '../src/coast/habitat/index.js'
import {path} from '../src/coast/wildlife/path.js'
import {render} from '../src/coast/wildlife/render.js'
import {waterSystem} from '../src/water.js'
import {random} from '../src/sites.js'

const V=T.Vector3,deg=Math.PI/180,radius=.21

function checkMesh(mesh){
 const {attributes,index}=mesh.geometry
 const n=attributes.position.count
 assert.ok(n>0&&attributes.normal.count===n&&attributes.color.count===n,mesh.name)
 for(const [name,a] of Object.entries(attributes))
  assert.ok(a.array.every(Number.isFinite),mesh.name+' '+name)
 assert.ok(mesh.matrixWorld.elements.every(Number.isFinite),mesh.name)
 assert.equal((index?.count??n)%3,0)
 if(index)assert.ok(index.count&&index.array.every(i=>i<n),mesh.name)
}

// Move a diver from clear water into the rendered face. A seam between
// boulders may have too little space for the starting pose.
function contact(site,world,floor,hit){
 const p=hit.point,n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
 const old=p.clone().addScaledVector(n,.3)
 if(!site.clear(old,radius))return false
 const proposed=p.clone().addScaledVector(n,.17),before=old.clone()
 assert.equal(site.clear(proposed,radius),false)
 world.constrain(proposed,old,radius,floor)
 assert.ok(old.equals(before),'collision changed the previous pose')
 assert.ok(site.clear(proposed,radius-.001),site.name+' embedded diver')
 assert.ok(proposed.distanceTo(p)>=radius-.001&&proposed.distanceTo(old)<.15,site.name+' contact')
 return true
}

function swimRoute(site,world,floor){
 const passage=['arch','gallery','rift','sill'].includes(site.id)
 const up=new T.Raycaster(new V(),new V(0,1,0))
 let old=new V(...site.eye),covered=0,ceiling=false
 assert.ok(site.clear(old,radius),site.name+' arrival')
 for(const point of site.route??[]){
  const from=old.clone(),to=new V(...point)
  assert.ok(to.toArray().every(Number.isFinite))
  const steps=Math.ceil(from.distanceTo(to)/.12)
  for(let i=1;i<=steps;i++){
   const p=from.clone().lerp(to,i/steps)
   assert.ok(p.y<0&&site.clear(p,radius),site.name+' blocked at '+p.toArray())
   if(passage&&world.roof(p.x,p.z)>p.y+radius){
    covered+=old.distanceTo(p)
    if(!ceiling){
     up.ray.origin.copy(p)
     const hit=up.intersectObject(site.outcrop)[0]
     if(hit?.face.normal.y<-.6)ceiling=contact(site,world,floor,hit)
    }
   }
   const proposed=p.clone()
   world.constrain(proposed,old,radius,floor)
   assert.ok(proposed.distanceTo(p)<.001,site.name+' clipped at '+p.toArray())
   old=p
  }
 }
 if(passage)assert.ok(covered>1&&ceiling,site.name+' passage under rock')
}

// Sample the visible rock independently of the collision code. A sub needs
// the upper surface, while a diver should stop one body radius above it.
function checkRock(site,rock,world,floor){
 const {x,z,r,top,name}=site
 const {min,max}=new T.Box3().setFromObject(rock)
 assert.ok(min.x>=x-r&&max.x<=x+r,name+' x bounds '+[min.x,max.x])
 assert.ok(min.z>=z-r&&max.z<=z+r,name+' z bounds '+[min.z,max.z])
 assert.ok(max.y<=top,name+' highest rock at '+max.y)
 const ray=new T.Raycaster(new V(),new V(0,-1,0))
 for(const dx of [0,-.25,.25,-.5,.5])for(const dz of [0,-.25,.25,-.5,.5]){
  ray.ray.origin.set(x+r*dx,0,z+r*dz)
  const hit=ray.intersectObject(rock)[0]
  if(!hit)continue
  const p=hit.point
  if(hit.face.normal.y<.8||p.y<floor(p.x,p.z)+.6)continue
  assert.ok(Math.abs(world.roof(p.x,p.z)-p.y)<.01,name+' roof')
  if(!contact(site,world,floor,hit))continue
  assert.equal(world.occluded(ray,hit.distance-.2),false,'clear guide sight line')
  assert.equal(world.occluded(ray,hit.distance+.2),true,'guide sight line through rock')
  return
 }
 assert.fail(name+' has no exposed rock to land on')
}

test('Duesund dive sites keep swimmers clear of the rendered rock',async t=>{
 const terrain=createField(JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url))))
 const camera=new T.PerspectiveCamera(58,1.9,.026,220),subsea=new T.Group(),spots=[]
 const water=waterSystem()
 terrain.seabedMaterial=water.material(6)
 const ctx={camera,terrain,subsea,spots,water,blocks:[]}
 // Use the same add and swim functions as the surrounding coast without
 // seeding another copy of all the animals on the rest of the chart.
 const draw=render(ctx),{swim}=path(ctx),steps=[]
 ctx.wildlife={items:draw.items,community(start,seed){
  steps.push(start({ctx,items:draw.items,rand:random(seed),add:draw.add,swim}))
 }}
 const world=habitat(ctx)
 t.after(()=>{world.dispose();draw.dispose()})
 assert.ok(terrain.seabedMaterial.fragmentShader.includes('textureLod(overhangs'))
 const atlas=terrain.seabedMaterial.uniforms.overhangs.value.image
 const pixels=atlas.data.length/world.sites.length
 subsea.updateMatrixWorld()
 subsea.traverse(o=>{if(o.isMesh)checkMesh(o)})
 assert.deepEqual(world.sites.map(s=>s.id).sort(),['arch','gallery','rift','sill','wall'])
 assert.equal(spots.length,5)
 assert.equal(new Set(spots.map(s=>s.id)).size,5)
 assert.equal(world.roof(0,0),-Infinity)
 function view(eye,target,detailMeters){
  camera.position.copy(eye)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  world.update({camera,air:false,paused:true,near:'high',detailMeters})
  const visible=[]
  subsea.traverseVisible(o=>{if(o.isMesh)visible.push(o)})
  return visible
 }
 for(const [i,site] of world.sites.entries())await t.test(site.name,()=>{
  assert.ok(atlas.data.subarray(i*pixels,(i+1)*pixels).some(v=>v>0),'missing seabed shadow')
  const spot=spots.find(s=>s.id===site.id)
  const eye=new V(...site.eye),target=new V(...site.target)
  assert.ok(spot?.name===site.name&&eye.distanceTo(spot)<.001&&eye.y<0)
  const aim=target.clone().sub(eye).normalize()
  const axis=new V(0,0,-1).applyEuler(new T.Euler(spot.tilt*deg,-spot.heading*deg,0,'YXZ'))
  assert.ok(aim.dot(axis)>.9999,'arrival heading and tilt')
  const rock=site.outcrop
  assert.ok(view(eye,target,50).includes(rock),'bedrock visible on arrival')
  const subject={wall:'dead-mans-fingers',rift:'plumose',gallery:'herring',arch:'saithe',sill:'pollack'}
  const visible=draw.items.filter(a=>{
   if(a.id!==subject[site.id])return false
   const p=a.pos.clone().project(camera)
   return Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1&&
    eye.distanceTo(a.pos)<(site.closeup?1:12)
  })
  assert.ok(visible.length>=3,site.name+' arrival subject')
  const actor=visible[0],frozen=actor.mat.clone(),pose=actor.pose.slice()
  const tick={camera,clock:1,dt:1/30,paused:true,diving:true}
  steps[i](tick)
  assert.ok(frozen.equals(actor.mat)&&pose.every((v,i)=>v===actor.pose[i]),'pause')
  steps[i]({...tick,paused:false,diving:false})
  assert.ok(actor.mat.elements.every(Number.isFinite)&&actor.pose.every(Number.isFinite))
  assert.ok(!actor.fear,'Observer disturbed the wildlife')
  assert.ok(!frozen.equals(actor.mat)||pose.some((v,i)=>v!==actor.pose[i]),'animation')
  const ray=new T.Raycaster()
  assert.ok([[0,0],[-.6,0],[.6,0],[0,.6],[0,-.6]].some(([x,y])=>{
   ray.setFromCamera({x,y},camera)
   const p=ray.intersectObject(rock)[0]?.point
   return p&&p.y>terrain.height(p.x,p.z)
  }),'arrival frames exposed rock')
  const approach=eye.clone().addScaledVector(aim,-5)
  const garden=view(approach,target,50).find(m=>m.name==='Colonies · '+site.name)
  assert.ok(garden,'missing colonies')
  function colonies(eye,limit){
   const visible=view(eye,target,limit)
   assert.ok(visible.includes(rock),'changing detail hid bedrock')
   const g=garden.geometry
   return visible.includes(garden)?Math.min(g.index.count,g.drawRange.count):0
  }
  const full=garden.geometry.index.count
  assert.ok(colonies(approach,1)<full,'detail range')
  // Moving close should submit part of the batch even at the lowest setting.
  const near=new V().fromBufferAttribute(garden.geometry.attributes.position,0)
  const partial=colonies(near,1)
  assert.ok(partial>0&&partial<full,'selective colony culling')
  assert.equal(colonies(near,50),full,'restored colonies')
  swimRoute(site,world,terrain.height)
  checkRock(site,rock,world,terrain.height)
 })
 assert.equal(view(new V(-140,-10,-600),new V(),50).length,0)
})
