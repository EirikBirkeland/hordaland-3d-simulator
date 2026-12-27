import {glass,concrete,zinc,wood} from '../../../village/finishes.js'
import {gable,windows,letters} from '../hosteland/shop.js'

// Centres and ridge bearings from © OpenStreetMap contributors, ODbL 1.0.
// https://www.openstreetmap.org/copyright
// Simplified elevations and condensed yards for the view from the road.
const {PI}=Math
const both=[-1,1],iron=0x363f43,slate=0x4e5357,trim=0xf0eee3,steel=0x9ca7a5
const cast=color=>({layer:concrete,color})
const stone=cast(0x868680),lime=cast(0xe5e3d8),pane=glass(0x385363)

function cross(f,y){
 f.box(0,y+1.18,0,.14,2.36,.14,0xcda55a)
 f.box(0,y+1.73,0,1.04,.15,.15,0xcda55a)
}

// https://norgeskirker.no/wiki/Herdla_kirke
// Four pairs of pointed windows. The upper bell stage has its own
// saddle roof, with three sound openings on each side.
function herdla(f){
 const nave=f.local(-1,0,0)
 nave.box(0,4.45,0,23,8.9,15,lime)
 gable(nave,23,15,8.9,5.3,trim,slate)
 for(const s of both){
  const wall=nave.local(0,0,s*7.5,s<0?PI:0)
  wall.box(0,.47,.07,23,.94,.2,stone)
  wall.box(0,8.36,.06,23,.23,.26,trim)
  for(const x of [-8.25,-2.75,2.75,8.25]){
   windows(wall,x,4,0,2,4.35,3,0xa7aa9f)
   wall.tri([x-1,6.15,.14],[x+1,6.15,.14],[x,7.62,.14],pane)
   wall.near(380).box(x,6.85,.16,.08,1.42,.08,steel)
  }
  const wing=f.local(12.56,0,s*6)
  wing.box(0,2.31,0,4.14,4.62,4.5,lime)
  gable(wing,4.14,4.5,4.62,1.62,trim,slate)
  windows(wing.local(0,0,s*2.25,s<0?PI:0),0,2.35,0,2.72,2.22,3)
 }
 const choir=f.local(14.45,0,0)
 choir.box(0,3.39,0,7.9,6.78,9,lime)
 gable(choir,7.9,9,6.78,3.56,trim,slate)
 windows(choir.local(3.95,0,0,PI/2),0,3.66,0,5.4,4.26,3)
 const tower=f.local(-15.8,0,0)
 tower.box(0,5.11,0,6.6,10.22,8.4,lime)
 gable(tower,6.6,8.4,10.22,3.3,trim,slate)
 const bell=tower.local(0,10.6,0)
 bell.box(0,3.3,0,5,6.6,5,lime)
 gable(bell,5,5,6.6,2.17,trim,slate)
 for(let i=0;i<4;i++){
  const side=bell.local(0,0,0,i*PI/2)
  for(const x of [-1.2,0,1.2])side.box(x,4.89,2.53,.73,2.09,.1,iron)
 }
 const west=tower.local(-3.3,0,0,-PI/2)
 west.box(0,1.78,.06,2.79,3.56,.17,0x684333)
 west.tri([-1.4,3.56,.1],[1.4,3.56,.1],[0,4.93,.1],iron)
 cross(tower,19.37)
}

// https://norgeskirker.no/wiki/Strusshamn_kyrkje
// Northwest corner tower open north to south, with three suspended bells.
function strusshamn(f){
 const wall=cast(0xbfbdb1),copper=0x63796d
 f.box(0,1.98,0,35,3.96,18,wall)
 f.box(0,4,0,35.45,.29,18.51,copper)
 const hall=f.local(2,0,0)
 hall.box(0,6.76,0,15.6,5.32,15.6,pane)
 hall.box(0,9.72,0,16.62,.6,16.62,wall)
 hall.box(0,10.08,0,16.77,.17,16.77,copper)
 for(let i=0;i<4;i++){
  const side=hall.local(0,0,0,i*PI/2)
  for(let j=-7;j<=7;j++)side.box(j*1.08,6.79,7.89,.23,5.35,.79,wall)
 }
 for(const s of both){
  const side=f.local(0,0,9*s,s<0?PI:0)
  windows(side,7*s,2.17,0,16,1.74,10)
  side.box(-6*s,1.73,.84,6.4,3.46,1.78,iron)
  windows(side,-6*s,1.65,1.73,6.04,3.03,4)
  side.box(-6*s,3.57,1.29,6.77,.23,3.01,copper)
 }
 const tower=f.local(-15.17,0,-6.62)
 tower.box(0,6,0,4.09,12,4.09,wall)
 for(const s of both)tower.box(s*1.87,15.07,0,.35,6.14,4.09,wall)
 for(let i=0;i<3;i++){
  const y=12.17+1.94*i
  tower.box(0,y+1.59,0,3.8,.19,.29,iron)
  tower.rod([0,y+.61,0],[0,y+1.56,0],.64-i*.1,0x856338,8)
  tower.rod([0,y+.46,0],[0,y+.66,0],.87-i*.1,0xa27c48,8)
 }
 tower.box(0,18.26,0,4.35,.29,4.35,copper)
 cross(tower,18.39)
}

// White ribbed museum cube and the timber reveals of the panorama window.
// https://www.kystkultur.no/dokmntr/Medieomtale/2017/Askoyvaeringen-2017-08-24-side-25.pdf
function museum(f){
 const cedar={layer:wood,color:0xc37c42}
 f.box(0,4.2,0,17,8.4,16,{layer:zinc,color:0xdfe2da})
 f.box(0,8.48,0,17.3,.21,16.3,steel)
 for(const s of both){
  const side=f.local(0,0,s*8,s<0?PI:0)
  side.box(-2,5.74,.14,11,4.25,.39,cedar)
  windows(side,-2,5.74,.35,9.85,3.49,4)
  side.box(4.78,1.76,.14,5.3,3.52,.36,cedar)
  windows(side,4.78,1.47,.34,3.6,2.79,3)
  side.box(4.78,3.37,.93,5.31,.22,2.24,cedar)
 }
}

// Low observation slit and turf cap at the former battery.
function bunker(f){
 f.box(0,1.36,0,6.4,2.72,6.4,stone)
 f.box(0,2.79,0,7.12,.48,7.12,cast(0x70736b))
 f.box(0,3.12,0,6.83,.22,6.83,0x767549)
 for(const s of both){
  f.box(0,2.18,s*3.23,4.89,.47,.12,0x202728)
  f.box(3.23,1.08,.38*s,.09,2.16,.77,iron)
 }
}

function office(f){
 f.box(0,7.11,0,51,14.22,16,lime)
 f.box(0,14.31,0,51.64,.28,16.64,iron)
 f.box(-11,15.23,0,14,1.71,9,steel)
 for(const s of both){
  const face=f.local(0,0,s*8,s<0?PI:0)
  for(const y of [1.91,5.56,9,12.44])windows(face,0,y,0,49,1.85,25)
  face.box(3,7.09,.53,5.36,14.89,1.31,cast(0x9a6651))
  windows(face,3,7.26,1.19,2.71,13.63,2)
  face.box(3,3.61,1.69,7.24,.32,3.4,steel)
 }
}

// Kleppestø Senter. Glass gable over the concourse and separate
// windows on the two levels of the shopping street.
function centre(f){
 f.box(0,5.34,0,64,10.68,25,cast(0xd4c8b4))
 f.box(0,10.72,0,64.5,.47,25.47,iron)
 for(const s of both){
  const side=f.local(0,0,s*12.5,s<0?PI:0)
  for(const k of both){
   windows(side,k*19.9,2.38,0,22,4.26,10)
   windows(side,k*19.9,8.56,0,22,2.41,10)
   side.box(k*19.9,4.93,.98,23,.48,2.68,iron)
   for(let j=-1;j<=1;j++)side.box(k*19.9+j*9.79,2.38,2,.26,4.76,.26,steel)
  }
  side.box(0,5.32,1.68,15,10.64,3.52,iron)
  windows(side,0,5.3,3.44,14.6,10.38,9)
  side.tri([-7.5,10.64,3.45],[7.5,10.64,3.45],[0,17.19,3.45],pane)
  for(const k of both){
   side.rod([0,17.19,3.5],[k*7.5,10.64,3.5],.24,trim)
   for(let i=0;i<4;i++)if(k>0||i>0)side.box(i*k*1.66,13.9-i*.73,3.5,.12,6.52-i*1.46,.16,steel)
  }
  side.box(0,5.52,3.94,15.4,2.26,1.25,0x385860)
  letters(side.near(560),'SENTER',0,5.52,4.65,1.85)
 }
 gable(f.local(0,0,0,PI/2),31.2,15,10.64,6.55,iron,slate)
}

function mill(f){
 const brick=0xa06350
 f.box(0,4.8,0,27,9.6,12,cast(brick))
 gable(f,27,12,9.6,3.29,brick,slate)
 for(const s of both){
  const side=f.local(0,0,s*6,s<0?PI:0)
  for(const y of [2.28,6.96])for(let i=-3;i<=3;i++)windows(side,3.71*i,y,0,2.43,3.11,3,trim)
 }
 const stack=f.local(-10,0,-7.45)
 stack.rod([0,0,0],[0,20,0],1.05,cast(0x895040),12)
 stack.rod([0,19.6,0],[0,20.17,0],1.21,iron,12)
}

// Hanøytangen. Fabrication shed and rail-mounted gantry, with two rows
// of modular accommodation uphill. Yard reference from Semco Maritime.
// https://campaigns.semcomaritime.com/hubfs/Facilities%20Description%20Hanoytangen.pdf
function yard(f){
 const blue={layer:zinc,color:0x536e80},yellow=0xe3a53b
 f.box(0,5.2,-5,32,10.4,15,blue)
 f.box(0,10.58,-5,32.6,.46,15.6,steel)
 windows(f,0,8.91,2.5,30,1.62,14)
 for(const x of [-9,0,9]){
  f.box(x,3.65,2.57,7,7.3,.19,iron)
  f.box(x,3.51,2.73,6.47,7.02,.16,steel)
  windows(f,x,4.35,2.83,6,.71,5)
 }
 for(const s of both){
  f.box(0,.13,8+s*3.82,32,.26,.29,iron)
  for(const x of [-10,10])f.rod([x,.24,8+s*3.82],[x,14,8+s*1.06],.45,yellow)
  f.box(0,14,8+s*1.06,23,1.54,.72,yellow)
 }
 f.box(-4,15.33,8,3.66,1.26,3.32,iron)
 f.rod([-4,15,8],[-4,6,8],.083,iron)
 f.box(-4,6,8,.94,1.31,.67,yellow)
}

function camp(f){
 f.box(0,3.27,0,39,6.54,10,0xbfc5bf)
 f.box(0,6.64,0,39.55,.22,10.55,iron)
 for(const s of both){
  const side=f.local(0,0,s*5,s<0?PI:0)
  for(const y of [1.73,4.99])for(let j=-5;j<=5;j++)windows(side,j*3.53,y,0,1.89,1.46,2)
  side.box(0,3.28,.11,39,.19,.28,0x43637b)
 }
}

export function askoy({lot}){
 function site(lat,lon,w,d,yaw,build){
  const f=lot((lon-5.302267)*54440,(60.808954-lat)*111420,w,d,yaw,73)
  if(!f)return
  const base=.4-f.low
  f.box(0,-base/2,0,w,base,d,stone)
  build(f.near(1800))
 }
 // OSM ways 107948447, 107948449, 108028667 and 120634961.
 site(60.40916,5.22590,53,24,1.46,office)
 site(60.41056,5.22673,66,36,-1.24,centre)
 site(60.40145,5.18961,37,25,-.38,strusshamn)
 site(60.40180,5.19107,29,18,-1.03,mill)
 // Hanøytangen ways 790423956, 223385699 and 223385703.
 site(60.44258,5.09491,34,27,.69,yard)
 site(60.44434,5.09619,41,12,-.93,camp)
 site(60.44383,5.09533,41,12,-.76,camp)
 // Herdla ways 381387470, 641308539 and 414945656.
 site(60.56822,4.95063,41,18,-.08,herdla)
 site(60.57572,4.94960,19,21,.44,museum)
 site(60.57658,4.94194,8,8,-1.33,bunker)
}
