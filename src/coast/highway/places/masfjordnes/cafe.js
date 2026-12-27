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

// +Z is the eaves side. On the road range, plaster wraps the gable.
// The rear wing uses horizontal boards, with metal roofing over the entrance.
function range(g,w,d,h,rise,plaster){
 const depth=d/2,angle=atan2(rise,depth),run=depth+.29,length=run/cos(angle)
 const high=h+rise,edge=high-length*sin(angle),mid=(high+edge)*.5
 const detail=g.near(350)
 g.shadow(0,.012,0,w+1.42,d+1.25,.51)
 g.box(0,-.34,0,w+.06,.94,d+.06,cast(0x858581))
 const cladding=f=>plaster?cast(0xf0eee6):f.finish(wood,[0,3.33,0],[3.56,0,0])(0xe3e2d9)
 for(const s of both){
  const end=g.local(w*.5*s,0,0,s*PI/2)
  const wall=cladding(end)
  end.quad([-depth,.12,0],[depth,.12,0],[depth,h,0],[-depth,h,0],wall,[.7,.76,.96,.95])
  end.tri([-depth,h,0],[depth,h,0],[0,high,0],wall,[.96,.95,.8])
  const face=g.local(0,0,depth*s,s<0?PI:0)
  face.quad([-w/2,.12,0],[w/2,.12,0],[w/2,h,0],[-w/2,h,0],cladding(face),[.69,.73,.86,.85])
  const metal=g.finish(plaster?tiles:zinc,[3.44,0,0],[0,-4*sin(angle),4*s*cos(angle)])
  g.box(0,mid,s*run/2,w+.46,.154,length,metal(plaster?0xa54e38:red),0,s*angle)
  g.box(0,edge-.073,s*run,w+.54,.215,.115,iron)
  for(const k of both){
   detail.box(k*(w/2+.23),mid,s*run/2,.12,.26,length+.11,white,0,s*angle)
   const x=k*(w/2-.19),z=s*(depth+.105)
   detail.rod([x,edge-.11,s*run],[x,edge-.43,z],.058,iron)
   detail.rod([x,edge-.43,z],[x,.06,z],.052,iron)
  }
 }
 g.box(0,high+.091,0,w+.55,.113,.246,plaster?0x94402f:red)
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
 f.near(350).box(0,-h/2-.068,.099,w+.19,.067,.19,iron)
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
 frontWindow(wall,4.296,4.484,.49,.516)
 for(const x of [1.18,2.92,7.43])frontWindow(wall,x,2.014,.764,1.084)
 paint(wall.near(350),'SANDNESKAFÉEN',5.34,1.481,.021,.363,ink,.666)
 cup(wall.near(350).local(6.107,2.459,0))
 const road=g.local(0,0,0,PI/2)
 paint(road.near(350),'Kafé',-1.823,1.989,.02,1.147,0x343437,.574)
 for(let i=0;i<5;i++)frontWindow(road,-3.97-i*2.44,1.91,1.201,1.28,iron)
 // The service wall and its row of windows run below a tiled snow guard.
 for(const y of [3.78,3.877])m.rod([-.318,y,.296],[-.318,y,14.967],.019,iron,5)
 for(let i=0;i<13;i++){
  const z=.322+1.215*i
  f.rod([-.427,3.824,z],[-.318,3.878,z],.036,iron,4)
 }
 // The original masonry at the downpipe has been left exposed.
 for(let i=0;i<7;i++)m.box(.01,.088+.164*i,-.047,.331,.155,.243,cast(i%2?0x787166:0x9a8f7b))
 m.box(-.286,2.457,-.102,.086,.147,.218,iron)
 m.box(-.286,2.368,-.19,.143,.106,.294,galv,0,.243)
 const brow=wall.near(350).local(3.202,3.189,0)
 brow.box(0,-.143,.548,5.51,.104,1.184,brow.finish(zinc,[2.51,0,0],[0,0,3.42])(red),0,.247)
 brow.box(0,-.341,1.103,5.62,.136,.132,iron)
 for(const s of both){
  brow.box(2.681*s,-.216,.549,.108,.185,1.159,white,0,.247)
  brow.rod([s*2.68,-.626,0],[s*2.68,-.231,.78],.062,oak,4)
 }
 brow.rod([-2.4,-.33,1.103],[-2.4,-.669,.12],.052,iron)
 brow.rod([-2.4,-.669,.12],[-2.4,-3.019,.12],.052,iron)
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
 // Cross roof, supported over the porch on the two slim white posts.
 const side=g.local(-8.576,0,0,PI/2)
 windows(side,1.384,1.243,0,1.948,2.15,2,white)
 for(const z of [3.136,6.605])m.box(-5.56,1.236,-z,.106,2.476,.106,white)
 const porch=g.local(-9.285,0,-6.62,PI)
 const plank=porch.finish(wood,[0,3.44,0],[3.1,0,0])(white)
 porch.box(1.596,.984,-2.526,4.58,2.932,5.05,plank)
 const door=side.local(4.896,0,0)
 // Recessed wall behind the two posts and the open portion of the eave.
 const cross=g.local(-9.285,0,-3.072)
 for(const s of both){
  const z=s===1?-4.918:-2.162,d=s===1?3.944:9.46
  g.box(-9.285+2.113*s,3.141,z,4.502,.135,d,g.finish(zinc,[0,0,2.33],[3,0,0])(red),0,0,-s*.35)
  m.box(-9.285+4.214*s,2.334,z,.127,.144,d,iron)
  m.box(-9.285+2.113*s,3.068,-6.875,4.543,.174,.104,white,0,0,-s*.35)
  for(const y of [2.631,2.736])f.rod([-9.285+3.8*s,y,-6.68],[-9.285+3.8*s,y,-3.197],.022,galv)
 }
 // The slope stops short over the door, leaving the painted cup in view.
 g.box(-8.824,3.733,-.742,.998,.132,4.455,red,0,0,-.35)
 g.box(-8.575,2.989,-1.551,.09,1.226,3.106,white)
 g.box(-7.017,2.391,-4.867,3.304,.108,3.492,white)
 g.box(-7.017,-.228,-4.867,3.304,.462,3.492,cast(0x938e80))
 g.box(-5.558,2.449,-4.872,.117,.178,3.564,white)
 g.box(-9.285,3.973,-2.265,.22,.114,9.239,red)
 porch.tri([-3.889,2.446,0],[3.889,2.446,0],[0,3.889,0],plank)
 cross.tri([-3.889,2.446,0],[3.889,2.446,0],[0,3.889,0],white)
 for(const x of [-.66,.59]){
  door.box(x,1.54,.055,.567,.844,.071,iron)
  door.box(x,1.54,.096,.491,.766,.024,white)
  door.near(90).box(x,1.677,.115,.436,.336,.017,x<0?blue:0x925549)
 }
}

function veranda(g){
 const m=g.near(350),fine=g.near(90)
 g.box(-4.7,-.041,16.735,8.001,.513,3.08,g.finish(wood,[0,0,3.45],[3.21,0,0])(oak))
 g.box(-4.7,2.971,16.913,8.404,.147,3.547,g.finish(tiles,[3.44,0,0],[0,0,3.63])(0x9b4233),0,.241)
 g.box(-4.7,2.483,18.65,8.476,.163,.128,iron)
 for(let i=0;i<5;i++){
  const x=-8.59+i*1.946
  m.box(x,1.361,18.187,.137,2.418,.137,white)
  if(i!==4)for(const y of [.337,1.16])m.box(x+.973,y,18.192,1.942,.107,.12,oak)
  if(i!==4)for(let j=1;j<=9;j++)fine.box(x+j*.192,.743,18.192,.081,.791,.048,white)
 }
 const wall=g.local(-4.234,0,15.26)
 windows(wall,0,1.341,0,1.828,2.129,2,iron)
 for(const s of both)windows(wall,2.83*s,1.597,0,2.197,1.491,3,white)
 frontWindow(wall,0,4.318,.646,.733)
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
 range(g.local(-4.295,0,7.63,PI/2),15.26,8.59,3.55,1.933,true)
 range(g.local(-16.815,0,2.641),16.45,9.161,3.087,1.607,false)
 g.box(-21.928,-2.933,2.641,6.254,5.218,9.205,cast(0x797873))
 g.box(-10.879,1.121,-2.498,4.576,2.622,1.19,white)
 g.box(-10.048,1.355,11.066,2.916,2.716,7.819,white)
 g.box(-10.083,2.892,11.127,3.445,.172,8.476,red,0,0,.217)
 g.box(-13.958,1.345,7.743,4.913,2.719,1.094,cream)
 g.box(-13.958,2.762,7.766,5.083,.134,1.313,red,0,.138)
 const west=g.local(-25.04,0,2.641,-PI/2)
 windows(west,0,1.567,0,6.268,1.649,6,white)
 frontWindow(west,0,3.601,.688,.655)
 windows(g,-14.46,1.548,8.29,2.661,1.66,3,white)
 windows(g,-12.432,1.317,8.29,1.052,2.106,1,iron)
 const rear=g.local(-19.152,0,-1.939,PI)
 for(const x of [-3.721,0,3.721])windows(rear,x,1.524,0,2.501,1.253,3,white)
 const stack=g.local(-4.855,5.204,10.89)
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


