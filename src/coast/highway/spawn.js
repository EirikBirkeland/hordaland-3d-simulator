// Each open chart gets an independent view. Keep the location under
// the cursor fixed while zooming, even well away from the chart centre.
export function panChart(canvas,view,bounds,repaint,onPick){
 let drag,frame,moved=false
 canvas.style.touchAction='none'
 const cursor=onPick?'crosshair':'grab'
 canvas.style.cursor=cursor
 function redraw(){
  const margin=(bounds[2]-view[2])/2
  for(let i=0;i<2;i++){
   const center=bounds[i]
   view[i]=Math.max(center-margin,Math.min(center+margin,view[i]))
  }
  if(!frame)frame=requestAnimationFrame(()=>{frame=null;repaint()})
 }
 function point(e){
  const r=canvas.getBoundingClientRect()
  return [(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5]
 }
 function zoom(factor,[x,z]=[0,0]){
  const span=Math.max(480,Math.min(bounds[2],view[2]*factor))
  view[0]+=x*(view[2]-span)
  view[1]+=z*(view[2]-span)
  view[2]=span
  redraw()
 }
 canvas.onwheel=e=>{
  e.preventDefault()
  zoom(Math.exp(Math.max(-.6,Math.min(.6,e.deltaY*(e.deltaMode ? .08 : .004)))),point(e))
 }
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  moved=false
  canvas.style.cursor='grabbing'
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:view[0],cz:view[1]}
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  if(!moved&&Math.hypot(x,y)<5)return
  moved=true
  const scale=view[2]/canvas.getBoundingClientRect().width
  view[0]=drag.cx-x*scale
  view[1]=drag.cz-y*scale
  redraw()
 }
 canvas.onlostpointercapture=()=>{drag=null;canvas.style.cursor=cursor}
 canvas.onpointerup=e=>{
  if(!onPick||drag?.id!==e.pointerId||moved)return
  const [x,z]=point(e)
  if(Math.abs(x)>.5||z<-.5||z>.5-38/720)return
  onPick(e,view[0]+x*view[2],view[1]+z*view[2])
 }
 return {zoom,dragged:()=>moved,close(){
  cancelAnimationFrame(frame)
  canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=canvas.onpointerup=canvas.onwheel=null
 }}
}

export function spawnChart(map,canvas,position,choose){
 const view=map.overview.slice()
 const close=map.expand(canvas,{x:position.x,z:position.z,heading:position.heading},view)
 const controls=document.getElementById('spawnZoom')
 const snap=document.getElementById('spawnSnap')
 const hint=document.getElementById('spawnHint')
 function instructions(){
  hint.textContent=snap.checked?'Pick a pin or road. Drag to pan.':'Pick a spot on dry land. Drag to pan.'
 }
 snap.onchange=instructions
 instructions()
 const pan=panChart(canvas,view,map.overview,map.repaint,(e,x,z)=>{
  const spot={x,z,exact:!snap.checked}
  if(spot.exact&&map.onLake(canvas,spot.x,spot.z)){
   hint.textContent='That’s a lake. Pick dry land or turn on road snapping.'
   return
  }
  choose(spot.exact?spot:map.pick(canvas,e,11)??spot)
 })
 controls.onclick=e=>{
  const factor=e.target.dataset.zoom
  if(factor)pan.zoom(Number(factor))
 }
 return ()=>{pan.close();close()}
}
