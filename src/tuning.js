import {weatherOptions} from './view.js'

const groups=[
 ['Light',[
  ['sun','Direct sunlight',0,200,100,1,'%'],
  ['ambient','Ambient light',20,200,100,1,'%'],
  ['rays','God rays',0,200,100,1,'%'],
  ['caustics','Seabed caustics',0,200,100,1,'%'],
  ['lamp','Torch power',0,250,100,1,'%']]],
 ['Water & weather',[
  ['weather','Weather'],
  ['clarity','Clarity',0,100,80,1,'%'],
  ['hue','Blue tint',-100,100,0,1,'%'],
  ['particles','Suspended particles',0,200,100,1,'%'],
  ['waves','Surface ripples',0,200,100,1,'%']]],
 ['Duesund coast',[
  ['treeDistance','Detailed trees',50,500,200,10,' m'],
  ['mirrorScale','Reflection resolution',25,100,55,5,'%'],
  ['shadowRange','Local shadow width',96,384,192,16,' m'],
  ['cloudShade','Cloud shadows',0,160,100,1,'%'],
  ['relief','Contact shading',0,175,100,1,'%'],
  ['haze','Air haze',0,300,100,1,'%'],
  ['reflection','Reflections',0,200,100,1,'%']]],
 ['Photo mode · F8',[
  ['photoSamples','Anti-aliasing',1,8,8,1,'×']]],
 ['Camera & colour',[
  ['fov','Field of view',35,100,61,1,'°'],
  ['brightness','Brightness',55,155,100,1,'%'],
  ['contrast','Contrast',60,150,100,1,'%'],
  ['saturation','Saturation',0,200,100,1,'%']]],
 ['Motion',[
  ['speed','Travel speed',.25,5,1,.05,'×'],
  ['time','Simulation speed',.1,2,1,.05,'×']]]
]
const fields=groups.flatMap(([,fields])=>fields)
export const defaults=Object.fromEntries(fields.map(([id,,, ,value])=>[id,value??'clear']))
export function profile(source){
 const result={...defaults}
 for(const [id,,min,max] of fields){
  const v=source?.[id]
  if(id==='weather'){
   if(Object.hasOwn(weatherOptions,v))result[id]=v
  }else if(Number.isFinite(v))result[id]=Math.min(max,Math.max(min,id==='photoSamples'?Math.round(v):v))
 }
 return result
}
// Preserve each forecast at 100%. Above that, stir up even a clear sea
// without exceeding the motion envelope of floating and moored objects.
export function waveWind(roughness,percent){
 const gain=percent*.01
 return gain<=1?roughness*gain:roughness+(1-roughness)*(gain-1)
}
export function tuning(initial){
 const state=profile(initial)
 const key='vestland-live-presets-v1'
 let saved=[null,null,null]
 try{
  const data=JSON.parse(localStorage.getItem(key))
  if(Array.isArray(data))saved=saved.map((_,i)=>data[i]?profile(data[i]):null)
 }catch{}
 function show({openPanel,onChange,back,coast}){
  const sections=groups.filter(([title])=>coast||title!=='Duesund coast')
  const $=id=>document.getElementById(id)
  let edited={...state},before=false,slot=0
  const baseline={...defaults}
  function control([id,label,min,max,,step]){
   const input=id==='weather'?
   '<select id="live-weather">'+Object.entries(weatherOptions).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select>':
   `<input id="live-${id}" type="range" min="${min}" max="${max}" step="${step}"><output for="live-${id}" id="v-${id}"></output>`
   return `<label for="live-${id}">${label}${input}</label>`
  }
  openPanel(`<div class="eyebrow">Hordaland</div><h2>Live controls</h2>
   <div id="tuner">
    <div id="compare" class="mixer"><button id="before">Original</button><button id="after">Adjusted</button></div>
    <div class="mixer banks"><select aria-label="Preset" id="banks"></select><button id="recall">Load</button><button id="saveBank">Save</button><button id="resetTune">Reset</button></div>
    <small id="bankStatus" role="status">Presets are saved on this device.</small>
    ${sections.map(([label,rows])=>'<section><div class="eyebrow">'+label+'</div>'+rows.map(control).join('')+'</section>').join('')}
    <button class="pill" id="openInk">Octopus patterns <kbd>K</kbd></button>
    <button id="backSettings" class="pill">Dive settings</button>
   </div>`)
  function banks(){
   $('banks').innerHTML=saved.map((p,i)=>`<option value="${i}">Preset ${i+1}${p?'':' · Empty'}</option>`).join('')
   $('banks').value=slot
   $('recall').disabled=!saved[slot]
  }
  function apply(change){
   Object.assign(state,before?baseline:edited)
   $('before').setAttribute('aria-pressed',String(before))
   $('after').setAttribute('aria-pressed',String(!before))
   for(const [id,,,,,,unit] of fields){
    const el=$('live-'+id)
    if(!el)continue
    el.value=state[id]
    if(unit){
     const label=id==='photoSamples'?Math.round(state[id])+'×':(unit==='×'?state[id].toFixed(2):state[id])+unit
     $('v-'+id).value=label
     el.setAttribute('aria-valuetext',label)
    }
   }
   onChange(state,change)
  }
  for(const [id] of fields){
   const input=$('live-'+id)
   if(!input)continue
   input.oninput=()=>{
    before=false
    edited[id]=id==='weather'?input.value:input.valueAsNumber
    apply({[id]:edited[id]})
   }
  }
  $('before').onclick=()=>{before=true;apply()}
  $('after').onclick=()=>{before=false;apply()}
  $('banks').onchange=e=>{slot=Number(e.target.value);banks()}
  $('saveBank').onclick=()=>{
   saved[slot]={...state}
   banks()
   try{localStorage.setItem(key,JSON.stringify(saved));$('bankStatus').textContent='Saved preset '+(slot+1)+'.'}
   catch{$('bankStatus').textContent='Saved in this tab only.'}
  }
  $('recall').onclick=()=>{if(saved[slot]){edited={...saved[slot]};before=false;apply(edited);$('bankStatus').textContent='Loaded preset '+(slot+1)+'.'}}
  $('resetTune').onclick=()=>{edited={...baseline};before=false;apply(edited);$('bankStatus').textContent='Restored original settings.'}
  $('backSettings').onclick=back
  banks();apply()
  // Comparing is a preview. Closing the panel keeps the edited version.
  return ()=>{if(before){Object.assign(state,edited);onChange(state)}}
 }
 return {state,show}
}
