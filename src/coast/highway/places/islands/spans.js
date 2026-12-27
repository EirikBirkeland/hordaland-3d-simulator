import {concrete} from '../../../village/finishes.js'

const {min,max,ceil,round,abs}=Math,sides=[-1,1]
const cast=color=>({color,layer:concrete})
const pier=cast(0x929490),cap=cast(0xb6b7af),beam=cast(0x777f80),wet=cast(0x535e60)
const point=(row,x,h)=>[row.x+x*row.nx,row.y+h,row.z+x*row.nz]

// Principal spans and tower elevations from Store norske leksikon. The
// long straight OSM chords give the approximate saddle stations. The
// deck follows the measured road profile even on the curved end ramps.
function profile(name,rows,length){
 const a=rows[0],b=rows.at(-1)
 if(length>950&&/Sotra(bru|bro)/i.test(name)){
  const centre=length*(a.x>b.x ? .563 : .437)
  return {centre,span:462,high:100,anchor:148,cable:0x596269,frame:0x4e565e}
 }
 if(length>625&&/Osterøy(bru|bro)/i.test(name)){
  // Project the midpoint of the surveyed straight onto the road. Its
  // north end forks into two short, independently mapped one-way ramps.
  let mid=a,best=Infinity
  for(const row of rows){
   const d=(row.x-12731)**2+(row.z-42674)**2
   if(d<best){best=d;mid=row}
  }
  return {centre:mid.s,span:595,high:121.5,anchor:176,cable:0x78848a,frame:0x628287}
 }
 if(length>875&&/Askøy(bru|bro)/i.test(name)){
  return {centre:length*(a.z>b.z ? .427 : .573),span:848,high:152,anchor:168,cable:0x326797,frame:0x55708b,walk:a.z>b.z?-1:1}
 }
 // NVDB bridge records 272478490 and 272320390. End ramps are included
 // in mapped lengths. Tower heights are estimated from the road profile.
 if(length>130&&/Alversund|Alverstraum|Herdlesund/i.test(name)){
  const herd=/Herdle/i.test(name)
  return {centre:length/2,span:herd?138.5:150,high:0,anchor:45,cable:0x48585e,
   frame:herd?0x56666e:0x5b7066,compact:true}
 }
}

function suspension(g,station,length,half,design){
 const {high,anchor,cable,frame,compact,walk}=design
 const span=min(length-12,design.span)
 const lo=min(length-span-6,max(6,design.centre-span/2)),hi=lo+span
 const axis=walk?6.48:half+(compact ? .58 : 1.38)
 const top=max(high,station((lo+hi)/2).y+(compact?19:31))
 const at=(f,x,y)=>[f.x+f.c*x,y,f.z-f.s*x]
 const width=axis+(compact ? .56 : 1.15)
 for(const s of [lo,hi]){
  const f=station(s),height=top-f.y
  if(compact){
   // Slim paired legs with a single crossbeam above the traffic lane.
   f.box(0,-2.34,0,width*2+.94,1.05,2.16,pier)
   f.box(0,height-1.72,0,width*2,1.11,1.46,cap)
   for(const side of sides){
    const u=side*width
    f.box(u,(3-f.y-2.34)/2,0,1.84,max(1,f.y-5.34),2.23,pier)
    f.box(u,1-f.y,0,3.16,4.12,4.35,wet)
    f.box(u,(height-2.35)/2,0,1.01,height+2.35,1.62,cap)
    f.box(u,height+.14,0,1.32,.46,1.98,pier)
    f.box(side*axis,height+.19,0,.29,.52,1.85,frame)
   }
   continue
  }
  f.box(0,.4-f.y,0,width*2+6,5.5,10,wet)
  f.box(0,3.65-f.y,0,width*2+4,1.1,8,pier)
  f.box(0,-4.72,0,width*2,2.6,4.1,beam)
  for(const h of [height*.45,height-4.7])f.box(0,h,0,width*2,2.24,2.46,cap)
  for(const side of sides){
   // A broad foot tapers to the saddle, with obstruction lights above.
   const u=side*width
   const bottom=4-f.y
   const ring=(y,x,w,d)=>[[x-w,y,-d],[x+w,y,-d],[x+w,y,d],[x-w,y,d]]
   const lower=ring(bottom,u+side*1.4,2.15,3.1),upper=ring(height,u,1.26,1.78)
   for(let i=0;i<4;i++)f.quad(lower[i],upper[i],upper[(i+1)%4],lower[(i+1)%4],i%2?pier:cap)
   f.box(u,height,0,2.7,.6,3.83,pier)
   f.box(side*axis,height+.38,0,1.04,.62,2.55,frame)
   f.box(u,height+.8,0,.43,.57,.43,0xdc5140)
  }
 }
 const middle=station((lo+hi)/2)
 const dip=top-middle.y-3.9
 for(const side of sides){
  function cableRun(from,to,curve,count,hanging){
   let previous
   for(let i=0;i<=count;i++){
    const t=i/count,f=station(from+t*(to-from)),p=at(f,axis*side,curve(t))
    if(previous)g.rod(previous,p,compact ? .109 : .205,cable,8)
    if(hanging&&i&&i<count){
     const deck=at(f,axis*side,f.y-.61)
     g.rod(deck,p,.056,0x80898a,5)
     f.box(side*(half+axis)*.5,-.61,0,axis-half+.32,.36,.56,frame)
     f.box(side*axis,.19,0,.25,1.66,.26,0x5b6366)
    }
    previous=p
   }
  }
  cableRun(lo,hi,t=>top-4*dip*t*(1-t),round(span/(compact?5:10)),true)
  for(const [s,end] of [[lo,max(0,lo-anchor)],[hi,min(length,hi+anchor)]]){
   const f=station(end)
   f.box(side*axis,-.9,0,compact ? .95 : 2.22,4.3,compact?2.5:5.9,pier)
   cableRun(end,s,t=>f.y+1.1+(top-f.y-1.1)*t*(.74+.26*t),16,false)
  }
 }
 return [lo,hi]
}

// Shared, lower-density deck for islands and city streets. Shoulder
// positions come from the same mitres as the adjacent asphalt ribbon.
export function islandSpan(g,rows,name,station,height){
 const length=rows.at(-1).s,half=rows[0].half
 const design=profile(name,rows,length)
 // NVDB FV562 places the cycle path east of the driving lanes. Offset
 // both towers and cables from the carriageway centre to the deck axis.
 const walk=design?.walk,offset=walk?1.73*walk:0
 const axis=walk ? s=>station(s).local(offset,0,0) : station
 const bay=design?suspension(g,axis,length,half,design):null
 // Span lengths in metres. Statens vegvesen NVDB object type 60 for
 // Fv565 and Fv568. The girder haunches and pier positions are inferred.
 const main=/Puddefjords/i.test(name)?152:/Rongesund/i.test(name)?163:/Kallestadsund/i.test(name)?200:
  /Krossnessund/i.test(name)?175:/Fosnstraum/i.test(name)?182:/Bakkastraum/i.test(name)?67:
  /Kilstraum/i.test(name)?55:/Bukkholmstraum/i.test(name)?58:/Lauvøystraum/i.test(name)?57:
  /Lille Lauvøysund/i.test(name)?31:/Ievegen/i.test(name)?43.76:/Marholm/i.test(name)?45:
  /Renningen/i.test(name)?35.7:/Storrindsvatnet/i.test(name)?24:0
 const centre=length*.5
 const broad=main>0&&length>main+3
 const [lo,hi]=bay??(broad?[centre-main/2,centre+main/2]:[0,0])
 const steel=design?.frame??beam
 const depth=s=>design?(design.compact?1.82:3.42):broad&&main>100?
  2.27+5.7*max(0,1-abs(abs(s-centre)-main/2)/(main*.49))**2:min(1.7,.5+.027*length)
 const wide=/Krossnessund|Fosnstraum|Bakkastraum|Kilstraum/i.test(name)
 const outer=side=>walk?6.38*side+offset:(wide?max(4.5,half+.56):half+.56)*side
 const barrier=side=>walk?4.25*side:(half+.22)*side
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],bottom=-depth(a.s),next=-depth(b.s)
  const core=half*.68
  g.quad(point(a,core,bottom),point(b,core,next),point(b,-core,next),point(a,-core,bottom),wet)
  for(const side of sides){
   const x=half*side,w=outer(side)
   const strip=(u,y,v,h,color)=>g.quad(point(a,u,y),point(b,u,y),point(b,v,h),point(a,v,h),color)
   strip(x,-.085,x,walk ? .015 : .13,pier)
   if(walk){
    strip(x,.015,barrier(side),.015,0x54575a)
    strip(barrier(side),.015,barrier(side),.13,pier)
    strip(barrier(side),.13,w,.13,side===walk?beam:cap)
   }else strip(x,.13,w,.13,cap)
   strip(w,.13,w,-.42,pier)
   g.quad(point(a,w,-.42),point(b,w,-.42),point(b,side*core,next),point(a,side*core,bottom),steel)
   const rail=barrier(side)
   strip(rail,.45,rail,.69,0x939fa6)
   strip(rail,.69,rail+.12*side,.69,0xc3ccce)
   strip(rail,1.02,rail,1.125,0x9ba8a8)
   strip(rail,1.125,rail+.105*side,1.125,0xd4d8d2)
   if(side===walk){
    // Raised footway and the second, taller rail on Askøybrua.
    strip(w,.13,w,.33,cap)
    for(const h of [.52,.86,1.2,1.54])strip(w,h,w,h+.075,0x798991)
   }
  }
 }
 const count=ceil(length/2.65)
 for(let j=0;j<count;j++){
  const p=station(length*(j+.5)/count).near(470)
  for(const side of sides){
   const u=barrier(side)+side*.09
   p.box(u,.62,0,.107,1,.106,0x687679)
   if(side===walk)p.box(outer(side),.9,0,.093,1.48,.103,0x65757e)
   if(j%5===0)p.box(u-side*.061,.89,0,.04,.13,.116,0xe9ebdc)
  }
 }
 if(design||length>140&&/bro|bru/i.test(name)){
  const n=round(length/36)
  for(let i=0;i<n;i++){
   const p=station(length*(i+.5)/n).near(1500),u=outer(1)-.07
   p.rod([u,.1,0],[u,8,0],.064,0x899295)
   p.rod([u,8,0],[u-1.61,8.32,0],.047,0x899295)
   p.box(u-1.85,8.3,0,.78,.14,.3,0xc7d0ce)
  }
 }
 function support(s){
  const p=station(s),base=height?.(p.x,p.z)-p.y-1.7
  const top=-depth(s)
  if(!(base<top-.35))return
  p.box(0,top-.32,0,half*1.42,.76,2.25,beam)
  p.box(0,(base+top)/2,0,half*(broad?1.04:.69),top-base,broad?3.6:1.57,pier)
  if(base+p.y<0&&p.y+top>1.2)p.box(0,.25-p.y,0,half*1.42,1.08,broad?5:2.95,wet)
 }
 const supports=(a,b)=>{
  const n=ceil((b-a)/(broad?min(53,main):design?53:38))
  for(let i=1;i<n;i++)support(a+i*(b-a)/n)
 }
 if(broad){support(lo);support(hi)}
 supports(0,lo);supports(hi,length)
 // Close each deck at the abutment. Keep the concrete backwall short
 // where a ramp splits above another street or crosses a lower deck.
 for(const s of [0,length]){
  const p=station(s),h=depth(s)
  p.box(offset,-h*.5-.02,0,walk?12.76:2*half,h-.08,.14,beam)
  const gap=p.y-height?.(p.x,p.z)
  if(gap>=h&&gap<h+4)p.box(0,-gap*.5-.3,0,2*half+.34,gap+.38,.85,pier)
 }
}
