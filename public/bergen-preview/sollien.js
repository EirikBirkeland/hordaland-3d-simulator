import {bergenAsset} from './assets.js'
export function watch(city,camera){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2'
 document.body.append(canvas)
 const spanner=new Path2D('M-2 8L-2 -2Q-7 -5 -3 -10L-2 -6L2 -6L3 -10Q7 -5 2 -2L2 8A2 2 0 0 1 -2 8Z')
 const p=camera.position.clone(),rows=new Map(),ready=new Set()
 let ended=false
 async function poll(){
  if(ended)return
  try{
   const list=await (await bergenAsset('sollien.json',{cache:'no-store'})).json()
   const updates={}
   for(const [key,x,y,z,info,built] of list){
    if(info&&rows.get(key)?.rev!==info[0])updates[key]=info
    rows.set(key,{x,y,z,rev:info?.[0],built})
   }
   if(Object.keys(updates).length)city.userData.syncBergen(updates)
  }catch(e){console.warn(e)}
  if(!ended&&!globalThis.__pack)setTimeout(poll,650)
 }
 function frame(t){
  if(!city.parent){ended=true;canvas.remove();return}
  const w=innerWidth,h=innerHeight,d=devicePixelRatio
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
  for(const c of city.children)if(c.name.startsWith('Bergen hssollien')&&c.children.length)ready.add(c.name.slice(7))
  let active=0,installing=0
  for(const [key,r] of rows){
   if(ready.has(key))continue
   if(r.built)installing++;else active++
   p.set(r.x,r.y+3,r.z).applyMatrix4(city.matrixWorld).project(camera)
   if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1)continue
   ctx.save();ctx.translate((1+p.x)*w/2,(1-p.y)*h/2)
   ctx.scale(Math.min(1.16,w/1550),Math.min(1.16,w/1550))
   const ink=r.built?'#68edda':'#ffcf48'
   ctx.fillStyle='#10202af5';ctx.strokeStyle=ink;ctx.lineWidth=1.5
   ctx.beginPath();ctx.arc(0,0,12,0,2*Math.PI);ctx.fill();ctx.stroke()
   ctx.rotate(t*.003+r.x);ctx.fillStyle=ink;ctx.fill(spanner);ctx.restore()
  }
  ctx.font='600 14px system-ui';ctx.textAlign='center'
  ctx.fillStyle='#071923ef';ctx.beginPath();ctx.roundRect(w/2-212,85,424,36,13);ctx.fill()
  ctx.fillStyle='#ffcf48';ctx.fillText(active+' working',w/2-147,108)
  ctx.fillStyle='#68edda';ctx.fillText(installing+' installing',w/2-21,108)
  ctx.fillStyle='#fff';ctx.fillText(ready.size+' / 128 complete',w/2+126,108)
  if(ready.size===128){ended=true;setTimeout(()=>canvas.remove(),3200);return}
  requestAnimationFrame(frame)
 }
 poll();requestAnimationFrame(frame)
}
