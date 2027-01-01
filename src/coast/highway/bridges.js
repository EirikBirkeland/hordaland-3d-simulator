import {batch} from '../village/batch.js'
import {concrete} from '../village/finishes.js'
import {austfjordSpan} from './places/austfjord/bridges.js'
import {islandSpan} from './places/islands/spans.js'

const {hypot,atan2,min,max,round}=Math
const cast=color=>({color,layer:concrete})
const sides=[-1,1]
const deck=cast(0x9b9a92),edge=cast(0xb1b1a9),soffit=cast(0x676b69),wall=cast(0x82837f)
const steel=0x56646c,post=0x919b9e
const beam=[[0,.465],[-.062,.506],[-.062,.58],[0,.621],[-.062,.662],[-.062,.736],[0,.777]]
const mix=(a,b,t)=>a+(b-a)*t

// Locate the crossing by its mapped centre, independent of the route splits.
// Distances for asymmetric pier layouts run east to west. OSM intermediate
// nodes locate the main spans of the three straight island crossings.
const crossings=[
 {x:-15052,z:-9939,name:'Brandangersundet',depth:.85,piers:[36,256],color:0x817f77},
 {x:-18687,z:-11229,name:'Mjåsund',depth:2.65,piers:[57,163],color:0xb13929},
 {x:-20600,z:-10441,name:'Nappsund',depth:1.65,piers:[35,82,106],color:0x627479},
 {x:-21452,z:-10390,name:'Mjømnesund',depth:2.74,piers:[59,127,202,317],color:0x515e65},
 {x:-6232,z:-17607,name:'Leversund',depth:.87,piers:[23,123],color:0x878880},
 {x:-5207,z:-4036,name:'Risnes',depth:1.57,piers:[25,80],color:0x607278}
]

// Stations for the steel arches, bearings and transverse frames. Anchor the
// arch to its bearings rather than repeating the road's vertical curvature.
function station(g,rows,s){
 let i=1
 while(i<rows.length-1&&rows[i].s<s)i++
 const a=rows[i-1],b=rows[i],t=(s-a.s)/max(.001,b.s-a.s)
 return g.local(mix(a.x,b.x,t),mix(a.y,b.y,t),mix(a.z,b.z,t),atan2(b.x-a.x,b.z-a.z))
}

// Brandangersundet's tubular network arch. Main dimensions from Aas-Jakobsen,
// Nyheter om Stålbyggnad 4/2010 and ETH Zürich Bridge Design, lecture 95.
// The bracing rhythm and individual hanger placements are reconstructed.
function brandanger(g,rows,piers,half){
 const [lo,hi]=piers,span=hi-lo,rise=30.8
 const a=station(g,rows,lo),b=station(g,rows,hi)
 const radius=span*span/(8*rise)+rise/2
 const orange=0xe45621,red=0xb53819,cable=0x626160
 const width=max(3.6,half+.87)
 const x=(b.x-a.x)/span,z=(b.z-a.z)/span
 function arch(t,side){
  const y=Math.sqrt(radius**2-((t-.5)*span)**2)-radius+rise
  return [mix(a.x,b.x,t)+side*width*z,mix(a.y,b.y,t)+y+.38,mix(a.z,b.z,t)-side*width*x]
 }
 for(const side of sides){
  const u=width*side
  for(const foot of [a,b]){
   foot.box(u,.04,0,1.04,.78,2.42,red)
   foot.box(u,.35,0,.91,.38,1.8,orange)
   foot.box(u,-.33,0,1.14,.3,2.58,soffit)
  }
  for(let i=0;i<96;i++)g.rod(arch(i/96,side),arch((i+1)/96,side),.3555,orange,14)
  // Two counter-sloping families of hangers, each pair crossing several
  // others. Keep the slender cable ends inside their deck sockets.
  for(let i=0;i<44;i++){
   const t=(i+.5)/44,dir=i%2?1:-1
   const s=lo+t*span
   const p=station(g,rows,s)
   const top=arch(t+dir*.086*Math.sin(Math.PI*t),side)
   const base=[p.x+p.c*u,p.y+.24,p.z-p.s*u]
   p.box(u,.155,0,.26,.41,.36,red)
   g.rod(base,top,.021,cable)
   g.near(420).rod(base,base.map((v,j)=>mix(v,top[j],.032)),.059,orange)
  }
 }
 // Zig-zag overhead wind bracing starts above the vehicle envelope.
 for(let i=0;i<=20;i++){
  const t=.07+.043*i,side=i%2?1:-1
  if(i<20)g.rod(arch(t,side),arch(t+.043,-side),.155,orange,10)
  if(i%5===0)g.rod(arch(t,1),arch(t,-1),.155,orange,10)
 }
}

function leversund(g,rows,piers,roadWidth){
 const [lo,hi]=piers,a=station(g,rows,lo),b=station(g,rows,hi)
 const centre=station(g,rows,(lo+hi)*.5)
 const archTop=centre.y-1.08
 const castArch=cast(0x90918b)
 for(const side of sides){
  const u=side*roadWidth*.285
  let prev
  for(let i=0;i<=48;i++){
   const t=i/48,frame=station(g,rows,mix(lo,hi,t))
   const spring=mix(a.y,b.y,t)-15.6
   const y=mix(archTop,spring,(2*t-1)**2)
   const point=(x,h)=>[frame.x+frame.c*(u+x),y+h,frame.z-frame.s*(u+x)]
   const row=[point(-.53,0),point(.53,0),point(.53,-1.37),point(-.53,-1.37)]
   if(prev)for(let k=0;k<4;k++){
    const j=(k+1)%4
    g.quad(prev[k],row[k],row[j],prev[j],k===2?soffit:castArch)
   }
   if(i%4===0){
    const h=frame.y-y-.86
    if(h>0)frame.box(u,-.86-h*.5,0,.65,h+.05,.57,wall)
    if(side>0)frame.box(0,y-frame.y-.55,0,2*u,.75,.69,soffit)
   }
   prev=row
  }
 }
}

// Use the same mitres as the asphalt, including the approach tangents.
function section({points,ys,w,halfWidths},i){
 const [x,z]=points[i]
 function normal(j){
  const dx=points[j+1][0]-points[j][0],dz=points[j+1][1]-points[j][1]
  const d=hypot(dx,dz)
  return d?[dz/d,-dx/d]:null
 }
 const a=i?normal(i-1):null,b=i<points.length-1?normal(i):null
 const [u,v]=a??b??[1,0],[U,V]=b??[u,v]
 const k=1/max(.92,1+u*U+v*V)
 return {x,z,y:ys[i],half:halfWidths?.[i]??w/2,nx:(u+U)*k,nz:(v+V)*k}
}

function foot(g,u,height,minimum){
 const at=g.local(u,0,0)
 const y=height?.(at.x,at.z)
 return Number.isFinite(y)?min(-minimum,y-g.y-1.2):-minimum
}

function abutment(g,width,depth,height){
 const seat=depth+.17
 const y=min(foot(g,0,height,4),foot(g,-width/2,height,4),foot(g,width/2,height,4))
 g.box(0,(y-seat)*.5,0,width,-y-seat,1.38,wall)
 g.box(0,-seat-.15,0,width+.22,.3,1.64,deck)
 g.box(0,-seat*.5-.06,-.36,width-.12,seat-.12,.72,soffit)
 for(const side of sides){
  g.box(side*width*.29,-seat+.095,.4,.55,.19,.42,0x303b40)
  g.box(side*(width*.5-.21),(y-.12)*.5,-.51,.41,-y-.12,1.98,wall)
 }
}

function span(g,road,start,end,height){
 const rows=[]
 let length=0
 for(let i=start;i<=end;i++){
  const p=section(road,i),q=rows.at(-1)
  if(q)length+=hypot(p.x-q.x,p.z-q.z)
  rows.push({...p,s:length})
 }
 if(length<.5)return
 if(road.id>=10000){
  const name=road.structures?.find(p=>p.start===start)?.name||road.name||''
  islandSpan(g,rows,name,s=>station(g,rows,s),height)
  return
 }
 const long=length>30,mid=rows[rows.length>>1]
 const name=road.id===663&&road.structures?.find(s=>s.start===start)?.name
 const austfjord=name&&austfjordSpan(g,rows,name,s=>station(g,rows,s))
 const crossing=long&&!austfjord&&crossings.find(c=>hypot(mid.x-c.x,mid.z-c.z)<45)
 const depth=austfjord?.depth??crossing?.depth??(long?1.58:min(1.02,.54+.026*length))
 const brand=crossing?.name==='Brandangersundet'
 const leversundArch=crossing?.name==='Leversund'
 const bays=Math.ceil(length/32)
 const piers=austfjord?[]:crossing?crossing.piers.map(s=>rows[0].x>rows.at(-1).x?s:length-s).sort((a,b)=>a-b):
  Array.from({length:bays-1},(_,i)=>(i+1)*length/bays)
 if(brand)brandanger(g,rows,piers,road.w/2)
 if(leversundArch)leversund(g,rows,piers,road.w)
 // The local crossing into Matre carries a footway along its left edge.
 const matre=hypot(mid.x-15306,mid.z+7236)<18
 const railPost=matre?0x3289ad:post
 const walk=(road.refs?.[start]??road.ref)==='5444'&&long?1.48:0
 const count=max(1,round((length-.42)/1.9))
 const near=g.near(170)
 for(let j=1;j<rows.length;j++){
  const a=rows[j-1],b=rows[j],ds=b.s-a.s
  if(ds<.001)continue
  const yaw=atan2(b.x-a.x,b.z-a.z)
  const local=t=>g.local(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t,yaw)
  const at=(p,u,h)=>[p.x+p.nx*u,p.y+h,p.z+p.nz*u]
  const band=(u,h,v,k,color)=>g.quad(at(a,u,h),at(b,u,h),at(b,v,k),at(a,v,k),color)
  const core=road.w*.5-.48
  if(!austfjord)band(core,-depth,-core,-depth,long?steel:soffit)
  for(const side of sides){
   const sidewalk=side>0?walk:0
   const outer=brand?max(3.6-road.w*.5,.87)+.21:.60+sidewalk,rail=.33+sidewalk
   const point=(p,u,h)=>at(p,side*(p.half+u),h)
   const strip=(u,h,v,k,color)=>g.quad(point(a,u,h),point(b,u,h),point(b,v,k),point(a,v,k),color)
   // Shoulder drain, chamfered kerb, fascia, return and recessed girder.
   strip(-.04,-.09,.04,-.09,soffit)
   strip(.04,-.09,.055,.118,wall)
   strip(.055,.118,.083,.15,edge)
   strip(.083,.15,outer-.037,.15,sidewalk?cast(0x828582):deck)
   strip(outer-.037,.15,outer,.113,edge)
   strip(outer,.113,outer,-.36,deck)
   strip(outer,-.36,outer-.04,-.4,wall)
   strip(outer-.04,-.4,-.29,-.4,soffit)
   if(!austfjord)g.quad(point(a,-.29,-.4),point(b,-.29,-.4),at(b,side*core,-depth),at(a,side*core,-depth),crossing?.color??(long?0x485c66:wall))
   if(brand){
    strip(outer-.46,.15,outer-.46,.22,0xb33613)
    strip(outer-.46,.22,outer-.025,.22,0xe45621)
    strip(outer-.025,.22,outer-.025,.15,0xb33613)
   }
   if(long&&!austfjord){
    strip(-.37,-depth+.09,-.37,-depth+.02,steel)
    strip(-.37,-depth+.02,-.49,-depth+.02,steel)
    strip(-.49,-depth+.09,-.37,-depth+.09,steel)
   }
   if(austfjord?.parapet)continue
   if(!sidewalk)for(let i=1;i<beam.length;i++){
    const [x,h]=beam[i-1],[u,k]=beam[i]
    strip(rail-.12+x,h,rail-.12+u,k,(matre?[0x2e849d,0x409cb7,0x56afcf]:[0x69767a,0x9ba6a9,0xc1cbcd])[(i-1)%3])
   }
   g.rod(point(a,rail,1.11),point(b,rail,1.11),.057,matre?0x49afcb:0xa4afb3,8)
   if(!austfjord?.lowerPanel)g.rod(point(a,rail,.326),point(b,rail,.326),.034,railPost)
   for(let i=max(0,Math.floor((a.s-.21)*count/(length-.42)));i<=count;i++){
    const s=.21+(length-.42)*i/count
    if(s>=b.s)break
    if(s<a.s)continue
    const t=(s-a.s)/ds,p=point(a,rail,0),q=point(b,rail,0)
    const fit=g.local(p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2]),yaw)
    fit.box(0,.63,0,.104,.96,.094,railPost)
    const detail=fit.near(115)
    detail.box(0,.17,0,.206,.04,.224,steel)
    if(!sidewalk){
     fit.box(-side*.069,.62,0,.133,.178,.11,steel)
     if(i%4===0||i===count){
      fit.box(0,.904,0,.104,.164,.117,0x343e41)
      fit.box(0,.904,0,.052,.103,.121,0xe1e4d1)
     }
    }
   }
   if(sidewalk){
    for(let s=Math.ceil(a.s/.14)*.14;s<b.s;s+=.14){
     const t=(s-a.s)/ds,p=point(a,rail,0),q=point(b,rail,0)
     near.box(p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])+.72,p[2]+t*(q[2]-p[2]),.025,.78,.025,railPost,yaw)
    }
   }
  }
  if(a.s===0||b.s===length){
   for(const p of [a,b]){
    if(p.s!==0&&p.s!==length)continue
    const endFrame=local(p===a?0:1).local(walk*.5,0,0,p===a?0:Math.PI)
    abutment(endFrame,p.half*2+1.2+walk,depth,height)
    const joint=local(p===a?0:1).near(120)
    joint.box(0,.004,0,p.half*2,.008,.09,0x363a3b)
    for(const sign of sides)joint.box(0,.008,sign*.055,p.half*2,.009,.025,post)
   }
  }
  // Broad hammered caps carry the longer spans on paired concrete shafts.
  for(const s of piers){
   if(s<a.s||s>=b.s)continue
   const pier=local((s-a.s)/ds)
   if(crossing){
    const wide=brand?2*max(3.6,road.w*.5+.87)+1.1:road.w
    const extent=leversundArch?17:6
    const bottom=min(foot(pier,-core,height,extent),foot(pier,core,height,extent),-pier.y-1)
    // Flared concrete seats and darker foot collars at the splash zone.
    const shaft=brand?2.25:1.63
    pier.box(0,-depth-.73,0,wide,1.09,2.41,deck)
    pier.box(0,-depth-1.43,0,.86*wide,.46,2.18,wall)
    for(const side of sides){
     const u=side*(brand?wide*.35:core*.56)
     pier.box(u,-depth-.095,0,.85,.22,1.12,0x34393b)
     pier.box(u,(bottom-depth-1.52)*.5,0,shaft,-bottom-depth-1.52,1.93,wall)
    }
    pier.box(0,.46-pier.y,0,wide*.92,1.34,3.33,soffit)
    if(leversundArch)for(const side of sides){
     pier.box(side*road.w*.285,-15.7,0,1.79,2.98,2.84,wall)
    }
    continue
   }
   for(const side of sides){
    const x=side*core*.62,y=foot(pier,x,height,6)
    pier.box(x,(y-depth-.5)*.5,0,.93,-y-depth-.5,1.15,wall)
   }
  }
 }
}

export function bridges(ctx,roads,height){
 const {g,finish,update}=batch(ctx)
 let built=false
 for(const road of roads){
  if(!road.flags)continue
  for(let i=0;i<road.points.length-1;i++){
   if(road.flags[i]!==2)continue
   const start=i
   while(i+1<road.points.length-1&&road.flags[i+1]===2)i++
   // These landmark crossings provide their own slabs, supports and rails.
   if(road.id===662&&road.structures.some(s=>s.start===start&&
      (s.name==='Gamle Hagelsundbrua'||s.name==='Nordhordlandsbrua')))continue
   const long=i-start>16||road.id>=10000&&road.distances?.[i+1]-road.distances?.[start]>120
   const range=road.id>=10000?(long?7300:2150):(long?5200:1850)
   span(g.near(range),road,start,i+1,height)
   built=true
  }
 }
 if(built)finish()
 return {update}
}
