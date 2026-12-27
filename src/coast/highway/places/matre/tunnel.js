import {concrete} from '../../../village/finishes.js'

// North mouth of Lille Matretunnelen, OSM 368033870. The short bore,
// lighting, clearance, concrete arch and hazard panels are in tunnels.js.
// Local relief, the colour of the stone and metal fittings are estimates.
export function build({g,height,network}){
 const road=network.find(r=>r.id===660)
 const i=road?.flags?.indexOf(1)??-1
 if(i<1)return
 const {points,ys,halfWidths,w}=road
 const [x,z]=points[i],half=halfWidths?.[i]??w*.5
 // Match the two chord normals used for the road and arch. +Z goes into
 // the tunnel, +X east, toward the separate Matre Haugsdal entrance.
 const bearing=k=>Math.atan2(points[k+1][0]-points[k][0],points[k+1][1]-points[k][1])
 const a=bearing(i-1),b=bearing(i)
 const p=g.local(x,ys[i],z,Math.atan2(Math.sin(a)+Math.sin(b),Math.cos(a)+Math.cos(b)))
 const rock=p.finish(concrete,[2.2,.6,.34],[-.38,1.8,.5])
 const close=p.near(95),medium=p.near(270)
 let seed=368033870
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const colors=[0x696960,0x7c7970,0x686963,0x828277,0x595f59,0x747568,0x66655e]
 const shade=rock(0x42443f)
 const ground=(u,v)=>{
  const f=p.local(u,0,v)
  return height(f.x,f.z)-f.y
 }
 const mix=(a,b,t)=>a+(b-a)*t
 const edge=half+1.22
 // Flank the arch with battered rock and carry the brow over the
 // exposed edge of the cut. Seal every join beneath the projecting slabs.
 function slab(A,B,C,D){
  const rim=[A,B,C,D],tone=rock(colors[Math.floor(rand()*colors.length)])
  const depth=.09+.27*rand()
  const face=rim.map(([u,y,v],k)=>{
   const d=.015+.095*rand(),t=rim[(k+2)%4]
   return [mix(u,t[0],d),mix(y,t[1],d),v-depth-.17*rand()]
  })
  p.quad(A,B,C,D,shade)
  const [h,j,k,l]=face
  p.tri(h,j,k,tone,[.58,.85,1.12])
  p.tri(k,l,h,tone,[1.04,.91,.57])
  for(let n=0;n<4;n++){
   const m=(n+1)%4
   p.quad(face[n],face[m],rim[m],rim[n],n===2&&rand()<.6?rock(0x646a3c):shade)
  }
  if(rand()<.36){
   const at=(s,t)=>h.map((v,d)=>v+s*(j[d]-v)+t*(k[d]-v)-(d===2?.013:0))
   close.tri(at(.14,.035),at(.18,.035),at(.36,.54),rock(0xa4a394))
  }
 }
 // Keep the bottom of the brow above the concrete drip mould.
 const crown=u=>9.5+.78*Math.sin(.63*u)+.42*Math.sin(1.21*u)
 let prev
 for(let n=0;n<=22;n++){
  const u=-edge-3.4+(edge*2+6.8)*n/22
  const base=6.04+.07*Math.sin(2.2*u)
  const top=crown(u)+.7*rand()
  const row=[]
  for(let j=0;j<=5;j++){
   const t=j/5
   row.push([u+.46*Math.sin(t*2+n*.13),mix(base,top,t)+.15*rand(),-.23+.6*t*t+.16*rand()])
  }
  for(const d of [1.8,3.7,6.6,9.7,13]){
   const y=ground(u,d)
   const taper=Math.min(1,Math.max(0,(Math.abs(u)-edge-.25)/3.15))
   // Remain above the lining, then tuck the sides into the terrain.
   const rockTop=mix(top,5.83,d/13)
   row.push([u,mix(Math.max(y-.6,rockTop),y-.48,taper),d])
  }
  if(prev)for(let j=1;j<row.length;j++){
   if(j<=5)slab(prev[j-1],row[j-1],row[j],prev[j])
   else p.quad(prev[j-1],row[j-1],row[j],prev[j],rock(j===6?0x6c713f:0x62673c))
   if(j===1){
    const ledge=q=>[q[0],q[1]+.11,.44]
    p.quad(prev[0],row[0],ledge(row[0]),ledge(prev[0]),shade)
   }
  }
  prev=row
 }
 for(const s of [-1,1]){
  let previous
  for(let n=0;n<=9;n++){
   const t=n/9,u=s*(edge+4.6*t)
   const row=[]
   for(let j=0;j<=10;j++){
    const y=-1+(crown(u)+1.4)*j/10
    const v=-.14-t*(s===1?2.2:4.3)+.22*rand()
    row.push([u+s*t*.36*Math.sin(j+n),y+.22*rand(),v])
   }
   if(previous)for(let j=1;j<row.length;j++)slab(previous[j-1],row[j-1],row[j],previous[j])
   const cap=row.at(-1),base=[u,ground(u,7)-.68,7]
   if(previous){
    const last=previous.at(-1)
    p.quad(last,cap,base,[last[0],ground(last[0],7)-.68,7],rock(0x576035))
   }
   if(n===9)for(let j=1;j<row.length;j++)p.tri(row[j-1],row[j],base,shade)
   previous=row
  }
  // Cast-in sockets, vertical rain stains and anchors on the returns.
  for(let h=2.33;h<5.96;h+=.62){
   const u=s*(half+.91)
   close.rod([u,h,-.013],[u,h,-.003],.028,0x565951,9)
   close.tri([u-.02,h,-.008],[u+.018,h,-.008],[u-.006,h-.36,-.008],0x787971)
  }
  for(const h of [.43,1.98])for(const du of [-.12,.12]){
   const u=s*(half+.96)+du
   close.rod([u,h,-.127],[u,h,-.101],.015,0xb0afa3)
  }
  const u=s*(half+.69)
  medium.rod([u,2.25,-.043],[u,5.98,-.043],.041,0x474a47,9)
  for(let j=0;j<=4;j++)close.box(u,2.29+.89*j,-.049,.135,.031,.112,0x969991)
 }
}
