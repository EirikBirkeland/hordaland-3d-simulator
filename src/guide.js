import {octopus} from './octopus/patterns.js'
import {animateOctopus} from './octopus/skin.js'
import {editor} from './octopus/editor.js'
import {dress} from './surface/skin.js'
import * as T from '../vendor/three/three.module.js'
import {build,ids,family,levels} from './library.js'
import {categories,sites} from './sites.js'
import {locations} from './locations.js'
import {profiles} from './species/index.js'

// The generated locations list contains the four pilotable reef scenes.
// The detached Duesund basin is also available for observation.
export const guideSites={...locations,'helmet-jelly':[1,...locations['helmet-jelly']]}

const $=id=>document.getElementById(id)
const words=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ø','o').replaceAll('æ','ae').replace(/[-/]/g,' ')
const options=a=>a.map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')
const link=(url,text,title)=>`<a href="${url}" target="_blank" rel="noopener noreferrer" title="${title}">${text} ↗</a>`
// These are the visit schedules in the simulation, not conservation categories.
const rare=s=>s.category==='mammals'||s.id==='spurdog'||profiles[s.id]?.rare===2
let engine,selected='cod'

function clear(obj){
 obj?.traverse(o=>{
  o.geometry?.dispose()
  o.material?.map?.dispose()
  o.material?.dispose()
 })
}

// Show the dorsal surface of a flatfish and the claws of a crab on first view.
function restingPose(id){
 const f=family(id)
 if(f==='mercury')return [.13,-.71]
 if(f==='skate'||f==='bottomfish')return [id==='anglerfish' ? .77 : 1.16,-.09]
 if(id.endsWith('-crab')&&!id.includes('hermit'))return [.8,-1.22]
 if(['benthos','octopus','troll','feather','stars','squat','decapods','littoral','bivalves','lemon'].includes(f))return [.82,-.27]
 if(['anemones','shells','prawns'].includes(f))return [.45,-.38]
 if(f==='kelp'||f==='wrack')return [.13,-.55]
 return [.11,-.19]
}

function viewer(){
 if(!engine){
  engine=new T.WebGLRenderer({alpha:true,antialias:true})
  engine.domElement.id='specimen'
  // The guide redraws only on input. Supersample fine scales on 1x displays.
  engine.setPixelRatio(Math.min(2,Math.max(1.5,devicePixelRatio)))
 }
 const canvas=engine.domElement,stage=$('stage'),scale=$('zoom')
 stage.prepend(canvas)
 canvas.tabIndex=0
 canvas.title='Drag to turn · Scroll, pinch or Shift-drag to zoom · Alt-drag to pan'
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(31,1,.01,100)
 const pivot=new T.Group()
 scene.add(pivot,new T.HemisphereLight(0xe5f5ff,0xc6e4ed,1.52))
 for(const [color,x,y,z,power] of [[0xfff7e6,3,5,3,2.05],[0x9fdefd,-3,2,-4,2.9],[0xffffff,-2,-.2,3,.38]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z);scene.add(light)
 }
 let model,zoom=1,panX=0,panY=0,raf=0,dirty=true,w=0,h=0
 function create(){
  if(model){pivot.remove(model);clear(model)}
  const level=$('detail').value
  const g=dress(selected,build(selected,level),level)
  model=new T.Group()
  model.rotation.set(...restingPose(selected),0)
  model.add(g)
  const box=new T.Box3().setFromObject(model,true)
  const size=box.getSize(new T.Vector3())
  const factor=1/Math.max(size.x,size.y,size.z)
  model.scale.setScalar(factor)
  box.getCenter(model.position).multiplyScalar(-factor)
  pivot.add(model)
  let tri=0
  g.traverse(m=>{if(m.geometry)tri+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3})
  $('tri').textContent=tri.toLocaleString('en-US')+' triangles'
  $('measure').textContent=(g.userData.size>=1?g.userData.size.toFixed(2)+' m':Math.round(g.userData.size*1000)/10+' cm')
  dirty=true;invalidate()
 }
 // Solve the perspective frustum inequalities for each vertex in the resting
 // pose. This measures the outline including fins and tendrils once per layout.
 function frame(){
  const top=$('viewerMeta'),bottom=$('specControls')
  const margin=Math.max(top.offsetTop+top.offsetHeight,h-bottom.offsetTop)+5
  const tan=Math.tan(cam.fov*Math.PI/360)
  const tx=tan*(w/h)*.89,ty=tan*Math.max(.3,1-2*margin/h)
  const v=new T.Vector3(),rotation=pivot.quaternion.clone()
  pivot.quaternion.identity()
  pivot.updateMatrixWorld(true)
  let distance=.96
  model.traverse(m=>{
   const p=m.geometry?.attributes.position
   if(!p)return
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
    distance=Math.max(distance,v.z+Math.max(Math.abs(v.x)/tx,Math.abs(v.y)/ty))
   }
  })
  pivot.quaternion.copy(rotation)
  cam.position.z=distance
  dirty=false
 }
 let last=0
 function render(ms){
  raf=0
  const dt=last?Math.min((ms-last)*.001,.08):0
  last=ms
  if(!stage.clientWidth||!stage.clientHeight||!model)return
  if(w!==stage.clientWidth||h!==stage.clientHeight){
   w=stage.clientWidth;h=stage.clientHeight
   engine.setSize(w,h,false);dirty=true
  }
  if(dirty)frame()
  // Optical zoom avoids crossing the animal's surface at close range.
  cam.zoom=zoom
  const limit=Math.max(0,(zoom-1)/2)
  panX=T.MathUtils.clamp(panX,-w*limit,w*limit)
  panY=T.MathUtils.clamp(panY,-h*limit,h*limit)
  cam.setViewOffset(w,h,-panX,-panY,w,h)
  if(selected===octopus&&animateOctopus(dt))invalidate()
  engine.render(scene,cam)
 }
 function invalidate(){if(!raf)raf=requestAnimationFrame(render)}
 function magnify(value,x=0,y=0){
  const next=T.MathUtils.clamp(value,.5,5)
  panX=x+(panX-x)*next/zoom
  panY=y+(panY-y)*next/zoom
  zoom=next
  scale.value=String(zoom)
  scale.setAttribute('aria-valuetext',Math.round(zoom*100)+'%')
  invalidate()
 }
 function reset(){
  pivot.rotation.set(0,0,0);panX=panY=0;magnify(1)
 }
 const contacts=new Map()
 let tap
 function selectRegion(e){
  const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-2*(e.clientY-rect.top)/rect.height},cam)
  const hit=ray.intersectObject(pivot,true)[0]
  if(hit)canvas.dispatchEvent(new CustomEvent('inkpick',{detail:hit.object.geometry.attributes.octoRegion.getX(hit.face.a)}))
 }
 function pinch(){
  const [a,b]=contacts.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
  if(contacts.size>=2)return
  tap=selected===octopus&&!contacts.size&&e.button===0&&$('inkEditor')?[e.clientX,e.clientY]:null
  canvas.setPointerCapture(e.pointerId)
  contacts.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.altKey,zoom:e.shiftKey||e.button===2||e.button===1})
 }
 canvas.onpointermove=e=>{
  const a=contacts.get(e.pointerId)
  if(!a)return
  if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>4)tap=null
  const before=contacts.size===2?pinch():null
  const dx=e.clientX-a.x,dy=e.clientY-a.y
  a.x=e.clientX;a.y=e.clientY
  if(before){
   const after=pinch(),rect=canvas.getBoundingClientRect()
   magnify(zoom*after.d/before.d,before.x-rect.left-w/2,before.y-rect.top-h/2)
   panX+=after.x-before.x;panY+=after.y-before.y
  }else if(a.zoom)magnify(zoom*Math.exp(-dy*.012))
  else if(a.pan){panX+=dx;panY+=dy}
  else{pivot.rotation.y+=dx*.009;pivot.rotation.x+=dy*.009}
  invalidate()
 }
 canvas.onpointerup=e=>{
  if(tap&&contacts.has(e.pointerId))selectRegion(e)
  tap=null;contacts.delete(e.pointerId)
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{tap=null;contacts.delete(e.pointerId)}
 canvas.onwheel=e=>{
  e.preventDefault()
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?h:1)
  magnify(zoom*Math.exp(-delta*.0017),e.offsetX-w/2,e.offsetY-h/2)
 }
 canvas.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  switch(e.key){
   case 'ArrowRight':pivot.rotation.y+=.14;break
   case 'ArrowLeft':pivot.rotation.y-=.14;break
   case 'ArrowDown':pivot.rotation.x+=.14;break
   case 'ArrowUp':pivot.rotation.x-=.14;break
   case '+':case '=':magnify(zoom*1.2);break
   case '-':magnify(zoom/1.2);break
   case '0':reset();break
   default:return
  }
  e.preventDefault();invalidate()
 }
 scale.oninput=()=>magnify(Number(scale.value))
 $('zoomOut').onclick=()=>magnify(zoom/1.2)
 $('zoomIn').onclick=()=>magnify(zoom*1.2)
 $('detail').onchange=create
 $('resetView').onclick=reset
 const watch=new ResizeObserver(invalidate);watch.observe(stage)
 return {
  invalidate,
  show(name){
   canvas.setAttribute('aria-label',name+'. Use arrow keys to turn, plus and minus to zoom, zero to reset.')
   reset();create()
  },
  dispose(){
   cancelAnimationFrame(raf);watch.disconnect();clear(model);engine.renderLists.dispose()
   canvas.oncontextmenu=canvas.onwheel=canvas.onkeydown=canvas.onpointerdown=canvas.onpointermove=
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null
  }
 }
}

export function guide(entries,initial,locate,currentSite,inhabit,withFork){
 const records=entries.flatMap(s=>s.id==='cuckoo-wrasse'?[{...s,no:'Blåstål'},{...s,id:'red-wrasse',no:'Rødnebb',note:'Look for three dark spots near the rear of the dorsal fin. This is a different colour form of the same species as blåstål.'}]:[s])
 if(ids.includes(initial))selected=initial
 const panel=$('panel')
 panel.className='guide'
 $('panelBody').innerHTML=`
 <div class="library">
  <div class="libraryTop"><div class="eyebrow">Hordaland</div><button id="rare" aria-pressed="false" title="See rare visitors in the simulation">Rare visitors</button></div>
  <h2>Field guide</h2>
  <input id="search" type="search" placeholder="Find a species…" aria-label="Find a species">
  <select id="category" aria-label="Species group or dive site"><option value="">All entries · ${records.length}</option>
   <option value="additions">New species · ${records.filter(s=>s.edition===2).length}</option>
   <optgroup label="Visits"><option value="rare">Rare visitors</option><option value="occasional">Occasional visitors</option></optgroup>
   <optgroup label="Dive site">${options(sites.map((s,i)=>['site-'+i,s.title]))}</optgroup>
   <optgroup label="Species group">${options(Object.entries(categories))}</optgroup>
  </select>
  <div id="list"></div>
 </div>
 <div id="plate">
  <div id="stage">
   <div id="viewerMeta"><div class="eyebrow" id="groupName"></div><div id="tri" class="mono"></div></div>
   <div id="specControls">
    <select id="detail" aria-label="Model detail">${options(levels.map(k=>[k,k[0].toUpperCase()+k.slice(1)]))}</select>
    <div class="magnification"><button class="flat" id="zoomOut" aria-label="Zoom out">−</button><input type="range" id="zoom" min=".5" max="5" step=".01" value="1" aria-label="Model zoom"><button class="flat" id="zoomIn" aria-label="Zoom in">+</button></div>
    <button id="resetView" class="flat">Reset view</button>
   </div>
  </div>
  <section id="entry">
   <div class="inline"><h2 id="speciesName" aria-live="polite"></h2>
    <div class="modelnav"><button class="prev circle" id="before" aria-label="Previous species"><svg><use href="#right"/></svg></button><button class="circle" id="after" aria-label="Next species"><svg><use href="#right"/></svg></button></div>
   </div>
   <div id="facts"></div>
  </section>
  <div id="destinations"><button class="pill" id="find"></button><button class="pill" id="inhabit"><svg><use href="#eye"/></svg>Inhabit</button>
   <button class="pill" id="inkToggle" hidden aria-pressed="false">Patterns <kbd>K</kbd></button>
   <button class="pill" id="withFork"><svg><use href="#forkIcon"/></svg>Dive with fork</button><div id="alternatives"></div></div>
 </div>
 <button id="listToggle" aria-label="Browse species" aria-expanded="false" class="circle"><svg><use href="#book"/></svg></button>`
 const search=$('search'),category=$('category'),list=$('list'),toggle=$('listToggle')
 const specimen=viewer()
 let ink
 const inkToggle=$('inkToggle')
 function closeInk(){
  if(!ink)return
  ink.dispose()
  ink=null
  $('inkEditor').remove()
  panel.classList.remove('painting')
  inkToggle.setAttribute('aria-pressed','false')
  inkToggle.innerHTML='Patterns <kbd>K</kbd>'
 }
 inkToggle.onclick=()=>{
  if(ink){closeInk();return}
  browse(false)
  panel.classList.add('painting')
  inkToggle.setAttribute('aria-pressed','true')
  inkToggle.innerHTML='Field guide <kbd>K</kbd>'
  const side=document.createElement('div')
  side.id='inkEditor'
  $('panelBody').prepend(side)
  ink=editor(side,specimen.invalidate)
  side.addEventListener('patternchange',ink.refresh)
 }
 const pick=e=>ink?.region(e.detail)
 $('specimen').addEventListener('inkpick',pick)
 let cur,filtered
 function browse(show){
  panel.classList.toggle('listing',show)
  toggle.setAttribute('aria-expanded',String(show))
  toggle.setAttribute('aria-label',show?'Back to specimen':'Browse species')
  if(show)reveal()
 }
 function reveal(){
  list.querySelector('.selected')?.scrollIntoView({block:'nearest'})
 }
 function destinations(){
  const id=cur.id,slots=guideSites[id]||[]
  const preferred=category.value.startsWith('site-')?Number(category.value.slice(5)):currentSite
  const requested=slots.includes(preferred)?preferred:slots[0]
  const target=locate(id,requested)
  const find=$('find'),others=$('alternatives')
  $('inhabit').lastChild.textContent=id==='helmet-jelly'&&requested===1?'Inhabit in Norskerenna':'Inhabit'
  $('inhabit').onclick=()=>inhabit(id,requested)
  $('withFork').hidden=id!=='lobster'
  $('withFork').onclick=()=>withFork(requested)
  find.hidden=!target
  others.replaceChildren()
  if(!target){
   others.textContent='Practice placement'
   return
  }
  const primary=target.index??requested
  find.innerHTML=`<svg aria-hidden="true"><use href="#pin"/></svg>Find in ${sites[primary].title}`
  find.onclick=target.go
  for(const i of slots){
   if(i===primary)continue
   const other=locate(id,i)
   if(!other)continue
   if(!others.childElementCount)others.textContent='Also in'
   const button=document.createElement('button')
   button.textContent=sites[i].title
   button.setAttribute('aria-label','Find in '+sites[i].title)
   button.onclick=other.go
   others.append(button)
  }
 }
 function choose(s){
  closeInk()
  selected=s.id;cur=s
  inkToggle.hidden=selected!==octopus
  browse(false)
  for(const el of list.children){
   el.classList.toggle('selected',el.dataset.id===selected)
   el.setAttribute('aria-current',String(el.dataset.id===selected))
  }
  const profile=profiles[selected]
  $('groupName').textContent=categories[s.category]
  $('speciesName').textContent=s.no
  const visit=rare(s)?'Rare on these dives':profile?.rare===1?'Occasional on these dives':''
  $('facts').innerHTML=`
   <p class="taxonomy">${s.en} · <span id="measure"></span> · ${s.category==='fiction'?'Fictional creature':link(s.source,'<i>'+s.latin+'</i>','Species reference')}
   ${profile?.photo||s.photo?' · '+link(profile?.photo||s.photo,'Photo','Reference photograph'):''}</p>
   ${profile?.observation?`<p class="observation">${profile.observation}</p>`:''}
   <p>${s.note}</p>
   <p class="habitat">${visit?`<span class="visit">${visit}</span> · `:''}${s.habitat}</p>`
  $('entry').scrollTop=0
  destinations()
  specimen.show(s.en)
 }
 function step(n){
  if(!filtered.length)return
  const i=filtered.indexOf(cur)
  choose(filtered[i<0?(n<0?filtered.length-1:0):(i+n+filtered.length)%filtered.length])
  reveal()
 }
 function fill(){
  const q=words(search.value.trim()),group=category.value
  $('rare').setAttribute('aria-pressed',String(group==='rare'))
  filtered=records.filter(s=>{
   const slots=guideSites[s.id]||[]
   if(group==='additions'&&s.edition!==2)return false
   if(group==='rare'&&!rare(s))return false
   if(group==='occasional'&&profiles[s.id]?.rare!==1)return false
   if(group.startsWith('site-')&&!slots.includes(Number(group.slice(5))))return false
   if(group in categories&&group!==s.category)return false
   return words([s.no,s.en,s.latin,s.id,rare(s)?'rare visitor':'',...slots.map(i=>sites[i].title)].join(' ')).includes(q)
  })
  list.innerHTML=filtered.map(s=>`<button data-id="${s.id}" class="${s.id===selected?'selected':''}" aria-current="${s.id===selected}"><span>${s.no}${rare(s)?'<span class="gem" title="Rare visitor"></span>':''}<small>${s.en}</small></span><svg><use href="#right"/></svg></button>`).join('')||'<p>No matching species</p>'
  list.scrollTop=0
  $('before').disabled=$('after').disabled=!filtered.length
 }
 list.onclick=e=>{
  const id=e.target.closest('button')?.dataset.id
  if(id){choose(filtered.find(s=>s.id===id));search.blur()}
 }
 $('before').onclick=()=>step(-1)
 $('after').onclick=()=>step(1)
 toggle.onclick=()=>browse(!panel.classList.contains('listing'))
 search.oninput=fill
 category.onchange=()=>{fill();destinations()}
 $('rare').onclick=()=>{
  category.value=category.value==='rare'?'':'rare'
  search.value='';fill();destinations()
 }
 search.onkeydown=e=>{
  if(e.key==='Enter'&&filtered.length){choose(filtered[0]);search.blur()}
 }
 fill();choose(records.find(s=>s.id===selected)||records[0]);reveal()
 return ()=>{
  closeInk();$('specimen').removeEventListener('inkpick',pick)
  specimen.dispose()
 }
}
