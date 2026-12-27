// North is -Z in the dive. A square map preserves both bearing and distance.
// Rasterise the bathymetry once per site. Moving only repaints the pointer.
const {min,max,hypot,PI}=Math
const pad=27,span=346,scale=span/100
const coord=x=>pad+(50+x)*scale
const clamp=(x,a,b)=>max(a,min(b,x))
function dot(c,x,y,r,fill,line,width){
 c.beginPath();c.arc(x,y,r,0,2*PI)
 c.fillStyle=fill;c.fill()
 if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}
}

export function bathymetry(site,basin){
 const n=400,canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 const c=canvas.getContext('2d'),pixels=c.createImageData(n,n)
 const {k,cx,cz,project}=chartProjection(basin?.bounds??[-50,-50,50,50])
 const floor=basin?.height??site.floor
 let lo=Infinity,hi=-Infinity
 if(!basin)for(const depth of site.data.depths){lo=min(lo,depth);hi=max(hi,depth)}
 const height=new Float32Array(n*n)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const d=-floor(cx+(x-200)/k,cz+(y-200)/k)
  if(basin&&x>=pad&&x<=n-pad&&y>=pad&&y<=n-pad){lo=min(lo,d);hi=max(hi,d)}
  height[y*n+x]=d
 }
 for(let i=0;i<height.length;i++)height[i]=(hi-height[i])/max(.01,hi-lo)
 for(let i=0;i<height.length;i++){
  const h=height[i],dx=(height[i+1]??h)-h,dy=(height[i+n]??h)-h
  const relief=clamp((dx+dy)*22,-.14,.13)
  const interval=basin?(hi-lo)/10:12
  const t=basin?hi/10-h*interval:h*interval
  const edge=clamp(1-Math.abs(t-Math.round(t))/max(.003,1.5*interval*hypot(dx,dy)),0,1)
  const light=relief+edge*.25,frame=i%n<pad||i%n>=n-pad||i<n*pad||i>=n*(n-pad)
  const k=frame?.44:1
  pixels.data.set([k*(5+33*h*h+129*light),k*(39+90*h+153*light),k*(55+70*h+127*light),250],4*i)
 }
 c.putImageData(pixels,0,0)
 c.strokeStyle='#ccffee72';c.lineWidth=2;c.strokeRect(pad,pad,span,span)
 c.strokeStyle='#ccffee31';c.lineWidth=1.35;c.beginPath()
 for(let i=1;i<=4;i++){
  const p=pad+span*i/5
  c.moveTo(p,pad);c.lineTo(p,n-pad);c.moveTo(pad,p);c.lineTo(n-pad,p)
 }
 c.stroke()
 c.fillStyle='#dffff4';c.font='bold 26px system-ui';c.textAlign='center'
 c.fillText('N',n/2,22)
 const metres=basin?50:20
 c.fillStyle='#c3f3e8';c.fillRect(27,384,metres*k,4)
 c.font='bold 24px system-ui';c.fillText(metres+' m',141,395)
 if(basin){
  c.textAlign='right';c.font='bold 18px system-ui'
  c.fillText('10 m contours',373,394)
 }
 return {canvas,lo,hi,project}
}

// Some entries have nearly the same X/Z but are hundreds of metres apart
// vertically. Offset their labels and leave room for the position arrow.
export function chartLabels(pins,playerX,playerZ){
 const placed=[]
 return pins.map(([x,z],index)=>{
  let px=x,py=z
  for(let i=0;i<1000;i++){
   const r=7*Math.sqrt(i)
   px=clamp(x+Math.cos(i*2.4)*r,45,355)
   py=clamp(z+Math.sin(i*2.4)*r,45,355)
   if(hypot(px-playerX,py-playerZ)<36)continue
   if(pins.some(([u,v],k)=>k!==index&&hypot(u-px,v-py)<23))continue
   if(!placed.some(([u,v])=>hypot(u-px,v-py)<42))break
  }
  placed.push([px,py])
  return [px,py]
 })
}

export function chartProjection([west,north,east,south]){
 const k=span/max(east-west,south-north)
 const cx=(east+west)/2,cz=(north+south)/2
 return {k,cx,cz,project:(x,z)=>[200+(x-cx)*k,200+(z-cz)*k]}
}

// The coastline, roads and houses are drawn from the same data used in 3D.
function coastChart({chart:{height,bounds,roads,buildings},spots}){
 const {k,cx,cz,project}=chartProjection(bounds)
 const [west,north,east,south]=bounds
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=400
 const c=canvas.getContext('2d'),pixels=c.createImageData(400,400)
 const grid=new Float32Array(400*400)
 for(let j=0;j<400;j++)for(let i=0;i<400;i++)
  grid[j*400+i]=height(cx+(i-200)/k,cz+(j-200)/k)
 for(let i=0;i<grid.length;i++){
  const h=grid[i],delta=(grid[i+1]??h)+(grid[i+400]??h)-2*h
  const shade=clamp(delta*10,-30,38)
  const v=Math.exp(min(h,0)/42),u=min(1,h/75)
  pixels.data.set(h>0?[89+48*u+shade,124+31*u+shade,89+25*u+shade,255]:
   [5+25*v+shade,38+93*v+shade,55+83*v+shade,255],i*4)
 }
 c.putImageData(pixels,0,0)
 c.save()
 c.translate(200-cx*k,200-cz*k)
 c.scale(k,k)
 c.strokeStyle='#ddfff421';c.lineWidth=3;c.beginPath()
 for(let x=west;x<east;x+=100){c.moveTo(x,north);c.lineTo(x,south)}
 for(let z=north;z<south;z+=100){c.moveTo(west,z);c.lineTo(east,z)}
 c.stroke()
 for(const road of roads){
  c.beginPath()
  for(const [x,z] of road.points)c.lineTo(x,z)
  c.strokeStyle=road.kind==='primary'?'#f3e9c6':'#dacdac'
  c.lineWidth=max(3,road.w||0);c.stroke()
 }
 for(const {x,z,yaw,w,d} of buildings){
  c.save();c.translate(x,z);c.rotate(-yaw)
  c.fillStyle='#643f2c';c.fillRect(-w/2,-d/2,w,d);c.restore()
 }
 c.strokeStyle='#a5ffdf';c.lineWidth=4;c.strokeRect(-50,-50,100,100)
 c.beginPath();c.rect(west,north,east-west,south-north)
 c.strokeStyle='#ccffee72';c.stroke()
 c.rect(cx-205/k,cz-205/k,410/k,410/k)
 c.fillStyle='#001b2ca6';c.fill('evenodd')
 c.restore()
 c.textAlign='center';c.fillStyle='#dffff4';c.font='bold 25px system-ui'
 c.fillText('N',200,22)
 c.fillRect(27,384,200*k,4)
 c.font='bold 23px system-ui';c.fillText('200 m',27+200*k+49,395)
 return {canvas,project,spots,pins:spots.map(s=>project(s.x,s.z))}
}

export function minimap(site,button,camera,coast){
 const {canvas:background,lo,hi}=bathymetry(site)
 const ctx=button.querySelector('canvas').getContext('2d')
 button.title=site.title+' · Open dive map (M)'
 const pins=site.spots.map(([,x,z])=>[coord(x),coord(z)])
 const reef={canvas:background,pins,project:(x,z)=>[coord(x),coord(z)]}
 const wide=coast?coastChart({chart:coast.chart,spots:coast.coastSpots??coast.spots}):null
 // Build the separate survey on demand. The two charts share coordinates
 // but there is no playable terrain between them.
 let basin
 function outer(){
  if(!basin){
   basin=bathymetry(site,coast.deep)
   basin.pins=coast.deepSpots.map(s=>basin.project(s.x,s.z))
  }
  return basin
 }
 let chart,numbered,layer
 function paint(c,x,z,radians,expanded,{canvas:background,pins}){
  const inside=x>=pad&&z>=pad&&x<=400-pad&&z<=400-pad
  c.save()
  c.scale(c.canvas.width/400,c.canvas.height/400)
  c.drawImage(background,0,0)
  // Pale wedge shows where the camera is looking, including in follow mode.
  c.save();if(!inside)c.globalAlpha=0;c.translate(x,z);c.rotate(radians)
  const cone=c.createRadialGradient(0,0,8,0,0,110)
  cone.addColorStop(0,'#afffe878');cone.addColorStop(1,'#afffe800')
  const half=Math.atan(camera.aspect*Math.tan(camera.fov*PI/360))
  c.beginPath();c.moveTo(0,0);c.arc(0,0,110,-PI/2-half,-PI/2+half)
  c.fillStyle=cone;c.fill();c.restore()
  if(expanded)numbered=chartLabels(pins,x,z)
  pins.forEach(([u,v],i)=>{
   dot(c,u,v,expanded?5:8,'#f4cf83','#0b2d38',3)
   if(!expanded)return
   const [a,b]=numbered[i]
   c.strokeStyle='#f8dfad';c.lineWidth=1.6;c.beginPath();c.moveTo(u,v);c.lineTo(a,b);c.stroke()
  })
  if(expanded)numbered.forEach(([a,b],i)=>{
   dot(c,a,b,16,'#0b2d38','#f6d799',2)
   c.textAlign='center';c.font='bold 19px system-ui';c.fillStyle='#ffe2aa'
   c.fillText(String(i+1),a,b+7)
  })
  if(!inside){c.restore();return}
  c.translate(x,z);c.rotate(radians)
  if(expanded)c.scale(.63,.63)
  c.lineJoin='round';c.lineWidth=5;c.strokeStyle='#00282f';c.fillStyle='#c4ffea'
  c.beginPath();c.moveTo(0,-22);c.lineTo(-15,15);c.lineTo(0,9);c.lineTo(15,15);c.closePath()
  c.stroke();c.fill();c.restore()
 }
 let last=''
 function update(p,yaw){
  const map=coast?.deep?.contains(p.x,p.z)?outer():wide&&(p.y>=0||Math.abs(p.x)>50||Math.abs(p.z)>50)?wide:reef
  const [x,z]=map.project(p.x,p.z)
  if(!chart&&button.hidden)return
  // The ferry, seal and herring destinations travel while the camera rests.
  let moved=false
  if(wide&&(map===wide||chart&&layer===wide)){
   for(let i=0;i<wide.spots.length;i++){
    const spot=wide.spots[i],[u,v]=wide.project(spot.x,spot.z)
    if(hypot(u-wide.pins[i][0],v-wide.pins[i][1])>=1){
     wide.pins[i]=[u,v]
     moved=true
    }
   }
  }
  const state=[map===wide,map===basin,Math.round(x*2),Math.round(z*2),Math.round(yaw*130),camera.aspect,camera.fov].join(',')
  if(!moved&&state===last)return
  if(!button.hidden)paint(ctx,x,z,yaw,false,map)
  if(chart)paint(chart,...layer.project(p.x,p.z),yaw,true,layer)
  last=state
 }
 function expand(canvas,p,yaw,visit,overview=false){
  layer=overview==='deep'?outer():overview&&wide?wide:reef
  chart=canvas.getContext('2d')
  paint(chart,...layer.project(p.x,p.z),yaw,true,layer)
  canvas.onclick=e=>{
   const box=canvas.getBoundingClientRect()
   const x=(e.clientX-box.left)*400/box.width,z=(e.clientY-box.top)*400/box.height
   const i=numbered.findIndex(([a,b])=>hypot(x-a,z-b)<21)
   if(i>=0)visit(i)
  }
  return ()=>{chart=null;last=''}
 }
 return {lo,hi,update,expand}
}
