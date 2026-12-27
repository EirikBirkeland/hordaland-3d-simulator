import {concrete,wood,zinc,glass} from '../../../village/finishes.js'
import {letters,gable,windows} from '../hosteland/shop.js'

// Coordinates locate the sites. The architecture, footprints and colours are
// interpretations for the road view. Each lot can move to fit the baked land.
// Map references below are © OpenStreetMap contributors, ODbL 1.0
// https://www.openstreetmap.org/copyright
const {PI}=Math
const both=[-1,1],white=0xeeeada,iron=0x353d41,copper=0x84533b,red=0xa33828
const stone={layer:concrete,color:0x87867d},steel=0x97a3a1,sea=glass(0x415d69)
const board=color=>({layer:wood,color})

function pyramid(f,w,d,y,h,color){
 const tip=[0,y+h,0]
 for(const s of both){
  f.tri([-s*w,y,s*d],[s*w,y,s*d],tip,color)
  f.tri([s*w,y,s*d],[s*w,y,-s*d],tip,color)
  for(const k of both)f.near(440).rod([s*w,y,k*d],tip,.074,iron)
 }
}

function cross(f,y){
 f.box(0,y+.82,0,.13,1.72,.14,0xd5b572)
 f.box(0,y+1.08,0,.91,.13,.14,0xd5b572)
}

// Fjell's timber long church, including the renewed copper spire (2025).
function fjell(f){
 const nave=f.local(.5,0,0)
 nave.box(0,3.7,0,21,7.4,11,board(white))
 gable(nave,21,11,7.4,5,white)
 for(const s of both){
  const side=nave.local(0,0,s*5.5,s<0?PI:0)
  for(let i=-2;i<=2;i++){
   const x=4*i
   windows(side,x,3.88,0,1.32,3.9,2,0xb4b8ae)
   side.tri([x-.66,5.82,.09],[x+.66,5.82,.09],[x,6.66,.09],sea)
   side.near(320).box(x+1.94,3.65,.07,.18,7.3,.23,white)
  }
 }
 const chancel=f.local(13.3,0,0)
 chancel.box(0,2.9,0,4.6,5.8,7.8,board(white))
 gable(chancel,4.6,7.8,5.8,3.4,white)
 const tower=f.local(-12,0,0,-PI/2)
 tower.box(0,7.3,0,5.6,14.6,5.6,board(white))
 tower.box(0,10.08,0,5.91,.23,5.91,iron)
 tower.box(0,14.7,0,6.12,.29,6.12,white)
 for(let j=0;j<4;j++){
  const side=tower.local(0,0,0,j*PI/2)
  if(j!==2)for(const x of [-.7,.7]){
   side.box(x,12.38,2.83,.83,2.18,.11,iron)
   for(let i=-3;i<=3;i++)side.near(330).box(x,12.38+i*.26,2.9,.83,.09,.08,steel)
  }
 }
 tower.box(0,1.53,2.89,2.38,3.06,.23,board(0x77533d))
 tower.box(0,3.22,3.13,2.94,.23,.86,iron)
 pyramid(tower,3.1,3.1,14.85,10.8,copper)
 cross(tower,25.65)
}

// Two later church silhouettes. Landro has a broad square tent roof,
// Sund in Klokkarvik combines a gabled sanctuary with a projecting wing.
function landro(f){
 f.box(0,1.95,0,19.8,3.9,19.8,0x865846)
 for(let i=0;i<4;i++){
  const side=f.local(0,0,0,i*PI/2)
  windows(side,0,2,9.9,16.5,2.7,11)
  for(const x of [-7.5,-4.5,-1.5,1.5,4.5,7.5])side.box(x,1.9,10.07,.29,3.8,.33,white)
 }
 f.box(0,3.86,0,21.4,.28,21.4,iron)
 pyramid(f,10.7,10.7,4,8.1,0x626866)
 f.box(0,12.1,0,1.6,1.71,1.6,board(white))
 pyramid(f,1.1,1.1,12.94,1.45,iron)
 cross(f,14.39)
}

function sund(f){
 const hall=f.local(-.6,0,-2)
 hall.box(0,2.72,0,22,5.44,12,0xe1dfd4)
 gable(hall,22,12,5.44,6.6,white,0x555854)
 for(const x of [-8,-5,-2,1,4,7]){
  windows(hall.local(0,0,-6,PI),x,2.94,0,1.52,3.9,2)
  if(x<0)windows(hall,x,2.94,6,1.52,3.9,2)
 }
 f.box(6,2.1,6.1,12,4.2,5.1,board(0xb08a60))
 windows(f,6,1.93,8.65,10,3.14,7)
 f.box(6,4.24,6.1,12.64,.28,6.32,iron)
 const bell=f.local(-9.4,0,6.7)
 for(const x of both)for(const z of both)bell.box(x*1.36,5.47,z*1.36,.48,10.94,.48,white)
 bell.box(0,8.48,0,3.24,.28,3.24,iron)
 bell.rod([0,9,0],[0,10.95,0],.63,copper,8)
 pyramid(bell,1.95,1.95,10.94,5,iron)
 cross(bell,15.94)
}

// Fjell festning. Contemporary circular glass pavilion over the former
// gun well, with the concrete rim visible below the curtain wall.
function fortress(f){
 for(const [a,b,r,color] of [[0,.81,9,stone],[.81,4.21,7.5,sea],[4.21,4.61,8.1,iron],[4.61,4.82,7.94,steel]]){
  f.rod([0,a,0],[0,b,0],r,color,24)
 }
 for(let i=0;i<24;i++){
  const side=f.local(0,0,0,i*PI/12)
  side.box(0,2.52,7.51,.13,3.42,.19,steel)
 }
 f.box(0,1.7,8.2,3.32,3.4,2.6,iron)
 windows(f,0,1.53,9.5,2.87,2.87,2)
 f.box(0,3.41,8.83,4.31,.18,3.16,steel)
}

function telavag(f){
 // Nordsjøfartmuseet. Recessed exhibition wing and a sea-facing gallery.
 f.box(-3,2.78,-1,19,5.56,10,stone)
 f.box(-3,5.58,-1,19.76,.26,10.76,iron)
 f.box(8.6,3.25,0,7,6.5,13,board(0x856859))
 f.box(8.6,6.54,0,7.7,.3,13.68,iron)
 windows(f,-3.9,3,4,15.1,3.9,10)
 windows(f,8.6,2.82,6.5,4.7,5,3)
 f.box(-3.9,5.14,4.99,16.3,.22,2.35,steel)
 for(const x of [-11,-6,-1,3])f.box(x,2.52,5.79,.15,5.04,.15,iron)
 const pole=f.local(-12.8,0,6)
 pole.rod([0,0,0],[0,11,0],.082,white)
 pole.box(1.43,9.58,0,2.8,2,.04,red)
 for(const [d,h,color] of [[.07,.47,white],[.1,.23,0x243e60]]){
  pole.box(1.43,9.58,0,2.8,h,d,color)
  pole.box(.98,9.58,0,h,2,d,color)
 }
}

// A section of Sartor's public frontage, stepped above the entrance.
function sartor(f){
 const metal=f.finish(zinc,[4,0,0],[0,4,0])(0x63696b)
 f.box(0,5.5,-3,43,11,20,iron)
 f.box(0,11.17,-3,43.6,.34,20.6,steel)
 for(const s of both){
  const side=f.local(s*21.5,0,-3,s*PI/2)
  for(const y of [2.2,7.4])windows(side,0,y,0,17.7,3.62,8)
  const end=f.local(0,0,s>0?7:-13,s>0?0:PI)
  windows(end,0,2.24,0,41,4.04,20)
  end.box(0,4.64,.73,43.4,.4,2.06,steel)
  for(let x=-20;x<=20;x+=5)end.box(x,2.24,1.51,.23,4.48,.23,iron)
  end.box(-8,8.09,.33,25,6.37,1,metal)
  windows(end,12,7.89,0,15.1,5.23,7)
  end.box(-8,8.1,.86,18,4.18,.2,iron)
  letters(end.near(720),'SARTOR',-8,8.1,1.13,2.63,.109)
 }
 const atrium=f.local(8,0,9.12)
 atrium.box(0,7,0,12,14,4.2,iron)
 windows(atrium,0,6.58,2.1,11.3,12.63,7)
 atrium.box(0,4.32,2.63,13.1,.36,3.35,steel)
 for(const x of [-5.2,5.2])atrium.box(x,2.15,3.88,.21,4.3,.21,steel)
 atrium.box(0,14.67,.06,15,2,5.2,metal,0,0,.11)
 for(const x of [-14,-6,3,12]){
  f.box(x,12,-3,5.6,1.49,4,steel)
  f.near(520).box(x,12.83,-3,4.3,.18,3.4,iron)
 }
}

function workshop(f){
 f.box(0,5,0,30,10,16,{layer:zinc,color:0x3e677a})
 f.box(0,10.13,0,30.6,.33,16.6,steel)
 for(const s of both){
  const side=f.local(0,0,s*8,s<0?PI:0)
  windows(side,0,8.46,0,28,1.45,16)
  for(let i=-1;i<=1;i++){
   side.box(i*9,3.36,.1,7,6.72,.23,iron)
   side.box(i*9,3.24,.24,6.5,6.48,.13,steel)
   windows(side,i*9,4,.31,6.26,.71,5)
   side.box(i*9,6.83,.37,7.46,.38,.82,0xe1a238)
  }
 }
}

function storage(f){
 // Bund wall, paired tanks, a common pipe bridge and inspection hatches.
 for(const s of both){
  f.box(0,.51,s*6,24,1.02,.27,stone)
  f.box(s*11.9,.51,0,.27,1.02,12,stone)
  const tank=f.local(s*5.4,0,0)
  for(const [a,b,r,color] of [
   [0,.57,4.94,stone],[.57,10,4.54,white],[10,10.88,4.55,0x48687c],[10.88,11.22,4.63,steel]
  ])tank.rod([0,a,0],[0,b,0],r,color,16)
  tank.rod([0,11.22,0],[0,11.56,0],.68,iron,8)
  const near=tank.near(500)
  near.rod([0,1.62,4.98],[0,11.87,4.98],.13,steel)
  near.rod([0,11.87,4.98],[0,11.87,1.6],.13,steel)
  near.rod([0,11.87,1.6],[0,11.22,1.6],.13,steel)
 }
 f.near(500).rod([-5.4,1.62,4.98],[5.4,1.62,4.98],.15,steel)
}

// Cargo handling at Ågotnes. Trussed boom, back stays, suspended block
// and a compact pipe rack on the apron below the counterweight.
function crane(f){
 const yellow=0xe0a12d
 f.rod([-6,0,0],[-6,13,0],2.04,steel,12)
 f.box(-6,13.76,0,6.8,1.55,4.62,yellow)
 f.box(-9,15.52,0,3.5,2.34,4.22,iron)
 f.box(-4.4,15.9,1,2.1,2.67,2.54,white)
 f.box(-4.4,16.2,1,2.2,1.44,2.61,sea)
 for(const s of both){
  f.rod([-6,14.46,s*1.8],[-6,23.8,s*.83],.28,yellow)
  f.rod([-6,23.8,s*.83],[-10,16.4,s*1.47],.106,iron)
  f.rod([-6,23.8,s*.83],[14,27,s*.76],.086,iron)
  f.rod([-3,14.27,s*.82],[14,27,s*.76],.21,yellow)
 }
 f.rod([-3,16,0],[14,28.73,0],.23,yellow)
 for(let i=0;i<=12;i++){
  const x=-3+17*i/12,y=14.27+12.73*i/12
  for(const s of both)f.near(800).rod([x,y,.79*s],[x,y+1.73,0],.103,yellow)
 }
 f.rod([14,27,0],[14,12.5,0],.086,iron)
 f.box(14,12.43,0,.77,1.23,.77,yellow)
 for(const s of both){
  f.box(-4,.27,s*5.6,15,.54,3.4,iron)
  for(let j=0;j<4;j++)f.rod([-11,.97,s*(4.4+j*.81)],[3,.97,s*(4.4+j*.81)],.39,steel)
 }
}

function lantern(f,lift){
 if(lift)f.rod([0,0,0],[0,lift,0],.69,stone,8)
 for(const [a,b,r,c] of [[0,1.01,1.1,white],[1.01,2.14,.98,sea],[2.14,2.33,1.21,red]]){
  f.rod([0,a+lift,0],[0,b+lift,0],r,c,8)
 }
 for(let i=0;i<8;i++)f.local(0,0,0,i*PI/4).box(0,lift+1.55,.95,.086,1.23,.086,white)
 pyramid(f,.88,.88,lift+2.33,.67,red)
}

export function sotra({lot}){
 function site(lat,lon,w,d,yaw,build,search=70){
  const f=lot((lon-5.302267)*54440,(60.808954-lat)*111420,w,d,yaw,search)
  if(!f)return
  const base=.45-f.low
  f.box(0,-base/2,0,w,base,d,stone)
  build(f.near(1800))
 }
 // Fjell, Landro, Sund, Fjell festning (OSM n1652908165),
 // Nordsjøfartmuseet (w242988140) and Straume by terminal w427391502.
 site(60.33093,5.07574,33,13,.1,fjell)
 site(60.41825,4.97214,22,22,-.64,landro)
 site(60.22551,5.14790,26,20,.14,sund)
 site(60.32555,5.08371,19,21,.82,fortress)
 site(60.25446,4.98911,27,15,1.28,telavag)
 site(60.35903,5.12463,45,31,1.83,sartor,120)
 // Ågotnes industrial estate inland of the published CCB port position.
 // https://ccb.no/wp-content/uploads/2025/05/CCB-port-Regulations.pdf
 site(60.4139,5.0162,32,17,.48,crane,86)
 site(60.4133,5.0051,32,17,1.24,crane,62)
 site(60.4128,5.0105,32,20,-.21,workshop,77)
 site(60.4121,5.0089,32,20,-.21,workshop,78)
 site(60.4122,5.0056,25,13,-.21,storage,59)
 site(60.4133,5.0150,25,13,-.21,storage,61)
 // Kystverket Fyrliste Vest, lights 187500 and 187600.
 // https://nfs.kystverket.no/fyrlister/Fyrliste_Vest.pdf
 site(60+11.2324/60,5+2.4217/60,2.6,2.6,0,f=>lantern(f,2.2),32)
 site(60+12.4457/60,5+.7925/60,2.6,2.6,0,f=>lantern(f,0),32)
}
