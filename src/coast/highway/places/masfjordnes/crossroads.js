import {wood,tiles,concrete,glass} from '../../../village/finishes.js'
import {parcel} from './town.js'
import {cottage,sash} from './cottage.js'

const {PI,ceil,hypot,atan2}=Math
const pair=[-1,1],cream=0xf3eee0,iron=0x363d3e,slate=0x515556,green=0x496054
const stone=color=>({layer:concrete,color})

// Nested wings keep the same absolute floor as the house they join.
function wing(g,height,id,x,z,turn,options){
 const b=parcel(id)
 return cottage(g,height,id,{
  x:b.x+b.c*x+b.s*z,z:b.z-b.s*x+b.c*z,yaw:b.yaw+turn,
  door:null,windows:false,flue:false,...options
 })
}

function steps(g,height,width,run){
 const tip=g.local(0,0,run),rise=g.y-height(tip.x,tip.z)
 const n=Math.max(1,ceil(rise/.18)),m=g.near(300)
 for(let i=0;i<n;i++){
  const y=-i*rise/n,base=Math.min(-rise,-.1)-.48
  m.box(0,(y+base)/2,run*(i+.5)/n,width,y-base,run/n,stone(0xa49e92))
 }
}

// Small porch with a wind screen, looking down over the road.
function uphill(g,height){
 const b=cottage(g,height,677827300,{levels:2,wall:0xe8e5d7,roof:0x994b39,
  trim:cream,pitch:.77,front:-1,floor:8.16})
 const p=b.local(0,0,-4.315,PI),m=p.near(300),f=p.near(90)
 const depth=1.43,span=1.18
 p.box(0,-.135,depth/2,2.53,.2,depth,stone(0x98978b))
 p.box(0,2.51,.73,2.79,.156,1.77,slate,0,.166)
 for(const s of pair){
  m.box(s*span,1.157,1.34,.124,2.43,.124,cream)
  const foot=p.local(s*span,0,1.34),low=height(foot.x,foot.z)-foot.y-.25
  m.box(s*span,low/2,1.34,.204,-low,.204,stone(0x888579))
  if(s>0)continue
  m.box(s*span,.62,.73,.082,1.31,depth,green)
  m.box(s*span,1.89,.63,.048,1.19,1.22,glass(0x677c80))
  for(const z of [.05,.63,1.22])f.box(s*span,1.87,z,.089,1.24,.05,cream)
  for(const y of [1.28,1.82,2.39])f.box(s*span,y,.63,.1,.06,1.27,cream)
 }
 m.box(0,2.34,1.602,2.79,.18,.085,cream)
 const stair=p.local(1.265,-.035,.707,PI/2)
 steps(stair,height,1.19,3.7)
 const foot=stair.local(0,0,3.7),dy=height(foot.x,foot.z)-foot.y
 for(const s of pair){
  const r=stair.near(300).local(.59*s,0,0)
  r.rod([0,.93,0],[0,dy+.93,3.7],.043,green)
  for(const t of [0,.5,1])r.box(0,dy*t+.404,t*3.7,.076,1.09,.076,cream)
 }
 m.box(0,.91,1.34,2.38,.084,.109,green)
 for(let i=-6;i<=6;i++)f.box(.17*i,.434,1.34,.061,.865,.061,cream)
}

// The dyer's residence shares its east wall with the works. The short
// projecting porch on the opposite end is offset towards the hillside.
function residence(g,height){
 const wall=0xebb953,floor=4.32
 const b=cottage(g,height,677827301,{w:11.4,d:8.93,levels:2,wall,pitch:.79,
  eave:5.57,roof:slate,door:null,windows:false,floor})
 const road=b.local(0,0,-4.465,PI),rear=b.local(0,0,4.465)
 for(const x of [-4.27,-1.45,1.45,4.27]){
  sash(road,x,4.07,1.09,1.56,cream)
  if(x<4)sash(road,x,1.4,1.09,1.4,cream)
  for(const y of [1.46,4.09])sash(rear,x,y,1.22,1.41)
 }
 const door=road.local(4.27,0,0)
 door.box(0,1.06,.043,1.21,2.12,.08,cream)
 door.near(300).box(0,1.025,.09,1.04,2.05,.066,green)
 sash(door.local(0,0,.08),0,1.52,.69,.57)
 for(const s of pair)door.near(90).box(.213*s,.615,.142,.351,.817,.052,0x3a5043)
 steps(door,height,1.37,.48)
 const west=b.local(-5.7,0,0,-PI/2)
 for(const x of [-2.07,2.07])sash(west,x,4.04,1.05,1.5)
 sash(west,-2.07,1.41,1.04,1.38)
 sash(west,0,6.8,1.16,1.25)
 const porch=wing(g,height,677827301,-5.56,2.09,0,{w:2.64,d:3.02,
  floor,eave:2.67,pitch:.62,wall,roof:slate})
 sash(porch.local(-1.32,0,0,-PI/2),0,1.45,1.74,1.19)
 // Narrow return under the taller roof bridges the unequal gables.
 const joint=b.local(6.27,0,-.42)
 joint.box(0,2.33,0,1.25,4.66,6.74,joint.finish(wood,[0,3.83,0],[4,0,0])(wall))
 joint.box(0,4.71,0,1.41,.18,7.06,slate)
 joint.box(0,-.3,0,1.25,.6,6.75,stone(0x8a8176))
 sash(joint.local(0,0,-3.37,PI),0,1.34,.61,1.15)
}

function chimney(g){
 // Tapered brickwork with a corbelled head. The flue is no longer in use.
 const m=g.near(300),f=g.near(90)
 for(let i=0;i<4;i++){
  const face=g.local(0,0,0,i*PI/2),brick=face.near(90)
  const corner=(s,y,z=.78-.025*(y-3))=>[s*z,y,z]
  face.quad(corner(-1,3),corner(1,3),corner(1,13),corner(-1,13),
   stone(0xa3573c),[.7,.93,.66,.57])
  for(let j=0;j<58;j++){
   const y=5.85+.12*j,r=.78-.025*(y-3)+.006
   brick.quad([-r,y,r],[r,y,r],[r,y+.011,r],[-r,y+.011,r],0x764333)
   for(let x=-r+.16+.16*(j%2);x<r-.06;x+=.32)
    brick.quad([x,y+.011,r],[x+.012,y+.011,r],[x+.012,y+.12,r-.003],[x,y+.12,r-.003],0x763e2e)
  }
 }
 for(const y of [7.51,10.21,12.69]){
  const d=1.6-.05*(y-3)
  m.box(0,y,0,d,.065,d,iron)
 }
 g.box(0,13.012,0,1.164,.171,1.164,0x7b4031)
 g.box(0,13.176,0,1.28,.16,1.28,0x8d4731)
 m.box(0,13.304,0,1.32,.101,1.32,stone(0x68564c))
 f.box(0,13.361,0,.83,.02,.83,0x302827)
}

// Kvamsdals fargeri. The lane cuts across the east end, so the wall
// and roof both turn through two oblique bays instead of squaring off.
function works(g,height){
 const {x,z,yaw}=parcel(920037738),floor=4.41
 const b=g.local(x,floor,z,yaw),m=b.near(300),fine=b.near(90)
 const front=[[-8.43,-3.64],[2.47,-3.64],[2.5,-3.29],[4.52,-3.29],[6.4,-2.33],[8.46,-.8]]
 const line=[...front,[8.46,0],[8.46,3.64],[-8.43,3.64],[-8.43,0],front[0]]
 const peak=6.48,roof=z=>peak-.66*Math.abs(z),base=2.38
 const wall=0xeeeada
 for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[X,Z]=line[i],a=roof(z),c=roof(Z)
  const run=hypot(X-x,Z-z),angle=atan2(z-Z,X-x)
  const side=b.local((x+X)/2,0,(z+Z)/2,angle+PI)
  const boards=side.finish(wood,[0,3.68,0],[3.92,0,0])(wall)
  b.quad([x,-.85,z],[X,-.85,Z],[X,base,Z],[x,base,z],
   stone(0xc9c1ad),[.42,.4,.96,.93])
  b.quad([x,base,z],[X,base,Z],[X,c,Z],[x,a,z],boards,[.98,.99,.73,.73])
  side.near(300).box(0,base,.035,run,.113,.095,cream)
  if(i===1||i===8){
   for(const u of (i===1?[-4.28,-2.13,0,2.13,4.28]:[-6,-3,0,3,6])){
    if(i===1&&u===-2.13){
     const door=side.local(u,0,0)
     door.box(0,1.094,.045,1.58,2.188,.09,cream)
     for(const s of pair)door.near(300).box(.357*s,1.04,.108,.696,2.08,.07,green)
     door.near(90).box(0,.926,.17,.42,.05,.061,iron)
     steps(door,height,1.71,.3)
    }else sash(side,u,1.35,1.07,1.44)
    sash(side,u,3.24,.91,.86,green)
   }
  }else if(i>=3&&i<=7&&run>1){
   sash(side,0,1.41,Math.min(1.2,run-.55),1.24)
   if(i>4)sash(side,0,3.41,.76,.88,green)
  }
 }
 const sky=b.finish(tiles,[4.3,0,0],[0,0,3.47])(slate)
 for(const side of [front,[[-8.43,3.64],[8.46,3.64]]]){
  const s=Math.sign(side[0][1])
  const eaves=side.map(([u,v],i)=>[i===0?u-.14:i===side.length-1?u+.22:u,v+s*.154])
  for(let i=1;i<eaves.length;i++){
   const [x,z]=eaves[i-1],[X,Z]=eaves[i],h=roof(z),H=roof(Z)
   b.quad([x,peak+.16,0],[x,h+.16,z],[X,H+.16,Z],[X,peak+.16,0],sky)
   b.quad([x,peak,0],[X,peak,0],[X,H,Z],[x,h,z],0x928f84)
   b.quad([x,h,z],[X,H,Z],[X,H+.16,Z],[x,h+.16,z],cream)
   m.rod([x,h,z+.034*s],[X,H,Z+.034*s],.056,iron)
  }
  for(const [x,z] of [eaves[0],eaves.at(-1)])
   b.quad([x,peak,0],[x,roof(z),z],[x,roof(z)+.16,z],[x,peak+.16,0],cream)
 }
 b.box(0,peak+.177,0,17.34,.105,.234,iron)
 chimney(b.local(2.78,0,-2.16))
 for(const x of [-8.24,2.25]){
  fine.rod([x,4,-3.81],[x,3.65,-3.73],.051,iron)
  fine.rod([x,3.65,-3.73],[x,.04,-3.73],.051,iron)
 }
}

function flats(g,height){
 const id=677827302,floor=3.94,wall=0xdddacc,trim=0xf3efde,roof=0x464c50
 const b=wing(g,height,id,0,-.16,0,{w:14.56,d:8.4,levels:2,
  pitch:.67,wall,roof,trim,floor,door:-.52,flue:true})
 const road=b.local(0,0,4.2),sea=b.local(0,0,-4.2,PI)
 for(const y of [1.45,4.12]){
  for(const x of [-5.84,-3.12,1.34])sash(road,x,y,1.17,1.45)
  for(const s of pair){
   const end=b.local(s*7.28,0,0,s*PI/2)
   for(const x of [-2.26,.16,2.78])sash(end,x,y,1.13,1.38)
   sash(sea,5.2*s,y,2.17,1.43)
  }
 }
 sash(road,-.52,4.12,.94,1.42)
 for(const s of pair){
  const vent=b.local(s*7.28,6.72,0,s*PI/2).near(300)
  vent.box(0,0,.047,.73,.83,.091,cream)
  vent.box(0,0,.106,.58,.7,.058,iron)
  for(let j=-3;j<=3;j++)vent.near(90).box(0,.092*j,.146,.57,.047,.104,green,0,.34)
 }
 steps(road.local(-.52,0,.27),height,1.63,.61)
 road.near(300).box(-.52,2.52,.39,2.07,.158,1.1,green,0,.14)
 // Two cross gables, one at the street end and one centred over the quay.
 for(const s of pair){
  const w=s>0?4.65:5.63,x=s>0?4.68:.23
  const bay=wing(g,height,id,x,s*4.08,PI/2,{w:3.86,d:w,levels:2,
   eave:5.12,pitch:.61,wall,trim,roof,floor})
  const face=bay.local(-s*1.93,0,0,-s*PI/2)
  for(const t of pair)for(const y of [1.39,3.94])sash(face,t*w*.222,y,1.29,1.36)
  sash(face,0,5.63,.74,.69,green)
  if(s<0)for(const t of pair)sash(face,t*1.3,-.84,.94,.41,green)
 }
}

// Single garage bay and a smaller store offset behind its right jamb.
function garage(g,height){
 const id=920037736,finish={wall:0x993e31,roof:slate,floor:5.24,pitch:.53}
 const b=wing(g,height,id,-1.1,-.42,0,{w:4.94,d:4.05,...finish,eave:2.61})
 const rear=wing(g,height,id,2.47,.35,PI/2,{w:4.2,d:2.2,...finish,eave:2.22})
 sash(rear.local(0,0,1.1),0,1.31,1.37,.76)
 const door=b.local(-2.47,0,0,-PI/2),m=door.near(300),f=door.near(90)
 door.box(0,1.125,.045,3.23,2.25,.09,cream)
 for(const s of pair){
  const x=s*.754
  m.box(x,1.07,.111,1.49,2.14,.076,door.finish(wood,[3.22,0,0],[0,3,0])(0x804035))
  for(const y of [.25,1.66])f.box(x,y,.164,1.42,.109,.062,0x623127)
  f.box(x,.953,.167,1.84,.109,.06,0x623127,0,0,-s*.817)
  f.box(s*.116,1.02,.226,.056,.22,.063,iron)
 }
 const end=door.local(0,0,1.25),rise=door.y-height(end.x,end.z)
 m.box(0,-rise/2-.075,.625,3.3,.15,hypot(1.25,rise),stone(0x949084),0,atan2(rise,1.25))
}

export function crossroads({g,height}){
 uphill(g,height)
 residence(g,height)
 works(g,height)
 flats(g,height)
 garage(g,height)
}
