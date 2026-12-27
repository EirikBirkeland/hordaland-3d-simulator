// Read whole-host counters only while a local dashboard requests them.
import {cpus,freemem,totalmem} from 'node:os'
import {readFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'

const run=promisify(execFile)
export function cpuLoad(previous,current){
 if(!previous||previous.length!==current.length)return null
 const threads=current.map(({times},i)=>{
  const before=previous[i].times
  let elapsed=0
  for(const key of ['user','nice','sys','idle','irq'])elapsed+=times[key]-before[key]
  return elapsed>0?Math.min(1,Math.max(0,1-(times.idle-before.idle)/elapsed)):0
 })
 return {threads,busy:threads.reduce((a,b)=>a+b,0)}
}

async function memory(){
 const total=totalmem()
 let available=freemem()
 if(process.platform==='linux'){
  const info=await readFile('/proc/meminfo','utf8').catch(()=>'')
  const match=/^MemAvailable:\s+(\d+) kB/m.exec(info)
  if(match)available=Number(match[1])*1024
 }
 return {total,used:total-available}
}

export function gpuSample(text){
 const [name,used,total,load,temp,power]=text.trim().split('\n')[0].split(/,\s*/)
 if(!name||!(+total>0)||!(+used>=0))return null
 const value=x=>Number.isFinite(+x)?+x:null
 return {name,used:+used*1048576,total:+total*1048576,load:value(load),temp:value(temp),power:value(power)}
}
let unsupported=false
async function graphics(){
 if(unsupported)return null
 try{
  const {stdout}=await run('nvidia-smi',['--query-gpu=name,memory.used,memory.total,utilization.gpu,temperature.gpu,power.draw','--format=csv,noheader,nounits'],{timeout:1800,windowsHide:true})
  return gpuSample(stdout)
 }catch(e){
  if(e.code==='ENOENT')unsupported=true
  return null
 }
}

let previous,started=-Infinity,pending
export function metrics(){
 const now=performance.now()
 if(now-started<850)return pending
 const current=cpus()
 const cpu=cpuLoad(now-started<4500?previous:null,current)
 previous=current
 started=now
 pending=Promise.all([memory(),graphics()]).then(([ram,gpu])=>({ram,gpu,cpu}))
 return pending
}
