import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import * as T from '../vendor/three/three.module.js'
import {batch} from '../src/coast/village/batch.js'
import {heights} from '../src/coast/highway/index.js'
import {houses} from '../src/coast/highway/houses.js'
import {estuaries} from '../src/coast/highway/places/channels.js'
import {landUse} from '../src/coast/highway/places/land.js'
import {localSite} from '../src/coast/highway/places/site.js'
import {buildPlace} from '../src/coast/highway/places/index.js'

const json=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
test('Every road pin has finite, bounded scenery under the local triangle budget',async()=>{
 const data=json('public/data/hosteland.json')
 const {destinations,roads}=data
 function load(key,Type){
  const b=inflateSync(Buffer.from(data[key],'base64'))
  const p=new Type(b.buffer,b.byteOffset,b.byteLength/4)
  if(data.delta)for(let i=3;i<p.length;i++)p[i]+=p[i-3]
  return p
 }
 const {pos,idx,tiles}=estuaries(Float32Array.from(load('xyz',Int32Array),v=>v*.01),load('index',Uint32Array),data)
 const height=heights(pos,idx)
 const file='public/data/hosteland-houses.json'
 globalThis.__pack={[file]:json(file)}
 const {objects}=await houses({coast:new T.Group()},roads,height)
 delete globalThis.__pack
 assert.equal(destinations.length,26)
 let total=0
 for(const pin of destinations){
  const {x,z,name}=pin
  const ctx={coast:new T.Group()}
  const {g,finish,update}=batch(ctx)
  buildPlace(localSite(pin,g,height,objects,roads))
  finish()
  let count=0,max=0
  const check=(X,Y,Z)=>{
   max=Math.max(max,(X-x)**2+(Z-z)**2)
   assert.ok(Number.isFinite(Y),name)
  }
  for(const {geometry} of ctx.coast.children){
   const p=geometry.attributes.position
   for(let i=0;i<p.count;i++)check(p.getX(i),p.getY(i),p.getZ(i))
   count+=geometry.index.count/3
  }
  assert.ok(count>0,name)
  for(const [a,b,X,,Z] of tiles.slice(data.tiles.length)){
   if(x!==X||z!==Z)continue
   for(let i=a;i<b;i++){
    const k=3*idx[i]
    check(pos[k],pos[k+1],pos[k+2])
   }
   count+=(b-a)/3
  }
  assert.ok(max<=100**2,name+' radius '+Math.sqrt(max))
  assert.ok(count<=10000000,name)
  total+=count
  const camera=new T.PerspectiveCamera()
  camera.position.set(x+1200,30,z)
  update({camera,near:'high'})
  assert.ok(ctx.coast.children.every(m=>!m.visible),name)
 }
 console.log(total+' added triangles across '+destinations.length+' pins')
 const use=landUse(destinations)
 for(const [name,u,v] of [['Ånneland',-22,-1],['Skjerjehamn',-24,6],['Eivindvik',4,21],['Byrknes',43,48]]){
  const {x,z}=destinations.find(d=>d.name===name)
  assert.equal(use(x+u,5,z+v),'yard',name)
  assert.equal(use(x-101,5,z),undefined,name)
 }
 for(const [name,u,v] of [['Brekke',43,6],['Dalsøyra',0,44],['Instefjord',20,-48]]){
  const {x,z}=destinations.find(d=>d.name===name)
  assert.ok(height(x+u,z+v)<0,name)
 }
})
