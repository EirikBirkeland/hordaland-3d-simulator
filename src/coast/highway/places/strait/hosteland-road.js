import {concrete} from '../../../village/finishes.js'

const cast=color=>({color,layer:concrete})
const mix=(a,b,t)=>a+(b-a)*t

// Read Fv570 west to east, including the division between 657 and 501.
// Keep each cross-section on the actual surveyed grade.
function profile({roads,x,z}){
 const rows=[]
 for(const r of roads){
  if(r.id!==657&&r.id!==501)continue
  r.points.forEach(([X,Z],i)=>{
   if(Math.abs(Z-z)<20&&X-x>=-10&&X-x<76&&!(X===x&&r.id===501))
    rows.push({s:X-x,x:X,y:r.ys[i],z:Z})
  })
 }
 rows.sort((a,b)=>a.s-b.s)
 return s=>{
  let i=1
  while(i<rows.length-1&&rows[i].s<s)i++
  const a=rows[i-1],b=rows[i],t=(s-a.s)/(b.s-a.s)
  const yaw=Math.atan2(a.z-b.z,b.s-a.s),u=Math.sin(yaw),v=Math.cos(yaw)
  return {yaw,at:(d,h)=>[x+s+u*d,mix(a.y,b.y,t)+h,mix(a.z,b.z,t)+v*d]}
 }
}

// OSM 553506447 and 169342571 meet at the pin. The face of the
// southern plate points west, towards traffic leaving the tunnel.
function plate(site,center,side){
 const [x,y,z]=center.at(4.24*side,1.87)
 const p=site.g.local(x,y,z,center.yaw-side*Math.PI/2)
 const base=site.height(x,z)-y
 p.rod([0,base-.13,-.09],[0,.23,-.09],.038,0x919a99,10)
 p.rod([0,base-.14,-.09],[0,base+.09,-.09],.112,cast(0x797971),10)
 p.rod([0,0,-.018],[0,0,.012],.39,0x929da0,48)
 p.rod([0,0,.009],[0,0,.016],.383,0xc7292b,48)
 p.rod([0,0,.014],[0,0,.02],.304,0xf8f6e8,48)
 const fit=p.near(80)
 for(const h of [-.165,.165]){
  fit.box(0,h,-.033,.61,.043,.036,0x687476)
  fit.box(0,h,-.091,.093,.041,.09,0x9ca6a7)
  for(const dx of [-.064,.064])fit.rod([dx,h,-.053],[dx,h,-.075],.013,0xb3b8b5)
 }
 // Outlined numerals stay legible without a separate texture sheet.
 function stroke(points,depth=.024){
  const v=(i,j)=>[points[i][j]*.001,points[i][j+1]*.001,.024]
  for(let i=1;i<points.length;i++)p.quad(v(i-1,0),v(i-1,2),v(i,2),v(i,0),0x161a18)
 }
 const oval=Array.from({length:33},(_,i)=>{
  const s=Math.sin(i*Math.PI/16),c=Math.cos(i*Math.PI/16)
  return [100+86*c,138*s,100+43*c,97*s]
 })
 stroke(oval)
 if(side<0){
  stroke(oval.map(([x,y,u,v])=>[x-200,y*.72-39,u-200,v*.61-39]),.0225)
  stroke([[-186,-39,-143,-39],[-184,40,-141,36],[-172,91,-134,69],
    [-145,123,-119,89],[-103,138,-100,97],[-62,131,-77,93],
    [-31,109,-64,79],[-20,76,-61,68]])
 }else stroke([[-23,134,-23,94],[-168,134,-128,94],[-179,-15,-133,35],
   [-140,-24,-104,48],[-117,-1,-65,45],[-86,4,-35,26],[-63,-12,-17,-6],
   [-57,-44,-13,-45],[-64,-75,-27,-97],[-88,-94,-63,-130],[-120,-93,-120,-137],
   [-140,-78,-166,-114],[-148,-56,-191,-65]])
}

// Fold the approach rail into the south shoulder. The end section uses
// the very same W profile and offset as the Hosteland II deck.
function rail(g,road){
 const beam=[[0,.465],[-.062,.506],[-.062,.58],[0,.621],[-.062,.662],[-.062,.736],[0,.777]]
 let prev
 for(let i=0;i<=26;i++){
  const {yaw,at}=road(40.98+i),t=Math.max(0,1-i/7)
  const d=3.26+.45*t,h=-1.08*t
  const row=beam.map(([u,v])=>at(d+u,h+v))
  if(prev)for(let j=0;j<6;j++)g.quad(prev[j],row[j],row[j+1],prev[j+1],
    [0x69767a,0x9ba6a9,0xc1cbcd][j%3])
  prev=row
  if(i%3!==1||i<3)continue
  const p=g.local(...at(d,h),yaw)
  p.box(0,.085,.115,.086,1.32,.104,0x818d91)
  p.box(0,.621,.028,.12,.17,.083,0x546065)
  const fit=p.near(80)
  fit.rod([0,.62,-.021],[0,.62,.01],.02,0xb1babc)
  if(i===7||i===19){
   p.box(0,.773,.097,.081,.151,.117,0x343e41)
   p.box(0,.793,.097,.086,.079,.064,0xeeeadd)
  }
 }
}

// North-side stopping bay, tapering out before the existing delineator.
// Crossfall drains towards the joint. Bury both ends under the shoulder.
function bay(site,road){
 const {height,g}=site
 const paving=g.finish(concrete,[1.6,0,0],[0,0,1.6])(0x737472)
 let last
 for(let i=0;i<=66;i++){
  const s=4+.5*i,{at}=road(s),a=Math.min(1,i/20,(66-i)/18)
  const w=2.91*a*a*(3-2*a)
  const point=(u,h)=>at(-3.05-u,h)
  const edge=point(.22+w,.018-.061*(1-a)**5)
  const rim=point(.47+w+.049*Math.sin(3.3*i),0)
  rim[1]=height(rim[0],rim[2])-.045
  const row=[point(.064,-.018),point(.148,-.014),point(.22+w*.4,-.012-.03*(1-a)**5),edge,rim]
  if(last)for(let k=0;k<4;k++){
   const color=k===3?cast(0x918c78):k===0?0x4f504d:paving
   g.quad(last[k],row[k],row[k+1],last[k+1],color,[.89,.89,1,1])
  }
  last=row
 }
}

// The Træet gravel track bends away among the trees south of the cut.
// Sample the ground under each wheel path, sinking the margins into turf.
function track({g,height,x,z}){
 const path=[[9,8.1],[5,8],[0,8.1],[-6,8.9],[-12,9.1],[-17,8.9],
  [-23,9.3],[-28,9.35],[-30.7,10.1],[-31.65,11.9],[-31.48,13.78],[-30.67,16.15],[-28.56,20],[-28.25,24]]
 const gravel=g.finish(concrete,[1.1,0,0],[0,0,1.1])(0x9c937e)
 const bands=[-1.43,-1.16,-.97,-.57,-.31,0,.31,.57,.97,1.16,1.43]
 const shades=[.45,.61,.92,1,.76,.6,.76,1,.92,.61,.45]
 let last
 const end=path.length-1
 for(let i=0;i<=end*16;i++){
  const j=Math.min(end-1,i>>4),t=i/16-j
  const [a,b,c,d]=[-1,0,1,2].map(k=>path[Math.min(end,Math.max(0,j+k))])
  function curve(axis,t){
   const m=(c[axis]-a[axis])*.5,n=(d[axis]-b[axis])*.5
   return mix(b[axis],c[axis],t*t*(3-2*t))+t*(1-t)*(m*(1-t)-n*t)
  }
  const dx=curve(0,t+.01)-curve(0,t-.01),dz=curve(1,t+.01)-curve(1,t-.01)
  const len=Math.hypot(dx,dz)
  const narrow=1-.28*Math.min(1,Math.max(0,(i-112)/32))
  const row=bands.map((u,k)=>{
   const q=u*narrow*(1+.043*Math.sin(i*.29)+.026*Math.sin(i*2.3))/len
   const X=x+curve(0,t)-dz*q,Z=z+curve(1,t)+dx*q
   const margin=k===0||k===bands.length-1
   const lift=margin?-.045:.057-.022*Math.abs(u)-.12*Math.max(0,1-Math.min(i,end*16-i)/11)
   return [X,height(X,Z)+lift,Z]
  })
  if(last)for(let k=1;k<row.length;k++){
   const l=shades[k-1],r=shades[k]
   g.quad(last[k-1],last[k],row[k],row[k-1],gravel,[l,r,r,l])
  }
  last=row
 }
}

export function build(site){
 const road=profile(site)
 for(const side of [-1,1])plate(site,road(0),side)
 rail(site.g,road)
 bay(site,road)
 track(site)
}
