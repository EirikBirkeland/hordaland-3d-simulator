import test from 'node:test'
import assert from 'node:assert/strict'
import {bikeEngine} from '../src/coast/bike/engine.js'

// Exercise the real crank and turbulence buffers without a sound device.
function audio(t){
 const page=new EventTarget(),contexts=[]
 const param=()=>({
  value:0,events:[],
  setTargetAtTime(target,time,tau){
   assert.ok(Number.isFinite(target)&&Number.isFinite(time)&&tau>0)
   this.events.push({target,time})
  },
  cancelScheduledValues(time){this.events=this.events.filter(e=>e.time<time)}
 })
 const node=props=>({...props,connect(to){this.to=to},disconnect(){this.to=null}})
 class Context{
  currentTime=0
  state='suspended'
  destination={}
  gains=[]
  sources=[]
  delays=[]
  constructor(){contexts.push(this)}
  async resume(){this.state='running'}
  async close(){this.state='closed'}
  createBuffer(channels,length,rate){
   const data=Array.from({length:channels},()=>new Float32Array(length))
   return {data,duration:length/rate,getChannelData:i=>data[i]}
  }
  createGain(){
   const g=node({gain:param()})
   this.gains.push(g)
   return g
  }
  createDelay(){
   const d=node({delayTime:param()})
   this.delays.push(d)
   return d
  }
  createBiquadFilter(){return node({frequency:param(),Q:param(),gain:param()})}
  createBufferSource(){
   const s=node({playbackRate:param(),start(){this.on=true},stop(){this.on=false}})
   this.sources.push(s)
   return s
  }
 }
 globalThis.AudioContext=Context
 globalThis.document=page
 const engine=bikeEngine()
 t.after(()=>{engine.dispose();delete globalThis.AudioContext;delete globalThis.document})
 return {engine,contexts,page}
}
const idle={speed:0,rpm:1300,gear:1}
const max={speed:1200/3.6,rpm:13854,gear:6}
const target=param=>param.events.at(-1).target

test('audio requires unlock and gracefully handles missing or denied audio',async t=>{
 assert.equal(await bikeEngine().unlock(),false)
 const {engine,contexts}=audio(t)
 engine.update(idle,false,false)
 assert.equal(contexts.length,0)
 globalThis.AudioContext.prototype.resume=async()=>{throw Error('Activation denied')}
 assert.equal(await engine.unlock(),false)
 assert.equal(contexts[0].sources.length,0)
 engine.dispose()
 assert.equal(await engine.unlock(),false)
 assert.equal(contexts[0].state,'closed')
})

test('intake and exhaust stay synchronised through shifts, braking and redline',async t=>{
 const {engine,contexts}=audio(t)
 assert.equal(await engine.unlock(),true)
 engine.update(idle,false,false)
 const [ctx]=contexts,[pipe,valve,,wind,road]=ctx.sources
 for(const s of ctx.sources){
  assert.ok(s.on&&s.loop)
  for(const samples of s.buffer.data){
   assert.ok(samples.every(Number.isFinite))
   assert.ok(samples.some(x=>Math.abs(x)>.1))
  }
 }
 const outlet=pipe.to.to.to.to.gain
 const rate=target(pipe.playbackRate)
 assert.equal(target(wind.to.to.gain),0)
 engine.update(idle,true,false)
 assert.ok(target(pipe.playbackRate)>rate)
 ctx.currentTime=1
 engine.update(max,true,false)
 const shift=target(outlet)
 ctx.currentTime=1.2
 engine.update(max,true,false)
 assert.ok(target(outlet)>shift)
 assert.equal(target(pipe.playbackRate),max.rpm/6000)
 assert.equal(target(valve.playbackRate),target(pipe.playbackRate))
 assert.ok(target(wind.to.to.gain)>0)
 const contact=target(road.to.to.gain),echo=ctx.delays[0].to.to.gain
 assert.equal(target(echo),0)
 engine.update({...max,flag:1,braking:true},true,false)
 assert.ok(target(outlet)<shift)
 assert.ok(target(echo)>0)
 engine.update({...max,offroad:true},false,false)
 assert.ok(target(road.to.to.gain)>contact)
 assert.equal(target(echo),0)
})

test('nitro fades on takeoff and a rough landing fires a single two-wheel impact',async t=>{
 const {engine,contexts}=audio(t)
 await engine.unlock()
 engine.update({...max,nitro:true},true,false)
 const [ctx]=contexts,boost=ctx.sources.at(-1).to.to.gain
 assert.ok(target(boost)>0)
 engine.update({...max,airborne:true},true,false)
 assert.equal(target(boost),0)
 const count=ctx.sources.length
 const drive={...max,contact:{angle:-.48,incidence:.24,settle:.17,age:.01}}
 engine.update(drive,false,false)
 engine.update(drive,false,false)
 assert.equal(ctx.sources.length,count+1)
 const s=ctx.sources.at(-1),wave=s.buffer.data[0]
 assert.ok(s.on&&!s.loop&&wave.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
 assert.ok(wave.slice(0,1200).some(v=>Math.abs(v)>.12))
 assert.ok(wave.slice(4080).some(v=>Math.abs(v)>.12))
})

test('volume, stalls, pause, visibility and parking gate the whole engine',async t=>{
 const {engine,contexts,page}=audio(t)
 await engine.unlock()
 await engine.unlock()
 assert.equal(contexts.length,1)
 const [ctx]=contexts,master=ctx.gains[0].gain
 engine.update(max,true,false)
 assert.deepEqual(master.events.map(e=>e.target),[.5,0])
 assert.ok(master.events[1].time>.5)
 engine.update(max,true,true)
 assert.deepEqual(master.events,[{target:0,time:0}])
 engine.setVolume(.25)
 engine.update(idle,false,false)
 assert.equal(master.events[0].target,.25)
 page.hidden=true
 page.dispatchEvent(new Event('visibilitychange'))
 assert.equal(master.events[0].target,0)
 page.hidden=false
 engine.update(max,true,false)
 engine.setVolume(0)
 engine.update(max,true,false)
 assert.equal(master.events[0].target,0)
 engine.setVolume(1)
 engine.update(max,true,false)
 engine.update(null,false,false)
 assert.equal(master.events[0].target,0)
 engine.dispose()
 assert.ok(ctx.sources.every(s=>!s.on))
 assert.equal(ctx.state,'closed')
})
