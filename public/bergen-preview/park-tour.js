// Local Bergen metres, [eye X,Y,Z, target X,Y,Z]. One jump per stop.
// Only the park geometry switches between the two timed frames.
const views=Object.entries({"Silver birch": [-633, 3.6, 100, -638.59, 6.2, 95.25], "Copper beech": [-606.4, 3.8, 135, -600.92, 5.35, 130.73], "Lower garden": [-533, 105, 198, -628, 2, 105], "The east gate": [-602.65, 4.5, 207.9, -598.2, 3.09, 202.55], "Ironwork and timber": [-569, 3.6, 179, -575, 2.7, 186], "Swans at water level": [-612.2, 2.14, 155, -611.4, 1.15, 151.3], "The island crossing": [-630.2, 6.42, 147.3, -636.35, 2.48, 149], "The planted bank": [-674, 3.8, 115, -670, 2.0, 124.5], "The bronze fountain": [-606, 4.65, 78, -612.9, 4.4, 72.88], "Fountain terrace": [-628, 23.8, 57, -612.9, 3.35, 72.88], "Sculpture pool": [-733, 28.8, -141, -734.95, 27.96, -146.03], "Kollektiv pavilion": [-765.8, 30.8, -216, -757.4, 31.1, -224.45], "Pavilion caf\u00e9": [-747, 32.15, -227, -755, 31.55, -232.5], "Upper pond": [-790, 29.2, -294.6, -792.4, 27.65, -301.4], "The upper garden": [-706, 129, -191, -779, 29, -251], "Morgend\u00e6mring": [-652.5, 4.75, 66, -657.56, 4.55, 61.43], "Flagghaugen": [-819, 23, -175, -815.76, 23.78, -179.14], "Rope towers": [-817.92, 31.2, -190.52, -820.95, 32, -198.53], "Nygaardsgutten": [-767, 32.1, -217, -772.22, 32.25, -220.96], "Mallards": [-620, 2.05, 139, -617.8, 1, 136.38]})
export function startTour({scene,camera,jump,available,height,invalidate}) {
 const park=scene.getObjectByName('Bergen · geometry experiment')
 if(!park?.userData.parkCompare)throw Error('The Nygårdsparken comparison is unavailable')
 const panel=document.createElement('section')
 panel.id='park-tour'
 panel.setAttribute('aria-label','Nygårdsparken comparison')
 panel.innerHTML=`<style>
 #park-tour{position:fixed;top:max(76px,11.8%);left:50%;transform:translateX(-50%);z-index:5;
 display:flex;align-items:center;justify-content:center;gap:6px;max-width:96%;flex-wrap:wrap;
 color:#f0f8f4;background:#081f25eb;border:1px solid #a0d7c959;
 border-radius:14px;padding:7px 10px;box-shadow:0 4px 20px #02171640;
 font:500 14px/1.15 system-ui,sans-serif;font-variant-numeric:tabular-nums}
 #park-tour label{display:grid;gap:2px;padding:2px 6px}
 #park-tour small{font-size:10px;text-transform:uppercase;letter-spacing:.14em;color:#a5cbc6}
 #park-tour select{background:#081f25;color:#f4f7f3;border:none;font-weight:600;width:210px}
 #park-tour button{height:33px;min-width:31px;border-radius:8px;background:#ffffff0d;padding:0 9px}
 #park-tour button:hover{background:#ffffff25}
 #park-tour button[aria-pressed=true]{background:#a3f3d9;color:#0b312b}
 #park-tour button:first-of-type[aria-pressed=true]{background:#ffe2ad;color:#392b1f}
 #park-tour button:disabled{cursor:default;opacity:.35}
 #park-tour [data-play]{min-width:76px}
 #park-tour i{position:absolute;bottom:0;left:12px;width:calc(100% - 24px);height:2px;background:#9df5d9;transform-origin:left}
 @media(max-width:840px){#park-tour{width:max-content;font-size:12px}#park-tour label{width:100%;text-align:center;justify-items:center}}
 </style>
 <label><small>Nygårdsparken</small><select aria-label="Viewpoint"></select></label>
 <button>Before</button><button>After</button>
 <button title="Previous viewpoint" aria-label="Previous viewpoint">←</button>
 <button data-play>Pause</button>
 <button title="Next viewpoint" aria-label="Next viewpoint">→</button>
 <button title="Leave tour" aria-label="Leave tour">×</button><i></i>`
 const list=panel.querySelector('select'),meter=panel.querySelector('i')
 const [before,after,prev,play,next,exit]=panel.querySelectorAll('button')
 views.forEach(([name],i)=>list.add(new Option((i+1)+' / '+views.length+' · '+name,String(i))))
 document.body.append(panel)
 let index=-1,updated=true,active=true,complete=false,elapsed=0,last=0,frame
 const controls=new AbortController()
 document.addEventListener('visibilitychange',()=>{last=0},{signal:controls.signal})
 function draw(){
  list.selectedIndex=index
  before.setAttribute('aria-pressed',String(!updated))
  after.setAttribute('aria-pressed',String(updated))
  play.textContent=complete?'Replay':active?'Pause':'Resume'
  prev.disabled=index<=0
  next.disabled=index===views.length-1
 }
 function compare(value){
  updated=value
  park.userData.parkCompare(value)
  invalidate()
  complete=false
  elapsed=last=0
  meter.style.background=value?'#9df5d9':'#ffe2ad'
  meter.style.transform='scaleX(0)'
  draw()
 }
 function visit(i){
  if(!views[i]||!available()){draw();return}
  const [x,y,z,tx,ty,tz]=views[i][1]
  const eye=camera.position.clone().set(x,y,z).applyMatrix4(park.matrix)
  // Use the same ground lookup as Observer, including the local chart transform.
  eye.y=Math.max(eye.y,height(eye.x,eye.z)+1.85)
  const dir=eye.clone().set(tx,ty,tz).applyMatrix4(park.matrix).sub(eye).normalize()
  jump({x:eye.x,y:eye.y,z:eye.z,heading:Math.atan2(dir.x,-dir.z)*180/Math.PI,tilt:Math.asin(dir.y)*180/Math.PI})
  index=i
  compare(false)
 }
 function pause(){active=false;last=0;draw()}
 before.onclick=()=>{pause();compare(false)}
 after.onclick=()=>{pause();compare(true)}
 list.onchange=()=>{visit(list.selectedIndex);list.blur()}
 prev.onclick=()=>visit(index-1)
 next.onclick=()=>visit(index+1)
 play.onclick=()=>{
  if(active)return pause()
  if(!available())return
  active=true
  if(complete)visit(0)
  draw()
 }
 exit.onclick=()=>{
  cancelAnimationFrame(frame)
  controls.abort()
  park.userData.parkCompare(true)
  invalidate()
  panel.remove()
 }
 panel.addEventListener('click',e=>{if(e.detail&&e.target.matches('button'))e.target.blur()})
 panel.addEventListener('keydown',e=>e.stopPropagation())
 for(const type of ['pointerdown','keydown','wheel'])window.addEventListener(type,e=>{
  if(active&&!panel.contains(e.target))pause()
 },{capture:true,signal:controls.signal})
 function tick(now){
  if(!park.parent||!park.parent.parent)return exit.onclick()
  frame=requestAnimationFrame(tick)
  if(!active||document.hidden||!available()){last=0;return}
  if(index<0)return visit(0)
  const duration=updated?4500:3000
  if(last)elapsed+=now-last
  last=now
  meter.style.transform='scaleX('+Math.min(1,elapsed/duration)+')'
  if(elapsed<duration)return
  if(!updated)compare(true)
  else if(index+1<views.length)visit(index+1)
  else{complete=true;pause()}
 }
 draw()
 frame=requestAnimationFrame(tick)
}
