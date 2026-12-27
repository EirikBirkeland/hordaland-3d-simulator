import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,MeshBasicMaterial,Raycaster,Vector3} from '../vendor/three/three.module.js'
import {deepField} from '../src/coast/deep/field.js'
import {bed} from '../src/coast/deep/bed.js'

const data=JSON.parse(readFileSync(new URL('../public/data/deep.json',import.meta.url)))
const field=deepField(data)

// © Kartverket, Sjøkart – Dybdedata (CC BY 4.0), Dybdepunkt.
// ETRS89 latitude, longitude and chart depth in metres, before interpolation.
const soundings=[
 [60.823072,5.343858,297],
 [60.821489,5.340097,298],
 [60.820400,5.341458,152.1],
 [60.819508,5.343139,79.5],
 [60.819894,5.344419,94.2],
 [60.819206,5.341231,69.9],
 [60.819258,5.344558,50.3],
 [60.822769,5.336867,295.9]
]

test('Visible and collision surfaces agree at all eight chart soundings',t=>{
 const subsea=new Group(),material=new MeshBasicMaterial()
 const seafloor=bed({subsea,water:{material:()=>material}},field)
 t.after(()=>{
  seafloor.dispose?.()
  subsea.traverse(o=>o.geometry?.dispose())
  material.dispose()
 })
 subsea.updateMatrixWorld(true)
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
 const [west,north,east,south]=field.bounds
 for(const [lat,lon,depth] of soundings){
  const x=(lon-5.302267)*54440,z=(60.808954-lat)*111420
  assert.ok(x>=west&&x<=east&&z>=north&&z<=south)
  const model=-field.height(x,z)
  const tolerance=depth===298 ? .1 : 1
  assert.ok(Math.abs(model-depth)<tolerance,
   `At ${lat}° N, ${lon}° E the chart reads ${depth} m and the model reads ${model} m`)
  ray.ray.origin.set(x,0,z)
  const hits=ray.intersectObject(subsea)
  assert.equal(hits.length,1,`Expected one seafloor at ${x}, ${z}`)
  assert.ok(Math.abs(hits[0].distance-model)<.0001)
 }
})

test('The 512 m basin keeps its chart perimeter and limits added relief',()=>{
 const {cols,rows,step,values}=field.grid
 assert.deepEqual(field.bounds,[1804,-1652,2316,-1140])
 assert.deepEqual([cols,rows,step],[257,257,2])
 const raw=Buffer.from(data.dm,'base64')
 assert.equal(raw.length,2*cols*rows)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const k=j*cols+i,survey=raw.readInt16LE(2*k)/10
  assert.ok(values[k]<0&&Math.abs(values[k]-survey)<.421)
  if(!i||!j||i===cols-1||j===rows-1)assert.equal(values[k],Math.fround(survey))
 }
})

test('The bed follows both triangles of a nonplanar cell and clamps outside its edges',()=>{
 // From NW clockwise, the four corners are 10, 14, 20 and 12 metres deep.
 const raw=Buffer.alloc(8),corners=[-100,-140,-120,-200]
 corners.forEach((dm,i)=>raw.writeInt16LE(dm,2*i))
 const {height,normal}=deepField({xmin:0,zmin:0,cols:2,rows:2,step:2,dm:raw.toString('base64')})
 assert.equal(height(.5,.5),-11.5)
 assert.equal(height(1,1),-13)
 assert.equal(height(1.5,1.5),-16.5)
 assert.equal(height(-1,1),-11)
 assert.equal(height(3,3),-20)
 for(const [p,dx,dz] of [[.5,2,1],[1.5,4,3]]){
  const n=normal(p,p)
  assert.ok(n.y>0&&Math.abs(n.length()-1)<1e-8)
  assert.ok(Math.abs(n.x/n.y-dx)<1e-8&&Math.abs(n.z/n.y-dz)<1e-8)
 }
})
