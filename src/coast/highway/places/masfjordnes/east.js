import {cottage,sash} from './cottage.js'
import {parcel} from './town.js'
import {wood,zinc,concrete,glass,tiles} from '../../../village/finishes.js'

const white=0xf1eee4,iron=0x414a4c,slate=0x383e42
const stone={layer:concrete,color:0x93918b},sides=[-1,1]
const ground=(g,height,x,z)=>height(g.x+x*g.c+z*g.s,g.z-x*g.s+z*g.c)-g.y

// The ferry-house windows have a high transom and two or three lights.
// The openings in the exposed basement have dark masonry reveals.
function lights(g,x,y,w,h,n,below=false){
 const b=g.local(x,y,0),m=b.near(300),f=b.near(90)
 const trim=below?0x323c3f:white
 b.quad([-w/2,-h/2,.056],[w/2,-h/2,.056],[w/2,h/2,.056],[-w/2,h/2,.056],
  glass(below?0x2d4148:0x425664),[.62,.65,1.27,1.25])
 for(const s of sides){
  m.box(s*(w/2+.045),below?0:-.045,.055,.09,h+(below?.17:.29),.11,trim)
  m.box(0,s*(h/2+.045),.055,w,.09,.11,trim)
 }
 for(let i=1;i<n;i++){
  const u=w*(i/n-.5)
  m.quad([u-.022,-h/2,.085],[u+.022,-h/2,.085],[u+.022,h/2,.085],[u-.022,h/2,.085],trim)
 }
 if(!below){
  const y=h*.19
  m.quad([-w/2,y-.023,.088],[w/2,y-.023,.088],[w/2,y+.023,.088],[-w/2,y+.023,.088],trim)
  f.box(0,h/2+.12,.081,w+.34,.067,.175,white)
  f.box(0,-h/2-.084,.075,w+.2,.071,.159,white)
  for(const s of sides)f.box(s*(w/2+.117),h/2-.037,.064,.054,.239,.109,0xe3d3b7)
 }
}

// The trimmed hedge follows the road and stops at a pair of iron gates
// opposite the path along the west gable. Keep the driveway clear.
function ferryGarden(g,height){
 const a=g.near(300).local(112.6,0,937.54,-.072)
 for(let i=0;i<12;i++){
  const x=(i-5.5)*1.3,y=ground(a,height,x,0)
  a.box(x,y+.56,0,1.33,1.53+.034*Math.cos(i*1.4),.79,i%3?0x59652e:0x57612f)
  a.near(90).box(x,y+.91,-.32,1.32,.71,.21,0x4d5d2c,.028*Math.sin(i*2))
 }
 const gate=a.local(-9.11,ground(a,height,-9.11,0),0)
 for(const s of sides){
  gate.box(s*1.3,.42,0,.084,1.24,.082,iron)
  for(const y of [.13,.83,.99])gate.box(s*.65,y,0,1.25,.031,.033,iron)
  for(let i=0;i<=8;i++)gate.near(90).box(s*(.033+.15*i),.56,0,.021,.87,.025,iron)
 }
}

function ferryHouse(g,height){
 const id=920037987,p=parcel(id),plan=g.local(p.x,0,p.z,p.yaw)
 function part(u,v,w,d,floor,eave,pitch,options={}){
  const {x,z}=plan.local(u,0,v)
  return cottage(g,height,id,{x,z,w,d,eave,pitch,floor,wall:0xf2eee4,roof:slate,
   windows:false,door:null,flue:false,...options})
 }
 // At the landing the verge is only about +2 m. The uphill side of the
 // house has a much smaller exposed foundation than the ferry elevation.
 const b=part(-1.77,-1.05,10.63,7.74,p.level+1.25,3.19,.81)
 const front=b.local(0,0,-3.87,Math.PI),back=b.local(0,0,3.87)
 const m=front.near(300)
 m.box(0,.038,.055,10.42,.19,.116,0xceb891)
 m.box(0,2.96,.055,10.42,.215,.12,0xe8d4ae)
 lights(front,-2.65,1.59,1.38,1.13,2)
 lights(front,2.15,1.59,1.96,1.21,3)
 for(const [x,w,n] of [[-2.65,1.5,3],[.07,.8,2],[2.47,1.38,3]])lights(front,x,-.93,w,1.12,n,true)
 for(const s of sides){
  const end=b.local(s*5.315,0,0,s*Math.PI/2)
  for(const x of [-1.14,1.14])lights(end,x,3.85,.89,1.08,2)
  if(s<0)for(const x of [-1.57,1.57])lights(end,x,1.57,1.16,1.21,2)
  else lights(end,1.91,-.93,1.26,1.12,2,true)
  lights(back,s*3.72,1.54,1.11,1.26,2)
 }
 // Road survey shows a near-centre stack and a completely blank low
 // wing facing the ferry. The entrance is sheltered on the garden side.
 const flue=b.local(-.62,3.19+3.87*.81,0)
 flue.box(0,.28,0,.5,1.19,.54,0x653e32)
 flue.near(300).box(0,.89,0,.63,.075,.66,iron)
 flue.near(90).box(0,.96,0,.47,.068,.51,0x242728)
 part(5.31,.92,3.56,3.63,p.level+.16,2.31,.66,{door:.05})
 const rear=part(-1.46,3.8,2.25,4.57,p.level+.27,2.69,.5,{yaw:p.yaw+Math.PI/2})
 for(const s of sides)lights(rear.local(-1.125,0,0,-Math.PI/2),s*1.06,1.47,1.34,1.2,2)
 ferryGarden(g,height)
}

// Paint the elevated gallery in a lighter shade than the deck underneath.
function gallery(g,height,w,d,paint,access=false){
 const m=g.near(300),f=g.near(90)
 const floor=g.finish(wood,[3.4,0,0],[0,0,3])(0x97816b)
 g.box(0,-.113,d/2,w,.19,d,floor)
 m.box(0,-.115,d,w+.072,.208,.097,paint)
 for(const s of sides){
  const x=s*(w/2-.064)
  if(access&&s<0){
   m.box(-w/2-.205,-.317,d*.46,.41,.43,1.38,stone)
   m.box(-w/2-.205,-.094,d*.46,.437,.051,1.44,floor)
   continue
  }
  m.box(x,.47,.084,.096,.99,.096,paint)
  for(const y of [.124,.93])m.box(x,y,d/2,.093,.081,d,paint)
  for(let i=1;i<10;i++)f.box(x,.49,i*d/10,.037,.83,.048,paint)
 }
 const count=Math.ceil(w/2.2)
 for(let i=0;i<=count;i++){
  const x=(i/count-.5)*(w-.128),z=d-.057
  m.box(x,.458,z,.109,1.065,.109,paint)
  const bottom=ground(g,height,x,z)-.27
  g.box(x,bottom/2-.086,z,.154,-bottom-.172,.154,paint)
  if(i)for(let j=1;j<12;j++)f.box(x-j*(w-.128)/(12*count),.49,z,.053,.83,.036,paint)
 }
 for(const y of [.124,.93])m.box(0,y,d-.057,w,.081,.092,paint)
}

// Cross gable over the middle of the broad front gallery. Let each
// plane run just into the long roof, following its intersection line.
function frontGable(b,peak,wall){
 const g=b.local(0,0,-4.81,Math.PI),span=2.04,edge=peak-1.52
 const paint=g.finish(wood,[0,3.84,0],[4,0,0])(wall)
 g.quad([-span,4.53,0],[span,4.53,0],[span,edge,0],[-span,edge,0],paint)
 g.quad([-span,4.53,-.51],[span,4.53,-.51],[span,4.53,0],[-span,4.53,0],0xa6a398)
 g.tri([-span,edge,0],[span,edge,0],[0,peak,0],paint)
 for(const s of sides){
  const x=s*span
  const cheek=[[x,4.53,0],[x,4.53,-2.73],[x,edge,-2.73],[x,edge,0]]
  g.quad(...(s>0?cheek:cheek.reverse()),paint)
  const plane=g.local(0,0,0,s*Math.PI/2)
  const a=[-.32*s,peak+.18,0],d=[4.81*s,peak+.18,0]
  const c=[2.58*s,edge+.014,span+.22],e=[-.32*s,edge+.014,span+.22]
  const roof=plane.finish(tiles,[4.38,0,0],[0,0,3.22])(slate)
  if(s>0)plane.quad(a,e,c,d,roof)
  else plane.quad(d,c,e,a,roof)
  const fascia=[a,[a[0],peak-.02,0],[e[0],edge-.186,e[2]],e]
  plane.quad(...(s>0?fascia:fascia.reverse()),white)
  const under=[a,e,c,d].map(([u,v,w])=>[u,v-.2,w])
  plane.quad(...(s<0?under:under.reverse()),0xb4aea1)
  plane.near(300).box(1.13*s,edge-.076,span+.22,2.9,.18,.075,iron)
 }
 lights(g,0,5.58,1.21,1.51,2)
}

function hillside(g,height){
 const wall=0x64625b
 const b=cottage(g,height,920037965,{wall,roof:slate,eave:4.83,levels:2,
  pitch:.705,windows:false,door:-1.58,flue:false})
 const face=b.local(0,0,-4.3,Math.PI),back=b.local(0,0,4.3)
 for(const s of sides){
  const end=b.local(6.75*s,0,0,s*Math.PI/2)
  lights(end,0,5.77,1.29,1.21,2)
  for(const y of [1.24,3.71]){
   for(const x of [1.54,4.92]){
    if(y<2||x>2)lights(face,x*s,y,x>2?1.81:1.25,1.22,2)
    if(!(y<2&&s<0&&x<2))sash(back,x*s,y,1.16,1.28)
   }
   for(const x of [-1.81,1.81])sash(end,x,y,1.2,1.23)
  }
 }
 frontGable(b,4.83+4.3*.705,wall)
 const balcony=face.local(0,2.45,0)
 gallery(balcony,height,12.97,2.05,0xb3ac97)
 balcony.box(0,1.036,.069,.957,2.072,.096,white)
 lights(balcony.local(0,0,.094),0,1.267,.746,1.34,1)
 for(const s of sides)lights(balcony,1.71*s,1.25,1.28,1.27,2)
 for(let i=-3;i<=3;i++)for(const s of sides){
  if(s*i===3)continue
  const x=i*(12.97-.128)/6
  balcony.near(300).rod([x,-.81,1.993],[x+s*.64,-.18,1.993],.055,0xb3ac97,4)
 }
 const cabin=cottage(g,height,920037981,{wall:0x784b37,trim:0xe4d6b9,
  roof:0x4e5150,front:-1,door:1.24,bays:4,eave:2.95,pitch:.392,flue:false})
 const stack=cabin.local(0,2.95+3.065*.392,0)
 stack.box(0,.24,0,.48,1.1,.49,0xe3dfce)
 stack.near(300).box(0,.83,0,.58,.087,.6,iron)
 gallery(cabin.local(0,0,-3.065,Math.PI),height,7.8,1.89,0x85604a,true)
}

function outbuildings(g,height){
 // The small shed's ridge runs across the short dimension in the
 // surface model. Keep its braced doors at the downhill gable.
 const p=parcel(920037989)
 const barn=cottage(g,height,p.id,{yaw:p.yaw+Math.PI/2,w:p.d,d:p.w,wall:0x994138,roof:0x646665,flue:false,
  eave:1.99,pitch:.44,windows:false,door:null})
 const door=barn.local(2.375,0,0,Math.PI/2)
 const planks=barn.finish(wood,[3.38,0,0],[0,3.15,0])(0x673931)
 door.box(0,1.135,.043,2.76,2.27,.093,0x342722)
 for(const s of sides){
  const leaf=door.near(300).local(s*.644,0,.094)
  leaf.box(0,1.11,0,1.262,2.22,.08,planks)
  for(const y of [.28,1.92])leaf.box(0,y,.057,1.22,.121,.078,0x8c5440)
  leaf.box(0,1.1,.059,.119,1.87,.078,0x8c5440,0,0,s*.591)
  leaf.near(90).box(-s*.139,1.1,.114,.051,.249,.069,iron)
  sash(barn.local(0,0,s*2.695,s<0?Math.PI:0),0,1.29,.853,.773)
 }
 // A low mechanical building with two broad doors and louvred vents.
 const plant=cottage(g,height,920038328,{wall:0x868a7b,roof:0x414a4c,trim:0x4e5351,
  flue:false,eave:2.31,pitch:.69,windows:false,door:null})
 const face=plant.local(0,0,-4.89,Math.PI)
 const metal=plant.finish(zinc,[3.24,0,0],[0,3,0])(0x626b6b)
 for(const x of [-3.89,.04]){
  face.box(x,1.045,.056,3.52,2.09,.12,iron)
  const m=face.near(300)
  for(let j=0;j<6;j++)m.box(x,.18+j*.34,.112,3.26,.322,.07,metal)
  for(const i of [-1,0,1])m.box(x+i*.983,1.54,.158,.878,.267,.044,glass(0x33464d))
 }
 face.box(4.26,1.025,.065,1.25,2.05,.082,iron)
 face.near(90).box(4.71,1.04,.136,.075,.216,.071,0xc1c4ba)
 for(const s of sides){
  const end=plant.local(s*6.505,0,0,s*Math.PI/2)
  for(const x of [-2.1,2.1]){
   end.box(x,1.477,.044,2.38,1.31,.12,0x2c3433)
   for(let j=0;j<7;j++)end.near(300).box(x,.922+j*.185,.148,2.284,.083,.168,0x718181,0,.5)
  }
 }
}

export function east({g,height}){
 ferryHouse(g,height)
 hillside(g,height)
 outbuildings(g,height)
}
