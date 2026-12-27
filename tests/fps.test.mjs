import test from 'node:test'
import assert from 'node:assert/strict'
import {fpsGuard} from '../src/fps.js'
import {preferences} from '../src/preferences.js'

test('Preserver caps fast displays at 165 without halving the refresh or trimming a clean lower cadence',()=>{
 for(const hz of [60,120,144,165,180,240,360]){
  let renders=0
  const guard=fpsGuard()
  for(let i=0;i<hz*6;i++)renders+=guard.render(i*1000/hz,true,true)
  assert.ok(Math.abs(renders-6*Math.min(hz,165))<=1,String(hz))
  assert.equal(guard.trees.reach,Infinity)
 }
})

test('Slow frames trim both tree ranges, recover cautiously and never overwrite settings',()=>{
 let values=null,ms=0
 const scope={localStorage:{getItem:()=>values,setItem:(_,s)=>values=s}}
 const open=()=>preferences(new URLSearchParams(),scope)
 assert.ok(open().initial.preserveFPS)
 open().save({treeDistance:470,preserveFPS:false})
 assert.equal(open().initial.preserveFPS,false)
 open().save({preserveFPS:true})
 const g=fpsGuard()
 g.render(ms,true,true)
 g.render(ms+=800,true,true)
 assert.equal(g.trees.reach,Infinity)
 for(let i=0;i<160;i++)g.render(ms+=i%2?14:11,true,true)
 assert.ok(g.trees.reach<1000&&g.trees.detail<60)
 const floor=g.trees
 for(let i=0;i<350;i++)g.render(ms+=1000/165,true,true)
 assert.equal(g.trees,floor)
 for(let i=0;i<350;i++)g.render(ms+=1000/165,true,true)
 assert.ok(g.trees.reach>floor.reach&&g.trees.reach<Infinity)
 assert.ok(g.render(++ms,false,true))
 assert.equal(g.trees.reach,Infinity)
 assert.equal(open().initial.treeDistance,470)
 assert.equal(open().initial.preserveFPS,true)
})
