import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {loadSite} from '../src/sites.js'
import {reef} from '../src/reef.js'
import {waterSystem} from '../src/water.js'
import {shoals} from '../src/schools.js'

function sightline(site,[,x,z,heading,pitch,lift,depth]){
 const h=heading*Math.PI/180,p=pitch*Math.PI/180
 const eye=new T.Vector3(x,depth?-depth:site.floor(x,z)+(lift??2.13),z)
 const aim=new T.Vector3(Math.sin(h)*Math.cos(p),Math.sin(p),-Math.cos(h)*Math.cos(p))
 return new T.Ray(eye,aim)
}

test('Duesund entry points clear the generated rocks and aim through passable water',async t=>{
 t.mock.method(globalThis,'fetch',async path=>({
  ok:true,json:async()=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
 }))
 const site=await loadSite(1),water=waterSystem(),life=shoals(water)
 const ground=await reef(site,water,life)
 t.after(()=>{life.dispose();ground.dispose()})
 const {spots,limit,constrain}=ground.caverns
 const walls=ground.group.children.filter(m=>m.userData.cliff)
 let triangles=0
 for(const mesh of walls){
  const g=mesh.geometry
  triangles+=g.index.count/3
  assert.ok(g.boundingBox.max.y<-.65)
  for(const name of ['position','color','normal'])assert.ok(g.attributes[name].array.every(Number.isFinite))
 }
 assert.ok(triangles>0&&triangles<42000)
 for(const spot of site.spots){
  if(!spots.some(([name])=>name===spot[0]))assert.equal(limit(sightline(site,spot),12),12,spot[0])
 }
 const travel={'Sea cave':21,'Lower arch':24,'Split ridge':17}
 for(const spot of spots){
  const name=spot[0],ray=sightline(site,spot),{x,y,z}=ray.origin
  assert.ok(y>ground.bed(x,z)+.35,name+' blocked entry')
  if(name==='Glacial drop'){
   const range=limit(ray,20)
   assert.ok(range>4&&range<10)
   continue
  }
  const length=travel[name]
  assert.equal(limit(ray,length),length,name+' obstructed sightline')
  let roof=0
  const previous=ray.origin.clone(),desired=new T.Vector3(),actual=new T.Vector3()
  for(let s=0;s<=length;s+=.125){
   ray.at(s,desired)
   assert.ok(desired.y-ground.swimBed(desired.x,desired.z)>.35,name+' obstructed floor')
   constrain(actual.copy(desired),previous,.35)
   assert.ok(actual.distanceTo(desired)<1e-5,name+' blocked at '+s)
   previous.copy(actual)
   if(desired.y<ground.bed(desired.x,desired.z))roof+=.125
  }
  if(name==='Split ridge'){
   assert.equal(roof,0)
   continue
  }
  assert.ok(roof>10,name+' missing roof')
  const centre=ray.at(length/2,new T.Vector3())
  const ceiling=new T.Ray(centre,new T.Vector3(0,1,0))
  const above=limit(ceiling,12)
  assert.ok(above>1&&above<4,name+' missing ceiling')
  // Approaching from the inside collides with the underside, while a
  // surface-following animal remains several metres higher on the roof.
  constrain(ceiling.at(above+.12,actual),centre,.35)
  assert.ok(actual.y<centre.y+above)
  assert.ok(ground.bed(centre.x,centre.z)>centre.y+above+1)
 }
 // A boulder at the east buttress rises beside the wall. Both requested
 // endpoints clear it, but a sideways deflection by the wall lands on it.
 const from=new T.Vector3(14.1925,-17.7646,-42.4868)
 const to=new T.Vector3(14.1925,-17.75,-42.2017)
 constrain(to,from,.21,ground.swimBed)
 assert.ok(to.y-ground.swimBed(to.x,to.z)>=.2099)
})
