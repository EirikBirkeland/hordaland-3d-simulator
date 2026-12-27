import {concrete} from '../../../village/finishes.js'

const {abs,max,min}=Math
const sides=[-1,1],cast=color=>({color,layer:concrete})
const lip=cast(0xb6b5ad),face=cast(0x979991),shade=cast(0x787d79)
const base=cast(0x606864),wet=cast(0x444e49),steel=0x536568

// NVDB road objects 60 (bridges) and 5 (barriers) on Fv570. The shared
// renderer supplies both kerbs, the expansion joints and the abutments.
// Follow its mitres precisely even where the asphalt narrows to one lane.
function sweep(g,rows,section,colors){
 let a
 for(const p of rows){
  const b=section(p).map(([u,h])=>[p.x+p.nx*u,p.y+h,p.z+p.nz*u])
  if(a)for(let i=0;i<colors.length;i++)g.quad(a[i],b[i],b[i+1],a[i+1],colors[i])
  a=b
 }
}

// At the waterline the pier widens to a chamfered footing. Close the
// successive rings with sloping shoulders, leaving no coincident caps.
function pier(frame,depth){
 const h=frame.y-depth
 let prev
 function ring(y,w,d,c,color){
  const r=[[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c],[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c]]
   .map(([x,z])=>[x,y-frame.y,z])
  if(prev)for(let i=0;i<8;i++){
   const j=(i+1)%8
   frame.quad(prev[i],prev[j],r[j],r[i],color)
  }
  prev=r
 }
 ring(-2.4,3.58,3.25,.81)
 ring(.37,3.58,3.25,.81,wet)
 ring(.82,3.58,3.25,.81,base)
 ring(1.05,3.38,3.05,.74,shade)
 ring(1.05,2.19,1.72,.27,face)
 ring(h-.26,2.19,1.72,.27,shade)
 ring(h+.64,2.21,2.45,.32,face)
}

// Kjekallevågen, 12-2465 (1986), NVDB 272478750. The registered 363 m
// cantilever has a 160 m main span. Include the short deck ends out to
// the mapped joints. Pier stations and the parabolic haunches are inferred.
function kjekallevagen(g,rows,station){
 const centre=rows.at(-1).s*.5,depth=2.84
 const supports=[centre-80,centre+80]
 for(const s of supports)pier(station(s),depth+4.9)
 const profile=p=>{
  const d=abs(abs(p.s-centre)-80)
  const h=depth+4.9*max(0,1-max(0,d-2)/78)**2
  // The wide flange at the shoulders casts a narrow shadow onto the web.
  const half=u=>[[u*(p.half-.29),-.4],[u*2.61,-.47],[u*2.48,-.6],
   [u*2.26,.16-h],[u*2.12,-h]]
  return [...half(1),...half(-1).reverse()]
 }
 sweep(g,rows,profile,[shade,base,face,shade,base,shade,face,base,shade])
 // Short cast outlets drop below the cornice, clear of the box girder.
 for(let s=9;s<2*centre;s+=18){
  const f=station(s).near(265)
  for(const side of sides){
   const x=side*(rows[0].half+.02)
   f.rod([x,-.36,0],[x,-.86,0],.078,steel,8)
   f.rod([x,-.75,0],[x,-.83,0],.096,0x858e8e,8)
  }
 }
 return depth
}

// Exposed I beams under the single lane at Kvingo. The concrete elements
// at Dyrdal have wider webs, deeper feet and one extra beam.
function beams(g,rows,station,kvingo){
 const depth=kvingo ? .96 : 1.12
 const finish=kvingo?[0x45565b,0x829092,steel,0x394a50,steel]:[shade,face,shade,base,shade]
 const w=kvingo ? .155 : .3,t=kvingo ? .03 : .145,r=kvingo ? .04 : .13
 sweep(g,rows,p=>[[p.half-.29,-.4],[.29-p.half,-.4]],[base])
 for(const offset of kvingo?[-1,0,1]:[-1,-1/3,1/3,1]){
  // The shared abutments already have bearings under the two outer beams.
  const axis=p=>offset*(2*p.half+1.2)*.29
  if(abs(offset)<1)for(const p of [rows[0],rows.at(-1)]){
   station(p.s).box(axis(p),-depth-.075,p.s?-.4:.4,.46,.19,.42,0x303b40)
  }
  sweep(g,rows,p=>{
   const x=axis(p)
   const half=u=>[[x+u*w,-.4],[x+u*w,-.4-r],[x+u*t,-.4-r],
    [x+u*t,r-depth],[x+u*w,r-depth],[x+u*w,-depth]]
   return [...half(1),...half(-1).reverse()]
  },[...finish,base,...finish.slice().reverse()])
 }
 return depth
}

function parapet(g,rows){
 for(const side of sides){
  const outline=[[.085,.15],[.085,.29],[.19,.51],[.23,.89],[.26,.92],
   [.45,.92],[.48,.89],[.53,.15]]
  const profile=p=>outline.map(([u,h])=>[side*(p.half+u),h])
  sweep(g,rows,profile,[shade,face,face,lip,lip,face,shade])
  for(const p of [rows[0],rows.at(-1)]){
   const end=profile(p).map(([x,h])=>[p.x+p.nx*x,p.y+h,p.z+p.nz*x])
   for(let i=1;i<end.length-1;i++)g.tri(end.at(-1),end[i-1],end[i],shade)
  }
 }
}

// Close the hollow ends seen head-on as the driver meets the bridge.
function ends(g,rows,solid,lowerPanel){
 for(const p of [rows[0],rows.at(-1)])for(const side of sides){
  const at=(u,h)=>[p.x+p.nx*side*(p.half+u),p.y+h,p.z+p.nz*side*(p.half+u)]
  g.quad(at(.04,-.12),at(.055,.118),at(.6,.113),at(.6,-.12),shade)
  g.quad(at(.055,.118),at(.083,.15),at(.563,.15),at(.6,.113),face)
  const f=g.local(...at(.33,0),Math.atan2(-p.nz,p.nx)).near(150)
  if(solid){
   const out=p.s ? 1 : -1
   f.box(0,.62,out*.012,.163,.27,.025,0x353f42)
   f.box(0,.62,out*.03,.065,.18,.014,0xe5e4d3)
  }else {
   f.box(-side*.115,.62,0,.145,.32,.045,0x929ea0)
   if(lowerPanel)f.box(-side*.11,.33,0,.085,.24,.04,steel)
  }
 }
}

export function austfjordSpan(g,rows,name,station){
 const solid=name==='Mjåanger II'||name==='Nord-Kvingo'
 const cantilever=name==='Kjekallevågen bru',girder=name==='Kvingo'||name==='Dyrdal'
 const lowerPanel=cantilever||girder
 let depth
 if(cantilever)depth=kjekallevagen(g,rows,station)
 else if(girder)depth=beams(g,rows,station,name==='Kvingo')
 else {
  depth=name==='Nord-Kvingo' ? .86 : .63
  sweep(g,rows,p=>{
   const w=p.half-.29
   return [[w,-.4],[w-.18,-depth],[.18-w,-depth],[-w,-.4]]
  },[face,shade,face])
 }
 if(solid)parapet(g,rows)
 ends(g,rows,solid,lowerPanel)
 // NVDB records a continuous motorcycle protection panel on these three
 // crossings. Fold its lower edge back towards the post below the W-beam.
 if(lowerPanel)for(const side of sides)sweep(g,rows,p=>{
  const x=p.half+.18
  return [[x+.11,.21],[x,.24],[x,.41],[x+.11,.45]].map(([u,h])=>[u*side,h])
 },[steel,0x869398,0xb2bdbe])
 return {depth,parapet:solid,lowerPanel}
}
