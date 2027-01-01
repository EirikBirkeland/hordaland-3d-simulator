import {gpuStorage} from './gpu-memory.js'

const gib=value=>(value/1073741824).toFixed(1)
const memory=bytes=>bytes>=1073741824?gib(bytes)+' GiB':Math.round(bytes/1048576)+' MiB'
const pct=value=>Math.round(value)+'%'
const total=({used,total})=>gib(used)+' / '+gib(total)+' GiB'
const fmt=new Intl.NumberFormat('en-US')

// The browser knows about this renderer. Only the optional, same-origin
// loopback server has whole-device CPU, RAM and graphics counters.
export function performancePanel(renderer,el){
 const storage=gpuStorage(renderer.getContext())
 const local=location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname)
 const field=id=>el.querySelector('#'+id)
 const write=(id,value)=>{const f=field(id);if(f.textContent!==value)f.textContent=value}
 const bar=(id,value)=>field(id).style.setProperty('--load',Math.min(100,Math.max(0,value))+'%')
 const logical=navigator.hardwareConcurrency
 const row=(label,id)=>'<div><span>'+label+'</span><b id="'+id+'">–</b></div>'
 el.innerHTML='<div class="rates"><b id="fps">–</b><span id="ms"></span></div>'+
  row('60 s average','avgFps')+row('Render size','drawSize')+row('Triangles / frame','triangles')+row('Draw calls','calls')+
  '<div id="photoCost" hidden><span>Photo samples</span><b id="aaCount"></b></div>'+
  row('WebGL est.','allocated')+row('JS heap','heap')+
  '<section id="hardware" hidden><div class="device" id="gpuName"></div>'+
  '<section id="nvidia">'+row('GPU','gpuUsage')+row('VRAM','vram')+'<i id="gpuBar"></i></section>'+
  row('System RAM','systemRam')+'<i id="ramBar"></i>'+
  row('CPU busy','cpuUsage')+'<div id="cpuBars"></div></section>'+
  '<div id="fallback" class="device"></div>'
 field('heap').parentNode.hidden=!performance.memory
 write('fallback',(logical?logical+' logical CPUs':'Browser')+' · '+(local?'Local':'Browser')+' stats')
 let timer,request,started=null,count=0,sampled=false
 function updateHardware({ram,gpu,cpu}){
  field('hardware').hidden=false
  field('fallback').hidden=true
  field('nvidia').hidden=!gpu
  write('gpuName',gpu?gpu.name.replace(/^NVIDIA GeForce /,'')+' · System':'System')
  if(gpu){
   write('gpuUsage',[gpu.load==null?null:pct(gpu.load),gpu.temp==null?null:Math.round(gpu.temp)+'°C',
    gpu.power==null?null:Math.round(gpu.power)+' W'].filter(Boolean).join(' · ')||'–')
   write('vram',total(gpu));bar('gpuBar',100*gpu.used/gpu.total)
  }
  write('systemRam',total(ram));bar('ramBar',100*ram.used/ram.total)
  const bars=field('cpuBars')
  if(cpu){
   const n=cpu.threads.length
   write('cpuUsage',cpu.busy.toFixed(1)+' / '+n+' · '+pct(cpu.busy*100/n))
   if(bars.childElementCount!==n)bars.replaceChildren(...cpu.threads.map(()=>document.createElement('i')))
   cpu.threads.forEach((load,i)=>bars.children[i].style.setProperty('--load',pct(load*100)))
  }else{
   bars.replaceChildren()
   write('cpuUsage','Sampling…')
  }
 }
 async function sample(){
  if(el.hidden||document.hidden||request)return
  const {width,height}=renderer.domElement
  write('drawSize',width+' × '+height)
  if(performance.memory)write('heap',memory(performance.memory.usedJSHeapSize))
  if(!local)return
  const task=request=new AbortController()
  const timeout=setTimeout(()=>task.abort(),3000)
  try{
   const response=await fetch('/_vestland/performance',{headers:{'X-Vestland':'performance'},cache:'no-store',signal:task.signal})
   if(!response.ok)throw Error()
   const data=await response.json()
   if(request===task)updateHardware(data)
  }catch{
   if(request===task){
    field('hardware').hidden=true;field('fallback').hidden=false
    write('fallback',(logical?logical+' logical CPUs · ':'')+'Browser stats')
   }
  }finally{clearTimeout(timeout);if(request===task)request=null}
 }
 function enable(on){
  el.hidden=!on
  clearInterval(timer);request?.abort();request=null
  started=null;sampled=false
  if(on){sample();timer=setInterval(sample,1100)}
 }
 // Track actual frame completions on a gameplay clock, even with F3 off.
 // A long frame counts against the average. Pauses and loading do not.
 const windowMs=60000
 let ticks=[],first=0,elapsed=0,previous=null
 function suspend(){
  previous=started=null
 }
 function frame(ms,paused,samples=1){
  if(document.hidden){suspend();return}
  if(paused)suspend()
  else{
   if(previous!==null&&ms>previous){
    elapsed+=ms-previous
    ticks.push(elapsed)
    while(ticks[first]<=elapsed-windowMs)first++
    // Compact occasionally instead of moving the whole minute on each frame.
    if(first>=4096){ticks=ticks.slice(first);first=0}
   }
   previous=ms
  }
  if(el.hidden)return
  if(paused||started===null||ms-started>2500){
   started=paused?null:ms;count=0
   write('fps',paused?'Paused':'– FPS');write('ms','')
  }else{
   count++
   if(ms-started<600&&sampled)return
   const duration=(ms-started)/count
   write('fps',Math.round(1000/duration)+' FPS')
   write('ms',duration.toFixed(2)+' ms')
   started=ms;count=0
  }
  sampled=true
  const seconds=Math.min(elapsed,windowMs)/1000
  write('avgFps',seconds?((ticks.length-first)/seconds).toFixed(1)+' FPS':'–')
  field('photoCost').hidden=samples===1
  if(samples>1)write('aaCount',samples+'×')
  write('triangles',fmt.format(renderer.info.render.triangles))
  write('calls',fmt.format(renderer.info.render.calls))
  write('allocated',memory(storage()))
 }
 return {enable,frame,suspend}
}
