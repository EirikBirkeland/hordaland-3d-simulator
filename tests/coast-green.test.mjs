import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {green} from '../src/coast/green/index.js'
import {createField} from '../src/coast/terrain/field.js'
import {alignments} from '../src/coast/village/plan.js'
import {clearance} from '../src/coast/green/clearance.js'

test('Coastal plants respect the original reef, roads, views and waterline',()=>{
  const data=JSON.parse(readFileSync(new URL('../public/data/masland.json',import.meta.url)))
  const ctx={
    coast:new T.Group(),subsea:new T.Group(),blocks:[],decks:[],spots:[],
    terrain:createField(data),village:{roads:alignments()},
    water:{material:()=>new T.MeshLambertMaterial({vertexColors:true})}
  }
  const plants=green(ctx)
  const blocked=clearance({...ctx,blocks:[]})
  const pine=ctx.spots.find(spot=>spot.id==='pine-point')
  assert.ok(pine)
  assert.equal(pine.y,ctx.terrain.height(pine.x,pine.z)+1.65)
  assert.ok(ctx.blocks.length>1000)
  for(const b of ctx.blocks) {
    assert.ok(!blocked(b.x,b.z,1))
    assert.ok(b.top>b.bottom && Number.isFinite(b.x+b.z+b.yaw+b.w+b.d))
  }
  const camera=new T.PerspectiveCamera(72,2.37,.03,12000)
  function move(x,y,z,near='high') {
    camera.position.set(x,y,z)
    camera.lookAt(212,5,-330)
    plants.update({camera,clock:4,air:y>=0,near,paused:true})
    let triangles=0,farDetail=0
    for(const m of [...ctx.coast.children,...ctx.subsea.children]) {
      if(!m.visible)continue
      assert.ok(m.count>0 && m.count<=m.instanceMatrix.count)
      if(m.userData.submergedOnly)assert.ok(y<0)
      const a=m.instanceMatrix.array
      for(let i=0;i<m.count;i++) {
        const X=a[i*16+12],Z=a[i*16+14]
        assert.ok(Math.max(Math.abs(X),Math.abs(Z))>50)
        if(/· (pine|spruce|birch|rowan) /.test(m.name)){
          const distance=Math.hypot(X-x,a[i*16+13]-y,Z-z)
          if(y>=0&&distance<=200){
            assert.ok(m.name.endsWith('/0'))
            if(distance>165)farDetail++
          }
          if(y<0&&distance>42)assert.ok(!m.name.endsWith('/0'))
        }
        if(m.userData.submergedOnly)assert.ok(!plants.isClear(X,Z,.02))
      }
      triangles+=m.geometry.attributes.position.count*m.count/3
    }
    if(y>=0)assert.ok(farDetail>0)
    return triangles
  }
  const high=move(pine.x,pine.y,pine.z)
  const low=move(pine.x,pine.y,pine.z,'low')
  assert.ok(high>low && low>0)
  move(81,-1,-104)
  assert.ok(ctx.subsea.children.some(m=>m.visible&&m.userData.submergedOnly))
  move(81,.4,-104)
  assert.ok(ctx.subsea.children.every(m=>!m.visible||!m.userData.submergedOnly))
})
