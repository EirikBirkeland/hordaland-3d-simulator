import test from 'node:test'
import assert from 'node:assert/strict'
import {kelpPatches} from '../src/fjord/flora/patches.js'
import {sites} from '../src/sites.js'
import {asset} from '../src/library.js'

// One boulder per 5 m square at equal depth. Open patches here can't be
// explained by deeper water, a steep slope or a missing rock outcrop.
function shelf(index,depth=6,bed){
 const site={...sites[index],index,floor:()=>-depth,normal:()=>({y:1})}
 const rocks=[],plants=[]
 for(let x=-47.5;x<50;x+=5)for(let z=-47.5;z<50;z+=5)
  rocks.push({x,z,y:-depth,r:.75,h:.5})
 kelpPatches({site,rocks,animals:{items:[]}},(id,x,z,scale,yaw)=>{
  plants.push({id,x,z,scale,yaw})
 },bed)
 return plants
}

for(const index of [0,1])test(`${sites[index].title} has repeatable stands, open water and a clear entry`,()=>{
 const plants=shelf(index)
 assert.deepEqual(plants,shelf(index))
 const cells5m=new Uint16Array(16*16),occupied10m=new Set()
 for(const {x,z,scale,yaw} of plants){
  assert.ok(Math.abs(x)<50&&Math.abs(z)<50&&scale>0&&Number.isFinite(yaw))
  const i=Math.floor((x+50)/5),j=Math.floor((z+50)/5)
  // Ignore the outer ten metres, where the map boundary can create gaps.
  if(i>=2&&i<18&&j>=2&&j<18){
   cells5m[(i-2)+16*(j-2)]++
   occupied10m.add(Math.floor((i-2)/2)+8*Math.floor((j-2)/2))
  }
  const dx=x-(5*i-47.5),dz=z-(5*j-47.5)
  assert.ok(Math.hypot(dx,dz)>=.75*1.18+.05,'holdfast inside a boulder')
  if(index===0){
   assert.ok(Math.abs(x)>=1.5||z<=-2||z>=6.5,'garden entrance')
   assert.ok(Math.hypot(x+27,z-29)>=2,'shell bed')
  }else{
   assert.ok(Math.hypot(x-36,z+38)>=2.5,'shallow ledge')
   assert.ok(Math.hypot(x-34.5,z+36.5)>=1.2,'lobster')
  }
 }
 assert.ok(cells5m.filter(n=>n>=6).length>=10,'too few dense stands')
 assert.ok(64-occupied10m.size>=2,'expected at least two open 10 m squares')
 assert.ok(plants.some(p=>p.id==='forest-kelp'&&p.scale>=1),'missing full-size tangle')
 plants.sort((a,b)=>a.x-b.x)
 for(let i=0;i<plants.length;i++){
  const {x,z}=plants[i]
  for(let j=i+1;j<plants.length&&plants[j].x-x<.30;j++)
   assert.ok(Math.hypot(plants[j].x-x,plants[j].z-z)>=.30,'crowded holdfasts')
 }
})

test('Kelp stays below the surface and out of unsuitable depths and offshore sites',()=>{
 const depth=2.5,plants=shelf(0,depth)
 assert.ok(plants.length>0)
 for(const {id,scale} of plants)assert.ok(asset(id,'low').size*scale<depth,id)
 for(const metres of [1,20])assert.equal(shelf(0,metres).length,0)
 for(const index of [2,3])assert.equal(shelf(index).length,0)
})

test('New holdfasts avoid ledges raised above the chart floor',()=>{
 const plants=shelf(1,6,x=>x<0?-3:-Infinity)
 assert.ok(plants.length>0)
 assert.ok(plants.every(p=>p.x>=0))
})
