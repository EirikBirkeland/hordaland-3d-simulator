import {bergenAsset} from './assets.js'
// A separate observer tab. Show new buildings in manifest order, including
// existing releases on a fresh visit. Camera input always suspends the tour.
export async function startTour({scene,camera,jump,available}) {
 const city=scene.getObjectByName('Bergen · geometry experiment')
 if(city&&new URLSearchParams(location.search).get('batch')==='marmalade')
  return (await import('./marmalade-tour.js')).follow(city,jump,available,scene,camera)
 if(!city?.userData.syncBergen) return
 if(new URLSearchParams(location.search).get('batch')==='sollien')return (await import('./sollien.js')).watch(city,camera)
 if(new URLSearchParams(location.search).get('batch')==='fill')return (await import('./fill.js')).construction(city,camera)
 if(new URLSearchParams(location.search).get('batch')==='finn')return (await import('./finn.js')).construction(city,camera)
 const buildings=await bergenAsset('vnext.json').then(r=>r.json())
 const panel=document.createElement('section')
 panel.style.cssText='position:fixed;z-index:12;top:12vh;left:50%;transform:translateX(-50%);display:flex;gap:12px;align-items:center;background:#071f2be6;border:1px solid #94ddd854;border-radius:14px;padding:8px 12px;color:#efffff;font:14px system-ui;max-width:95vw'
 const label=document.createElement('span')
 panel.append(label)
 document.body.append(panel)
 function button(text,fn){
  const b=document.createElement('button')
  b.textContent=text
  b.onclick=fn
  b.style.cssText='background:#204550;color:#caffef;padding:6px 10px;border-radius:8px;font:inherit;cursor:pointer'
  panel.append(b)
  return b
 }
 let active=true,index=-1,next=0,closed=false,retry=false
 const entries=[],seen=new Map()
 // Keep the streamer in charge of mesh culling. A separate parent controls comparison.
 const additions=new city.constructor()
 additions.name='Bergen comparison'
 city.add(additions)
 function collect(root){
  if(!closed && root.parent===city && /^Bergen hsvnext[0-9]{3}$/.test(root.name)) additions.add(root)
 }
 city.children.slice().forEach(collect)
 const added=({child})=>queueMicrotask(()=>collect(child))
 city.addEventListener('childadded',added)
 let phase='Loading',remaining=0,last=performance.now()
 function show(value){
  phase=value
  additions.visible=value==='After'
  remaining=value==='Before'?3000:4500
  draw()
 }
 function loaded(){
  const b=entries[index]
  return b && additions.getObjectByName('Bergen '+b.key)?.children.length>0
 }
 function draw(){
  const b=entries[index]
  flip.disabled=!b||phase==='Loading'
  flip.textContent=phase==='After'?'Show before':'Show after'
  label.style.color=phase==='After'?'#80ffb4':'#ffe197'
  label.textContent='Bergen II · '+phase+' · '+(b?b.name+' · '+(index+1)+' / '+entries.length:'Bergen · Waiting for the first building')+
   (retry?' · Reconnecting':active&&phase==="After"&&b&&index+1===entries.length?(entries.length>=buildings.length?' · Complete':' · Live'):'')
  play.textContent=phase==='After'&&!active&&index===buildings.length-1?'Replay':active?'Pause':'Resume'
  back.disabled=index<=0
  forward.disabled=index+1>=entries.length
 }
 function pause(){active=false;draw()}
 function visit(i){
  if(!entries[i]||!available())return
  index=i
  show("Loading")
  const {box,base,top}=entries[i], [l,t,r,b]=box
  const x=(l+r)/2,z=(t+b)/2,y=top-Math.min(4,(top-base)*.16)
  const angle=(i%2?-.32:.27)+(r-l<b-t?Math.PI/2:0)
  const h=Math.max(32,Math.max(r-l,b-t)/Math.max(1,camera.aspect)*.63+Math.min(r-l,b-t)*.60+(top-base)*.38)
  const pos=camera.position.clone().set(x+h*.89*Math.sin(angle),y+h,z+h*.89*Math.cos(angle)).applyMatrix4(city.matrix)
  const dir=pos.clone().set(x,y,z).applyMatrix4(city.matrix).sub(pos).normalize()
  jump({x:pos.x,y:pos.y,z:pos.z,heading:Math.atan2(dir.x,-dir.z)*180/Math.PI,tilt:Math.asin(dir.y)*180/Math.PI})
  next=performance.now()+700
  draw()
 }
 const back=button('←',()=>{pause();visit(index-1)})
 const flip=button('Show after',()=>{pause();show(phase==='After'?'Before':'After')})
 const play=button('Pause',()=>{
  active=!active
  if(active&&phase==='After'&&index===buildings.length-1)visit(0)
  draw()
 })
 const forward=button('→',()=>{pause();visit(index+1)})
 const controls=new AbortController()
 const close=()=>{closed=true;additions.visible=true;city.removeEventListener('childadded',added);clearInterval(tick);controls.abort();panel.remove()}
 button('×',close)
 for(const type of ['pointerdown','keydown','wheel'])window.addEventListener(type,e=>{
  if(!panel.contains(e.target)&&active)pause()
 },{capture:true,signal:controls.signal})
 const tick=setInterval(()=>{
  if(!city.parent||!scene.getObjectById(city.id))return close()
  const now=performance.now(),dt=Math.min(200,now-last)
  last=now
  if(document.hidden||!available())return
  if(index<0){if(active&&entries.length)visit(0);return}
  if(phase==='Loading'){
   if(now>=next&&loaded())show('Before')
   return
  }
  if(!active)return
  remaining-=dt
  if(remaining>0)return
  if(phase==='Before'){if(loaded())show('After');return}
  if(index+1<entries.length)visit(index+1)
  else if(entries.length===buildings.length)pause()
 },100)
 async function refresh(){
  if(closed)return
  try{
   const r=await bergenAsset('bergen/live.json',{cache:'no-store'})
   if(!r.ok)throw Error('Manifest unavailable')
   const {harbourDetail}=await r.json()
   if(closed)return
   const updates={}
   for(const [key,info] of Object.entries(harbourDetail)){
    if(!/^hsvnext\d{3}$/.test(key)||seen.get(key)===info[0])continue
    const building=buildings[Number(key.slice(-3))-1]
    if(!building)continue
    updates[key]=info
    if(!seen.has(key))entries.push({...building,key})
    seen.set(key,info[0])
   }
   if(Object.keys(updates).length)city.userData.syncBergen(updates)
   retry=false
  }catch{retry=true}
  draw()
  if(!closed&&!globalThis.__pack)setTimeout(refresh,3000)
 }

 draw()
 refresh()
}
