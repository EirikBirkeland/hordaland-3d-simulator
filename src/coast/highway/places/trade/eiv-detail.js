import {concrete,glass,zinc} from '../../../village/finishes.js'

const {sin,cos,PI,hypot,atan2}=Math
const metal=0x9ca7a9, ink=0x141a1e, white=0xf7f5df
const cast=color=>({layer:concrete,color})

// Road 605, at the transition between ways 83691905 and 464297904.
// Stroke the two numerals as silhouettes so they work offline in the batch.
function limit(f,fifty){
 const face=f.local(0,2,0), close=face.near(80)
 f.rod([0,-.4,-.078],[0,.08,-.078],.108,cast(0x888987),10)
 f.rod([0,.06,-.078],[0,2.17,-.078],.036,metal,10)
 face.rod([0,0,-.016],[0,0,.011],.304,metal,40)
 for(const k of [-.124,.124]){
  close.box(0,k,-.034,.49,.027,.033,0x748286)
  close.box(0,k,-.083,.096,.036,.09,metal)
  for(const side of [-1,1])close.rod([side*.036,k,-.126],[side*.036,k,-.14],.009,0x667073)
 }
 const p=(r,i)=>[r*cos(i*PI/20),r*sin(i*PI/20),.017]
 for(let i=0;i<40;i++){
  face.quad(p(.298,i),p(.298,i+1),p(.232,i+1),p(.232,i),0xce2528)
  face.tri([0,0,.017],p(.232,i),p(.232,i+1),white)
 }
 const point=(x,y)=>[x*.001,y*.001,.024]
 const oval=(i,r,h)=>{
  const a=i*PI/16
  // A little straighter at the sides than a true ellipse.
  return point(85+r*cos(a)*(1+.3*sin(a)**2),h*sin(a))
 }
 for(let i=0;i<32;i++)face.quad(oval(i,68,113),oval(i+1,68,113),oval(i+1,30,78),oval(i,30,78),ink)
 const path=fifty?
  [[-29,93],[-125,93],[-132,4],[-113,15],[-92,20],[-70,19],[-49,11],[-36,-1],[-29,-21],[-29,-51],[-38,-72],[-54,-87],[-82,-94],[-106,-92],[-125,-82],[-139,-58]]:
  [[-138,63],[-125,81],[-104,92],[-80,94],[-58,89],[-42,78],[-34,61],[-34,44],[-42,27],[-57,14],[-79,6],[-56,0],[-39,-13],[-30,-31],[-30,-52],[-39,-72],[-55,-87],[-81,-94],[-108,-90],[-128,-78],[-141,-56]]
 function normal(i){
  const x=path[i+1][0]-path[i][0], y=path[i+1][1]-path[i][1]
  return [-y/hypot(x,y),x/hypot(x,y)]
 }
 let prev
 path.forEach(([x,y],i)=>{
  const [a,b]=normal(Math.max(0,i-1)),[c,d]=normal(Math.min(path.length-2,i))
  const s=Math.min(32,18/(1+a*c+b*d))
  const join=t=>point(x+t*s*(a+c),y+t*s*(b+d))
  const pair=[join(-1),join(1)]
  if(prev)face.quad(prev[0],pair[0],pair[1],prev[1],ink)
  prev=pair
 })
}

// Extend the existing shop forecourt from its oblique east edge. The
// varying grade is also used by the parked vehicles and charger plinths.
function forecourt(f,level){
 const tarmac=cast(0x696b69), edge=cast(0x77746c)
 const y=(u,v)=>level(u,v)+.067
 const p=(u,v,h=0)=>[u,y(u,v)+h,v]
 const cols=42,rows=54
 const shoulder=u=>3.73+.209*u
 const grid=(i,j)=>{
  const t=i/cols,s=j/rows
  const top=-.781+20.781*t
  const v=shoulder(top)*(1-s)+34*s
  const left=-.781+Math.min(0,(11.193-v)*.469)
  return p(left*(1-t)+20*t,v,j===0?.1:0)
 }
 const side=(a,b)=>f.quad(a,b,[b[0],b[1]-.33,b[2]],[a[0],a[1]-.33,a[2]],edge)
 let last=Array.from({length:cols+1},(_,i)=>grid(i,0))
 for(let j=1;j<=rows;j++){
  const row=last.map((_,i)=>grid(i,j))
  for(let i=0;i<cols;i++){
   f.quad(last[i],row[i],row[i+1],last[i+1],tarmac)
   if(j===1)side(last[i+1],last[i])
   if(j===rows)side(row[i],row[i+1])
  }
  if(row[0][2]>11.193)side(last[0],row[0])
  side(row[cols],last[cols])
  last=row
 }
 // The apron built by houses.js ends diagonally along the shopfront.
 // Continue it up to the gravel shoulder and the west end of the island.
 const ramp=(i,j)=>{
  const u=-.781-13.219*i/30
  const v=shoulder(u)+(11.193+.469*(u+.781)-shoulder(u))*j/16
  return p(u,v,j===0?.1:0)
 }
 for(let i=0;i<30;i++)for(let j=0;j<16;j++){
  const a=ramp(i,j),b=ramp(i+1,j),c=ramp(i+1,j+1),d=ramp(i,j+1)
  f.quad(a,b,c,d,tarmac)
  if(!j)side(a,b)
  if(i===29)side(b,c)
  if(j===15)side(c,d)
 }
 const bays=f.near(180)
 function line(x,z){
  for(let k=0;k<8;k++){
   const v=z+k*.6,w=v+.6
   bays.quad(p(x-.052,v,.024),p(x-.052,w,.024),p(x+.052,w,.024),p(x+.052,v,.024),0xd6d4c6)
  }
 }
 for(let i=0;i<=6;i++)line(-2.4+i*2.8,18.1)
 for(let i=0;i<=4;i++)line(6.5+i*3,26.6)
 // Four marked charging bays. A worn green roundel with a white plug.
 for(const u of [8,11,14,17]){
  const mark=(x,z)=>p(u+x,27.57+z,.044)
  const rim=i=>p(u+.62*cos(i*PI/12),27.57-.62*sin(i*PI/12),.022)
  for(let i=0;i<24;i++)bays.tri(p(u,27.57,.022),rim(i),rim(i+1),0x31876a)
  const block=(a,b,c,d)=>bays.quad(mark(a,b),mark(a,d),mark(c,d),mark(c,b),0xe4e4d6)
  for(const k of [-.11,.11])block(k-.038,-.376,k+.038,-.12)
  block(-.223,-.12,.223,.076)
  bays.quad(mark(-.223,.076),mark(-.09,.209),mark(.09,.209),mark(.223,.076),white)
  block(-.044,.209,.044,.399)
 }
 return y
}

// Low turf splitter, with radial kerbstones around both noses.
function island(f,y){
 const angle=atan2(2.4,11)
 const p=(u,v,h=0)=>{
  const x=6.1+u*cos(angle)-v*sin(angle),z=7.25+u*sin(angle)+v*cos(angle)
  return [x,y(x,z)+h,z]
 }
 const length=hypot(11,2.4),grass=0x738441
 const strip=(a,b)=>{
  const rock=cast(0xaaa89e)
  f.quad(a(1.25,-.08),b(1.25,-.08),b(1.25,.134),a(1.25,.134),cast(0x858781))
  f.quad(a(1.25,.134),b(1.25,.134),b(1.218,.16),a(1.218,.16),cast(0xbab9ad))
  f.quad(a(1.218,.16),b(1.218,.16),b(1.07,.16),a(1.07,.16),rock,[.68,1,1,.68])
  f.quad(a(1.07,.16),b(1.07,.16),b(1.07,.08),a(1.07,.08),rock)
  f.quad(a(1.07,.123),b(1.07,.123),b(.52,.178),a(.52,.178),grass,[.74,.74,1,1])
 }
 for(const side of [-1,1]){
  const along=i=>(r,h)=>p(length*i/22,side*r,h)
  for(let i=0;i<22;i++){
   const a=along(i),b=along(i+1)
   strip(a,b)
   f.quad(a(.52,.178),b(.52,.178),b(0,.19),a(0,.19),grass)
  }
  const u=side>0?length:0
  const around=i=>(r,h)=>p(u+side*r*sin(i*PI/10),r*cos(i*PI/10),h)
  for(let i=0;i<10;i++){
   const a=around(i),b=around(i+1)
   strip(a,b)
   f.tri(a(.52,.178),b(.52,.178),p(u,0,.19),grass)
  }
 }
 const close=f.near(80)
 // Small tufts in the shelter of the kerb.
 for(let i=0;i<107;i++){
  const u=length*(i/107),v=(i%2?1:-1)*(.72+.23*sin(i*21))
  const [x,h,z]=p(u,v,.08)
  for(let j=0;j<5;j++){
   const k=i*71+j*2.36,w=.035*sin(k),d=.035*cos(k)
   close.tri([x+w,h,z+d],[x-w,h,z-d],[x+2*d,h+.127+.065*cos(k*3),z-2*w],j%2?0x8f994e:0x647635,[.45,.45,1.15])
  }
 }
}

// The two cabinets use the UFC 200 and Terra 54 envelopes respectively.
function charger(f,large){
 const [w,d,h]=large?[.859,.998,2.079]:[.565,.780,1.9]
 const body=0xe7e6de,green=large?0x158054:0xc5cecc
 f.box(0,-.2,0,w+.33,.40,d+.24,cast(0x989891))
 f.box(0,.075,0,w-.023,.15,d-.022,0x404848)
 f.box(0,(h+.12)/2,0,w,h-.18,d,body)
 f.box(0,h-.036,0,w+.026,.072,d+.028,0xc9cfcc)
 f.box(0,h-.194,d*.5,w-.035,.235,.041,green)
 const core=f.local(0,0,d*.5),fine=core.near(80)
 core.box(0,1.24,.023,w*.61,.602,.055,0x303c3b)
 fine.box(0,1.34,.054,.217,.171,.016,glass(0x293f47))
 fine.box(0,1.39,.066,.189,.032,.013,0x70918c)
 fine.box(0,1.14,.062,.081,.089,.023,ink)
 fine.box(0,1.074,.061,.081,.013,.022,0x80d4a7)
 fine.rod([-.083,1.077,.049],[-.083,1.077,.078],.029,0xc63f2f,10)
 for(let k=0;k<8;k++)fine.box(0,.264+k*.024,.009,w*.72,.011,.026,0x687472)
 for(const side of [-1,1]){
  f.box(side*w/2,(h+.08)/2,-.046,.018,h-.29,d*.68,green)
  f.box(side*(w/2+.009),.48,-.04,.017,.42,d*.53,0x36433f)
  for(let i=0;i<11;i++)fine.box(side*(w/2+.02),.31+i*.033,-d*.5-.04,.015,.016,d*.5,0x687570)
  const a=w/2
  const cord=(x,y,z)=>[side*(a+x),y,z]
  core.box(side*(a-.036),1.15,.026,.104,.193,.07,0x243030)
  core.rod(cord(-.036,1.18,.049),cord(.042,1.144,.16),.043,ink,8)
  core.rod(cord(.042,1.144,.16),cord(.066,1.008,.16),.036,0x42494a,8)
  core.rod(cord(-.012,h-.31,-d*.24),cord(.089,h-.31,-d*.24),.042,0x272d30,8)
  // Dropped cable loop to the holster, with clearance over the plinth.
  const loop=[cord(.07,h-.31,-d*.24),cord(.17,h-.36,-d*.24),cord(.221,h-.5,-d*.23),
   cord(.242,.68,-.14),cord(.23,.36,-.08),cord(.208,.244,-.024),cord(.18,.202,.048),
   cord(.14,.235,.132),cord(.108,.323,.182),cord(.075,.54,.193),cord(.066,1.021,.16)]
  for(let i=1;i<loop.length;i++)core.rod(loop[i-1],loop[i],.022,ink,7)
 }
}

// The station photograph shows a shared, open-front shelter. Extend
// each upright down to its own footing on the crossfall.
function shelter(f,y){
 const steel=0x434d50,roof=y(16.1,32.2)+2.82
 const frame=f.local(14.8,roof,32.2)
 const pitch=.106
 const tin=frame.finish(zinc,[2.73,0,0],[0,-.24,2.25])
 frame.box(0,0,0,5.63,.096,2.47,tin(0x697578),0,pitch)
 for(const side of [-1,1]){
  frame.box(0,-.122*side-.012,1.217*side,5.68,.16,.05,steel)
  frame.box(2.8*side,-.017,0,.065,.14,2.48,steel,0,pitch)
  frame.box(0,-.149-.079*side,.74*side,5.44,.16,.1,steel)
  for(const v of [-.74,.74]){
   const u=2.46*side,base=y(u+14.8,32.2+v)-roof
   frame.box(u,base-.042,v,.27,.31,.27,cast(0x898e8c))
   frame.box(u,base+.115,v,.211,.037,.211,metal)
   const top=-.175-v*pitch
   frame.box(u,(top+base)/2,v,.102,top-base,.102,steel)
   frame.rod([u,top-.55,v],[u-side*.58,top-.03,v],.038,steel)
  }
 }
 for(let i=-3;i<=3;i++)frame.box(.74*i,-.079,0,.058,.091,2.35,metal,0,pitch)
 for(const u of [13.5,16.1])charger(f.local(u,y(u,32.2)+.176,32.2,PI),u<15)
}

export function build({g,x,z,height}){
 const f=g.local(x,0,z)
 const level=(u,v)=>height(x+u,z+v)
 const y=forecourt(f,level)
 island(f.near(180),y)
 const bearing=atan2(.98,.205)
 limit(f.near(180).local(19.1,level(19.1,-1.2),-1.2,bearing),false)
 limit(f.near(180).local(17.1,y(17.1,8.95)+.14,8.95,bearing-PI),true)
 shelter(f.near(180),y)
}
