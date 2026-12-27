// Mapped centres and principal axes from the Bergen OpenStreetMap extracts,
// 23 Dec 2026 (© OpenStreetMap contributors, ODbL). Dimensions are in metres.
// The smaller plans keep the silhouettes where the road mesh needs more room.
import {concrete,glass,zinc} from '../../../village/finishes.js'

const {PI,cos,sin,atan,hypot}=Math
const sides=[-1,1],slate=0x41464a,copper=0x547e70,cream=0xede7d6,iron=0x373839
const pane=glass(0x374b53),dark=glass(0x243436),blue=glass(0x57717c)
const stone={layer:concrete,color:0xada89c},render={layer:concrete,color:0xd6cfc0}

function faces(g,w,d,draw){
 for(const s of sides){
  draw(g.local(0,0,s*d/2,s<0?PI:0),w,false,s)
  draw(g.local(s*w/2,0,0,s*PI/2),d,true,s)
 }
}

function panel(g,x,y,w,h,color,z=.045){
 g.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color)
}

function glazing(g,w,d,bottom,h,levels,ribbon=false){
 faces(g.near(730),w,d,(f,n)=>{
  const count=Math.max(2,Math.round(n/3.7)),bay=n/count,dy=h/levels
  for(let j=0;j<levels;j++){
   const y=bottom+dy*(j+.24)
   if(ribbon)panel(f,0,y,n-1.1,dy*.56,j%3?pane:blue)
   else for(let i=0;i<count;i++)
    panel(f,(i+.5)*bay-n/2,y,bay*.49,dy*.56,(i+3*j)%5?pane:blue)
  }
  if(ribbon)for(let i=1;i<count;i++)panel(f,i*bay-n/2,bottom,.16,h,stone,.085)
 })
}

// Steep roofs with continuous ridges running along local Z.
function gable(g,w,d,y,rise,wall,color=slate){
 const run=w/2+.28,pitch=rise/(w/2),slope=hypot(run,pitch*run)
 const roof=g.finish(zinc,[0,0,4.5],[4,0,0])(color)
 for(const s of sides){
  const f=g.local(0,0,s*d/2,s<0?PI:0)
  f.tri([-w/2,y,0],[w/2,y,0],[0,y+rise,0],wall)
  g.box(s*run/2,y+rise-run*pitch/2,0,slope,.25,d+.64,roof,0,0,-s*atan(pitch))
 }
}

function crown(g,profile,color,n=8){
 function at(i,[y,r]){
  const a=(i+.5)*PI*2/n
  return [r*sin(a),y,r*cos(a)]
 }
 for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
  const a=profile[j-1],b=profile[j]
  if(b[1])g.quad(at(i,a),at(i+1,a),at(i+1,b),at(i,b),color)
  else g.tri(at(i,a),at(i+1,a),[0,b[0],0],color)
 }
}

function clock(f,h,r){
 f.rod([0,h,.08],[0,h,.22],r,iron,12)
 f.rod([0,h,.21],[0,h,.28],r*.89,cream,12)
 f.rod([-.54*r,h+.27*r,.32],[0,h,.32],.072,iron,4)
 f.rod([0,h,.32],[.58*r,h+.44*r,.32],.069,iron,4)
}

function church(g,w,d,kind){
 const john=kind==='Johannes',dom=kind==='Domkirken',ny=kind==='Nykirken',brick=0xb15440
 const wall=john?brick:dom?render:cream
 const nave=w*(dom?.74:.56),eave=john?14:12,span=dom||ny?11:7.6
 const tower=dom?28:john?32:ny?32:24,roof=john?copper:slate
 g.box(0,eave/2,2,nave,eave,d-4,wall)
 gable(g.local(0,0,2),nave,d-4,eave,john?9:7,wall,roof)
 if(!dom){
  const cross=g.local(0,0,4,PI/2)
  cross.box(0,eave/2,0,11,eave,w,wall)
  gable(cross,11,w,eave,7.2,wall,roof)
 }
 for(const s of sides){
  const side=g.local(s*nave/2,0,2,s*PI/2).near(730)
  for(let i=-3;i<=3;i++){
   const x=i*(d-4)/8
   if(!dom&&Math.abs(x)<7)continue
   panel(side,x,3.4,1.85,6.2,dark)
   side.tri([x-.925,9.6,.045],[x+.925,9.6,.045],[x,11.45,.045],dark)
   side.box(x+1.9,6.1,.21,.59,12.2,.61,wall)
   side.near(340).box(x,6.5,.095,.13,6.2,.13,wall)
  }
 }
 const b=ny?g.local((span-w)/2,0,4,-PI/2):g.local(0,0,(span-d)/2,PI)
 b.box(0,tower/2,0,span,tower,span,wall)
 b.box(0,tower-.2,0,span+.57,.38,span+.57,john?0x8c4135:stone)
 faces(b,span,span,(f,n,side,s)=>{
  for(const k of sides)panel(f,k*.93,tower-8.6,1.15,4.45,iron)
  if(john)f.tri([-n/2,tower,0],[n/2,tower,0],[0,tower+6,0],brick)
  clock(f.near(730),tower-1.65,1.08)
  if(!side&&s>0){
   panel(f,0,0,3.8,4.8,0x523529)
   f.tri([-1.9,4.8,.045],[1.9,4.8,.045],[0,6.4,.045],0x523529)
   f.near(340).box(0,2.4,.12,.11,4.8,.13,iron)
  }
 })
 if(john){
  crown(b,[[31.8,4.2],[37,2.94],[40,2.94],[61,0]],copper)
  for(const x of sides)for(const z of sides)
   crown(b.local(x*3.42,0,z*3.42),[[29,.73],[32,.77],[36,0]],copper)
 }else{
  const h=tower
  crown(b,[[h,span*.73],[h+2,span*.49],[h+3.6,1.95],[h+7,1.95],
   [h+7.4,2.4],[h+9,1.4],[h+(dom?11:16),0]],copper,12)
 }
 const top=john?61:tower+(dom?11:16)
 b.rod([0,top-.45,0],[0,top+2.2,0],.12,0xb08c48)
 b.box(0,top+1.55,0,1.55,.19,.19,0xb08c48)
}

function townHall(g,w,d){
 // Deep concrete ends and continuous horizontal window rows.
 g.box(0,2,0,w-1.8,4,d-2,dark)
 g.box(0,26,0,w,44,d,stone)
 g.box(0,48.27,0,w+.65,.56,d+.65,slate)
 g.box(0,49,3,w*.64,1.8,d*.48,stone)
 for(const s of sides){
  const f=g.local(s*w/2,0,0,s*PI/2)
  for(let j=0;j<12;j++){
   panel(f,0,4.37+j*3.62,d-3,2.05,pane)
   f.near(730).box(0,4.18+j*3.62,.19,d-.9,.32,.44,render)
  }
  for(let i=0;i<10;i++)f.box((i-4.5)*(d-5)/9,2,-.52,.47,4,.89,stone)
  for(let i=1;i<30;i++)panel(f.near(340),(i/30-.5)*(d-3),4,.09,43.7,iron,.087)
 }
}

function theatre(g,w,d){
 const body=d*.8
 g.box(0,8.3,0,w*.88,16.6,body,cream)
 glazing(g,w*.88,body,1,14.2,3)
 g.box(0,16.6,0,w*.91,.63,body+.7,render)
 gable(g,w*.88,body,16.8,4.3,cream,copper)
 g.box(0,12,-d*.32,w*.63,24,d*.32,render)
 g.box(0,24,-d*.32,w*.66,.72,d*.34,copper)
 const f=g.local(0,0,body/2)
 f.box(0,7.7,1.1,w*.62,15.4,3.3,cream)
 f.box(0,4.45,3,w*.68,.56,4,copper)
 for(let i=-2;i<=2;i++){
  f.box(i*w*.113,2.08,2.79,2.28,4.16,.14,0x5e4332)
  f.box(i*w*.113,9.1,2.79,2.17,6.5,.14,pane)
 }
 for(const s of sides){
  const t=f.local(s*w*.34,0,.65)
  t.rod([0,0,0],[0,16.6,0],2.93,cream,10)
  crown(t,[[16.5,3.21],[18,2.42],[19.3,0]],copper,10)
 }
 crown(f.local(0,0,-7),[[19.2,3.3],[22.5,2.68],[23.1,2.97],[25.1,0]],copper)
}

function grieg(g,w,d){
 // The acute point of the glazed foyer faces Edvard Griegs plass.
 const a=w/2,b=d/2,cut=-b+.24*d
 const plan=[[-a,-b],[a,cut],[a,b],[-a,b-4]]
 g.box(0,3.5,d*.1,w-5,7,d*.76,dark)
 for(let i=0;i<4;i++){
  const [x,z]=plan[i],[u,v]=plan[(i+1)%4],len=hypot(u-x,v-z)
  const face=g.local((x+u)/2,0,(z+v)/2,Math.atan2(v-z,x-u))
  panel(face,0,7,len,10.5,i===1?stone:pane,0)
  face.box(0,17.62,0,len,.52,.56,0x683d30)
  face.box(0,7.11,0,len,.4,.48,0x955440)
  const n=Math.ceil(len/3.25)
  for(let j=0;j<n;j++)face.near(730).box(j*len/n-len/2,12.25,.09,.17,10.25,.27,0x824331)
  if(i===3)for(let j=0;j<9;j++)face.box((j-4)*len/10,3.42,-1,.66,6.94,.97,stone)
 }
 const ring=y=>plan.map(([x,z])=>[x,y,z])
 g.quad(...ring(17.78).reverse(),slate)
 g.quad(...ring(7),cream)
 g.box(w*.08,22,d*.09,w*.71,9.4,d*.43,stone)
 g.box(w*.1,27,d*.18,w*.59,8,d*.21,stone)
 for(let i=-4;i<=4;i++)g.box(w*.418,23.35,d*(.05+i*.042),2.1,11.6,d*.023,render,.49)
}

function station(g,w,d){
 // Bergen station. Broad stone headhouse, arched shed roof and skylight.
 const hall=g.local(0,0,-d*.325,PI)
 hall.box(0,6.7,0,w,13.4,d*.35,0xb3aca0)
 gable(hall.local(0,0,0,PI/2),d*.35,w,13.4,5.6,stone,0x555855)
 glazing(hall,w,d*.35,0,13.3,3)
 for(const s of sides){
  const p=hall.local(s*(w/2-6),0,2)
  p.box(0,7.45,0,11.9,14.9,d*.34,stone)
  gable(p,11.9,d*.34,14.9,6,stone)
  for(let i=-1;i<=1;i++)p.box(i*2.45,9.1,d*.17,1.42,4.6,.17,pane)
 }
 const front=hall.local(0,0,d*.175+1)
 front.box(0,7,0,16,14,3,render)
 front.box(0,5.6,1.5,11,11.2,.27,dark)
 clock(front.local(0,0,1.54),9,1.52)
 for(const i of [-2,-1,1,2])front.box(i*2.53,3.43,1.67,.36,6.86,.48,stone)
 const shed=g.local(-w*.08,0,d*.168)
 shed.box(0,5,0,w*.72,10,d*.658,stone)
 glazing(shed,w*.72,d*.658,2,8,1)
 for(let i=0;i<10;i++){
  const at=(j,z)=>[-cos(j*PI/10)*w*.36,10+sin(j*PI/10)*8.6,z]
  const a=at(i,-d*.329),b=at(i+1,-d*.329),c=at(i+1,d*.329),e=at(i,d*.329)
  shed.quad(a,e,c,b,i===4||i===5?blue:0x606962)
  shed.tri([0,10,d*.329],c,e,pane)
 }
}

function collection(g,w,d){
 // The flanking pavilions sit forward of the long museum galleries.
 const wall=0xd2b788,h=14.7
 g.box(0,h/2,0,w*.73,h,d,wall)
 glazing(g,w*.73,d,0,h,3)
 gable(g,w*.73,d,h,4.2,wall)
 for(const s of sides){
  const end=g.local(0,0,s*d*.4,PI/2)
  end.box(0,h*.56,0,d*.2,h*1.12,w,wall)
  glazing(end,d*.2,w,0,h*1.12,3)
  gable(end,d*.2,w,h*1.12,3.9,wall)
 }
 const portico=g.local(0,0,0,-PI/2)
 portico.box(0,h*.53,0,14,h*1.06,w*.92,wall)
 gable(portico,14,w*.92,h*1.06,4.7,wall)
 for(let i=-2;i<=2;i++){
  portico.box(i*2.53,h*.55,w*.46,1.62,h*.74,.17,pane)
  portico.box(i*2.53+1.16,h*.57,w*.47,.45,h*.77,.59,cream)
 }
}

function permanenten(g,w,d){
 const basalt=0x555357
 g.box(0,9,0,w*.88,18,d,0xa15c45)
 glazing(g,w*.88,d,.25,16,3)
 for(const y of [3.3,9.5,16.5,18.2])g.box(0,y,0,w*.89,.46,d+.54,basalt)
 for(const s of sides){
  const face=g.local(w*.44*s,0,0,s*PI/2)
  for(let j=-4;j<=4;j++)face.box(j*d*.121,9,0,1.35,18,.68,basalt)
  face.box(0,9.8,.4,d*.32,19.6,2.3,basalt)
  for(const j of [-1,0,1]){
   const x=j*d*.067
   panel(face,x,3.3,2.36,4.6,0x632f2b,1.59)
   panel(face,x,10,2.19,4.6,pane,1.59)
   face.rod([x,14.6,1.54],[x,14.6,1.59],1.095,pane,10)
  }
  panel(face,0,.2,d*.29,2.9,pane,1.59)
  face.box(0,19.6,.31,d*.35,.6,2.8,slate)
 }
 g.box(0,19,0,w*.75,4,d*.2,slate)
}

function lysverket(g,w,d){
 const white=0xd8dad3
 g.box(0,7.2,0,w,14.4,d,white)
 glazing(g,w,d,0,11.4,2)
 glazing(g,w,d,11.6,2.8,1,true)
 g.box(0,14.4,0,w+.21,.34,d+.32,slate)
 g.box(0,11.42,0,w+.5,.36,d+.64,white)
 const t=g.local(w*.16,14.5,-d*.25)
 t.rod([0,0,0],[0,7.4,0],5.2,white,16)
 for(let i=0;i<3;i++)t.rod([0,.56+i*2.3,0],[0,1.72+i*2.3,0],5.25,blue,16)
 t.rod([0,7.35,0],[0,7.63,0],5.86,slate,16)
 t.rod([0,7.6,0],[0,13.87,0],.082,iron)
 crown(t,[[7.8,0],[8.5,.82],[9.3,0]],copper)
}

function county(g,w,d){
 // Vestlandshuset's dark glass envelope is divided by projecting floor bands.
 g.box(0,24.5,0,w,49,d,blue)
 g.box(0,50.5,0,w*.79,3,d*.68,slate)
 faces(g,w,d,(f,n)=>{
  for(let j=1;j<=12;j++)f.box(0,1.1+j*3.97,.12,n+.58,.61,.49,j%4?0x929b99:cream)
  const bays=Math.floor(n/1.95)
  for(let i=1;i<bays;i++)panel(f.near(730),n*(i/bays-.5),0,.18,49,iron)
 })
}

function hospital(g,w,d){
 g.box(0,11,0,w,22,d,0xbab1a0)
 glazing(g,w,d,1,21,5,true)
 for(let j=-1;j<=1;j++){
  const ward=g.local(0,22,d*j*.31)
  const h=22+(j+1)*1.3
  ward.box(0,h/2,0,w*.9,h,d*.177,render)
  glazing(ward,w*.9,d*.177,0,h,6,true)
  ward.box(w*.06,h+1.3,0,w*.57,2.6,d*.135,slate)
  ward.box(-w*.27,h+2,0,w*.074,4,d*.139,stone)
 }
 const pad=g.local(-w*.31,0,d*.08)
 pad.rod([0,22,0],[0,24.5,0],9.3,iron,16)
 pad.disc(0,24.52,0,8.8,8.8,0xd2b957)
 pad.disc(0,24.57,0,8.2,8.2,0x546e68)
 for(const s of sides)pad.box(s*2.2,24.63,0,.97,.08,7,cream)
 pad.box(0,24.64,0,3.5,.09,.94,cream)
}

function stadium(g,w,d){
 const turf=0x5a803f,red=0xa42428
 g.box(0,.12,0,w,.24,d,turf)
 const pitchWidth=w*.53,pitchLength=d*.65
 for(let i=0;i<10;i++)g.box(0,.25,(i-4.5)*pitchLength/10,pitchWidth,.025,pitchLength/10,i%2?turf:0x618c43)
 for(const s of sides){
  g.box(s*pitchWidth/2,.28,0,.2,.03,pitchLength,cream)
  g.box(0,.28,s*pitchLength/2,pitchWidth,.03,.2,cream)
 }
 g.box(0,.28,0,pitchWidth,.03,.2,cream)
 g.disc(0,.29,0,7,7,cream)
 g.disc(0,.3,0,6.8,6.8,turf)
 faces(g,w,d,(f,n,long)=>{
  const depth=(long?w:d)*.145,length=long?n:n*.71
  f.box(0,7,-depth*.16,length,14,depth*.32,stone)
  for(let j=0;j<3;j++)panel(f,0,1.6+4*j,length-1,2,pane)
  f.box(0,12.7,.1,length,.95,.28,red)
  f.box(0,15.68,-depth*.55,length,.79,depth*1.12,0x777f82,0,.069)
  const rows=f.near(730)
  for(let i=0;i<9;i++){
   rows.box(0,1+i*1.27,-depth*(.931-i*.075),length,1.5,depth*.081,i===4?cream:red)
  }
  for(let i=-4;i<=4;i++){
   const x=i*length*.107
   f.box(x,7.47,.14,.67,14.94,.73,render)
   rows.rod([x,13.5,0],[x,16.59,-depth],.19,cream,4)
   rows.box(x,16.67,-depth,3.3,.65,.6,cream)
  }
 })
}

function mast(g){
 const leg=(x,z,h)=>[x*Math.max(.87,3.24-h*.067),h,z*Math.max(.87,3.24-h*.067)]
 for(const x of sides)for(const z of sides){
  const point=h=>leg(x,z,h)
  g.rod(point(0),point(35),.21,iron,5)
  g.rod(point(35),point(47),.19,stone,5)
  for(let j=0;j<12;j++){
   const h=j*47/12,H=(j+1)*47/12
   g.rod(point(h),x===z?leg(-x,z,H):leg(x,-z,H),.114,slate,4)
  }
 }
 for(const y of [13,26,39,47]){
  const w=Math.max(.87,3.24-y*.067)*2+2
  g.box(0,y,0,w,.32,w,iron)
  g.rod([w/2,y+1,0],[w/2+1.46,y+1,0],1.13,cream,8)
 }
 for(let i=0;i<6;i++)g.rod([0,47+i*5,0],[0,52+i*5,0],.58-i*.067,i%2?0xb13b36:cream,8)
}

function stave(g,w,d){
 const tar=0x462e20,roof=0x302724
 for(const [scale,y,h,r] of [[1,0,2.2,3.1],[.71,3.2,1.7,3.1],[.43,6.6,1.4,3.8]]){
  g.box(0,y+h/2,0,w*scale,h,d*scale,tar)
  gable(g,w*scale,d*scale,y+h,r,tar,roof)
  for(const s of sides){
   const z=s*d*scale/2
   g.rod([0,y+h+r-.12,z],[0,y+h+r+.62,z+s*.66],.15,tar,5)
   g.rod([0,y+h+r-.12,z+s*.58],[0,y+h+r+.75,z-s*.25],.13,tar,5)
  }
 }
 g.box(0,11.3,0,2.2,3,2.2,tar)
 crown(g,[[12.7,1.94],[14.1,1.1],[14.3,1.4],[17.7,0]],roof,4)
 g.box(0,18,0,.11,1.51,.11,tar)
 g.box(0,18.28,0,.88,.13,.13,tar)
}

export function city({lot}){
 // Try the full plan close to its survey point before compressing the wings.
 function site(x,z,w,d,yaw,build,...args){
  for(const [scale,radius] of [[1,12],[.84,27],[.7,42]]){
   const a=w*scale,b=d*scale
   const f=lot(x,z,a,b,yaw,radius)
   if(!f)continue
   const base=.38-f.low,model=f.near(build===mast?4900:3100)
   model.box(0,-base/2,0,a,base,b,stone)
   build(model,a,b,...args)
   break
  }
 }
 site(1405,46451,14,60,-.46,townHall)
 site(932,46839,30,49,-.495,church,'Johannes')
 site(1557,46253,20,59,1.351,church,'Domkirken')
 site(944,46389,31,60,1.013,theatre)
 site(1399,46805,47,145,1.175,grieg)
 site(1713,46659,59,106,.878,station)
 site(1389,46136,32,44,1.693,church,'Korskirken')
 site(604,45890,31,43,1.02,church,'Nykirken')
 site(1646,47036,37,63,.139,county)
 site(1050,46941,36,81,1.06,collection)
 site(1184,46616,33,53,1.106,permanenten)
 site(1458,46758,28,86,1.181,lysverket)
 site(3004,49246,133,162,1.471,stadium)
 site(3111,48464,132,157,0,hospital)
 site(4315,48102,11,11,.306,mast)
 site(2778,52329,9,16,1.116,stave)
}
