import test from 'node:test'
import assert from 'node:assert/strict'
import {engineSound} from '../src/coast/boats/sound.js'

// Trace the Web Audio graph and scheduled values without opening an audio
// device. Buffer synthesis runs unmodified, including loop boundaries.
function audio(t){
 const contexts=[],page=new EventTarget()
 function param(){
  return {
   value:0,events:[],
   cancelScheduledValues(time){this.events=this.events.filter(e=>e.time<time)},
   setTargetAtTime(value,time,ramp){
    assert.ok(Number.isFinite(value)&&Number.isFinite(time)&&ramp>0)
    this.events.push({value,time})
   }
  }
 }
 const node=props=>({...props,connect(to){this.to=to},disconnect(){this.to=null}})
 class Context{
  currentTime=0
  state='suspended'
  destination={}
  sources=[]
  constructor(){contexts.push(this)}
  async resume(){this.state='running'}
  async close(){this.state='closed'}
  createBuffer(channels,length,rate){
   assert.equal(channels,1)
   const data=new Float32Array(length)
   return {duration:length/rate,getChannelData:()=>data}
  }
  createGain(){return node({gain:param()})}
  createBiquadFilter(){return node({frequency:param(),Q:param()})}
  createStereoPanner(){return node({pan:param()})}
  createBufferSource(){
   const source=node({playbackRate:param(),start(){this.on=true},stop(){this.on=false}})
   this.sources.push(source)
   return source
  }
 }
 globalThis.document=page
 globalThis.AudioContext=Context
 t.after(()=>{delete globalThis.document;delete globalThis.AudioContext})
 return {contexts,page}
}
const boat={kind:'launch',x:12,z:21,yaw:0,speed:6}
const camera={position:{x:0,y:-2,z:0}}
const frame={camera,dt:.016,air:false}
const target=param=>param.events.at(-1).value

test('opt-in only, safe without Web Audio or when activation fails',async t=>{
 const sound=engineSound()
 assert.equal(await sound.enable(true),false)
 const {contexts}=audio(t)
 sound.update(frame,[boat])
 assert.equal(await sound.enable(false),false)
 assert.equal(contexts.length,0)
 globalThis.AudioContext.prototype.resume=async()=>{throw Error('Activation denied')}
 assert.equal(await sound.enable(true),false)
 assert.equal(contexts[0].state,'closed')
 sound.dispose()
})

test('late audio activation cannot restart a disposed site',async t=>{
 const {contexts}=audio(t),sound=engineSound()
 const pending=sound.enable(true)
 sound.dispose()
 assert.equal(await pending,false)
 assert.equal(await sound.enable(true),false)
 assert.equal(contexts[0].state,'closed')
})

test('vessel mixing, listener orientation, falloff and Doppler',async t=>{
 const {contexts}=audio(t),sound=engineSound()
 assert.equal(await sound.enable(true),true)
 const ctx=contexts[0]
 sound.update(frame,[{...boat,x:600}])
 assert.equal(ctx.sources.length,0)
 sound.update(frame,[boat])
 const [motor,wash]=ctx.sources,filter=motor.to,level=filter.to.gain,pan=filter.to.to.pan
 assert.equal(filter.type,'lowpass')
 const wet=target(level),cutoff=target(filter.frequency)
 assert.ok(wet>0&&target(wash.to.gain)>0&&target(pan)>0)
 assert.ok(target(motor.playbackRate)>1)
 sound.update(frame,[{...boat,speed:-6}])
 assert.ok(target(motor.playbackRate)<1)
 sound.update({...frame,camera:{...camera,matrixWorld:{elements:[-1,0,0]}}},[boat])
 assert.ok(target(pan)<0)
 sound.update(frame,[{...boat,z:200}])
 assert.ok(target(level)<wet&&target(filter.frequency)<cutoff)
 sound.update({...frame,air:true},[boat])
 assert.ok(target(level)<wet&&target(filter.frequency)>cutoff)
 sound.update(frame,[{...boat,speed:0}])
 assert.equal(target(wash.to.gain),0)
 sound.update(frame,[boat,{...boat,kind:'ferry',speed:0},{...boat,kind:'netter'}])
 assert.equal(ctx.sources.length,6)
 assert.equal(target(ctx.sources[2].to.to.gain),0)
 assert.ok(target(ctx.sources[4].to.to.gain)>0)
 for(const source of ctx.sources){
  assert.ok(source.loop&&source.on)
  const data=source.buffer.getChannelData(0)
  assert.ok(data.every(Number.isFinite))
  const power=data.reduce((s,v)=>s+v*v,0)/data.length
  assert.ok(power>.005&&power<.25)
 }
 sound.update(frame,[])
 assert.ok(ctx.sources.every(source=>!source.on))
 sound.dispose()
})

test('master fades on stalled frames, pause, backgrounding and sound off',async t=>{
 const {contexts,page}=audio(t),sound=engineSound()
 await sound.enable(true)
 const ctx=contexts[0]
 sound.update(frame,[boat])
 const master=ctx.sources[0].to.to.to.to.gain
 assert.deepEqual(master.events.map(e=>e.value),[1,0])
 assert.ok(master.events[1].time>.5)
 sound.update({...frame,paused:true},[boat])
 assert.deepEqual(master.events,[{time:0,value:0}])
 sound.update(frame,[boat])
 page.hidden=true
 page.dispatchEvent(new Event('visibilitychange'))
 assert.deepEqual(master.events,[{time:0,value:0}])
 page.hidden=false
 sound.update(frame,[boat])
 assert.equal(master.events[0].value,1)
 assert.equal(await sound.enable(false),false)
 assert.ok(ctx.sources.every(s=>!s.on))
 assert.equal(ctx.state,'closed')
 assert.equal(await sound.enable(true),true)
 sound.dispose()
 assert.equal(contexts[1].state,'closed')
})
