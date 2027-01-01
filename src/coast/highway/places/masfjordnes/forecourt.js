import {concrete} from '../../../village/finishes.js'
import {cars} from '../../../village/cars.js'
import {parcel} from './town.js'
import {laneLevel} from './civic-land.js'

const stone=color=>({layer:concrete,color}),steel=0x929998,iron=0x484e50
const paving=stone(0xaaa69c),face=stone(0x827e74),asphalt=stone(0x7a7975)

// The road across the lot is the short western arm of Austfjordvegen
// (OSM 1385449695). Retain the bend at the water and flare to meet Fv570.
function parking(g,height){
 const mid=g.near(300),fine=g.near(90)
 const grade=x=>laneLevel(x)+.113
 const rows=[[-145,1025.1,1029.4],[-137,1027.8,1036.5],[-133.6,1028.3,1036.5],
  [-126.46,1027.7,1036.5],[-118.2,1025.9,1036.5],[-114.3,1025.3,1032.1],
  [-111,1024.4,1030.5],[-109,1023.8,1029.9],[-107,1023.2,1029.5]]
 let prev
 for(const [x,a,b] of rows){
  const p=[a,(a+b)*.5,b].map(z=>[x,x> -111?height(x,z)+.095:Math.max(grade(x),height(x,z)+.088),z])
  if(prev){
   for(let i=0;i<2;i++)g.quad(prev[i],prev[i+1],p[i+1],p[i],asphalt)
   for(const i of [0,2]){
    const q=p[i],r=prev[i]
    g.quad(q,r,[r[0],r[1]-1.4,r[2]],[q[0],q[1]-1.4,q[2]],face)
   }
  }
  prev=p
 }
 // The last course terminates just under the half-metre gravel shoulder,
 // on the two different tangents either side of the through-road bend.
 const join=[[-106.17,1021.8],[-104.94,1025.33],[-103.42,1029.48]]
  .map(([x,z])=>[x,height(x,z)+.078,z])
 for(let i=0;i<2;i++)g.quad(prev[i],prev[i+1],join[i+1],join[i],asphalt)
 for(let i=0;i<=6;i++){
  const x=-135.5+i*2.6,y=grade(x)
  fine.box(x,y+.012,1034.1,.09,.014,4.38,0xdddcc8)
  if(i<6)mid.box(x+1.3,grade(x+1.3)+.064,1036.39,2.58,.216,.19,paving,0,0,.042)
 }
 const spaces=[[-134.2,0],[-126.4,Math.PI]]
 cars({g:mid,ctx:{blocks:[]},parking:spaces.map(([x,yaw])=>({x,y:grade(x),z:1033.74,yaw,height:grade}))})
 for(const x of [-133.4,-129.55]){
  const z=1037.48,b=g.local(x,height(x,z),z)
  b.box(0,.045,0,.56,.36,.56,paving)
  b.rod([0,.13,0],[0,10.72,0],.057,0xe7e7e1,7)
  b.near(300).rod([0,10.69,0],[0,10.82,0],.093,0xafa372,8)
  const f=b.near(90)
  f.box(0,.35,0,.181,.59,.138,steel)
  f.rod([.096,1.4,0],[.082,10.75,0],.009,0xc8c8c2,4)
 }
}

function northSteps(b){
 const close=b.near(90),mid=b.near(300)
 // Two flights with an intermediate landing against the north gable.
 const steps=24,rise=4.11/steps
 const edge=i=>-10.06+i*.271+(i>=12?.87:0)
 const top=i=>7.2-i*rise
 for(let i=0;i<steps;i++){
  const a=edge(i),d=edge(i+1)-a,y=top(i+1)
  b.box(-25.92,(y+2.68)/2,a+d*.5,2.14,y-2.68,d+.002,face)
  close.box(-25.92,y,a+.028,2.13,.011,.056,0xc4c1b2)
 }
 for(const x of [-26.91,-24.97]){
  for(const i of [0,4,8,12,16,20,24]){
   const z=edge(i),y=top(i)
   mid.rod([x,y-.27,z],[x,y+.97,z],.033,iron)
   if(i<24)for(const h of [.5,.97])mid.rod([x,y+h,z],[x,top(i+4)+h,edge(i+4)],.034,iron)
  }
 }
 for(const z of [-14.5,-13,-11.5,-10.06])mid.rod([-26.91,7.2,z],[-26.91,8.17,z],.035,iron)
 for(const h of [7.69,8.17])mid.rod([-26.91,h,-14.5],[-26.91,h,-10.06],.036,iron)
 const bin=mid.local(-17.32,7.2,-10.61,.16)
 bin.box(0,.525,0,.595,.843,.614,0x343b39)
 bin.box(.01,.98,0,.65,.111,.684,0x272c2a)
 for(const s of [-1,1])bin.rod([s*.25,.105,.21],[s*.339,.105,.21],.102,0x212423,9)
 bin.near(90).box(0,.73,-.312,.18,.1,.017,0xbdc1b3)
}

const outside=x=>Math.max(-14.82,-12.35+.14*x)
function terrace(b){
 const mid=b.near(300),fine=b.near(90)
 for(const [u,v] of [[-27,-17.64],[-17.64,3.94]]){
  const a=[u,7.2,outside(u)],d=[v,7.2,outside(v)]
  b.quad(a,[u,7.2,-10.04],[v,7.2,-10.04],d,paving)
  b.quad(d,[v,2.7,d[2]],[u,2.7,a[2]],a,face,[1,.56,.56,1])
  const wall=b.local(u,7.2,a[2],-Math.atan2(d[2]-a[2],v-u))
  const length=Math.hypot(v-u,d[2]-a[2])
  wall.box(length/2,0,0,length,.174,.22,stone(0xb2ac9e))
  const n=Math.round(length/1.16)
  for(let i=0;i<n;i++){
   const x=length*(i+.5)/n
   mid.box(x,-1.48,-.028,length/n-.028,2.89,.121,stone([0x8e8d84,0x80827d,0x85877c][i%3]))
   fine.box(x,-.17,-.096,.072,.071,.018,0x474a43)
  }
 }
 for(const x of [-27,3.94])b.quad([x,7.2,outside(x)],[x,2.7,outside(x)],[x,2.7,-10.04],[x,7.2,-10.04],face)
 // Large rectangular paving units, staggered transverse joints.
 for(let i=0;i<8;i++){
  const z=-10.15-i*.53,x=Math.min(3.94,(z+12.35)/.14)
  if(x> -27)fine.box((x-27)/2,7.204,z,x+27,.009,.015,0x827f77)
  for(let j=-26.85+.45*(i%2);j<x;j+=.9){
   const d=Math.min(z-outside(j),.53)
   if(d>0)fine.quad([j-.006,7.209,z],[j+.006,7.209,z],[j+.006,7.209,z-d],[j-.006,7.209,z-d],0x918c81)
  }
 }
 // Clipped shrubs follow the edge, with minor differences in the crown.
 for(let i=0;i<29;i++){
  const x=-17.6+i*.704,z=outside(x)+.36
  const h=.51+.072*Math.sin(i*11.3)
  mid.box(x,7.2+h*.48,z,.754,h,.705,0x465833,-.14)
  for(let k=0;k<3;k++){
   const t=i*3+k
   fine.box(x+(k-1)*.233,7.2+h*.85,z+.103*Math.sin(t),.47,.21,.616,
    [0x657738,0x54682e,0x687a40,0x577039][t%4],.53*Math.sin(t*2),.11*Math.sin(t),.15*Math.cos(t))
  }
 }
}

function barrier(g,height){
 const yaw=-Math.atan2(37.6,13.5)
 const b=g.local(-102,0,1024.4,yaw).local(0,0,3.59)
 const mid=b.near(300),fine=b.near(90)
 // Timber posts, metal beam with twin pressed ribs and dark fixings.
 for(let i=0;i<=12;i++){
  const x=12.5+i*2.15,y=3.8+x*.08261,p=b.local(x,0,0)
  const h=height(p.x,p.z)
  mid.box(x,(y+h)/2+.22,0,.169,y-h+1.02,.172,0x756552)
  fine.box(x,y+.591,-.183,.053,.053,.032,iron)
 }
 const section=[[-.094,.417],[-.175,.46],[-.175,.516],[-.096,.57],[-.175,.63],[-.175,.685],[-.094,.723]]
 for(let i=1;i<section.length;i++){
  const p=(j,x)=>[x,3.8+x*.08261+section[j][1],section[j][0]]
  mid.quad(p(i,12.35),p(i-1,12.35),p(i-1,38.41),p(i,38.41),steel)
 }
}

// Galvanised spiral fire escape on the roadside dormer. The landing
// crosses the break in the tile skirt at u=17.86 on the south wing.
function escapeStair(b,height){
 const pole=b.local(18.4,0,-4.89,Math.PI)
 const low=height(pole.x,pole.z)+.045,top=7.32+3.844
 const m=pole.near(300),f=pole.near(90),n=22,r=1.02
 const rise=(top-low)/n,turn=2*Math.PI/n
 const at=(i,d,y)=>[Math.cos(turn*i)*d,y,-Math.sin(turn*i)*d]
 const steel=0x929ea0
 pole.box(0,low-.171,0,2.29,.343,2.25,paving)
 pole.rod([0,low-.11,0],[0,top+1,0],.085,steel,8)
 // Full-width top platform and guard with vertical pickets.
 pole.box(.54,top-.061,-.672,1.122,.122,1.365,steel)
 for(const s of [-1,1]){
  for(let i=0;i<10;i++)(i%3?f:m).box(.54+s*.539,top+.5,-1.286+i*.14,.033,1.028,.033,steel)
  m.box(.54+.539*s,top+1,-.653,.047,.049,1.334,steel)
 }
 for(let i=0;i<n;i++){
  const y=low+(i+1)*rise
  const a=at(i,r,y),c=at(i+1,r,y)
  m.quad(at(i,.068,y),a,c,at(i+1,.068,y),steel)
  m.quad(a,c,at(i+1,r,y-.073),at(i,r,y-.073),0x677478)
  m.rod(at(i,r,y-.057),at(i,r,y+1),.017,steel,4)
  m.rod(at(i,r,y+1-rise),at(i+1,r,y+1),.025,iron,5)
  for(const t of [.33,.66])f.rod(at(i+t,r,y),at(i+t,r,y+1+(t-1)*rise),.012,steel,4)
  f.rod(at(i,.096,y-.023),at(i,r,y-.023),.029,0x687579,4)
 }
}

// Low louvred vent with a ribbed metal cap next to the circular tower.
function vent(b,height){
 const p=b.local(8.68,0,-6.72),g=p.near(300).local(0,height(p.x,p.z),0)
 g.box(0,.025,0,1.68,.57,2.12,face)
 g.box(0,.365,0,1.622,.177,2.057,steel)
 for(const s of [-1,1]){
  g.box(.447*s,.597,0,1.017,.062,2.269,iron,0,0,-s*.418)
  g.tri([-.871,.407,s*1.048],[.871,.407,s*1.048],[0,.795,s*1.048],steel)
  for(let i=0;i<3;i++)g.near(90).box(0,.314+.051*i,s*1.045,1.519,.017,.062,iron)
  for(let i=0;i<18;i++)g.near(90).box(.447*s,.633,-1.066+i*.125,1.013,.031,.026,0x666e71,0,0,-s*.418)
 }
}

export function forecourt({g,height}){
 parking(g,height)
 const site=parcel(677827292)
 const b=g.local(site.x,0,site.z,site.yaw)
 terrace(b)
 northSteps(b)
 escapeStair(b,height)
 vent(b,height)
 barrier(g,height)
}
