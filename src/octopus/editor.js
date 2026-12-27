import {looks,shapes,zones,targets,ranges,clone} from './patterns.js'
import {designs,updateOctopus,holdMotion} from './skin.js'

const banks=[5,6,7,8]
let clipboard,latest=-1
const matches=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const options=items=>items.map((label,i)=>`<option value="${i}">${label}</option>`).join('')
function swatch(s){
 return `linear-gradient(110deg,${s.base} 0 35%,${s.first.shape?s.first.color:s.base} 35% 70%,${s.second.shape?s.second.color:s.base} 70%)`
}
const properties={
 skin:[['strength','Pattern mix'],['grain','Skin variation'],['relief','Microrelief'],['sheen','Wet sheen'],['seed','Layout seed','']],
 marks:[['opacity','Opacity'],['pitch','Spacing',' mm'],['angle','Direction','°'],['cover','Coverage'],['warp','Distortion'],['soft','Softness'],['phase','Phase',''],['rate','Drift',' Hz']],
 pulse:[['pulse','Darkening'],['length','Wave length',' mm'],['pace','Wave speed',' Hz'],['phase','Phase','']]
}
function slider([id,name,unit='%'],r){
 const [min,max,step]=ranges[id]
 return `<label class="inkRange">${name}<input type="range" min="${min}" max="${max}" step="${step}" value="${r[id]}" data-field="${id}" data-unit="${unit}" aria-label="${name}"><output>${r[id]}${unit}</output></label>`
}

export function quickPattern(key){
 const slot=banks.indexOf(Number(key))
 let label
 if(slot>=0){
  if(!designs.recall(slot))return 'Empty slot · Save a pattern with K'
  label='Pattern '+key
 }else{
  if(latest<0)latest=key==='['?0:-1
  latest=(latest+(key==='['?-1:1)+looks.length)%looks.length
  designs.preset('all',latest)
  label=looks[latest].name
 }
 updateOctopus();designs.save()
 return label
}

export function editor(root,refresh,live=false){
 let zone='all',tab='skin',transaction=null,saveTimer
 const find=s=>root.querySelector(s)
 const all=s=>root.querySelectorAll(s)
 const toast=message=>{find('.inkStatus').textContent=message}
 root.innerHTML=`
  <div class="inkTop"><div class="eyebrow">Curled octopus</div>
  <div class="inkTitle">Skin patterns <button id="inkUndo" title="Undo" aria-label="Undo">↶</button><button id="inkRedo" title="Redo" aria-label="Redo">↷</button></div>
  <div class="inkRow inkSwitch"><button id="inkOriginal">Original</button><button id="inkCustom">Custom</button><button id="inkHold" aria-pressed="false" title="Freeze pattern motion while editing">Freeze</button></div>
  <div class="inkRow inkScope">
   <select id="inkZone" aria-label="Body region">
    <option value="all">Whole animal</option><option value="arms">All arms</option>${options(zones)}
   </select><button id="inkCopy">Copy</button><button id="inkPaste">Paste</button>
  </div>
  <div class="inkStatus" role="status"></div>
  </div>
  <div class="inkContent">
   <div class="inkTiles">${looks.map(({name,style},i)=>`<button data-look="${i}" title="Apply ${name} to the selected region"><span style="background:${swatch(style)}"></span>${name}</button>`).join('')}</div>
   <div class="inkRow inkPalette">${[['base','Ground'],['first','Mark A'],['second','Mark B']].map(([id,name])=>`<label><input type="color" data-pigment="${id}" aria-label="${name} colour">${name}</label>`).join('')}</div>
   <div class="inkRow inkSwitch">${[['skin','Skin'],['first','Mark A'],['second','Mark B'],['pulse','Pulse']].map(([id,name])=>`<button data-page="${id}">${name}</button>`).join('')}</div>
   <div id="inkFields"></div>
   <div class="inkSlots">
    <div class="eyebrow">Quick saves</div>
    <div class="inkRow">${banks.map((key,i)=>`<div><button data-load="${i}" title="Recall pattern ${key}"><i></i>${key}</button><button data-save="${i}" aria-label="Save pattern ${key}">Save</button></div>`).join('')}</div>
    <small>Use [ and ] to cycle looks, or 5–8 to recall a saved animal.</small>
   </div>
   <div class="inkRow"><button id="inkClear">Clear region</button><button id="inkReset">Reset all</button><small>Artistic patterns</small></div>
  </div>`
 function sample(){
  return designs.current.regions[targets(zone)[0]]
 }
 function controls(){
  const skin=sample(),layer=tab==='first'||tab==='second'
  const values=layer?skin[tab]:skin
  find('#inkFields').innerHTML=(layer?`<select id="inkShape" aria-label="Pattern type">${options(shapes)}</select>`:'')+
   properties[layer?'marks':tab].map(row=>slider(row,values)).join('')+
   (tab==='pulse'?'<small>Waves travel from mantle to arm tips. Negative speeds reverse them.</small>':
    layer?'<small>Use negative drift to reverse movement. Mark B sits over Mark A.</small>':'')
  if(layer){
   const shape=find('#inkShape')
   shape.value=values.shape
   shape.onchange=()=>{designs.apply(zone,s=>s[tab].shape=Number(shape.value));changed()}
  }
  for(const field of all('[data-field]')){
   field.oninput=()=>{
    const value=field.valueAsNumber
    field.nextElementSibling.value=value+field.dataset.unit
    designs.apply(zone,s=>{(layer?s[tab]:s)[field.dataset.field]=value},transaction!==field)
    transaction=field
    changed(false)
   }
   field.onchange=field.onblur=()=>transaction=null
  }
 }
 function sync(rebuild=true){
  const skin=sample()
  find('#inkOriginal').setAttribute('aria-pressed',String(!designs.current.enabled))
  find('#inkCustom').setAttribute('aria-pressed',String(designs.current.enabled))
  find('#inkUndo').disabled=!designs.canUndo
  find('#inkRedo').disabled=!designs.canRedo
  find('#inkPaste').disabled=!clipboard
  find('#inkClear').hidden=zone==='all'
  find('#inkZone').value=zone
  for(const b of all('[data-page]'))b.setAttribute('aria-pressed',String(tab===b.dataset.page))
  const mixed=targets(zone).some(i=>!matches(skin,designs.current.regions[i]))
  for(const b of all('[data-look]'))b.setAttribute('aria-pressed',String(designs.current.enabled&&!mixed&&matches(skin,looks[b.dataset.look].style)))
  for(const input of all('[data-pigment]')){
   const k=input.dataset.pigment
   if(input!==transaction)input.value=k==='base'?skin.base:skin[k].color
  }
  for(const b of all('[data-load]')){
   const bank=designs.slots[b.dataset.load]
   b.disabled=!bank
   b.querySelector('i').style.background=bank?.enabled?swatch(bank.regions[0]):bank?'#b7765d':'transparent'
  }
  if(rebuild)controls()
  toast(mixed?'Mixed regions · Changes affect only the setting you edit.':live?'Keep moving while you edit.':'Click the model to select a region. Drag to rotate.')
 }
 function changed(rebuild=true){
  if(rebuild)transaction=null
  updateOctopus()
  sync(rebuild)
  refresh()
  clearTimeout(saveTimer)
  saveTimer=setTimeout(()=>{if(!designs.save())toast('Changes last for this tab only.')},320)
 }
 function region(value){
  zone=String(value)
  sync()
 }
 function preset(i){
  latest=i
  designs.preset(zone,i)
  changed()
 }
 find('#inkZone').onchange=e=>region(e.target.value)
 find('#inkUndo').onclick=()=>{designs.undo();changed()}
 find('#inkRedo').onclick=()=>{designs.redo();changed()}
 find('#inkReset').onclick=()=>{designs.reset();zone='all';tab='skin';changed()}
 find('#inkOriginal').onclick=()=>{if(designs.current.enabled){designs.enable(false);changed()}}
 find('#inkCustom').onclick=()=>{if(!designs.current.enabled){designs.enable(true,zone);changed()}}
 find('#inkClear').onclick=()=>{designs.clear(zone);changed()}
 find('#inkHold').onclick=e=>{
  const button=e.currentTarget,held=button.getAttribute('aria-pressed')!=='true'
  holdMotion(held)
  button.setAttribute('aria-pressed',String(held))
  button.textContent=held?'Resume':'Freeze'
  refresh()
 }
 find('#inkCopy').onclick=()=>{
  clipboard=clone(sample());find('#inkPaste').disabled=false
  toast('Copied '+zones[targets(zone)[0]]+'. Choose a region and paste.')
 }
 find('#inkPaste').onclick=()=>{
  if(clipboard){designs.apply(zone,s=>Object.assign(s,clone(clipboard)));changed()}
 }
 for(const b of all('[data-page]'))b.onclick=()=>{tab=b.dataset.page;sync()}
 for(const b of all('[data-look]'))b.onclick=()=>preset(Number(b.dataset.look))
 for(const b of all('[data-save]'))b.onclick=()=>{
  const i=Number(b.dataset.save)
  const ok=designs.store(i)
  sync();toast('Saved the whole animal to '+banks[i]+(ok?' on this device.':' in this tab only.'))
 }
 for(const b of all('[data-load]'))b.onclick=()=>{
  if(designs.recall(Number(b.dataset.load)))changed()
 }
 for(const input of all('[data-pigment]')){
  input.oninput=()=>{
   const key=input.dataset.pigment
   designs.apply(zone,s=>{
    if(key==='base')s.base=input.value
    else s[key].color=input.value
   },transaction!==input)
   transaction=input;changed(false)
  }
  input.onchange=input.onblur=()=>transaction=null
 }
 sync()
 return {region,refresh:()=>{sync();refresh()},dispose:()=>{holdMotion(false);refresh();clearTimeout(saveTimer);designs.save()}}
}
