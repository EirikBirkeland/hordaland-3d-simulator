import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {createField} from '../src/coast/terrain/field.js'
import {village} from '../src/coast/village/index.js'
import {alignments} from '../src/coast/village/plan.js'
import {nav} from '../src/coast/nav/index.js'
import {support} from '../src/coast/nav/decks.js'
import {top} from '../src/coast/nav/obstacles.js'

test('Duesund village connects the two spans and five walkable landings',()=>{
  const data=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
  const ctx={
    coast:new T.Group(),subsea:new T.Group(),ground:{},blocks:[],decks:[],spots:[],
    terrain:createField(data),water:{material:()=>new T.MeshLambertMaterial({vertexColors:true})}
  }
  const plan=alignments(), town=village(ctx)
  assert.deepEqual(alignments(),plan,'meshing must leave the map coordinates intact')
  assert.equal(town.roads.length,plan.length)
  assert.ok(town.sites.length>=55)
  assert.deepEqual(plan.filter(r=>r.bridge).map(r=>r.id),[4,6])
  assert.ok(plan.every(r=>r.kind!=='proposed'))
  const deck=(x,z)=>support(x,z,Infinity,ctx.decks,0,.04)
  for(const [x,z,elevation] of [
    [416,-511,2.14],[336.7,152.65,1.55],[54.2,-430,1.25],[-27.6,-268,.6],[146.2,-235.4,.6],
    [147.3,-466.7,6.25],[211.75,-330.5,5.85]
  ])assert.ok(Math.abs(deck(x,z)-elevation)<.095,`walk surface at ${x},${z} is ${deck(x,z)}`)
  const east=town.sites.find(s=>s.id===61)
  assert.ok(Math.sin(east.yaw)>.7&&Math.cos(east.yaw)<-.3,'northeast entrance')
  for(const {id,x,y,z} of ctx.spots){
    const ground=Math.max(ctx.terrain.height(x,z),deck(x,z))
    assert.ok(Math.abs(ground+1.65-y)<.03,`${id} eye height`)
    assert.ok(top(x,z,Infinity,ctx.blocks,.23,0)<=ground+.01,`${id} is obstructed`)
  }
  for(const d of ctx.decks){
    assert.ok(d.w>0&&d.d>0&&Number.isFinite(d.y)&&Number.isFinite(d.x+d.z+(d.yaw??0)))
    if(d.height)assert.ok(Number.isFinite(d.height(d.x,d.z)))
  }
  for(const b of ctx.blocks){
    assert.ok(b.w>0&&b.d>0&&b.top>b.bottom&&Number.isFinite(b.x+b.z+b.top+b.bottom+(b.yaw??0)))
  }
  assert.ok(ctx.subsea.children.length>0)
  for(const mesh of ctx.subsea.children)assert.ok(mesh.geometry.boundingBox.max.y<=0)
  // Approach each dock from land, then reverse the route. Catch a gap,
  // buried step or a collision volume blocking the walkway at a seam.
  const walk=nav(ctx)
  function traverse(points){
    const [x,z]=points[0]
    const p=new T.Vector3(x,walk.standing(x,z),z)
    for(const [u,f] of points.slice(1)){
      const count=Math.ceil(Math.hypot(u-p.x,f-p.z)/.12)
      const dx=(u-p.x)/count,dz=(f-p.z)/count
      for(let i=0;i<count;i++){
        const last=p.clone()
        p.x+=dx
        p.z+=dz
        walk.constrain(p,last,.04)
        assert.ok(Math.abs(p.y-last.y)<=.32&&p.y>1.7,'walkway elevation')
      }
      assert.ok(Math.hypot(p.x-u,p.z-f)<.05,`blocked walk near ${u},${f}`)
    }
  }
  const paths=[
    [[344,120],[343.9,125.4],[343.2,129.9],[341.7,136.2],[336.75,152.65]],
    plan.find(r=>r.id===127).points.concat([[60,-461],[54.2,-430]]),
    [[-39,-268.65],[-37.25,-268.55],[-36,-268],[-27.25,-268]],
    [[153.3,-227.72],[152.7,-227.9],[148.75,-226.57],[146.04,-235.86]],
    ...plan.filter(r=>r.bridge).map(r=>r.points)
  ]
  for(const points of paths){
    traverse(points)
    traverse([...points].reverse())
  }
  const camera=new T.PerspectiveCamera()
  camera.position.set(340,4,130)
  town.update({camera,near:'high'})
  const visible=()=>ctx.coast.children.filter(m=>m.visible).length
  const high=visible()
  assert.ok(high>0&&high<ctx.coast.children.length,'near fittings are culled by cell')
  town.update({camera,near:'low'})
  assert.ok(visible()<=high)
})
