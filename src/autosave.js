// A new launch link selects its own starting point. Reloading that same
// page is a continuation, even if the player has since changed sites.
const key='vestland-autosave-1'
export function autosave(params,sites,snapshot){
 if(['seed','pause','model','gtd'].some(k=>params.has(k)))return {}
 const launch=['site','spot','coast','ride','jet','spawn','sub','cockpit','bow'].some(k=>params.has(k))
 const reload=performance.getEntriesByType('navigation')[0]?.type==='reload'
 function read(){
  if(launch&&!reload)return
  try{
   const state=JSON.parse(localStorage.getItem(key))
   if(!state||launch&&state.query!==location.search)return
   if(!sites.some(s=>s.id===state.site)||!Number.isInteger(state.seed))return
   if(!Array.isArray(state.position)||state.position.length!==3)return
   if([...state.position,state.heading,state.tilt].every(Number.isFinite))return state
  }catch{}
 }
 function save(){
  try{
   const state=snapshot()
   if(state)localStorage.setItem(key,JSON.stringify({...state,query:location.search}))
  }catch{} // Storage can be disabled or full.
 }
 function start(){
  window.addEventListener('pagehide',save)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
  setInterval(()=>{if(!document.hidden)save()},2000)
 }
 return {saved:read(),save,start}
}
