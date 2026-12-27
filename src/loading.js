import {imageUrl} from './sites.js'

// Report actual builders. A step count avoids implying that each one
// takes the same amount of time or that the network is the only cost.
export function loadingScreen(doc){
 const el=id=>doc.getElementById(id)
 const screen=el('load'),bar=el('loadBar')
 let started,timer
 function elapsed(){
  el('loadTime').textContent=((performance.now()-started)/1000).toFixed(1)+' s'
 }
 function start(site,steps,ride=null){
  const jump=ride==='jump'
  const cover=jump?'jump':ride!=null?'ride':site.id
  el('loadImage').src=imageUrl('public/loading/'+cover+'.jpg')
  el('loadSite').textContent=jump?'Risnefjorden':site.title
  el('loadRegion').textContent=jump?'Gulen · Fjord jump':site.region+' · '+(ride!=null?'Fv570':site.kind)
  bar.max=steps;bar.value=0
  started=performance.now()
  clearInterval(timer)
  timer=setInterval(elapsed,200)
  screen.hidden=false
 }
 function detail(message){el('loadDetail').textContent=message}
 async function stage(message,info=''){
  el('status').textContent=message
  detail(info)
  bar.value++
  el('loadCount').textContent=String(bar.value).padStart(2,'0')+' / '+String(bar.max).padStart(2,'0')
  elapsed()
  // Let the browser paint before the next synchronous mesh build. A
  // background tab may stop delivering animation frames at any time.
  if(!doc.hidden)await new Promise(resolve=>{
   const timeout=setTimeout(resolve,60)
   requestAnimationFrame(()=>{clearTimeout(timeout);setTimeout(resolve,0)})
  })
 }
 function finish(error){
  clearInterval(timer)
  screen.hidden=!error
  if(error){
   el('status').textContent='Could not load scene'
   detail(error.message)
  }
 }
 return {start,stage,detail,finish}
}
