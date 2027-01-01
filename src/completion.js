import {bergenAsset} from '../public/bergen-preview/assets.js'
// The map is local to Bergen's grid. Never move the player to inspect a district.
const digits=new Intl.NumberFormat('en')
const count=n=>digits.format(n)
const percent=(n,d)=>d?(100*n/d).toFixed(1).replace(/\.0$/,'')+'%':'–'
const tones=['#889ea6','#f3bd7c','#81efd0']
const status=['No recorded work','Other custom work','Roof + walls']
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))

function prepare(data,live){
 const areas=new Map(),borough={name:'Årstad',houses:[],children:data.districts}
 for(const district of borough.children){
  district.houses=[]
  district.children=district.areas
  for(const a of district.areas){
   a.parent=district
   a.houses=[]
   areas.set(a.id,a)
  }
 }
 // A job assignment alone is never counted. Only registered, published keys contribute.
 const packets=new Map()
 for(const [key,[osm,level]] of Object.entries(data.links)){
  if(live.harbourDetail[key])packets.set(osm,Math.max(level,packets.get(osm)||0))
 }
 for(const [osm,code,x,y,prior,path] of data.houses){
  const area=areas.get(code)
  const house={osm,x,y,area,level:Math.max(prior,packets.get(osm)||0),queue:data.queue[osm],shape:new Path2D(path)}
  area.houses.push(house)
  area.parent.houses.push(house)
  borough.houses.push(house)
 }
 for(const a of [borough,...borough.children,...areas.values()]){
  a.shape=new Path2D(a.path||data.outline)
  a.n=a.houses.length
  a.totals=[0,0,0]
  a.queued=0
  a.review=0
  let x=0,y=0
  const pts=(a.path||data.outline).match(/-?\d+/g).map(Number)
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  for(let i=0;i<pts.length;i+=2){
   left=Math.min(left,pts[i]);right=Math.max(right,pts[i])
   top=Math.min(top,pts[i+1]);bottom=Math.max(bottom,pts[i+1])
  }
  a.box={left,right,top,bottom}
  for(const h of a.houses){
   x+=h.x;y+=h.y;a.totals[h.level]++
   if(h.queue?.[2]==='queued'){
    a.queued++
    if(h.queue[1]==='review')a.review++
   }
  }
  a.anchor=[x/a.n,y/a.n]
 }
 return {borough,areas,roads:data.roads.map(d=>new Path2D(d)),water:new Path2D(data.lakes)}
}

export function completionMap(body,here,requested=''){
 const controller=new AbortController()
 const load=async name=>{
  const res=await bergenAsset(name+'.json',{cache:'no-store',signal:controller.signal})
  if(!res.ok)throw Error('Map data unavailable')
  return res.json()
 }
 let dispose
 Promise.all([load('completion'),load('bergen/live')]).then(([data,live])=>{
  if(!controller.signal.aborted)dispose=mount(body,prepare(data,live),here,requested)
 }).catch(error=>{
  if(controller.signal.aborted)return
  console.error(error)
  body.innerHTML='<div class="atlas-loading">Could not load the completion map. Close and reopen it to retry.</div>'
 })
 return ()=>{controller.abort();dispose?.()}
}

function mount(root,{borough,areas,roads,water},here,requested){
 root.innerHTML=`
  <div class="atlas-bar">
   <div class="atlas-crumbs"></div>
   <div class="atlas-metric" role="group" aria-label="Completion metric">
    <button data-mode="1">Any upgrade</button><button data-mode="2">Roof + walls</button>
   </div>
  </div>
  <div class="atlas-layout">
   <div class="atlas-view">
    <canvas aria-label="Residential completion by neighbourhood. Choose a place from the adjacent list or select it on the map."></canvas>
    <div class="atlas-north" aria-hidden="true">N<svg width="18" height="22" viewBox="0 0 18 22"><path fill="#a4f4df" d="M9 0l8 21-8-5-8 5z"/></svg></div>
    <div class="atlas-zoom"><button aria-label="Zoom in" data-zoom="1.45">+</button><button aria-label="Zoom out" data-zoom="0.69">−</button>
     <button data-fit title="Fit selection" aria-label="Fit selection"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button></div>
    <div class="atlas-tip" hidden></div>
    <div class="atlas-caption">Select an area · Scroll to zoom · Drag to pan</div>
   </div>
   <div class="atlas-side">
    <div class="atlas-summary" aria-live="polite"></div>
    <div class="atlas-heading"></div>
    <div class="atlas-list"></div>
    <div class="atlas-credit">Project groups of census areas · Residential footprints<br>
     <a href="https://www.kartverket.no/" target="_blank" rel="noopener">© Kartverket</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · Bergen kommune · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>
    </div>
   </div>
  </div>`
 const el=q=>root.querySelector('.atlas-'+q)
 const view=el('view'),canvas=view.querySelector('canvas'),ctx=canvas.getContext('2d'),tip=el('tip')
 let selected=borough.children.find(d=>d.name.toLowerCase()===requested.toLowerCase())||areas.get(Number(requested))||borough
 let strict=false,width=0,height=0,scale=1,cx=0,cy=0,hover,drag,labels=[],frame=0
 const visible=()=>selected.children||selected.parent.children
 const score=a=>a.totals[2]+(strict?0:a.totals[1])
 const ratio=a=>score(a)/a.n
 const project=(x,y)=>[width/2+(x-cx)*scale,height/2+(y-cy)*scale]
 const inverse=(x,y)=>[cx+(x-width/2)/scale,cy+(y-height/2)/scale]
 const repaint=()=>{if(!frame)frame=requestAnimationFrame(paint)}
 function fit(){
  const {left,right,top,bottom}=selected.box
  cx=(left+right)/2;cy=(top+bottom)/2
  scale=Math.max(.012,Math.min((width-54)/(right-left),(height-62)/(bottom-top)))
  repaint()
 }
 function zoom(f,x=width/2,y=height/2){
  const [u,v]=inverse(x,y)
  scale=clamp(scale*f,.02,8)
  cx=u-(x-width/2)/scale;cy=v-(y-height/2)/scale
  clearHover();repaint()
 }
 function clearHover(){
  if(hover){hover=null;repaint()}
  tip.hidden=true
  view.style.cursor='grab'
  el('list').querySelector('.hover')?.classList.remove('hover')
 }
 function go(place){
  selected=place;clearHover();render();fit()
  el('list').scrollTop=0
  el('list').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
 }
 function render(){
  const s=selected
  const trail=[borough]
  if(s.parent)trail.push(s.parent)
  if(s!==borough)trail.push(s)
  el('crumbs').innerHTML=trail.map((a,i)=>a===s?`<strong>${a.name}</strong>`:`<button data-up="${i}">${a.name}</button>`).join('<span>›</span>')
  el('crumbs').querySelectorAll('button').forEach(b=>b.onclick=()=>go(trail[+b.dataset.up]))
  for(const b of root.querySelectorAll('[data-mode]')){
   b.setAttribute('aria-pressed',String((b.dataset.mode==='2')===strict))
   b.onclick=()=>{strict=b.dataset.mode==='2';render();repaint()}
  }
  const amount=score(s),n=s.n
  const parts=[2,1,0]
  el('summary').innerHTML=`
    <div class="atlas-overline">${s===borough?'Bergen · Residential buildings':s.id?'Census area '+s.id:'Årstad · Neighbourhood'}</div>
    <div class="atlas-title"><h2>${s.name}</h2><strong>${percent(amount,n)}</strong></div>
    <div class="atlas-total"><b>${count(amount)} / ${count(n)}</b> ${strict?'with roof and wall replacements':'with custom work'}</div>
    <div class="atlas-stack">${parts.map(i=>`<i style="background:${tones[i]};width:${100*s.totals[i]/n}%"></i>`).join('')}</div>
    ${parts.map(i=>`<div class="atlas-key"><i style="background:${tones[i]}"></i>${status[i]}<b>${count(s.totals[i])}</b></div>`).join('')}
    ${s.queued?`<div class="atlas-queue">Queued · ${count(s.queued-s.review)} to complete · ${count(s.review)} to review</div>`:''}`
  const list=el('list')
  el('heading').textContent=selected===borough?'Neighbourhoods':'Census areas · '+(s.parent||s).name
  list.replaceChildren()
  for(const a of visible()){
   const b=document.createElement('button')
   b.setAttribute('aria-current',String(a===s))
   b.innerHTML=`<span>${a.name}</span><small>${count(score(a))} / ${count(a.n)}</small><b>${percent(score(a),a.n)}</b><i style="transform:scaleX(${ratio(a)})"></i>`
   b.onclick=()=>go(a)
   b.onpointerenter=()=>{hover=a;repaint()}
   b.onpointerleave=clearHover
   list.append(b);a.row=b
  }
 }
 function paint(){
  frame=0
  if(!width||!height)return
  ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
  ctx.clearRect(0,0,width,height)
  ctx.save()
  ctx.translate(width/2,height/2);ctx.scale(scale,scale);ctx.translate(-cx,-cy)
  ctx.lineJoin='round'
  const stroke=(p,c,w)=>{ctx.lineWidth=w/scale;ctx.strokeStyle=c;ctx.stroke(p)}
  const fill=(p,c)=>{ctx.fillStyle=c;ctx.fill(p,'evenodd')}
  fill(borough.shape,'#162f38')
  for(const a of visible()){
   const pct=ratio(a)
   const col=`rgb(${28+8*pct},${55+92*pct},${65+61*pct})`
   fill(a.shape,col)
   if(hover===a||a===selected)fill(a.shape,'#98ffe122')
  }
  stroke(roads[0],'#9abcc32b',Math.max(.62,3.4*scale))
  stroke(roads[1],'#c2cbb046',Math.max(1,6*scale))
  fill(water,'#081f2e')
  stroke(water,'#86d3ed44',1)
  const [l,t]=inverse(-46,-46),[r,b]=inverse(width+46,height+46)
  const focus=selected.parent||selected
  for(const h of borough.houses){
   if(h.x<l||h.x>r||h.y<t||h.y>b)continue
   const dim=focus!==borough&&(h.area.parent!==focus||selected.parent&&h.area!==selected)
   fill(h.shape,dim?'#4c626b':tones[h.level])
   if(scale>.7)stroke(h.shape,'#091c26a8',.75)
  }
  if(hover?.osm)stroke(hover.shape,'#fff',2)
  stroke(borough.shape,'#7396a3aa',1)
  for(const a of visible())stroke(a.shape,'#c1e3ddaa',1)
  for(const a of visible())if(hover===a||a===selected)stroke(a.shape,'#d9fff3',2.2)
  ctx.restore()
  const reserved=[[0,0,50,74],[width-56,height-144,width,height],[0,height-34,width,height]]
  if(here){
   const [x,y]=project(here.x,here.z)
   ctx.beginPath();ctx.arc(x,y,7,0,2*Math.PI);ctx.fillStyle='#4ba1ff';ctx.fill()
   ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()
   reserved.push([x-10,y-10,x+10,y+10])
  }
  labels=[]
  const small=width<580||height<480
  for(const a of visible()){
   const [x,y]=project(...a.anchor)
   if(x<0||y<0||x>width||y>height||scale>1.6)continue
   const big=hover===a||selected===a
   const name=a.name,scoreText=percent(score(a),a.n)
   ctx.font=(small?'600 11px':'600 12px')+' system-ui'
   const w=Math.ceil(ctx.measureText(name).width+ctx.measureText(scoreText).width+29)
   const h=small?23:27
   let box
   for(let j=0;j<126&&!box;j++){
    const f=9*Math.sqrt(j)*1.48,angle=j*2.4
    const u=clamp(x-w/2+Math.cos(angle)*f,5,width-w-5),v=clamp(y-h/2+Math.sin(angle)*f,6,height-h-7)
    if(reserved.every(([l,t,r,b])=>u>r+4||u+w<l-4||v>b+4||v+h<t-4))box=[u,v,u+w,v+h]
   }
   if(!box)continue
   const [u,v]=box
   reserved.push(box);labels.push({a,box})
   if(x<u||x>u+w||y<v||y>v+h){
    ctx.strokeStyle='#e4fff7ac';ctx.lineWidth=1
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u+w/2,v+h/2);ctx.stroke()
    ctx.beginPath();ctx.arc(x,y,2,0,2*Math.PI);ctx.fillStyle='#fff';ctx.fill()
   }
   ctx.fillStyle=big?'#b0f7e3':'#041a22ef'
   ctx.strokeStyle=big?'#fff':'#b5efde62';ctx.lineWidth=1
   ctx.beginPath();ctx.roundRect(u,v,w,h,6);ctx.fill();ctx.stroke()
   ctx.fillStyle=big?'#102a31':'#f3fbfa';ctx.textBaseline='middle';ctx.textAlign='left'
   ctx.fillText(name,u+9,v+h/2)
   ctx.textAlign='right';ctx.fillStyle=big?'#135247':'#94f4d7'
   ctx.fillText(scoreText,u+w-9,v+h/2)
  }
  const distance=[5,10,20,50,100,200,500,1000,2000].filter(m=>m*scale<99).at(-1)||5
  ctx.textAlign='left';ctx.fillStyle='#dbeeea';ctx.font='11px system-ui'
  ctx.fillRect(17,height-16,distance*scale,2)
  ctx.fillText(distance+' m',17,height-26)
 }
 function point(e){
  const r=canvas.getBoundingClientRect()
  return [e.clientX-r.left,e.clientY-r.top]
 }
 function pick(x,y){
  for(const {a,box:[l,t,r,b]} of labels)if(x>=l&&x<=r&&y>=t&&y<=b)return a
  const [u,v]=inverse(x,y)
  ctx.save();ctx.resetTransform()
  const hit=a=>ctx.isPointInPath(a.shape,u,v,'evenodd')
  const h=scale>.45&&borough.houses.find(h=>Math.abs(h.x-u)<60&&Math.abs(h.y-v)<60&&hit(h))
  const a=h||visible().find(hit)
  ctx.restore()
  return a
 }
 function inspect(x,y){
  const a=pick(x,y)
  if(!a)return clearHover()
  if(a!==hover){
   clearHover();hover=a
   const place=a.osm?(selected===borough?a.area.parent:a.area):a
   if(visible().includes(place))place.row.classList.add('hover')
   tip.textContent=a.osm?`${a.area.name} · ${a.osm}\n${status[a.level]}${a.queue?'\nBatch '+a.queue[0]+' · '+a.queue[2]+' for '+(a.queue[1]==='complete'?'completion':'review'):''}`:
    `${a.name} · ${percent(score(a),a.n)}\n${count(score(a))} / ${count(a.n)} buildings`
   tip.hidden=false;view.style.cursor='pointer';repaint()
  }
  tip.style.left=clamp(x+14,4,width-tip.offsetWidth-5)+'px'
  tip.style.top=(y+tip.offsetHeight+18>height?y-tip.offsetHeight-12:y+14)+'px'
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,cx,cy,moved:false}
  clearHover();view.style.cursor='grabbing'
 }
 canvas.onpointermove=e=>{
  if(!drag){inspect(...point(e));return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.moved ||= Math.hypot(dx,dy)>4
  if(drag.moved){cx=drag.cx-dx/scale;cy=drag.cy-dy/scale;repaint()}
 }
 canvas.onpointerup=e=>{
  if(!drag)return
  const click=!drag.moved
  drag=null;clearHover()
  if(!click)return
  const a=pick(...point(e))
  if(a?.osm&&selected===a.area)inspect(...point(e))
  else if(a)go(a.osm?(selected===borough?a.area.parent:a.area):a)
 }
 canvas.onpointerleave=clearHover
 canvas.onpointercancel=()=>{drag=null;clearHover()}
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-200,200)*.0025),...point(e))}
 for(const button of view.querySelectorAll('[data-zoom]'))button.onclick=()=>zoom(+button.dataset.zoom)
 view.querySelector('[data-fit]').onclick=fit
 const observer=new ResizeObserver(()=>{
  width=view.clientWidth;height=view.clientHeight
  const dpr=Math.min(2,devicePixelRatio||1)
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
  fit()
 })
 observer.observe(view)
 render()
 return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
}
