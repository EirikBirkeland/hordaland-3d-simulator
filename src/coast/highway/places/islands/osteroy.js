import {concrete,glass,tiles,wood,zinc} from '../../../village/finishes.js'

// Centres, bearings and approximate extents derived from OpenStreetMap
// contributors, December 2026 (ODbL, https://www.openstreetmap.org/copyright).
// The rooflines, heights and details are interpretations. X follows the ridge.
const sides=[-1,1],cream=0xeee7d5,slate=0x495058,tar=0x473932
const stone={layer:concrete,color:0x807c70},pane=glass(0x364852)

function footing(g,w,d){
 const low=g.low-.25
 g.box(0,low/2,0,w,-low,d,stone)
}

function opening(g,x,y,w,h,trim=cream){
 const m=g.near(520)
 m.box(x,y,0,w+.18,h+.2,.1,trim)
 m.box(x,y,.06,w,h,.06,pane)
 const bars=m.near(180)
 bars.box(x,y,.106,.06,h,.045,trim)
 bars.box(x,y+.13*h,.106,w,.06,.045,trim)
}

function gable(g,w,d,h,rise,wall,roof=slate,finish=zinc){
 const a=w/2,b=d/2,pitch=Math.atan2(rise,b),run=b+.33
 const slope=run/Math.cos(pitch),y=h+rise-run*rise/d
 const cover=g.finish(finish,[3.8,0,0],[0,0,3.4])(roof)
 for(const s of sides){
  const end=g.local(s*a,0,0,s*Math.PI/2),side=g.local(0,0,s*b,s<0?Math.PI:0)
  const planks=f=>typeof wall==='number'?f.finish(wood,[3.7,0,0],[0,4,0])(wall):wall
  const paint=planks(end)
  end.quad([-b,0,0],[b,0,0],[b,h,0],[-b,h,0],paint,[.71,.71,1,1])
  end.tri([-b,h,0],[b,h,0],[0,h+rise,0],paint)
  side.quad([-a,0,0],[a,0,0],[a,h,0],[-a,h,0],planks(side),[.72,.72,1,1])
  g.box(0,y,s*run/2,w+.86,.2,slope,cover,0,s*pitch)
  for(const k of sides)g.near(520).box(k*(a+.44),y,s*run/2,.09,.24,slope,tar,0,s*pitch)
 }
 g.box(0,h+rise+.07,0,w+.9,.135,.24,roof)
}

// Long churches with a narrower choir, flanked west door and bell stage.
// Hamre's tarred nave and Hosanger's limewashed stone and red roof stand
// out across the sound. See kringom.no/en/nordhordland/osteroy/hamre-church
// and kringom.no/en/nordhordland/osteroy/hosanger-church.
function church(g,w,d,h,bell,spire,kind){
 if(!g)return
 const dark=kind==='Hamre',stonework=kind==='Hosanger'
 const wall=dark?tar:stonework?{layer:concrete,color:0xece9dc}:0xebe7db
 const roof=stonework?0xa44f38:slate,skin=stonework?tiles:zinc
 const choir=stonework?0:kind==='Bruvik'?8:9,nave=w-choir-4
 const x=(4-choir)/2
 const vestries=kind==='Gjerstad'
 footing(g,w,vestries?19:d)
 gable(g.local(x,0,0),nave,d,h,d*.37,wall,roof,skin)
 if(choir)gable(g.local((w-choir)/2,0,0),choir,d*.73,h-.65,d*.26,wall)
 if(vestries)gable(g.local(6,0,0,Math.PI/2),18.7,7.5,4.15,2.5,wall)
 for(const s of sides){
  const face=g.local(x,0,s*d/2,s<0?Math.PI:0)
  for(let i=-2;i<=2;i++){
   if(vestries&&i*s===2)continue
   const u=i*nave*.185
   opening(face,u,h*.52,1.19,dark?2:3.45,dark?cream:0xbdbdae)
   if(!dark&&!stonework)face.near(520).tri([u-.6,h*.52+1.72,.09],[u+.6,h*.52+1.72,.09],[u,h*.52+2.47,.09],pane)
  }
  if(vestries)opening(g.local(6,0,s*9.35,s<0?Math.PI:0),0,2.1,1.58,2)
  if(choir)opening(g.local((w-choir)/2,0,s*d*.365,s<0?Math.PI:0),0,h*.48,1.3,2.5)
 }
 const tower=g.local(-w/2+3.05,0,0)
 tower.box(0,bell/2,0,6.1,bell,6.1,dark?tar:cream)
 tower.box(0,bell-3.6,0,6.35,.25,6.35,roof)
 tower.box(0,bell,0,6.7,.31,6.7,roof)
 for(let j=0;j<4;j++){
  const face=tower.local(0,0,0,j*Math.PI/2)
  for(const s of sides)face.near(520).box(s*.78,bell-1.85,3.07,1.03,2.04,.12,0x343334)
  face.tri([-3.38,bell,3.38],[3.38,bell,3.38],[0,bell+spire,0],stonework?0x41474a:slate)
 }
 const west=tower.local(-3.05,0,0,-Math.PI/2)
 west.box(0,1.38,.06,2.25,2.76,.18,dark?0x302926:0x6e4635)
 west.box(0,2.97,.4,3.02,.17,1.1,roof,0,.21)
 opening(west,0,5.1,1.16,1.85)
 tower.box(0,bell+spire+.62,0,.14,2,.14,0xb39961)
 tower.box(0,bell+spire+1,0,.14,.14,1.21,0xb39961)
}

// Ole Bull's pink Swiss-style villa at Valestrand with a two-storey
// veranda and painted bargeboards. OSM way 944056347.
function bullahuset(g){
 if(!g)return
 const green=0x476657,pink=0xd8998c,b=g.local(0,0,-1.25)
 footing(g,22,13)
 gable(b,21.6,10,7.95,3.25,pink)
 for(const s of sides){
  const face=b.local(0,0,s*5,s<0?Math.PI:0)
  for(const h of [2.25,6.02])for(let i=-3;i<=3;i++){
   if(i===0&&s>0){
    face.box(0,h-.55,.13,1.92,3.22,.19,green)
    opening(face.local(0,0,.23),0,h+.08,1.45,1.67)
   }else opening(face,i*3,h,1.24,2.39)
  }
  for(const y of [.35,4.02,7.87])face.box(0,y,.07,21.7,.17,.2,green)
  const end=b.local(s*10.8,0,0,s*Math.PI/2)
  for(const y of [2.25,6.02])for(const x of [-3,0,3])opening(end,x,y,1.15,2.39)
  opening(end,0,9,1.3,1.34)
  b.box(s*5.6,10.42,.7,.73,3.6,.73,0x945c46)
  b.box(s*5.6,12.2,.7,.94,.23,.94,stone)
  end.box(s*2.67,9.49,.53,6.36,.26,.17,cream,0,0,-s*.576)
  end.box(-s*2.67,9.49,.53,6.36,.26,.17,cream,0,0,s*.576)
 }
 const porch=b.local(0,0,6.14)
 porch.box(0,4,0,8.36,.28,2.34,cream)
 for(const x of [-3.92,-1.36,1.36,3.92])porch.box(x,4,1,.21,8,.21,green)
 for(const y of [.89,4.98]){
  for(const s of sides){
   porch.box(s*2.64,y,1.07,2.71,.14,.16,cream)
   for(let i=0;i<10;i++)porch.near(180).box(s*(1.45+i*.25),y-.41,1.05,.09,.82,.1,cream)
  }
 }
 porch.box(0,4.98,1.07,2.75,.14,.16,cream)
 porch.tri([-4.4,7.81,1.52],[4.4,7.81,1.52],[0,10.14,1.52],pink)
 for(const s of sides){
  porch.box(s*2.2,8.97,-1.5,5.03,.21,6.1,slate,0,0,-s*.49)
  porch.box(s*2.2,8.97,1.59,5.11,.28,.16,cream,0,0,-s*.49)
  for(let i=0;i<8;i++)porch.near(180).box(s*(i+.5)*.51,7.78,1.55,.3,.38,.08,cream)
 }
}

// Lay out individual roofs on the hillside to retain the steps between
// the crofts. Each building has its own grade and fieldstone foundation.
function cluster(lot,rows,workshop=false){
 const walls=[0x6e5846,0x903d2d,0xded6bc,0x4d423a,0xb78c50]
 for(const [x,z,w,d,yaw,type,h] of rows){
  const g=lot(x,z,w,d,yaw,workshop?28:15)
  if(!g)continue
  const rise=d*.33
  footing(g,w,d)
  gable(g,w,d,h,rise,walls[type],type===1?0x494948:type===2?0x676963:0x575857)
  const loft=g.local(-w/2,0,0,-Math.PI/2)
  loft.near(520).box(0,1.1,.07,workshop?2.8:1.55,2.2,.16,0x40342b)
  if(d>5)opening(loft,0,h+.26,1,.87)
  for(const s of sides){
   const face=g.local(0,0,s*d/2,s<0?Math.PI:0)
   for(let y=1.54;y<h-.55;y+=2.6){
    const n=workshop?4:type===2?3:2
    for(let j=0;j<n;j++)opening(face,w*((j+.5)/n-.5),y,workshop?1.18:.86,workshop?1.36:.93,type===3?0x9f917e:cream)
   }
   if(type===1||workshop)face.near(520).box(w/2-.1,h/2,.04,.16,h,.14,cream)
  }
  if(type===2)g.box(w*.23,h+rise,.45,.56,2,.66,stone)
 }
}

function lonevag(lot){
 const hall=lot(11065,31766,46,19,1.14,65)
 if(hall){
  footing(hall,46,19)
  hall.box(0,5.1,0,45,10.2,17.6,{layer:concrete,color:0xc4b9a6})
  hall.box(0,10.25,0,46,.51,18.9,slate)
  hall.box(-6,10.99,1,10,1.28,5,0x717974)
  for(const s of sides){
   const face=hall.local(0,0,s*8.8,s<0?Math.PI:0)
   for(const y of [1.8,5,8.2]){
    face.box(0,y,.06,43.6,1.74,.15,0x45555b)
    for(let i=-8;i<=8;i++)face.near(520).box(i*2.57,y,.17,.21,1.86,.15,cream)
   }
   face.box(0,1.78,.12,5.6,3.56,.32,pane)
   face.box(0,3.7,.3,7.2,.28,1.74,slate)
  }
 }
 const sport=lot(10981,31825,42,32,-.44,55)
 if(!sport)return
 footing(sport,42,32)
 gable(sport,41,31,9,1.96,0x7b827c,0x535d61)
 for(const s of sides){
  sport.box(0,7.4,s*15.55,39,1.14,.18,pane)
  for(let i=-4;i<=4;i++)sport.near(520).box(i*4.68,4.55,s*15.6,.32,9.1,.32,0xbeaf98)
 }
}

export function osteroy({lot}){
 church(lot(9396,25814,32,13,-.33),32,13,7.2,14,8,'Hosanger')
 church(lot(13396,34467,35,19,-.77),35,14,7.9,16.5,10,'Gjerstad')
 church(lot(10425,39578,34,15,.02),34,15,8.2,17.1,10.6,'Haus')
 church(lot(20432,36752,29,12,-.08),29,12,7.4,15,9,'Bruvik')
 church(lot(2707,29447,35,11,-.48),35,11,5.8,13,8.8,'Hamre')
 bullahuset(lot(7292,33362,22,13,-.5))
 lonevag(lot)
 // Mjøsvågen quay, clog and coffin workshops, café and boathouses.
 cluster(lot,[
  [9491,25938,19,10.5,-1.3,2,5.9],[9529,26062,9.5,7,.67,1,3.5],
  [9524,26056,12.7,5.9,.54,4,5.4],[9530,26077,9.5,8.8,.4,1,3.45],
  [9520,26045,7.8,6,.43,3,3],[9511,26028,8.5,5.9,.43,1,3.25],
  [9509,26023,9.1,5,.41,4,3.15],[9494,25959,9,6.3,-1.48,1,3.5],
 ],true)
 // Osterøy Museum, Gjerstad.
 cluster(lot,[
  [13240,34218,20.4,7.4,.52,1,4.6],[13268,34225,14.2,7.4,-.82,0,3.5],
  [13250,34238,16,7.1,-1,2,4.9],[13284,34205,7.7,6.7,-.83,3,3.1],
  [13271,34198,6.4,6.2,-.79,0,3.1],[13257,34203,7.7,5.2,-1.03,3,2.8],
  [13255,34250,6.8,5.1,-1.04,3,3.23],[13241,34229,5.1,4.3,.56,1,2.75],
  [13249,34225,10.2,7.8,.54,0,3.7],[13261,34184,10.3,7.4,-.68,1,4],
 ])
 // Havråtunet, between the old hillside fields and Sørfjorden.
 cluster(lot,[
  [14832,41130,12,7.4,-.27,3,3.5],[14846,41123,10.5,9.2,-.61,1,4.7],
  [14847,41137,9.9,7.2,-.7,0,3.2],[14857,41135,11.9,4.9,-.67,2,4.95],
  [14867,41143,13.1,8.4,-.85,2,4.96],[14852,41153,13.6,5.6,-.9,2,5.5],
  [14844,41158,7.6,6,1.18,3,3.4],[14867,41158,7.2,6.4,-.92,0,3.05],
  [14885,41148,7.5,5,-.65,1,3.15],[14873,41166,12.6,6.1,-.89,1,4.65],
  [14865,41170,13.3,7.8,-.96,3,4.1],[14884,41165,10.4,7.6,-.65,0,3.78],
  [14897,41160,8.1,8.7,-.55,1,4.23],[14905,41167,8.1,4.2,-1.5,3,3],
  [14880,41181,7.7,5.6,-.7,3,3.24],[14902,41186,10.8,7.5,1.08,0,3.14],
  [14896,41173,13.2,8.2,-.66,1,4.57],[14882,41193,14.3,7.4,-.24,0,3.68],
  [14923,41186,11.7,10.7,-.49,1,5.22],[14915,41170,8.1,7.6,-.46,2,5.41],
  [14917,41196,15,7.2,-.34,3,3.5],
 ])
}
