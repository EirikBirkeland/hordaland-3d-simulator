import {zinc,concrete,glass} from '../../../village/finishes.js'

const {sin,cos,PI}=Math
const steel=0xa6b0b1,iron=0x465357,chalk=0xdadcd5,oxide=0xa94230,yellow=0xc58d36
const footing={layer:concrete,color:0x81827c},windows=glass(0x34464f)

function pad(g,w,d){
 const h=.45-g.low
 g.box(0,-h/2,0,w,h,d,footing)
}

// An open-ended shell avoids overlapping discs at changes of profile.
function shell(g,lo,hi,a,b,color,n=12){
 const point=(i,r,y)=>[r*cos(i*2*PI/n),y,r*sin(i*2*PI/n)]
 for(let i=0;i<n;i++){
  g.quad(point(i,a,lo),point(i,b,hi),point(i+1,b,hi),point(i+1,a,lo),color)
 }
}

function tank(g,r,h,id){
 const m=g.near(1100),n=20
 g.rod([0,g.low-.6,0],[0,.63,0],r+.65,footing,n)
 shell(g,.63,h,r,r,id%3?chalk:0xbec5bf,n)
 shell(g,h,h+.46,r+.15,r+.15,0x818b8e,n)
 shell(g,h+.46,h+1.44,r,.88,id%2?0xb6bcb9:steel,n)
 g.rod([0,h+1.38,0],[0,h+2.04,0],.94,iron,8)
 // Service walk over a shallow roof, and a stair on one tangent.
 const walk=m.local(0,0,0,id*PI/2)
 walk.rod([0,h+1.61,0],[r,h+.64,0],.29,iron,4)
 walk.rod([r+.35,.2,-r*.7],[r+.35,h+.65,0],.54,steel,4)
 walk.rod([r+.35,1.2,-r*.7],[r+.35,h+1.65,0],.083,yellow,4)
 for(const t of [0,.5,1]){
  const y=.2+(h+.45)*t,z=-r*.7*(1-t)
  walk.rod([r+.35,y,z],[r+.35,y+1,z],.078,yellow,4)
 }
 walk.box(r,h+.64,0,2,.23,2.3,iron)
}

function chimney(g,h){
 pad(g,10,10)
 shell(g,0,h*.67,3.63,2.03,0x9f9c94)
 for(let i=0;i<5;i++){
  const lo=.67+i*.066
  shell(g,h*lo,h*(lo+.066),2.03-i*.08,1.95-i*.08,i%2?chalk:oxide)
 }
 g.rod([0,h-.12,0],[0,h+.37,0],1.74,iron,12)
 for(const y of [.34,.67,.92])g.rod([0,h*y,0],[0,h*y+.34,0],4.6-2.1*y,iron,12)
}

// Different heights break up the profile of the paired columns. Details
// on the galleries and the smaller external runs fade on the far shore.
function towers(g,h){
 pad(g,29,18)
 const m=g.near(1250)
 for(const s of [-1,1]){
  const a=s<0?h:h*.69,x=7.6*s,r=s<0?3.37:2.43
  const f=g.local(x,0,0)
  shell(f,0,5,r+.92,r,iron)
  shell(f,5,a-2,r,r,steel)
  shell(f,a-2,a,r,1.21,0xbac1be)
  f.rod([0,a-.04,0],[0,a+1.36,0],1.25,iron,10)
  for(let y=a-3;y>5;y-=10.4){
   f.rod([0,y,0],[0,y+.38,0],r+1.15,iron,10)
   f.near(1250).rod([0,y+1.11,0],[0,y+1.32,0],r+.15,yellow,10)
  }
  const pipe=r+1.8
  f.rod([0,.2,pipe],[0,a+.61,pipe],.53,0x8b9596)
  f.rod([0,a+.61,pipe],[0,a+.61,0],.53,steel)
  m.box(x,4.02,-5.8,6.73,8.04,3.62,0x718083)
 }
 for(const x of [-1.54,1.54])for(const z of [-2,2])g.box(x,h*.31,z,.43,h*.62,.43,iron)
 for(let y=6;y<h*.62;y+=8){
  g.box(0,y,0,11,.43,4.64,0x68777b)
  for(const z of [-2,2])m.rod([-1.54,y-6,z],[1.54,y,z],.17,iron,4)
 }
}

function hall(g){
 pad(g,45,23)
 const cladding=g.finish(zinc,[4.5,0,0],[0,5,0])(0x909c9e)
 g.box(0,5.8,0,43,11.6,21,cladding)
 g.box(0,11.87,0,44,.56,22,iron)
 for(const s of [-1,1]){
  g.box(0,9.28,s*10.54,41.32,1.86,.12,windows)
  g.box(s*9.6,13,0,6,1.9,3.8,steel)
  for(const x of [-15,-7,1,9])g.box(x,3.6,s*10.62,5.76,7.2,.15,0x59656a)
 }
}

function crane(g){
 pad(g,31,15)
 const gold=0xd09944
 for(const s of [-1,1])for(const t of [-1,1]){
  g.rod([-6+4*s,0,5*t],[-6+2*s,10,2*t],.91,iron,5)
 }
 g.box(-6,10,0,9,1.15,7.31,steel)
 g.box(-7,12.57,0,7,4,6.22,gold)
 g.box(-3.1,13,2.7,2.2,2.61,2.19,windows)
 for(const s of [-1,1]){
  g.rod([-10,14,s*2],[-8,25,0],.46,gold)
  g.rod([-4,14,s*2],[-8,25,0],.46,gold)
  g.rod([-4,14,s*1.5],[14,33,s*.67],.55,gold)
  g.rod([-8,25,0],[14,33,s*.67],.124,iron,4)
 }
 g.rod([14,33,-.84],[14,33,.84],.59,iron)
 g.rod([14,33,0],[14,11,0],.092,iron,4)
 g.box(14,11,0,.88,1.36,.88,yellow)
}

// Interpreted silhouettes grouped around approximate site centres. The factory
// origin is Kartverket SSR 372041. Port and Sløvåg origins are based on
// public maps © OpenStreetMap contributors, https://www.openstreetmap.org/copyright
export function mongstad({lot}){
 function yard(lon,lat,yaw){
  const x=(lon-5.302267)*54440,z=(60.808954-lat)*111420
  const c=cos(yaw),s=sin(yaw)
  return (u,v,w,d,build,...args)=>{
   const f=lot(x+u*c+v*s,z-u*s+v*c,w,d,yaw,47)
   if(f)build(f,...args)
  }
 }
 const refinery=yard(5.03095,60.81768,.42)
 const south=yard(5.03298,60.81129,.42)
 const port=yard(5.03942,60.81547,.42)
 const northBank=yard(5.0729,60.8432,-.21)
 for(const [place,top] of [[refinery,102],[south,76]]){
  place(-65,-44,10,10,chimney,top)
  place(60,58,10,10,chimney,top*.67)
  for(const [i,h] of [43,61,49,35].entries())place(-68+48*i,0,29,18,towers,h)
  for(const x of [-55,13])place(x,57,45,23,hall)
 }
 for(const [place,x,z,r] of [[refinery,-348,119,21],[south,-291,0,16],[northBank,-62,24,13]]){
  const step=2*r+14
  for(let i=0;i<6;i++)place(x+i%3*step,z+Math.floor(i/3)*step,2*r+6,2*r+6,tank,r,16+i%3,i)
 }
 for(const place of [port,northBank]){
  place(-45,-77,45,23,hall)
  place(22,-82,45,23,hall)
  place(-67,-30,31,15,crane)
  place(14,-31,31,15,crane)
 }
}
