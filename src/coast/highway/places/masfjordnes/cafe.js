import {wood,concrete,tiles,zinc,glass} from '../../../village/finishes.js'
import {cars} from '../../../village/cars.js'
import {windows} from '../hosteland/shop.js'

const {PI,hypot,atan2,sin,cos}=Math
const both=[-1,1],white=0xf1eee1,cream=0xdad8cb,iron=0x353b3d,galv=0x97a4a2
const oak=0x998268,ink=0x25282a,red=0xa73d32,blue=0x275680
const cast=color=>({layer:concrete,color})

// The café's name, the tall roadside lettering and the smaller timber
// directions are painted. Keep them flat like the originals.
const paths={
 S:'67 58 18 07 05 14 54 63 61 50 10 01',
 A:'00 28 38 60|14 54',N:'00 08 60 68',D:'00 08 48 67 61 40 00',
 E:'68 08 00 60|04 54','É':'68 08 00 60|04 54|39 5a',
 F:'00 08 68|04 54',K:'08 00|68 03|25 60',
 H:'08 00|68 60|04 64',U:'08 01 10 50 61 68',I:'18 58|38 30|10 50',
 L:'08 00 60',G:'67 58 18 07 01 10 50 61 64 34',R:'00 08 58 67 65 54 04|34 60',
 a:'05 16 46 55 50|53 13 02 01 10 40 51',f:'20 27 38 58|05 45',
 'é':'03 53 55 46 16 05 01 10 40 51|27 48'
}
function paint(g,text,x,y,z,h,color,aspect=.57){
 const step=h*aspect
 for(let i=0;i<text.length;i++)for(const path of paths[text[i]].split('|')){
  let p
  for(const pt of path.split(' ')){
   const q=[x+step*(i-text.length*.5+.14+.12*Number(pt[0])),y+h*(parseInt(pt[1],16)/8-.5)]
   if(p){
    const dx=q[0]-p[0],dy=q[1]-p[1],r=h*.044/hypot(dx,dy)
    const side=(a,s,t)=>[a[0]+r*(s*dy+t*dx),a[1]+r*(-s*dx+t*dy),z]
    g.quad(side(p,1,-.65),side(q,1,.65),side(q,-1,.65),side(p,-1,-.65),color)
   }
   p=q
  }
 }
}
function cup(g){
 const rim=[0,0,.021]
 for(let i=0;i<12;i++){
  const curve=j=>[.459*cos(j*PI/12),-.586*sin(j*PI/12),.021]
  g.tri(rim,curve(i),curve(i+1),ink)
 }
 for(let i=0;i<9;i++){
  const arc=(j,r)=>[.509+r*cos((j-5)*.43),-.134+r*sin((j-5)*.43),.021]
  g.quad(arc(i,.166),arc(i,.11),arc(i+1,.11),arc(i+1,.166),ink)
 }
 for(const x of [-.124,.124])for(let i=0;i<7;i++){
  const tip=(j,s)=>[x-.065*sin(j*.94)+s*(.055-j*.007),j*.08,.021]
  g.quad(tip(i,-1),tip(i,1),tip(i+1,1),tip(i+1,-1),ink)
 }
}

// The two offset ridges meet above the inside corner. The independent
// roof slopes follow the 1 m Kartverket surface survey, with the
// roadside apron as datum. +Z is east on the plastered range.
function range(g,w,d,ridge,high,minus,plus,plaster){
 const depth=d/2,detail=g.near(350),join=plaster?0:3.76
 g.shadow(0,.012,0,w+1.42,d+1.25,.51)
 g.box(0,-.34,0,w+.06,.94,d+.06,cast(0x858581))
 const cladding=f=>plaster?cast(0xf0eee6):f.finish(wood,[0,3.33,0],[3.56,0,0])(0xe3e2d9)
 for(const s of both){
  const h=s>0?plus:minus,opposite=s>0?minus:plus
  const angle=atan2(high-h,depth-s*ridge),run=depth-s*ridge+.29,length=run/cos(angle)
  const edge=high-length*sin(angle),mid=(high+edge)*.5
  if(plaster||s<0){
   const end=g.local(w*.5*s,0,0,s*PI/2),wall=cladding(end)
   end.quad([-depth,.12,0],[depth,.12,0],[depth,opposite,0],[-depth,h,0],wall,[.7,.76,.96,.95])
   end.tri([-depth,h,0],[depth,opposite,0],[-s*ridge,high,0],wall,[.96,.95,.8])
  }
  const face=g.local(0,0,depth*s,s<0?PI:0)
  face.quad([-w/2,.12,0],[w/2,.12,0],[w/2,h,0],[-w/2,h,0],cladding(face),[.69,.73,.86,.85])
  const skin=g.finish(plaster?tiles:zinc,[3.44,0,0],[0,-4*sin(angle),4*s*cos(angle)])(plaster?0xa54e38:red)
  const zMid=ridge+s*run/2,zEdge=s*(depth+.29)
  g.box(0,mid,zMid,w+.46,.154,length,skin,0,s*angle)
  if(!plaster){
   // Carry only the upper section across the valley. The north slope
   // ends inside the main gable, clear of the café sign.
   const span=3.34
   g.box(w/2+.23+join/2,high-.5*span*Math.tan(angle),ridge+s*span/2,
     join,.154,span/cos(angle),skin,0,s*angle)
  }
  const inset=plaster&&s<0?7.68:0
  g.box(-inset/2,edge-.073,zEdge,w+.54-inset,.215,.115,iron)
  for(const k of both){
   if(!plaster&&k>0)continue
   detail.box(k*(w/2+.23),mid,zMid,.12,.26,length+.11,white,0,s*angle)
   if(k>0&&s<0)continue
   const x=k*(w/2-.19),z=s*(depth+.105)
   detail.rod([x,edge-.11,zEdge],[x,edge-.43,z],.058,iron)
   detail.rod([x,edge-.43,z],[x,.06,z],.052,iron)
  }
 }
 g.box(join/2,high+.091,ridge,w+.55+join,.113,.246,plaster?0x94402f:red)
}

function flowers(g,purple=false){
 const f=g.near(90)
 g.near(350).rod([0,0,0],[0,.42,0],.268,purple?oak:0x9b5236,9)
 f.rod([0,.36,0],[0,.442,0],.298,purple?0xb7a58c:0xb36747,9)
 for(let i=0;i<8;i++){
  const x=.18*cos(2.39*i),z=.18*sin(2.39*i),y=.58+.087*sin(i)
  f.rod([x*.5,.402,z*.5],[x,y,z],.122,i%2?0x455930:0x657946)
  f.rod([x,y,z],[x,y+.089,z],.079,purple?0x7038a7:[0xc32a39,0x9257b0,0xee6b82][i%3],4)
 }
}

function table(g,parasol){
 const m=g.near(350),f=g.near(90)
 m.shadow(0,.012,0,1.78,2.41,.37)
 m.box(0,.745,0,1.14,.087,.92,white)
 for(const s of both){
  m.box(0,.421,s*.897,.49,.068,.445,0x505758)
  m.box(0,.784,s*1.092,.486,.21,.05,iron)
  for(const k of both){
   m.box(k*.436,.36,s*.34,.074,.72,.074,iron)
   m.box(k*.205,.44,s*1.078,.044,.88,.044,iron)
   f.box(k*.205,.21,s*.741,.044,.42,.044,iron)
  }
 }
 if(!parasol)return
 m.rod([0,.78,0],[0,2.765,0],.037,white)
 function edge(i,h){
  return [1.543*cos(i*PI/5),h,1.543*sin(i*PI/5)]
 }
 for(let i=0;i<10;i++){
  const cloth=i%2?0x56768c:0xe1dfd3
  m.tri(edge(i,2.29),[0,2.75,0],edge(i+1,2.29),cloth)
  m.quad(edge(i,2.29),edge(i+1,2.29),edge(i+1,2.16),edge(i,2.16),cloth)
  f.rod(edge(i,2.276),[0,2.738,0],.019,cream,5)
 }
}


function frontWindow(g,x,y,w,h,frame=cream){
 const f=g.local(x,y,0)
 f.box(0,0,.03,w+.121,h+.118,.108,frame)
 f.quad([-w/2,-h/2,.089],[w/2,-h/2,.089],[w/2,h/2,.089],[-w/2,h/2,.089],
   glass(0x35454e),[.48,.61,1.39,1.24])
 // Reveal the shaded timber rebate around the glass at close range.
 const detail=f.near(90),a=w/2,b=h/2
 for(const s of both){
  detail.quad([s*a,-b,.09],[s*a,b,.09],[s*(a+.046),b+.046,.124],[s*(a+.046),-b-.046,.124],
    frame,[.52,.51,.95,.96])
  detail.quad([-a,s*b,.09],[a,s*b,.09],[a+.046,s*(b+.046),.124],[-a-.046,s*(b+.046),.124],
    frame,[.45,.44,.85,.88])
  detail.quad([s*(a+.046),-b-.046,.124],[s*(a+.046),b+.046,.124],
    [s*(a+.058),b+.058,.083],[s*(a+.058),-b-.058,.083],frame)
  detail.quad([-a-.046,s*(b+.046),.124],[a+.046,s*(b+.046),.124],
    [a+.058,s*(b+.058),.083],[-a-.058,s*(b+.058),.083],frame)
 }
 f.near(350).box(0,-b-.068,.099,w+.19,.067,.19,iron,0,.115)
}
function directionSign(g){
 const m=g.near(350),f=g.near(90)
 for(const s of both){
  m.box(s*.53,.992,0,.072,1.99,.08,oak)
  f.rod([s*.46,1.108,.086],[s*.21,.766,.111],.009,galv,4)
 }
 const boards=m.finish(wood,[0,4.23,0],[3,0,0])
 m.box(0,1.61,.05,1.68,.286,.062,boards(0xb0c4b9))
 m.box(0,1.189,.059,1.74,.354,.065,boards(white))
 paint(f,'Kafé',0,1.608,.085,.176,blue,.69)
 paint(f,'HUSFLID',-.395,1.19,.096,.134,blue,.64)
 paint(f,'GALLERI',.395,1.19,.096,.134,blue,.64)
 flowers(g.local(0,.254,.098),true)
}

function entrance(g){
 const m=g.near(350),f=g.near(90)
 // North gable. The entrance is recessed around the right-hand corner.
 const wall=g.local(0,0,0,PI)
 frontWindow(wall,4.52,4.024,.49,.516)
 for(const x of [1.18,2.96,7.57])frontWindow(wall,x,1.896,.716,.977)
 paint(wall.near(350),'SANDNESKAFÉEN',5.38,1.336,.021,.363,ink,.666)
 cup(wall.near(350).local(6.107,2.269,0))
 const road=g.local(0,0,0,PI/2)
 paint(road.near(350),'Kafé',-1.823,1.989,.02,1.147,0x343437,.574)
 for(let i=0;i<5;i++)frontWindow(road,-3.97-i*2.44,1.91,1.201,1.28,iron)
 // The service wall and its row of windows run below a tiled snow guard.
 for(const y of [3.235,3.332])m.rod([-.318,y,.296],[-.318,y,14.967],.019,iron,5)
 for(let i=0;i<13;i++){
  const z=.322+1.215*i
  f.rod([-.427,3.279,z],[-.318,3.333,z],.036,iron,4)
 }
 // The original masonry at the downpipe has been left exposed.
 for(let i=0;i<7;i++)m.box(.01,.088+.164*i,-.047,.331,.155,.243,cast(i%2?0x787166:0x9a8f7b))
 m.box(-.286,2.457,-.102,.086,.147,.218,iron)
 m.box(-.286,2.368,-.19,.143,.106,.294,galv,0,.243)
 const brow=wall.near(350).local(3.202,2.966,0)
 brow.box(0,-.143,.548,5.51,.104,1.184,brow.finish(zinc,[2.51,0,0],[0,0,3.42])(red),0,.247)
 brow.box(0,-.341,1.103,5.62,.136,.132,iron)
 for(const s of both){
  brow.box(2.681*s,-.216,.549,.108,.185,1.159,white,0,.247)
  brow.rod([s*2.68,-.626,0],[s*2.68,-.231,.78],.062,oak,4)
 }
 brow.rod([-1.53,-.33,1.103],[-1.53,-.669,.12],.052,iron)
 brow.rod([-1.53,-.669,.12],[-1.53,-2.81,.12],.052,iron)
 wall.box(5.178,.071,1.352,9.76,.166,2.705,cast(0xada99d))
 wall.box(5.285,-.179,3.807,10.75,.341,7.651,cast(0x989587))
 // Irregular joints in the flagstone landing.
 const paving=wall.near(90)
 for(let i=0;i<15;i++){
  let a=[.34+i*.64,.159,0]
  for(let j=1;j<=4;j++){
   const b=[a[0]+.129*sin(i*1.882+j),.159,.672*j]
   const c=[b[0]+.012,.159,b[2]],d=[a[0]+.012,.159,a[2]]
   paving.quad(a,b,c,d,0x7b776d)
   if(j<4)paving.quad(b,[b[0]+.648,.159,b[2]],[b[0]+.648,.159,b[2]+.017],[b[0],.159,b[2]+.017],0x827e72)
   a=b
  }
 }
 flowers(wall.local(2.093,.154,.582))
 flowers(wall.local(7.925,.154,.582))
 directionSign(wall.local(5.514,0,7.326,-.48))
 // The 3.20 by 3.52 m return at the entrance is open below the eave.
 const side=g.local(-8.59,0,0,PI/2)
 const plank=side.finish(wood,[0,3.44,0],[3.1,0,0])(white)
 g.box(-10.88,.923,-3.31,4.58,2.526,6.62,plank)
 windows(side,1.384,1.243,0,1.948,2.15,2,white)
 g.box(-6.99,-.178,-4.86,3.2,.389,3.52,cast(0x938e80))
 g.box(-6.99,2.161,-4.86,3.27,.09,3.52,white)
 g.box(-5.5,2.167,-4.86,.115,.158,3.58,white)
 for(const z of [-3.156,-6.564])m.box(-5.5,1.08,z,.115,2.16,.115,white)

 // The ridge lies west of centre. Only the inner part of the east
 // slope continues past the posts to meet the transverse roof.
 const ridge=-10.18,high=3.825
 const metal=g.finish(zinc,[0,0,2.33],[3,0,0])(red)
 function slope(s,span,pitch,start,end,edge){
  const angle=-s*atan2(pitch,1),width=span/cos(angle),d=end-start,z=(start+end)/2
  const x=ridge+s*span/2,y=high-pitch*span/2
  g.box(x,y,z,width,.135,d,metal,0,0,angle)
  if(!edge)return
  m.box(x,y-.026,start+.013,width+.08,.194,.112,white,0,0,angle)
  m.box(ridge+s*span,high-pitch*span-.058,z,.121,.144,d,iron)
  const guard=ridge+s*(span-.49),base=high-pitch*(span-.49)
  for(const h of [.12,.216])f.rod([guard,base+h,-6.68],[guard,base+h,-3.197],.022,galv)
  for(let i=0;i<4;i++){
   const u=-6.65+i*1.14
   f.rod([guard,base+.21,u],[guard-s*.119,base+.093,u],.023,iron,4)
  }
 }
 slope(-1,3.25,.435,-6.89,1.26,true)
 slope(1,5.05,.33,-6.89,-2.96,true)
 slope(1,1.78,.33,-2.96,1.26,false)
 g.box(ridge,high+.078,-2.815,.22,.114,8.15,red)
 const end=g.local(0,0,-6.62,PI)
 const boards=end.finish(wood,[0,3.44,0],[3.1,0,0])(white)
 end.quad([5.39,2.186,0],[13.17,2.186,0],[13.17,2.524,0],[5.39,2.244,0],boards)
 end.tri([5.39,2.244,0],[13.17,2.524,0],[10.18,high,0],boards)
 g.quad([-8.59,2.186,-3.1],[-5.39,2.186,-3.1],[-5.39,2.244,-3.1],[-8.59,3.3,-3.1],boards)
 side.quad([0,2.186,0],[6.62,2.186,0],[6.62,3.3,0],[0,3.3,0],plank)
 g.quad([-13.17,2.186,-6.62],[-13.17,2.186,0],[-13.17,2.524,0],[-13.17,2.524,-6.62],plank)
 m.box(-6.99,2.731,-2.975,3.54,.168,.11,white,0,0,-atan2(.33,1))

 // Glazed doorway on the recessed wall, flanked by the notice frames.
 const door=side.local(4.86,0,0)
 door.box(0,1.058,.037,1.173,2.109,.089,cream)
 door.box(0,1.06,.09,1.023,2.003,.049,iron)
 door.quad([-.433,.499,.118],[.433,.499,.118],[.433,1.973,.118],[-.433,1.973,.118],glass(0x243239),[.6,.66,1.11,1.14])
 door.near(350).box(0,.055,.14,1.158,.082,.29,galv)
 door.near(90).box(.421,1.069,.163,.038,.395,.06,galv)
 for(const x of [-.991,.991]){
  door.box(x,1.54,.055,.567,.844,.071,iron)
  door.box(x,1.54,.096,.491,.766,.024,white)
  door.near(90).box(x,1.677,.115,.436,.336,.017,x<0?blue:0x925549)
 }
}

function veranda(g){
 const m=g.near(350),fine=g.near(90)
 g.box(-4.7,-.041,16.72,7.98,.513,3.16,g.finish(wood,[0,0,3.45],[3.21,0,0])(oak))
 g.box(-4.7,2.61,16.9,8.404,.147,3.616,g.finish(tiles,[3.44,0,0],[0,0,3.63])(0x9b4233),0,.241)
 g.box(-4.7,2.118,18.65,8.476,.163,.128,iron)
 m.box(-4.7,2.185,18.187,8.03,.148,.141,white)
 for(const s of both)m.box(-4.7+s*4.19,2.579,16.9,.104,.194,3.67,white,0,.241)
 for(let i=0;i<5;i++){
  const x=-8.59+i*1.946
  m.box(x,1.166,18.187,.137,1.931,.137,white)
  if(i!==4)for(const y of [.337,1.16])m.box(x+.973,y,18.192,1.942,.107,.12,oak)
  if(i!==4)for(let j=1;j<=9;j++)fine.box(x+j*.192,.743,18.192,.081,.791,.048,white)
 }
 const wall=g.local(-4.234,0,15.26)
 windows(wall,0,1.341,0,1.828,2.129,2,iron)
 for(const s of both)windows(wall,2.83*s,1.597,0,2.197,1.491,3,white)
 frontWindow(wall,-.296,4.017,.646,.733)
}

function stage(g){
 const m=g.near(350),f=g.near(90)
 // Timber proscenium with exposed rafters, corner braces and a dark backcloth.
 g.box(0,.146,0,6.394,.291,2.99,g.finish(wood,[0,0,3.3],[3.44,0,0])(oak))
 g.box(0,3.212,0,6.959,.164,3.781,g.finish(zinc,[3.12,0,0],[0,0,3])(red),0,-.155)
 g.box(0,1.576,-1.431,6.393,2.725,.124,ink)
 m.box(0,3.175,1.385,6.655,.198,.161,oak)
 for(const s of both){
  m.box(3.092*s,1.687,1.401,.152,2.875,.152,white)
  m.box(3.092*s,1.635,-1.391,.152,2.831,.152,white)
  m.box(s*2.698,2.717,1.391,1.139,.117,.125,white,0,0,s*.794)
  m.box(3.102*s,.866,0,.115,1.166,2.87,white)
  f.box(2.622*s,.507,1.164,.576,.387,.433,ink,0,-.272)
 }
 for(let i=-4;i<=4;i++)f.box(i*.748,3.078,0,.122,.151,3.758,oak,0,-.155)
}

function fencing(g,len,n){
 const m=g.near(350)
 for(let i=0;i<=n;i++)m.box(len*i/n,.528,0,.099,1.068,.096,white)
 for(let i=0;i<5;i++)m.box(len/2,.132+.214*i,.051,len,.146,.048,white)
}
function terrace(g){
 const m=g.near(350),f=g.near(90)
 g.box(0,-.249,0,13.546,.497,11.042,cast(0xa7a293))
 // Two rows of braced supports under the part overhanging the bank.
 for(let i=-2;i<=2;i++){
  const z=i*2.575
  for(const x of [-6.436,-3.06])g.rod([x,-5.82,z],[x,-.382,z],.179,0x585145,8)
  m.box(-4.754,-.545,z,3.985,.2,.197,0x736352)
  m.rod([-6.436,-2.27,z],[-3.06,-.582,z],.095,oak,5)
 }
 fencing(g.local(-6.661,0,-5.386,-PI/2),10.682,6)
 fencing(g.local(-6.661,0,5.331),13.217,7)
 stage(g.local(-3.236,0,-3.818))
 // Flower pots line the stone divider beside the east door.
 g.box(5.275,.32,.418,.665,.641,7.592,cast(0x847967))
 m.box(5.273,.664,.423,.72,.087,7.657,cast(0xbdb39e))
 for(let i=0;i<10;i++)for(let j=0;j<2;j++){
  f.box(4.947,.158+j*.296,-2.911+i*.74+.134*j,.065,.282,.714,cast([0x8a8075,0x938671,0x726a5c][(i+j*2)%3]))
 }
 for(let i=0;i<5;i++)flowers(g.local(5.266,.704,-2.929+1.63*i))
 for(const x of [-4.766,-1.19,2.451])for(const z of [.011,3.487]){
  table(g.local(x,0,z,.076*sin(x)+PI/2),z>2&&x!==-1.19)
 }
 flowers(g.local(-6.002,0,4.827))
}

export function cafe(g,height){
 // Origin is the north-east corner of the tiled range on OSM way 677827295.
 range(g.local(-4.295,0,7.63,PI/2),15.26,8.59,-.235,5.12,3.205,2.97,true)
 range(g.local(-16.815,0,2.641),16.45,9.161,.829,5.085,2.35,3.03,false)
 g.box(-21.928,-2.933,2.641,6.254,5.218,9.205,cast(0x797873))
 // The southern service wing steps twice just before the veranda.
 // Continue the inclined roof down to the terrace-side wall.
 const wall=g.finish(wood,[0,3.33,0],[3.56,0,0])(white)
 g.box(-10.05,.838,11.095,2.92,2.216,7.75,wall)
 g.box(-8.917,.84,15.055,.654,2.21,.17,wall)
 g.tri([-11.51,1.946,14.97],[-9.244,1.946,14.97],[-9.244,2.728,14.97],wall)
 g.quad([-9.244,1.945,15.14],[-8.59,1.945,15.14],[-8.59,2.95,15.14],[-9.244,2.728,15.14],wall)
 g.quad([-9.244,1.945,14.97],[-9.244,1.945,15.14],[-9.244,2.728,15.14],[-9.244,2.728,14.97],wall)
 g.box(-10.05,2.451,11.16,3.55,.14,8.304,g.finish(zinc,[0,0,3],[3,0,0])(red),0,0,atan2(.345,1))
 g.near(350).box(-10.05,2.407,15.31,3.56,.166,.105,white,0,0,atan2(.345,1))
 g.near(350).box(-11.724,1.838,11.16,.11,.136,8.304,iron)
 g.box(-13.955,1.174,7.76,4.89,2.752,1.08,cream)
 g.box(-13.955,2.677,7.786,5.083,.134,1.417,red,0,.138)
 const west=g.local(-25.04,0,2.641,-PI/2)
 windows(west,0,1.567,0,6.268,1.649,6,white)
 frontWindow(west,.829,3.745,.688,.655)
 windows(g,-14.46,1.548,8.3,2.661,1.66,3,white)
 windows(g,-12.432,1.317,8.3,1.052,2.106,1,iron)
 const rear=g.local(-19.152,0,-1.939,PI)
 for(const x of [-3.721,0,3.721])windows(rear,x,1.524,0,2.501,1.253,3,white)
 const stack=g.local(-4.855,4.867,10.89)
 stack.box(0,0,0,.47,1.328,.542,iron)
 stack.box(0,.678,0,.576,.096,.65,galv)
 entrance(g)
 veranda(g)
 terrace(g.local(-18.274,.181,12.732))
 if(height){
  const surface=(x,z)=>{
   const pos=g.local(x,0,z)
   return height(pos.x,pos.z)-g.y
  }
  const parking=[12.186,6.098].map((z,i)=>({x:2.754,y:surface(2.754,z)-(i?.016:0),z,yaw:i?PI:.012,height:surface}))
  cars({ctx:{blocks:[]},g:g.near(350),parking})
 }
}


