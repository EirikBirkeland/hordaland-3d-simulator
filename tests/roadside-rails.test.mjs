import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {asphalt} from '../src/coast/highway/asphalt.js'
import {section} from '../src/coast/highway/roadside/registry.js'

function route(length,radius=Infinity,height=()=>10){
 const points=Array.from({length:length/5+1},(_,i)=>radius===Infinity?[5*i,0]:
  [radius*Math.sin(5*i/radius),radius*(1-Math.cos(5*i/radius))])
 const road={id:7,points,w:6,ys:points.map((_,i)=>10+i*.05)}
 const ctx={coast:new T.Group()}
 asphalt(ctx,[road],height)
 const posts=[]
 for(const surface of ctx.coast.children){
  const mesh=surface.getObjectByName('Masfjorden · posts and reflectors')
  if(!mesh)continue
  for(let i=0;i<mesh.count;i++){
   const m=new T.Matrix4()
   mesh.getMatrixAt(i,m)
   posts.push({surface,m,p:new T.Vector3().setFromMatrixPosition(m),
    h:m.elements[5],out:new T.Vector3().setFromMatrixColumn(m,0).normalize()})
  }
 }
 return {markers:section(road).markers,posts}
}

test('Markers stay paired across tiles and face traffic on either side of a graded road',()=>{
 const {markers,posts}=route(1900,Infinity,(x,z)=>x===50&&z>0?12:10+.01*x)
 const expected=[]
 for(let s=50;s<1900;s+=50){
  expected.push(-s)
  if(s!==50)expected.push(s) // Skip the outcrop on the right shoulder.
 }
 assert.deepEqual(markers.sort((a,b)=>a-b),expected.sort((a,b)=>a-b))
 assert.equal(posts.length,expected.length)
 for(const {p,h,m,out} of posts){
  const side=Math.sign(p.z)
  assert.ok(Math.abs(p.z)>3&&Math.abs(p.z)<3.5)
  assert.ok(Math.abs(p.y+h/2-(11.1+.01*p.x))<.001)
  assert.ok(side*out.z>.99)
  assert.ok(side*m.elements[8]<0) // +z reflector face on the rider's right
 }
})

test('Bends gain intermediate markers, hairpins keep only the outer row',()=>{
 const {markers}=route(200,120)
 assert.ok(markers.includes(-75)&&markers.includes(75))
 const sharp=route(100,35).markers
 assert.ok(sharp.includes(-40)&&sharp.includes(-50))
 assert.ok(sharp.every(s=>s<0&&s%10===0))
})

test('Posts on a curved grade penetrate the shoulder and meet the back of the W-beam',()=>{
 const {posts}=route(230,120,()=>0)
 let steel=0,white=0
 for(const {surface,p,h,out,m} of posts){
  const top=p.clone()
  top.y+=h/2
  const [hit]=new T.Raycaster(top,new T.Vector3(0,-1,0)).intersectObject(surface,false)
  assert.ok(hit&&hit.distance<h)
  if(new T.Vector3().setFromMatrixColumn(m,0).length()<.13){white++;continue}
  const rail=surface.getObjectByName('Masfjorden · W-beam')
  top.y-=.134
  const [contact]=new T.Raycaster(top,out.negate(),0,.07).intersectObject(rail,false)
  assert.ok(contact&&contact.distance>.06)
  steel++
 }
 assert.ok(steel>70&&white>5)
})
