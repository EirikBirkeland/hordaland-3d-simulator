import {concrete,glass} from '../../../village/finishes.js'

const blue=0x075499,white=0xf6f5e8,metal=0x939e9e

// The two faces of the small Norwegian 512 plate. Tile the white ink
// and blue ground together so the bus stays legible on either approach.
function plate(g){
 const rect=(l,b,r,t,color)=>g.quad([l,b,0],[r,b,0],[r,t,0],[l,t,0],color)
 function band(b,t,edges){
  let l=-.2,color=blue
  for(const r of [...edges,.2]){
   rect(l,b,r,t,color)
   l=r
   color=color===blue?white:blue
  }
 }
 band(-.13,-.118,[])
 band(-.118,-.108,[-.188,.188])
 band(.108,.118,[-.188,.188])
 band(.118,.13,[])
 const border=[-.188,-.178],right=[.178,.188]
 const field=(b,t,...edges)=>band(b,t,[...border,...edges,...right])
 field(.061,.108)
 field(.049,.061,-.134,.134)
 const windows=[-.139,-.128,-.088,-.079,-.037,-.028,.014,.023,.065,.074,.126,.139]
 field(.006,.049,...windows)
 field(-.033,.006,-.139,.139)
 for(let i=0;i<12;i++){
  const y=-.081+.004*i
  const r=Math.sqrt(.024**2-(y+.059)**2)
  if(y<-.049)field(y,y+.004,-.087-r,-.087+r,.087-r,.087+r)
  else field(y,y+.004,-.139,.139)
 }
 field(-.108,-.081)
}

// A weather-sealed route case on the road-facing side of the post.
// Three small route numbers are modelled in the print, with no times.
function routeCase(g){
 g.box(0,1.47,.062,.347,.523,.053,0x596466)
 const fine=g.near(80)
 fine.box(0,1.47,.09,.321,.498,.014,glass(0xe0dfcf))
 fine.box(0,1.735,.072,.36,.016,.089,0xafb6b6,0,.08)
 for(const x of [-.171,.171]){
  fine.box(x,1.47,.087,.013,.504,.029,metal)
  for(const y of [1.31,1.63])
   fine.rod([x,y-.021,.084],[x,y+.021,.084],.011,0x737d7d)
 }
 const ink=0x2c4756
 const line=(x,y,w,h,c)=>fine.quad([x,y,.104],[x+w,y,.104],[x+w,y+h,.104],[x,y+h,.104],c)
 const digits={0:[7,5,5,5,7],1:[2,6,2,2,7],3:[7,1,7,1,7],6:[7,4,7,5,7]}
 for(const [i,route] of ['360','361','363'].entries()){
  const y=1.662-i*.146
  for(let d=0;d<3;d++)digits[route[d]].forEach((mask,row)=>{
   for(let j=0;j<3;j++)if(mask&(4>>j))line(-.138+.026*d+.0065*j,y-.007*row,.0065,.007,ink)
  })
  line(-.047,y-.012,.167-.021*i,.012,ink)
  line(-.139,y-.046,.278,.006,0xb9623a)
  for(let j=0;j<4;j++)for(let k=0;k<3;k++){
   line(-.138+k*.094,y-.063-.014*j,.053+.007*((k+j+i)%4),.006,0x818884)
  }
 }
}

function stop(g){
 const grey=g.finish(concrete,[.58,0,0],[0,.74,0])
 g.rod([0,-.24,0],[0,.088,0],.123,grey(0x85837b),12)
 g.rod([0,.06,0],[0,2.039,0],.032,metal,10)
 const fine=g.near(80)
 fine.rod([0,.078,0],[0,.116,0],.08,0x4a5659,10)
 for(const y of [.123,1.32,1.61,2.01]){
  fine.rod([0,y-.015,0],[0,y+.015,0],.039,0xbac1bf,10)
  fine.rod([0,y,-.041],[0,y,-.054],.008,0x59615f)
 }
 const board=g.local(0,2.17,0)
 for(const side of [-1,1]){
  const face=board.local(0,0,0,side*Math.PI/2)
  face.quad([-.026,-.13,.2],[.026,-.13,.2],[.026,.13,.2],[-.026,.13,.2],metal)
  board.quad([-.2,.13*side,-.026],[-.2,.13*side,.026],[.2,.13*side,.026],[.2,.13*side,-.026],metal)
  plate(board.local(0,0,side*.026,side<0?Math.PI:0))
 }
 fine.box(0,2.038,0,.145,.021,.05,0x717c7f)
 routeCase(g.local(0,0,0,-Math.PI/2))
}

// A freestanding collection box at the Tveitevegen 3 stop. The precise
// position and construction are estimates. Keep its face unbranded.
function postbox(g){
 const red=0xb63429,lip=0xcb4131,dark=0x78241f
 g.rod([0,-.22,0],[0,.083,0],.133,0x908e84,10)
 g.rod([0,.06,0],[0,.86,0],.045,metal,10)
 g.box(0,.814,0,.34,.064,.22,0x646e70)
 g.box(0,1.145,0,.442,.605,.304,red)
 g.box(0,1.452,.008,.46,.05,.33,lip,0,.07)
 g.box(0,1.126,.155,.4,.514,.021,dark)
 g.box(0,1.126,.168,.389,.501,.016,lip)
 g.box(0,1.305,.18,.336,.047,.015,0x302925)
 g.box(0,1.349,.204,.366,.023,.088,red,0,.23)
 const fine=g.near(80)
 fine.box(0,1.16,.178,.176,.133,.012,dark)
 fine.box(0,1.16,.186,.158,.115,.007,0xdbddcd)
 for(let i=0;i<4;i++)fine.box(-.014,1.187-.019*i,.193,.1-.009*i,.006,.005,0x57534e)
 for(const y of [.944,1.19])fine.rod([-.2,y,.177],[-.2,y+.062,.177],.011,red,8)
 fine.rod([.147,1.043,.17],[.147,1.043,.191],.016,metal,10)
}

// Uncut tufts on the two long edges of the island. Sample the actual
// hillside under each clump, including along the steep downhill end.
function fringe(g,ground,edge,v,side){
 const seed=Math.sin(v*11+side)
 if(seed<-.4)return
 const u=edge-side*(.13+.15*seed),y=ground(u,v)
 for(let j=0;j<7;j++){
  const a=j*2.4+seed,x=Math.cos(a),z=Math.sin(a)
  const b=u+.08*x,f=v+.12*z,h=.08+.06*(1+Math.sin(3.3*a))
  g.tri([b-.023*z,y-.036,f+.023*x],[b+.023*z,y-.036,f-.023*x],
    [b+.073*x,y+h,f+.083*z],j%3?0x828c4d:0xa7a267,[.48,.56,1.17])
 }
}

export function build({x,z,g,height,clearance}){
 // Across and along Gulafjordvegen. The slender grass island and the
 // east-side loop are visible in satellite imagery. Widths are estimates.
 const lane=g.local(x,0,z,-.53)
 const X=(u,v)=>x+u*lane.c+v*lane.s,Z=(u,v)=>z-u*lane.s+v*lane.c
 const ground=(u,v)=>height(X(u,v),Z(u,v))
 const stone=lane.finish(concrete,[2.8,0,0],[0,0,2.8])
 const pavement=stone(0x767774),grit=stone(0x948a76)
 const fine=lane.near(80)
 let previous
 for(let i=0;i<=84;i++){
  const v=-23.5+.5*i,t=Math.abs(v+2.5)
  let rim=3.5
  for(let k=0;k<3;k++)rim+=.41-clearance(X(rim,v),Z(rim,v))
  const bend=Math.max(0,(t-8)/13),outer=rim+(16.38-rim)*(1-bend*bend)
  const half=(3.13+.067*Math.sin(4.68*v))*Math.sqrt(Math.max(0,1-(t/11)**2))
  const center=Math.min((rim+outer)/2,8.49)
  // Two strips meet at the tips. The shoulders slope into the existing
  // meadow. Let the inner edge disappear under the highway gravel lip.
  const rows=[]
  for(const side of [-1,1]){
   const start=side===-1?rim:center+half,end=side===-1?center-half:outer
   if(half>1)fringe(fine,ground,center+side*half,v,side)
   const row=[]
   for(let j=0;j<=10;j++){
    const u=start+(end-start)*j/10
    const island=t<=11&&(side<0?j===10:j===0)
    const verge=t<21&&side>0&&j===10
    const dy=island||verge?-.025:.071+.032*Math.max(0,1-(u-rim)/1.4)
    row.push([u,ground(u,v)+dy,v])
   }
   const prev=previous?.[rows.length]
   const wear=k=>side>0&&t<=13&&(k===3||k===7) ? .85+.04*Math.cos(v+k) : 1
   if(prev)for(let j=0;j<10;j++){
    const shoulder=side>0&&j===9||half>0&&(side<0?j===9:j===0)
    const color=shoulder?grit:pavement
    if(i===1)lane.tri(prev[j],row[j],row[j+1],color)
    else if(i===84)lane.tri(prev[j],row[j],prev[j+1],color)
    else {
     const a=wear(j),b=wear(j+1)
     lane.quad(prev[j],row[j],row[j+1],prev[j+1],color,[a,a,b,b])
    }
   }
   rows.push(row)
  }
  previous=rows
 }
 // Transform OSM stop 6372503512 back into the road frame.
 const u=18.32*lane.c-2.04*lane.s,v=18.32*lane.s+2.04*lane.c
 stop(lane.near(180).local(u,ground(u,v),v))
 postbox(lane.near(180).local(u+.16,ground(u+.16,v+3.2),v+3.2,-Math.PI/2))
}
