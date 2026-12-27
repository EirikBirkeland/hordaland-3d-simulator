import {wood,zinc,concrete,glass} from '../../../village/finishes.js'

// December 2026 building outlines and pitches © OpenStreetMap contributors,
// https://www.openstreetmap.org/copyright (ODbL). The game uses simplified
// wings, inferred heights and colours, and site-specific stepped footings.
const white=0xebe9dd,slate=0x484e51,iron=0x364047,stone={layer:concrete,color:0x89867e}
const windows=glass(0x3b515d),sides=[-1,1]

function base(g,w,d){
 const bottom=g.low-.3
 g.box(0,bottom/2,0,w,-bottom,d,stone)
}

function pitched(g,w,d,h,rise,wall,roof=slate){
 const a=w/2,b=d/2,run=b+.4,slope=Math.atan2(rise,b)
 const sheets=g.finish(zinc,[4,0,0],[0,0,4])(roof)
 g.box(0,h/2,0,w,h,d,wall)
 for(const s of sides){
  const end=g.local(s*a,0,0,s*Math.PI/2)
  end.tri([-b,h,0],[b,h,0],[0,h+rise,0],wall)
  g.box(0,h+rise-run*rise/d,s*run/2,w+.94,.23,run/Math.cos(slope),sheets,0,s*slope)
 }
 g.box(0,h+rise+.1,0,w+1,.16,.29,roof)
}

// White clapboard churches with west towers. Myking's broad masonry nave
// has deep reveals. Seim's dark spire follows Kyrkjekontakten 01/2025.
function parish(lot,name,x,z,w,d,yaw,h,bell,spire){
 const meland=name==='Meland',stonework=name==='Myking',lygra=name==='Lygra'
 const g=lot(x,z,w,meland?25:d,yaw,68)
 if(!g)return
 const site=g.local(0,0,meland?4.8:0)
 const paint=stonework?{layer:concrete,color:0xe4dfcf}:site.finish(wood,[0,3.9,0],[4,0,4])(white)
 const choir=w*.23,nave=w-choir-3,bays=w>27?5:4
 const body=site.local((3-choir)/2,0,0)
 base(g,w,meland?25:d)
 pitched(body,nave,d,h,d*.36,paint)
 pitched(site.local((w-choir)/2,0,0),choir,d*.71,h-.58,d*.26,paint)
 if(meland)pitched(site.local(8,0,-11.8),11.5,8,4.5,2.1,paint)
 for(const s of sides){
  const front=body.local(0,0,s*d/2,s<0?Math.PI:0).near(620)
  for(let i=0;i<bays;i++){
   const u=nave*((i+.5)/bays-.5),y=h*.48
   front.box(u,y,.05,1.53,3.52,.18,stonework?0xa39f95:0xc3c6bb)
   front.box(u,y,.15,1.22,3.24,.1,windows)
   front.tri([u-.61,y+1.61,.2],[u+.61,y+1.61,.2],[u,y+2.35,.2],windows)
   const detail=front.near(240)
   detail.box(u,y+.25,.23,.065,3.85,.08,white)
   for(const k of sides)detail.box(u,y+.62*k,.23,1.28,.07,.08,white)
  }
  if(lygra||name==='Lindås'||name==='Alversund'){
   const wing=site.local(w/2-choir+1,0,s*(d/2-1.75),Math.PI/2)
   pitched(wing,3.5,4.6,4.3,1.3,white)
   wing.near(620).box(-s*1.79,2.22,0,.13,1.76,1.28,windows)
  }
 }
 const belfry=site.local(-w/2+2.62,0,0)
 const cap=lygra||name==='Alversund'?0x506c65:slate
 belfry.box(0,bell/2,0,5.24,bell,5.24,paint)
 for(const y of [bell-3.7,bell])belfry.box(0,y,0,5.83,.25,5.83,cap)
 for(let i=0;i<4;i++){
  const side=belfry.local(0,0,0,i*Math.PI/2)
  side.box(0,bell-1.85,2.64,2,2.35,.12,iron)
  for(let j=0;j<6;j++)side.near(350).box(0,bell-2.8+j*.36,2.76,2,.09,.14,0x777772)
  side.quad([-3,bell,3],[3,bell,3],[1.75,bell+1.55,1.75],[-1.75,bell+1.55,1.75],cap)
  side.tri([-1.75,bell+1.55,1.75],[1.75,bell+1.55,1.75],[0,bell+spire,0],cap)
 }
 belfry.box(-2.7,1.45,0,.21,2.9,2.34,0x684b3a)
 belfry.box(-2.7,5.2,0,.2,1.9,1.3,windows)
 belfry.box(0,bell+spire+.74,0,.13,1.84,.13,0xb9a361)
 belfry.box(0,bell+spire+1,0,.13,.13,1.28,0xb9a361)
}

// Pitched workshop bays with glazed clerestories, loading doors and vents.
function works(lot,x,z,w,d,yaw,h,color,bays){
 const g=lot(x,z,w,d,yaw,46)
 if(!g)return
 base(g,w,d)
 const step=d/bays
 for(let i=0;i<bays;i++){
  const bay=g.local(0,0,step*(i+.5)-d/2)
  pitched(bay,w,step-.32,h,step*.09,bay.finish(zinc,[4,0,4],[0,5,0])(color))
  for(const s of sides){
   const face=bay.local(s*w/2,0,0,s*Math.PI/2)
   face.box(0,h*.3,.09,step*.47,h*.6,.19,0x434d50)
   face.box(0,h*.75,.1,step*.78,1.4,.16,windows)
   for(let j=1;j<=7;j++)face.near(340).box(0,h*.07*j,.21,step*.47,.06,.055,0x939b99)
  }
  bay.box(-w*.24,h+step*.09+.3,0,w*.15,1.1,2.55,0xa5aca8)
 }
 for(const s of sides){
  g.box(0,h*.74,s*d/2,w-.9,1.67,.17,windows)
  const n=Math.ceil(w/6)
  for(let i=0;i<n;i++)g.near(620).box(w*((i+.5)/n-.5),h/2,s*d/2,.26,h,.36,0xb9c0b7)
 }
}

function block(lot,x,z,w,d,yaw,floors,color){
 const g=lot(x,z,w,d,yaw,44)
 if(!g)return
 base(g,w,d)
 const h=floors*3.6+.64
 g.box(0,h/2,0,w,h,d,{layer:concrete,color})
 g.box(0,h,0,w+.68,.52,d+.68,iron)
 g.box(-w*.21,h+.9,0,w*.18,1.3,d*.38,0x7a8180)
 for(const s of sides){
  const side=g.local(0,0,s*d/2,s<0?Math.PI:0)
  for(let i=0;i<floors;i++){
   const y=i*3.6+2.13,n=Math.round(w/3.2)
   side.box(0,y,.03,w-2,1.88,.16,windows)
   for(let j=1;j<n;j++)side.near(480).box((w-2)*(j/n-.5),y,.15,.3,1.89,.22,color)
  }
  side.box(0,1.62,.21,5.36,3.24,.26,iron)
  side.box(0,1.52,.39,3.38,3.04,.18,windows)
  side.box(0,3.46,.55,7,.34,1.6,white)
 }
}

// Nordgardsløa, the old barn now serving as Frekhaug's community hall.
function nordgardsloa(g){
 if(!g)return
 base(g,20,10)
 g.box(0,.77,0,20,1.54,10,stone)
 const woodwork=g.finish(wood,[3.8,0,3.8],[0,4,0])(0x933e30)
 pitched(g.local(0,1.54,0),20,10,4.25,3.72,woodwork)
 for(const s of sides){
  const face=g.local(0,0,s*5,s<0?Math.PI:0)
  face.box(0,1.65,.15,3.55,3.3,.35,0x52382b)
  face.box(0,3.46,.28,4.3,.15,1.08,iron,0,.24)
  for(const x of [-8,-5,-3,3,5,8]){
   face.near(560).box(x,3,.09,1.44,1.83,.23,white)
   face.near(560).box(x,3,.21,1.21,1.59,.1,windows)
   face.near(210).box(x,3,.27,.08,1.61,.08,white)
  }
  g.box(10*s,6.62,0,.17,1.5,1.1,windows)
 }
}

function pitch(lot,x,z,w,d,yaw){
 const g=lot(x,z,w+3,d+3,yaw,10)
 if(!g)return
 const bottom=g.low-.12
 g.box(0,bottom/2,0,w+3,-bottom,d+3,0x626c54)
 const m=g.near(850)
 for(let i=0;i<12;i++)m.box(w*((i+.5)/12-.5),.025,0,w/12,.05,d,i%2?0x478257:0x4f875b)
 m.box(0,.065,0,.15,.03,d,white)
 for(let i=0;i<24;i++){
  const t=i*Math.PI/12
  m.box(7*Math.sin(t),.065,7*Math.cos(t),1.86,.03,.14,white,t)
 }
 for(const s of sides){
  m.box(0,.065,s*d/2,w,.03,.15,white)
  m.box(s*w/2,.065,0,.15,.03,d,white)
  m.box(s*(w/2-13),.065,0,.15,.03,33,white)
  m.box(s*w/2,2.48,0,.17,.16,7.45,white)
  for(const k of sides){
   m.box(s*(w/2-6.5),.065,k*16.5,13,.03,.15,white)
   m.box(s*w/2,1.28,k*3.65,.17,2.4,.17,white)
   m.rod([s*(w/2-4),0,k*(d/2+1)],[s*(w/2-4),14,k*(d/2+1)],.12,0x868b88)
   m.box(s*(w/2-4),14,k*(d/2+1),2.14,.81,.33,white,0,-k*.4)
  }
 }
}

export function alver({lot}){
 parish(lot,'Meland',-6037,29856,28,15,.3,7.6,15.5,10)
 parish(lot,'Alversund',-3749,26402,24,13,-.91,6.9,13.8,8.2)
 parish(lot,'Seim',-1378,21411,27,12.6,-.98,7.6,15.9,10.8)
 parish(lot,'Lindås',-7788,8034,34,16.7,-.28,7.9,16.3,10.3)
 parish(lot,'Myking',1259,12125,33,15,-.5,7.4,14.8,9)
 parish(lot,'Hundvin',-4705,14910,24.5,12.5,-.9,6.5,12.5,8.5)
 parish(lot,'Lygra',-9967,13392,28,12.6,-.9,7.1,14.3,9.85)

 // Rossland school and pool, Vestbygd, Hjertås and Krossneset.
 block(lot,-13539,27648,74,20,-.38,2,0xb18369)
 block(lot,-13489,27644,38,18,-.37,2,0xc2c3ac)
 works(lot,-13441,27716,39,19,-.39,7.6,0x789493,1)
 block(lot,-7750,31257,48,23,-1.56,2,0xb8997b)
 works(lot,-9708,30665,107,53,-.02,11.3,0x899dab,3)
 works(lot,-2634,30389,94,37,-.79,14,0x859bb0,2)
 works(lot,-2627,30444,54,20,-.8,9,0xa0a5a2,1)
 works(lot,-2688,30401,62,36,-.8,12.6,0x768898,2)
 block(lot,-2735,30368,55,26,.78,3,0xbbc0bb)

 // Frekhaug town centre, folk high school and Fossemyra sports grounds.
 nordgardsloa(lot(-3194,32478,20,10,1.43,28))
 block(lot,-3417,32363,64,23,1.07,3,0xb7957a)
 block(lot,-3308,32403,52,31,-.52,2,0xa6a195)
 block(lot,-3061,32580,60,15,1.32,2,0xb89378)
 block(lot,-3380,32796,41,14,-.4,3,0xd1c2a0)
 block(lot,-3248,32804,30,14,1.14,2,0xcdb996)
 block(lot,-3303,32813,44,25,1.15,3,0xa96f54)
 works(lot,-3193,33025,53,36,-1.19,9,0x868987,2)
 works(lot,-4286,31823,85,47,.37,10,0x688579,1)
 works(lot,-4196,31771,43,40,.14,9,0x72888e,1)
 pitch(lot,-4305,31753,103,63,.37)
 pitch(lot,-4234,31890,94,60,-1.25)

 // Alversund, Seim and Lindås village centres.
 block(lot,-3776,26615,53,16,-1.18,2,0xb4a785)
 works(lot,-3628,26969,61,44,-.92,11.5,0x8f8979,1)
 block(lot,-1671,21538,76,20,-.94,2,0xb9b496)
 pitch(lot,-1727,21525,88,41,-.95)
 block(lot,-7655,7747,71,27,-.77,2,0xb4aaa0)
 block(lot,-7529,8347,67,24,-1.01,2,0xaa8267)
 block(lot,-7752,8297,53,26,-.91,2,0xc3b6a1)
 works(lot,-7509,8171,47,42,-.6,10.3,0x73918e,1)
 pitch(lot,-7585,8112,100,63,-.61)
 pitch(lot,-7442,8318,102,63,-.67)

 // Lyngheisenteret on Ytre Lygra, a low timber hall in the heath.
 const centre=lot(-10551,12667,38,16,-1.29,48)
 if(centre){
  base(centre,38,16)
  pitched(centre,38,16,3.8,2.55,centre.finish(wood,[3,0,3],[0,5,0])(0x83705b),0x555b55)
  for(const s of sides){
   centre.box(0,2,s*8.05,29,2.84,.18,windows)
   for(let i=-7;i<=7;i++)centre.near(560).box(i*2,1.85,s*8.2,.22,3.7,.34,0xa28e75)
   centre.box(19*s,1.6,0,.25,3.2,4,iron)
  }
 }
}
