import test from 'node:test'
import assert from 'node:assert/strict'
import {roadMap} from '../src/coast/highway/map.js'
import {northLandingGate,southLandingGate} from '../src/coast/boats/crossing.js'

function sheet(width){
 const labels=new Map(),pins=[],moves=[],routes=[]
 const ctx=new Proxy({
  fillText:(text,x,y)=>labels.set(text,[x,y-7]),
  measureText:text=>({width:12*text.length}),
  arc:(x,y)=>pins.push([x,y]),
  translate:(x,y)=>moves.push([x,y]),
  stroke(path){if(path&&this.strokeStyle==='#9df5d9')routes.push(path)}
 },{get:(obj,key)=>obj[key]??(()=>{})})
 return {width,height:width,labels,pins,moves,routes,getContext:()=>ctx,
  getBoundingClientRect:()=>({left:24,top:33,width:320,height:320})}
}

function setup(t){
 globalThis.Image=class {complete=true}
 globalThis.Path2D=class {moveTo(){}lineTo(){}}
 t.after(()=>{delete globalThis.Image;delete globalThis.Path2D})
 const ferry={...northLandingGate}
 const destinations=[
  {name:'Hosteland',x:-2500,z:-2900},{name:'Matre',x:15300,z:-7300},
  {name:'Austfjordvegen',id:441,x:1697,z:5743},{name:'Andvikvegen',id:442,x:1880,z:-761}
 ]
 const roads=destinations.map(({x,z},i)=>({id:[501,502,441,442][i],
  points:[i<2?[330,150]:[115,932],[x,z]]}))
 roads.push({id:600,points:[[-2500,-2900],[-11000,-18000]]})
 const map=roadMap(roads,destinations,{boats:{ferry}})
 return {ferry,map,roads}
}

test('Only routes on the current shore are highlighted and selectable by pin or caption',t=>{
 const {map,roads}=setup(t)
 const drive={x:120,z:930,heading:0,south:true,destination:'Austfjordvegen',routePoints:roads[2].points}
 const south=sheet(720)
 function click(canvas,[x,y]){
  return map.pick(canvas,{clientX:24+x*320/720,clientY:33+y*320/720})
 }
 map.expand(south,drive)
 assert.equal(south.pins.length,2)
 assert.ok(south.routes.length)
 assert.ok(south.labels.has('1 km'))
 for(const [i,name] of ['Austfjordvegen','Andvikvegen'].entries()){
  assert.equal(click(south,south.pins[i]),name)
  assert.equal(click(south,south.labels.get(name)),name)
 }
 for(const name of ['Duesund','Masfjordnes'])assert.equal(click(south,south.labels.get(name)),null)
 const north=sheet(720)
 map.expand(north,{...drive,south:false})
 assert.equal(north.routes.length,0)
 assert.ok(north.labels.has('10 km'))
 assert.equal(north.labels.has('Andvikvegen'),false)
 assert.equal(click(north,north.labels.get('Hosteland')),'Hosteland')
})

test('The crossing tracks the vessel on both charts and the open chart stops on close',t=>{
 const {map,ferry,roads}=setup(t)
 const drive={...ferry,heading:Math.PI,aboard:true,destination:'Hosteland',routePoints:roads[0].points}
 const mini=sheet(400),big=sheet(720)
 const close=map.expand(big,drive)
 map.update(mini,drive)
 for(const canvas of [mini,big]){
  assert.equal(canvas.routes.length,0)
  assert.equal(canvas.pins.length,0)
  assert.ok(canvas.labels.has('Duesund')&&canvas.labels.has('Masfjordnes'))
  assert.ok(canvas.labels.has('200 m'))
 }
 const a=mini.moves.at(-2),b=big.moves.at(-2)
 Object.assign(ferry,southLandingGate)
 Object.assign(drive,ferry)
 map.update(mini,drive)
 for(const [canvas,[x,z]] of [[mini,a],[big,b]]){
  const [u,v]=canvas.moves.at(-2)
  assert.ok(u<x&&v-z>canvas.width*.55)
  assert.ok(z>0&&v<canvas.width-38)
  assert.deepEqual(canvas.moves.at(-1),[u,v])
 }
 close()
 const count=big.moves.length
 Object.assign(ferry,northLandingGate)
 map.update(mini,drive)
 assert.equal(big.moves.length,count)
})
