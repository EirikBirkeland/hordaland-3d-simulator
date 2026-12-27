import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from '../vendor/three/three.module.js'
import {asphalt} from '../src/coast/highway/asphalt.js'

function road(id,ref,w,xs,z=0){
 return {id,ref,w,points:xs.map(x=>[x,z]),ys:xs.map(()=>0)}
}

function pave(roads,village){
 const ctx={coast:new Group(),village}
 asphalt(ctx,roads,()=>0)
 return ctx.coast.children.map(m=>m.geometry.attributes)
}

test('Paint follows the local reference and keeps tunnel lighting independent',()=>{
 const main=road(502,'571',6.7,[0,20,40,60,80])
 main.refs=['571','E 39','E39','5444']
 main.flags=[0,1,1,0]
 const [mixed,link,county,slovag]=pave([main,road(604,'E39',4.1,[0,15],20),
  road(501,'570',6.1,[0,15],40),road(615,'57',6.1,[0,15],60)])
 assert.deepEqual([0,7,14,21,28].map(i=>mixed.lighting.getX(i)),[0,1,1,0,0])
 assert.equal(mixed.lighting.getY(14),255)
 assert.equal(mixed.lighting.getZ(14),20*8)
 assert.equal(link.lighting.getX(0),3)
 assert.equal(county.lighting.getX(0),0)
 assert.equal(slovag.lighting.getX(0),2)
})

test('Tile cuts and reversed road sections retain the dash rhythm',()=>{
 const [a,b,c]=pave([road(1,'570',6.1,[0,450,902,931]),road(2,'570',6.1,[959,931])])
 const end=lane=>lane.getY(lane.count-1)
 assert.equal(end(a.lane),b.lane.getY(0))
 assert.equal((end(b.lane)+end(c.lane))%6,0)
})

test('Duesund edge dashes count from the bridge and stop across a fork',()=>{
 const bridge={...road(4,'570',6.1,[-33,-17]),bridge:true}
 const previous={...road(25,'570',6.1,[-17,0]),normals:[[0,-1],[0,-1]]}
 const fork=road(88,'',5,[0,22])
 fork.points=[[20,0],[20,22]]
 const [main]=pave([road(500,'570',6.1,[0,10,20,30,40]),fork],{roads:[bridge,previous]})
 assert.equal(main.lane.getY(0),(1.5+16+17)%6)
 assert.deepEqual([0,7,14,21,28].map(i=>main.lane.getW(i)),[1,1,0,1,1])
})
