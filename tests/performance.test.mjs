import test from 'node:test'
import assert from 'node:assert/strict'
import {cpuLoad,gpuSample} from '../tools/metrics.mjs'
import {gpuStorage,storageBytes} from '../src/gpu-memory.js'

test('CPU usage measures busy time by logical processor, including partial loads',()=>{
 const cpu=(user,idle)=>({times:{user,idle,sys:30,nice:0,irq:0}})
 const start=[cpu(10,80),cpu(20,70)]
 assert.equal(cpuLoad(null,start),null)
 assert.equal(cpuLoad(start,[cpu(3,10)]),null)
 assert.deepEqual(cpuLoad(start,[cpu(110,80),cpu(45,145)]),{threads:[1,.25],busy:1.25})
})

test('GPU telemetry distinguishes missing values and converts MiB to bytes',()=>{
 assert.equal(gpuSample('unavailable'),null)
 assert.deepEqual(gpuSample('NVIDIA GeForce RTX 5090, 8192, 32768, 73, 52.75, [N/A]\n'),
  {name:'NVIDIA GeForce RTX 5090',used:2**33,total:2**35,load:73,temp:52.75,power:null})
})

test('WebGL estimate replaces resized allocations and drops released ones',()=>{
 assert.equal(storageBytes(4,8,4,4),4*(32+8+2+1))
 const empty=()=>{}
 const gl={TEXTURE0:0,RGBA8:1,TEXTURE_CUBE_MAP:11,canvas:{addEventListener:(name,fn)=>gl.lost=fn}}
 for(const key of ['bindBuffer','bufferData','deleteBuffer','activeTexture','bindTexture','texStorage2D',
  'deleteTexture','bindRenderbuffer','renderbufferStorage','renderbufferStorageMultisample','deleteRenderbuffer'])gl[key]=empty
 const current=gpuStorage(gl)
 const a={},b={},c={}
 gl.bindBuffer(1,a);gl.bufferData(1,new Float32Array(120))
 gl.bindTexture(2,b);gl.texStorage2D(2,2,gl.RGBA8,4,4)
 gl.bindRenderbuffer(3,c);gl.renderbufferStorageMultisample(3,4,gl.RGBA8,4,3)
 assert.equal(current(),480+80+192)
 gl.bufferData(1,256)
 gl.deleteTexture(b);gl.deleteTexture(b);gl.deleteRenderbuffer(c)
 assert.equal(current(),256)
 gl.lost()
 assert.equal(current(),0)
})
