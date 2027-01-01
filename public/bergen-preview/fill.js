import {bergenAsset} from './assets.js'
export function construction(city,camera){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2'
 document.body.append(canvas)
 const spanner=new Path2D('M-2 8L-2 -2Q-7 -5 -3 -10L-2 -6L2 -6L3 -10Q7 -5 2 -2L2 8A2 2 0 0 1 -2 8Z')
 let rows=[],released=new Set(),queue=[],next=0
 async function poll(){
  try{
   const response=await bergenAsset('fill.json',{cache:'no-store'})
   const data=await response.json()
   rows=data.map(([key,x,y,z,info])=>({key,pos:camera.position.clone().set(x,y+3,z),info}))
   for(const row of rows)if(row.info&&!released.has(row.key)){released.add(row.key);if(!city.children.some(c=>c.name==='Bergen '+row.key&&c.children.length))queue.push(row)}
  }catch(e){console.warn(e)}
  if(!globalThis.__pack)setTimeout(poll,1600)
 }
 poll()
 const p=camera.position.clone()
 function frame(t){
  if(!city.parent){canvas.remove();return}
  if(!rows.length){requestAnimationFrame(frame);return}
  if(queue.length&&t>=next){const r=queue.shift();city.userData.syncBergen({[r.key]:r.info});next=t+200}
  const w=innerWidth,h=innerHeight,d=devicePixelRatio
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
  const ready=new Set(city.children.filter(c=>c.name.startsWith('Bergen hsfill')&&c.children.length).map(c=>c.name.slice(7)))
  let left=0
  ctx.fillStyle="#102630e6";ctx.fillRect(w/2-185,h-94,370,34);ctx.fillStyle="#ffdc80";ctx.font="bold 14px system-ui";ctx.textAlign="center";ctx.fillText(Math.max(0,rows.length-queue.length-ready.size)+" installing    ·    "+(queue.length)+" waiting    ·    "+ready.size+" installed",w/2,h-72)
  for(const r of rows){
   if(r.info&&ready.has(r.key))continue
   left++
   if(r.info&&queue.includes(r))continue
   p.copy(r.pos).applyMatrix4(city.matrixWorld).project(camera)
   if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1)continue
   ctx.save();ctx.translate((1+p.x)*w/2,(1-p.y)*h/2)
   ctx.fillStyle='#15222eee';ctx.strokeStyle='#ffd35b';ctx.lineWidth=1.5
   ctx.beginPath();ctx.arc(0,0,13,0,2*Math.PI);ctx.fill();ctx.stroke()
   ctx.rotate(t*.0027+r.pos.x);ctx.fillStyle='#ffcf48';ctx.fill(spanner);ctx.restore()
  }
  canvas.hidden=!left
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
