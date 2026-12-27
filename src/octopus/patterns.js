// A layer's pitch is in model millimetres. Phase and rate are in cycles.
// These displays are artistic designs for the simulator.
export const octopus='curled-octopus'
export const zones=['Mantle','Head & web',...Array.from({length:8},(_,i)=>'Arm '+(i+1))]
export const shapes=['Off','Mottle','Blotches','Spots','Rings','Marbling','Bands','Arm bands','Waves','Granules']
export const ranges={
 strength:[0,100,1],grain:[0,100,1],relief:[0,200,1],sheen:[0,100,1],seed:[1,999,1],
 pulse:[0,100,1],length:[12,400,1],pace:[-2,2,.01],phase:[0,1,.01],
 shape:[0,shapes.length-1,1],opacity:[0,100,1],pitch:[3,160,1],angle:[-180,180,1],
 cover:[0,100,1],soft:[0,100,1],warp:[0,100,1],rate:[-2,2,.01]
}
const layer=(shape,color,pitch,cover,soft,warp,extra={})=>
 ({shape,color,pitch,cover,soft,warp,opacity:100,angle:0,rate:0,phase:0,...extra})
const design=(name,base,first,second,extra={})=>({name,
 style:{base,first,second,painted:true,strength:100,grain:44,relief:100,sheen:24,seed:23,
  pulse:0,length:113,pace:.52,phase:0,...extra}})
export const looks=[
 design('Kelp bed','#463427',layer(1,'#a18b57',32,55,46,62),layer(2,'#ede1b0',13,25,40,55,{opacity:76}),{seed:47}),
 design('Granite','#565754',layer(2,'#282529',46,48,18,69),layer(9,'#d6c4a8',5,47,30,60),{grain:58,relief:174}),
 design('Red tide','#772523',layer(8,'#d76137',62,61,53,52,{angle:30,rate:.18}),layer(3,'#ffe4ae',12,33,33,38),{pulse:48,pace:.34}),
 design('Porcelain','#eee3ca',layer(5,'#753422',45,37,32,50,{angle:30}),layer(1,'#ac643e',20,46,60,66,{opacity:60})),
 design('Blue rings','#bd702e',layer(3,'#22171c',29,71,12,16),layer(4,'#35cfff',29,58,8,16),{grain:26,sheen:44}),
 design('Zebra','#24191e',layer(7,'#f3e3c6',28,51,23,40,{angle:8}),layer(9,'#fae6be',5,21,15,24,{opacity:64})),
 design('Silt','#c5aa84',layer(1,'#856d52',48,48,73,53),layer(9,'#ffeecc',6,39,40,78,{opacity:55}),{grain:24,sheen:8}),
 design('Aurora','#152534',layer(6,'#30a295',70,52,84,65,{angle:-35,rate:-.17}),layer(7,'#dbe9ae',30,18,35,22,{rate:.28}),{pulse:57,pace:.46,grain:17}),
 design('Passing cloud','#c99069',layer(1,'#643d30',25,55,63,46),layer(3,'#fff2d1',15,28,27,20),{pulse:95,length:155,pace:.42}),
 design('Ink','#1c1520',layer(1,'#483530',22,48,80,50),layer(0,'#ffe1ad',28,33,24,30),{grain:24,sheen:53}),
 design('Ember','#612221',layer(5,'#ff914e',33,47,18,47,{rate:.14}),layer(4,'#ffdb95',18,35,19,41,{opacity:75}),{grain:31}),
 design('Solid','#b85734',layer(0,'#482019',34,47,25,25),layer(0,'#ffddaf',18,28,25,23),{grain:12})
]
export function clone(value){return structuredClone(value)}
export function targets(zone){
 if(zone==='all')return zones.map((_,i)=>i)
 if(zone==='arms')return [2,3,4,5,6,7,8,9]
 return [Number(zone)]
}
export function initial(){
 return {enabled:false,regions:zones.map(()=>({...clone(looks[0].style),painted:false}))}
}
function clean(source,template){
 const values={}
 for(const [key,def] of Object.entries(template)){
  const v=source?.[key]
  if(typeof def==='object')values[key]=clean(v,def)
  else if(typeof def==='boolean')values[key]=typeof v==='boolean'?v:def
  else if(typeof def==='string')values[key]=typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:def
  else {
   const [lo,hi,step]=ranges[key]
   values[key]=Number.isFinite(v)?Math.max(lo,Math.min(hi,step===1?Math.round(v):v)):def
  }
 }
 return values
}
export function restore(v){
 if(!Array.isArray(v?.regions)||v.regions.length!==zones.length)return null
 return {enabled:v.enabled===true,regions:v.regions.map(s=>clean(s,looks[0].style))}
}
const storageKey='vestland-octopus-v1'
export function book(storage){
 const slots=[null,null,null,null]
 let state=initial(),dirty=false,past=[],future=[]
 try{
  const data=JSON.parse(storage?.getItem(storageKey))
  state=restore(data?.current)||state
  slots.forEach((_,i)=>slots[i]=restore(data?.slots?.[i]))
 }catch{}
 function save(){
  if(!dirty)return true
  if(!storage)return false
  try{
   storage.setItem(storageKey,JSON.stringify({current:state,slots}))
   dirty=false
   return true
  }catch{return false}
 }
 function checkpoint(){
  past.push(clone(state));if(past.length>40)past.shift()
  future=[]
 }
 function replace(next){
  if(!next)return false
  checkpoint();state=clone(next);dirty=true
  return true
 }
 function revert(undo){
  const source=undo?past:future
  if(!source.length)return
  ;(undo?future:past).push(state)
  state=source.pop();dirty=true
 }
 function apply(zone,fn,begin=true){
  if(begin)checkpoint()
  for(const i of targets(zone)){
   state.regions[i].painted=true
   fn(state.regions[i],i)
  }
  state.enabled=true
  dirty=true
 }
 return {
  slots,get current(){return state},save,apply,
  get canUndo(){return !!past.length},get canRedo(){return !!future.length},
  undo:()=>revert(true),redo:()=>revert(false),
  preset:(zone,i)=>apply(zone,(_,k)=>{state.regions[k]=clone(looks[i].style)}),
  enable:(active,zone='all')=>{
   if(active&&!state.regions.some(r=>r.painted))apply(zone,()=>{})
   else replace({...state,enabled:active})
  },
  clear:zone=>{
   const blank=initial()
   apply(zone,(_,k)=>{state.regions[k]=blank.regions[k]})
   state.enabled=state.regions.some(r=>r.painted)
  },
  store:i=>{slots[i]=clone(state);dirty=true;return save()},
  recall:i=>replace(slots[i]),reset:()=>replace(initial())
 }
}
