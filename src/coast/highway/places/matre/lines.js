// Silhouettes and sag estimated from the August 2026 E39 view. Tower
// centres from OpenStreetMap contributors, ways 432917399 and 546889131.
import {yardSpans} from './yard.js'

const steel=0xa7afae, edge=0xc3ccc8, shadow=0x747f80, aluminium=0x959b98
const sides=[-1,1]
const point=(f,x,y,z)=>[f.x+f.c*x+f.s*z,f.y+y,f.z-f.s*x+f.c*z]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)

function string(g,a,b){
 const close=g.near(180)
 g.rod(a,b,.067,0x535f5b,6)
 for(let i=1;i<=11;i++){
  const t=i/13
  close.rod(mix(a,b,t),mix(a,b,t+.036),.14,i%2?0x7b9992:0x689089,8)
 }
 g.rod(mix(a,b,.93),b,.104,edge)
}

// A shallow parabola measured below the chord, including the steep
// outgoing spans. Terminate the ceramic strings along the end tangents.
function span(g,a,b){
 const run=Math.hypot(b[0]-a[0],b[2]-a[2])
 const sag=run*Math.min(.052,.023+run*.000092)
 const n=Math.max(12,Math.ceil(run/6))
 function p(t){
  const v=mix(a,b,t)
  v[1]-=4*sag*t*(1-t)
  return v
 }
 const t=Math.min(.12,1.84/Math.hypot(run,b[1]-a[1]))
 let last=p(t)
 string(g,a,last)
 for(let k=1;k<=n;k++){
  const end=p(t+(1-2*t)*k/n)
  g.rod(last,end,.027,aluminium,5)
  last=end
 }
 string(g,b,last)
}

function mast(g,height,x,z,yaw,double,portalTop){
 const base=g.local(x,0,z,yaw)
 // Stepped footings on the inclined rock. Each leg meets its own sample.
 const rim=[[-1,-1],[1,-1],[1,1],[-1,1]]
 const foot=rim.map(([u,v])=>{
  const p=point(base,u*2,0,v*2)
  // The visible ridge over the tunnel is a second mesh above the road cut.
  return portalTop===undefined?height(p[0],p[2]):portalTop+.7*(p[2]-z)
 })
 const f=base.local(0,Math.max(...foot),0)
 const mid=f.near(420),close=f.near(180)
 const tiers=double?[[0,2],[3,1.66],[6,1.32],[9,1.01],[12,.75],[15,.58],[17,.58],
  [19,.57],[21,.56],[23,.55],[25,.54],[27,.36],[28.7,.09]]:
  [[0,2],[3,1.6],[6,1.23],[9,.94],[12,.75],[15,.56],[18,.49],[20,.46],[22,.3],[24,.09]]
 let prev
 for(const [y,r] of tiers){
  const row=rim.map(([u,v])=>[u*r,y,v*r])
  for(let i=0;i<4;i++){
   const j=(i+1)%4,p=row[i]
   if(!prev){
    const [a,,b]=p,h=foot[i]-f.y
    const depth=portalTop===undefined?1.25:4.2
    f.box(a,h+.705-depth/2,b,.91,depth,.91,0x888882)
    mid.box(a,h+.73,b,.56,.07,.56,shadow)
    f.rod([a,h+.7,b],[a,.74,b],.11,steel,4)
    p[1]=.74
   }else{
    f.rod(prev[i],p,.077,i%2?edge:steel,4)
    f.rod(prev[i],row[j],.044,steel,4)
    mid.rod(prev[j],p,.042,shadow,4)
   }
   if(y)f.rod(p,row[j],.047,edge,4)
   close.box(p[0],p[1],p[2],.18,.24,.18,steel)
  }
  prev=row
 }
 // Tapered truss arms. The middle pair extends past both adjacent pairs.
 function arm(len,y){
  const tip=[len,y,0]
  for(const dir of sides){
   const root=[0,y,.5*dir],top=[0,y+1.55,.5*dir]
   f.rod(root,tip,.065,edge,4)
   f.rod(top,tip,.063,steel,4)
   for(let i=0;i<5;i++){
    mid.rod(mix(root,tip,i/5),mix(top,tip,(i+.5)/5),.04,steel,4)
    mid.rod(mix(top,tip,(i+.5)/5),mix(root,tip,(i+1)/5),.04,shadow,4)
   }
  }
  f.box(len,y,0,.28,.19,.39,shadow)
  return point(f,...tip)
 }
 if(!double)return [arm(-5,20),point(f,0,24,0),arm(5,20)]
 return [arm(-4.25,25),arm(-5.65,21),arm(-4.25,17),
         arm(4.25,17),arm(5.65,21),arm(4.25,25)]
}

export function lines({g,height},frame,width,depth){
 const far=g.near(940),bays=yardSpans(width,depth)
 function run(starts,sites,double){
  let last=starts
  for(const [x,z,yaw,portalTop] of sites){
   const next=mast(far,height,x,z,yaw,double,portalTop)
   next.forEach((p,i)=>span(far,last[i],p))
   last=next
  }
 }
 run([...bays[4],...bays[5]].map(v=>point(frame,...v)),[
  [15704.6,-7142.2,.064,22.8]
 ],true)
 run(bays[9].map(([x,y])=>point(frame,x,y,2.5-depth/2)),[
  [15844.2,-7328.1,-.986],[16111.9,-7558.1,-.87]
 ],false)
}
