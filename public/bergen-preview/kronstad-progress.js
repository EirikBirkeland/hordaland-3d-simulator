import {bergenAsset} from './assets.js'

// Each mask belongs to one verified footprint. Apply only with its loaded packet.
export function bindKronstad(city,versions,sync){
  const ranges=new Map(), visible=new Map(), attrs={}
  for(const m of city.children){
    const key=m.userData.shellLayer
    if(!['walls','blind','roofs','shops'].includes(key))continue
    const a=m.geometry.attributes.position,lo=a.array.byteOffset/12
    ;(attrs[key]??=[]).push({a,lo,hi:lo+a.count})
  }
  function register(updates){
    for(const [key,entry] of Object.entries(updates)){
      if(key.startsWith('hskc'))ranges.set(key,entry[5]||{})
    }
  }
  register(versions)
  function show(key,on){
    const row=visible.get(key)
    if(!row||row.on===on)return
    const changed=new Set()
    for(const [a,offset,orig] of row.parts){
      if(on)a.array.fill(0,offset,offset+orig.length)
      else a.array.set(orig,offset)
      a.addUpdateRange?.(offset,orig.length);changed.add(a)
    }
    for(const a of changed)a.needsUpdate=true
    row.mesh.visible=on
    row.on=on
  }
  function install(key,mesh){
    let row=visible.get(key)
    if(row){row.mesh=mesh;mesh.visible=row.on;return}
    const parts=[]
    for(const [layer,runs] of Object.entries(ranges.get(key)||{})){
      for(const {a,lo,hi} of attrs[layer]||[]){
        for(let j=0;j<runs.length;j+=2){
          const from=Math.max(lo,runs[j]),to=Math.min(hi,runs[j]+runs[j+1])
          if(to<=from)continue
          const at=(from-lo)*3
          parts.push([a,at,a.array.slice(at,at+(to-from)*3)])
        }
      }
    }
    visible.set(key,{mesh,parts,on:false})
    show(key,true)
  }
  city.userData.kronstad={install,show,visible,add(updates){register(updates);sync(updates)}}
}
export function watchKronstad(city,camera){
 const api=city.userData.kronstad
 if(!api)return
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2'
 const spanner=new Path2D('M-2 8L-2 -2Q-7 -5 -3 -10L-2 -6L2 -6L3 -10Q7 -5 2 -2L2 8A2 2 0 0 1 -2 8Z')
 const p=camera.position.clone()
 let rows=[],ended=false,frameId
 function frame(t){
  if(ended||!city.parent)return
  const w=innerWidth,h=innerHeight,d=devicePixelRatio
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
  for(const [x,y,z] of rows){
   p.set(x,y+3,z).applyMatrix4(city.matrixWorld)
   if(p.distanceToSquared(camera.position)>560*560)continue
   p.project(camera)
   if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1)continue
   ctx.save();ctx.translate((1+p.x)*w/2,(1-p.y)*h/2)
   ctx.fillStyle='#10202af5';ctx.strokeStyle='#ffcf48';ctx.lineWidth=1.5
   ctx.beginPath();ctx.arc(0,0,13,0,2*Math.PI);ctx.fill();ctx.stroke()
   ctx.rotate(t*.003+x);ctx.fillStyle='#ffcf48';ctx.fill(spanner);ctx.restore()
  }
  frameId=requestAnimationFrame(frame)
 }
 let revision=0
 async function poll(){
  if(!city.parent){ended=true;canvas.remove();return}
  try{
   const feed=await (await bergenAsset('kronstad-progress.json',{cache:'no-store'})).json()
   rows=Date.now()-feed.time<16000?feed.active:[]
   if(feed.count!==revision){
     const live=await (await bergenAsset('bergen/live.json',{cache:'no-store'})).json()
     api.add(Object.fromEntries(Object.entries(live.harbourDetail).filter(([k])=>k.startsWith('hskc'))))
     revision=feed.count
   }
   ended=feed.finished
  }catch{rows=[]}
  if(ended||!rows.length){canvas.remove();cancelAnimationFrame(frameId)}
  else if(!canvas.isConnected){document.body.append(canvas);frameId=requestAnimationFrame(frame)}
  if(!ended)setTimeout(poll,1400)
 }
 poll()
}
