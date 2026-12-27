import {cottage,sash} from './cottage.js'
import {parcel} from './town.js'
import {wood,zinc,concrete,glass} from '../../../village/finishes.js'

const white=0xf1eee4,iron=0x414a4c,slate=0x494e52
const stone={layer:concrete,color:0x93918b},sides=[-1,1]
const ground=(g,height,x,z)=>height(g.x+x*g.c+z*g.s,g.z-x*g.s+z*g.c)-g.y

// The risers in front of the east wing descend toward the road shoulder.
function steps(g,height){
 const m=g.near(300),f=g.near(90)
 const run=1.38,landing=1.03,dz=run+landing
 const drop=Math.max(.14,-ground(g,height,0,dz)),n=Math.ceil(drop/.171)
 m.box(0,-.86,landing*.5,1.73,1.69,landing,stone)
 for(let i=0;i<n;i++){
  const top=-.015-drop*(i+1)/n,z=landing+run*(i+.5)/n
  m.box(0,top/2-.88,z,1.73,1.76+top,run/n+.006,stone)
  f.box(0,top-.023,z+run/(2*n),1.755,.048,.055,0xbdb9af)
 }
 for(const s of sides){
  const x=.8*s
  for(const [z,y] of [[.18,0],[landing,0],[dz,-drop]]){
   m.rod([x,y-.17,z],[x,y+.9,z],.032,iron)
   f.box(x,y+.012,z,.132,.025,.12,iron)
  }
  for(const y of [.47,.9]){
   m.rod([x,y,.18],[x,y,landing],.036,iron)
   m.rod([x,y,landing],[x,y-drop,dz],.036,iron)
  }
 }
}

function windowBox(g,x){
 const a=g.near(90).local(x,.65,0)
 a.box(0,0,.21,1.55,.195,.271,0x83523c)
 a.box(0,.089,.21,1.59,.048,.309,0xb07652)
 for(const s of sides)a.box(.48*s,-.114,.155,.061,.076,.314,iron)
 for(let i=0;i<7;i++){
  const u=i*.204-.612
  a.box(u,.146,.22,.23,.134,.18,0x465838,.2*i)
  a.box(u,.244+.03*Math.cos(i),.22,.134,.118,.132,i%3?0xb74a50:white,.73*i)
 }
}

// The 1870s house was altered over time. Keep the asymmetric footprint,
// with the narrow entry wing on the east and a shorter projection uphill.
function ferryHouse(g,height){
 const id=920037987,p=parcel(id),plan=g.local(p.x,0,p.z,p.yaw)
 const wall=0xe5e1d5,floor=p.level+.31
 function part(u,v,w,d,eave,pitch,options={}){
  const {x,z}=plan.local(u,0,v)
  return cottage(g,height,id,{x,z,w,d,eave,pitch,floor,wall,roof:slate,
   windows:false,front:-1,door:null,flue:false,...options})
 }
 const b=part(-1.775,-1.055,10.63,7.73,4.05,.77,{flue:true})
 const front=b.local(0,0,-3.865,Math.PI),back=b.local(0,0,3.865)
 const wing=part(5.295,.936,3.59,3.66,2.65,.46,{door:.42})
 const rear=part(-1.465,3.81,2.23,4.58,2.76,.47,{yaw:p.yaw+Math.PI/2})
 const side=wing.local(.42,0,-1.83,Math.PI)
 steps(side,height)
 for(const x of [-3.47,0,3.47]){
  sash(front,x,1.53,1.51,1.47)
  sash(front,x,3.29,1.08,.581)
  if(x)windowBox(front,x)
 }
 for(const s of sides){
  const end=b.local(s*5.315,0,0,s*Math.PI/2)
  sash(back,s*3.72,1.53,1.11,1.34)
  for(const x of [-1.46,1.46]){
   if(s<0||x>0)sash(end,x,1.51,1.19,1.37)
   sash(end,x,4.43,1.09,1.19)
  }
  sash(rear.local(-1.115,0,0,-Math.PI/2),s*1.06,1.47,1.34,1.2)
 }
 sash(wing.local(1.795,0,0,Math.PI/2),0,1.47,1.1,1.22)
 sash(side,1.4,1.54,.65,.96)
 const m=side.near(300),f=side.near(90)
 m.box(0,2.39,.51,2.12,.1,1.03,iron,0,.13)
 for(const s of sides)m.rod([s*.85,1.8,.067],[s*.85,2.295,.82],.04,white,4)
 f.box(-.94,1.7,.101,.216,.366,.166,iron)
 f.box(-.94,1.7,.185,.176,.267,.129,0xf5d59e)
 // Visible cellar vents where the ground falls away at the road.
 for(const x of [-3.47,0]){
  const t=front.near(300).local(x,-.28,0)
  t.box(0,0,.026,.694,.228,.061,iron)
  for(let k=-3;k<=3;k++)t.near(90).box(.086*k,0,.071,.021,.218,.044,0xaaa598)
 }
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

function hillside(g,height){
 const b=cottage(g,height,920037965,{wall:0xebe7d6,roof:0x975b43,eave:5.25,levels:2,
  pitch:.69,windows:false,door:-1.58})
 const face=b.local(0,0,-4.3,Math.PI),back=b.local(0,0,4.3)
 for(const s of sides){
  const end=b.local(6.75*s,0,0,s*Math.PI/2)
  sash(end,0,6.04,.85,1.01)
  for(const y of [1.45,4.03]){
   for(const x of [1.54,4.92]){
    sash(face,x*s,y,1.49,1.31)
    if(!(y<2&&s<0&&x<2))sash(back,x*s,y,1.16,1.28)
   }
   for(const x of [-1.81,1.81])sash(end,x,y,1.2,1.33)
  }
 }
 const balcony=face.local(0,2.66,0)
 gallery(balcony,height,5.86,1.57,white)
 balcony.box(0,1.036,.069,.957,2.072,.096,white)
 sash(balcony.local(0,0,.094),0,1.267,.746,1.34)
 const cabin=cottage(g,height,920037981,{wall:0x784b37,trim:0xe4d6b9,
  roof:0x4e5150,front:-1,door:1.24,bays:4,eave:2.51,pitch:.47})
 gallery(cabin.local(0,0,-3.065,Math.PI),height,7.8,1.89,0x85604a,true)
}

function outbuildings(g,height){
 const barn=cottage(g,height,920037989,{wall:0x994138,roof:0x646665,flue:false,
  eave:2.6,pitch:.78,windows:false,door:null})
 const door=barn.local(0,0,-2.375,Math.PI)
 const planks=barn.finish(wood,[3.38,0,0],[0,3.15,0])(0x673931)
 door.box(0,1.135,.043,2.76,2.27,.093,0x342722)
 for(const s of sides){
  const leaf=door.near(300).local(s*.644,0,.094)
  leaf.box(0,1.11,0,1.262,2.22,.08,planks)
  for(const y of [.28,1.92])leaf.box(0,y,.057,1.22,.121,.078,0x8c5440)
  leaf.box(0,1.1,.059,.119,1.87,.078,0x8c5440,0,0,s*.591)
  leaf.near(90).box(-s*.139,1.1,.114,.051,.249,.069,iron)
  sash(barn.local(s*2.695,0,0,s*Math.PI/2),0,1.72,.853,.773)
 }
 // A low mechanical building with two broad doors and louvred vents.
 const plant=cottage(g,height,920038328,{wall:0x868a7b,roof:0x414a4c,trim:0x4e5351,
  flue:false,eave:3.96,pitch:.24,windows:false,door:null})
 const face=plant.local(0,0,-4.89,Math.PI)
 const metal=plant.finish(zinc,[3.24,0,0],[0,3,0])(0x626b6b)
 for(const x of [-3.89,.04]){
  face.box(x,1.649,.056,3.52,3.298,.12,iron)
  const m=face.near(300)
  for(let j=0;j<8;j++)m.box(x,.2+j*.398,.112,3.26,.379,.07,metal)
  for(const i of [-1,0,1])m.box(x+i*.983,2.19,.158,.878,.267,.044,glass(0x33464d))
 }
 face.box(4.26,1.09,.065,1.25,2.18,.082,iron)
 face.near(90).box(4.71,1.04,.136,.075,.216,.071,0xc1c4ba)
 for(const s of sides){
  const end=plant.local(s*6.505,0,0,s*Math.PI/2)
  for(const x of [-2.1,2.1]){
   end.box(x,2.392,.044,2.38,1.67,.12,0x2c3433)
   for(let j=0;j<9;j++)end.near(300).box(x,1.646+j*.185,.148,2.284,.083,.168,0x718181,0,.5)
  }
 }
}

export function east({g,height}){
 ferryHouse(g,height)
 hillside(g,height)
 outbuildings(g,height)
}
