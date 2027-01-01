import assert from 'node:assert/strict'
import test from 'node:test'
import {motorcycleDrive,roadNetwork} from '../src/coast/bike/drive.js'
import {tyreHeight} from '../src/coast/bike/ground.js'

test('The wheelbase spans short seams but cannot carry the motorcycle across open water',()=>{
 const slit=(x,z)=>Math.abs(z)<.1?0:8
 assert.equal(tyreHeight(slit,0,0,0,8),8)
 assert.equal(tyreHeight(x=>Math.abs(x)<.03?0:8,0,0,0,8),8)
 assert.equal(tyreHeight((x,z)=>Math.abs(z)<2?0:8,0,0,0,8),0)
 assert.equal(tyreHeight((x,z)=>z<0?8:2,0,0,0,8),2)
})

for(const assist of [false,true]){
 test('Imported deck takes precedence over regional structure heights in '+(assist?'assisted':'manual')+' mode',()=>{
  const road={id:7,points:[[0,0],[0,-60],[0,-180]],ys:[5,5,5],flags:[1,2],w:10}
  const height=(x,z,level)=>{
   if(z< -150)return
   if(level!=null&&level<6)return 2
   return Math.abs(z+55)<.22?0:9
  }
  const net=roadNetwork([road],()=>3,[],height)
  const bike=motorcycleDrive(net)
  assert.equal(net.surface(0,-75,2).y,2)
  assert.equal(net.surface(0,-155,5).y,5)
  assert.ok(bike.spawn({x:0,z:-20}))
  assert.equal(bike.y,9)
  if(assist)assert.ok(bike.toggleAssist())
  const w=new Set(['KeyW'])
  for(let i=0;i<230;i++){
   bike.step(1/60,w)
   assert.equal(bike.y,9)
   assert.ok(!bike.airborne&&!bike.deadEnd)
  }
  assert.ok(bike.z< -75)
 })
}
