import {wood,tiles,zinc,glass,concrete} from '../../../village/finishes.js'

// Radøy, Austrheim and Fedje. Footprint centres, axes and dimensions adapted
// from the 27 Dec 2026 OSM extracts (© OpenStreetMap contributors, ODbL).
// The long axis runs along X. Heights and elevations are interpretations.
const {sin,cos,PI,hypot,atan}=Math
const sides=[-1,1],ivory=0xeae7dc,slate=0x44484b,iron=0x343c3d
const pane=glass(0x384f5a),sea=glass(0x537384),red=0xa73929
const stone={layer:concrete,color:0x948f82}

function panel(g,x,y,w,h,color,z=.04){
 g.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color)
}
function window(g,x,y,w,h){
 const f=g.near(520)
 panel(f,x,y-.1,w+.2,h+.2,ivory)
 panel(f,x,y,w,h,pane,.07)
 panel(f,x,y,.085,h,ivory,.096)
 panel(f,x,y+h*.65,w,.085,ivory,.096)
}
function pitch(g,w,d,y,rise,wall,roof=slate){
 const r=d/2+.36,k=rise*2/d
 for(const s of sides){
  const f=g.local(s*w/2,0,0,s*PI/2)
  f.tri([-d/2,y,0],[d/2,y,0],[0,y+rise,0],wall)
  const material=g.finish(roof===red?tiles:zinc,[4,0,0],[0,0,4])(roof)
  g.box(0,y+rise-k*r/2,s*r/2,w+.66,.2,hypot(r,r*k),material,0,s*atan(k))
 }
 g.box(0,y+rise+.09,0,w+.81,.2,.24,roof)
}
function taper(g,y,h,r,R,color,n=12){
 const p=(i,y,r)=>[sin((i+.5)*2*PI/n)*r,y,cos((i+.5)*2*PI/n)*r]
 for(let i=0;i<n;i++){
  const a=p(i,y,r),b=p(i+1,y,r)
  if(R)g.quad(a,b,p(i+1,h,R),p(i,h,R),color)
  else g.tri(a,b,[0,h,0],color)
 }
}

// Hellisøy fyr, OSM w772718915. The Kystverket conservation plan shows
// a 32.3 m tapering cast iron tower, granite foot and two white belts.
// https://www.kystverket.no/globalassets/om-kystverket/kystkultur/fyr/vest/2017-11-8_hellisoy-forvaltningsplan-2017_lt_kort_sec.pdf
function hellisoy(g){
 const oxide=0xb53623,rad=y=>2.97-.041*y
 g.rod([0,0,0],[0,1,0],3.18,stone,16)
 let lo=.96
 for(const [hi,color] of [[7.9,oxide],[10.4,ivory],[16.85,oxide],[19.4,ivory],[26.4,oxide]]){
  taper(g,lo,hi,rad(lo),rad(hi),color,16)
  lo=hi
 }
 taper(g,26.4,27.5,1.89,2.7,oxide,16)
 g.rod([0,27.5,0],[0,27.86,0],2.98,0x7d2820,16)
 g.rod([0,27.86,0],[0,28.74,0],1.89,oxide,16)
 g.rod([0,28.74,0],[0,30.75,0],1.68,glass(0xffe5a1),16)
 g.rod([0,30.75,0],[0,31.04,0],2.03,oxide,16)
 taper(g,31.04,32.3,2.02,0,oxide,16)
 g.rod([0,32,0],[0,33.41,0],.085,iron)
 const f=g.near(1250)
 for(let i=0;i<16;i++){
  const a=i*PI/8,b=a+PI/8,p=(a,h)=>[sin(a)*2.83,h,cos(a)*2.83]
  f.rod(p(a,27.8),p(a,28.98),.052,iron,4)
  for(const h of [28.41,28.98])f.rod(p(a,h),p(b,h),.044,iron,4)
  f.box(1.68*sin(a),29.78,1.68*cos(a),.099,2.12,.1,iron,a)
 }
 for(let i=0;i<6;i++){
  const h=1+i*4.28,front=f.local(0,0,0,i%2?PI*.45:PI)
  const z=rad(h)
  front.box(0,h+.61,z-.15,i?.61:1.28,i?1.18:2.62,.32,ivory)
  front.box(0,h+.61,z+.02,i?.45:1.05,i?.99:2.42,.07,iron)
 }
}

function keeper(g,w,d){
 const wall=g.finish(wood,[3.6,0,0],[0,3.6,0])(ivory)
 g.box(0,2.2,0,w,4.4,d,wall)
 pitch(g,w,d,4.4,3.17,wall,red)
 g.box(w*.24,7.23,.5,.79,2,.92,stone)
 for(const s of sides){
  const f=g.local(0,0,s*d/2,s<0?PI:0)
  for(let i=-2;i<=2;i++){
   if(!i&&s===1)panel(f,0,0,1.24,2.4,0x703428)
   else window(f,i*w*.19,1.32,1.07,1.42)
  }
  window(g.local(s*w/2,0,0,s*PI/2),0,4.69,1.07,1.18)
 }
}

// Fedje sjøtrafikksentral, w483089297. Windows wrap the blue watch room
// overlooking the sea. The open lattice supports the radar above the roof.
function control(g,w,d){
 const blue=0x235780
 g.box(0,3,0,w*.41,6,d,stone)
 g.box(-w*.25,2.5,d*.12,w*.5,5,d*.34,stone)
 for(const s of sides){
  const f=g.local(w*.206*s,0,0,s*PI/2)
  for(let k=-4;k<=4;k++)window(f,k*d*.102,2.53,1.54,1.16)
 }
 const room=g.local(0,6,d*.19)
 room.rod([0,0,0],[0,1.48,0],6.25,blue,10)
 taper(room,1.48,4.16,6.25,6.9,sea,10)
 room.rod([0,4.14,0],[0,4.66,0],7.28,blue,10)
 taper(room,4.66,5.28,7.25,0,iron,10)
 for(let i=0;i<10;i++){
  const a=(i+.5)*PI/5
  room.rod([6.25*sin(a),1.48,6.25*cos(a)],[6.94*sin(a),4.19,6.94*cos(a)],.12,ivory,4)
 }
 const mast=g.local(0,6,-d*.32)
 for(let i=0;i<3;i++){
  const p=(k,h)=>[.87*sin(k*PI*2/3),h,.87*cos(k*PI*2/3)]
  mast.rod(p(i,0),p(i,16),.12,slate,5)
  for(let h=0;h<16;h+=2)mast.near(900).rod(p(i,h),p(i+1,h+2),.067,slate,4)
 }
 mast.box(0,16,0,3,.36,3,iron)
 mast.box(0,16.8,0,1.2,1.54,1.2,ivory)
 mast.box(0,17.89,0,6,.52,.62,ivory,.48)
 mast.rod([0,9,0],[1.37,9,0],.95,ivory,8)
}

function church(g,w,d,style){
 const plaster=style==='Fedje',small=style==='Sletta',wide=style==='Manger'
 const h=small?5.2:plaster?8:7.3,peak=h+d*.41,t=small?3.4:plaster?6.6:5.2
 const wall=plaster?{layer:concrete,color:ivory}:g.finish(wood,[3.8,0,0],[0,4,0])(ivory)
 const trim=small?0x6b493a:0xb1b3a5
 const nave=g.local(0,0,0),len=w-t*1.31
 nave.box(0,h/2,0,len,h,d,wall)
 pitch(nave,len,d,h,peak-h,wall)
 const choir=g.local(w/2-t*.48,0,0)
 choir.box(0,h*.41,0,t*.96,h*.82,d*.66,wall)
 pitch(choir,t*.96,d*.66,h*.82,d*.26,wall)
 const bays=small?3:wide?6:5
 for(const s of sides){
  const f=nave.local(0,0,s*d/2,s<0?PI:0)
  for(let j=0;j<bays;j++){
   const x=(j+.5-bays/2)*len/bays,y=h*.25
   window(f,x,y,1.37,h*.5)
   const a=h*.75
   if(plaster)f.near(520).rod([x,a,0],[x,a,.07],.69,pane,10)
   else f.near(520).tri([x-.685,a,.07],[x+.685,a,.07],[x,a+.95,.07],pane)
  }
  for(let j=0;j<=bays;j++)f.box((j-bays/2)*len/bays,h/2,.085,.21,h,.21,trim)
  f.box(0,.46,.08,len,.21,.23,stone)
 }
 const b=g.local((t-w)/2,0,0,-PI/2),top=peak+(plaster?3:small?1.78:3.46)
 b.box(0,top/2,0,t,top,t,wall)
 b.box(0,top-.18,0,t+.47,.38,t+.47,trim)
 for(let i=0;i<4;i++){
  const f=b.local(0,0,0,i*PI/2).local(0,0,t/2)
  for(const s of sides)panel(f,s*t*.108,top-2.7,t*.14,1.82,iron)
  if(i===0){
   panel(f,0,0,2.14,2.94,small?red:0x61392a)
   f.box(0,1.45,.095,.091,2.9,.14,iron)
   window(f,0,4.18,.81,1.2)
  }
 }
 const spire=plaster?0x547569:slate,tip=top+(small?5:wide?12:9)
 taper(b,top,top+1.94,t*.805,t*.37,spire,4)
 taper(b,top+1.94,tip,t*.381,0,spire,8)
 b.rod([0,tip-.26,0],[0,tip+1.31,0],.084,0xb69256)
 b.box(0,tip+.81,0,.83,.11,.11,0xb69256)
}

function school(g,w,d,color){
 const run=d*.61
 g.box(0,4,-(d-run)/2,w,8,run,stone)
 g.box(0,8,-(d-run)/2,w+.62,.59,run+.69,slate)
 for(const s of sides){
  const f=g.local(0,0,-(d-run)/2+s*run/2,s<0?PI:0)
  for(let j=0;j<2;j++){
   panel(f,0,.5+j*3.78,w-.7,3.39,color)
   panel(f,0,1.18+j*3.78,w-1.16,1.95,sea,.08)
  }
  const count=Math.floor(w/2.46)
  for(let i=1;i<count;i++)panel(f.near(650),w*(i/count-.5),.42,.18,7.29,ivory,.135)
 }
 const entry=g.local(-w*.21,0,d*.31)
 entry.box(0,2.19,0,w*.41,4.38,d*.38,color)
 entry.box(0,4.39,0,w*.42,.39,d*.39,slate)
 entry.box(0,1.54,d*.19,5.56,3.08,.21,pane)
 entry.box(0,3.22,d*.19,7.29,.3,2.35,ivory)
 for(const s of sides)entry.box(s*3.34,1.56,d*.19+.94,.2,3.12,.2,slate)
}

function hall(g,w,d,wall){
 const metal=g.finish(zinc,[4,0,0],[0,4,0])(wall)
 g.box(0,4.61,0,w,9.22,d,metal)
 pitch(g,w,d,9.22,1.49,metal)
 for(const s of sides){
  const f=g.local(0,0,s*d/2,s<0?PI:0)
  panel(f,0,6.55,w-1.18,1.63,pane)
  panel(f,0,0,5.36,3.44,iron)
  panel(f,0,.16,4.78,2.84,sea,.075)
  f.box(0,3.68,.72,7.3,.44,2.42,ivory)
  for(let i=-5;i<=5;i++)f.box(i*w*.091,7.42,.14,.23,3.6,.32,ivory)
 }
}

function station(g,w,d){
 g.box(0,3.08,0,w,6.16,d,stone)
 pitch(g,w,d,6.16,1.35,stone)
 const bays=w<16?2:3
 for(let j=0;j<bays;j++){
  const x=(j+.5-bays/2)*w/bays,f=g.local(x,0,d/2)
  panel(f,0,0,4.54,4.7,red)
  for(const i of [-1,0,1])panel(f,1.3*i,2.48,1.06,.82,pane,.09)
  for(let i=1;i<5;i++)panel(f,0,i*.88,4.45,.067,iron,.11)
 }
 for(const s of sides){
  const f=g.local(s*w/2,0,0,s*PI/2)
  for(let i=-1;i<=1;i++)window(f,i*3.15,2,1.59,1.32)
 }
}

export function radoy({lot}){
 function site(x,z,w,d,yaw,build,...args){
  const tower=build===hellisoy
  for(const [k,r] of tower?[[1,0],[1,26]]:[[1,11],[.84,28],[.74,47]]){
   const a=w*k,b=d*k,f=lot(x,z,a,b,yaw,r)
   if(!f)continue
   const g=f.near(tower?4900:build===church||build===control?2800:1900)
   const low=f.low-.35
   if(tower)g.rod([0,low,0],[0,.03,0],3.21,stone,16)
   else g.box(0,low/2,0,a,-low,b,stone)
   build(g,a,b,...args)
   break
  }
 }
 // Fedje, including the two keepers' houses north of the tower.
 site(-32205,6336,6.5,6.5,0,hellisoy)
 site(-32195,6244,13,8,-.608,keeper)
 site(-32179,6261,12,9,1.099,keeper)
 site(-32899,3214,29,26,-1.401,control)
 site(-31975,3062,32,12,.022,church,'Fedje')
 site(-31639,3453,54,23,-.078,school,0xa55d3d)
 site(-31758,3442,35,31,-.07,hall,0x66736b)
 // Fosnøyna and Mastrevik.
 site(-21043,5023,28,13,-.047,church,'Austrheim')
 site(-19859,2287,63,27,-.682,school,0x946141)
 site(-19812,3179,52,38,-.688,hall,0x596b74)
 site(-20191,2728,14,10,-.671,station)
 // Radøy. The shorter white chapel at Sletta is Emigrantkyrkja.
 site(-20365,12415,32,12,-.615,church,'Hordabø')
 site(-13643,13883,18,9,-.691,church,'Sletta')
 site(-14133,18665,36,15,-.434,church,'Manger')
 site(-8132,21903,29,13,-1.289,church,'Sæbø')
 site(-19622,11681,44,31,-.791,hall,0x96382e)
 site(-20385,12035,52,19,-.793,school,0x984d37)
 site(-14379,18662,64,27,.068,school,0x956346)
 site(-13997,19064,59,33,-.622,school,0x718184)
 site(-14047,19098,42,33,.948,hall,0x658493)
 site(-13892,18874,21,14,1.299,station)
}
