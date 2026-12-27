import {wood,concrete} from '../../../village/finishes.js'
import {skiff} from './skiffs.js'

const steel=0x9da9a8,timber=0x6c6456,rubber=0x353c3d,iron=0x465155
const sides=[-1,1]
const cast={layer:concrete,color:0xa09e93}

// The local origin of a gangway or float is at the waterline at
// its inshore end. Transverse planking follows the gangway slope.
function span(g,L,width,y0,y1,tone){
 const slope=Math.atan2(y0-y1,L),length=Math.hypot(L,y1-y0),h=(y0+y1)/2
 const finish=g.finish(wood,[0,-Math.sin(slope)*3.4,Math.cos(slope)*3.4],[2.6,0,0])
 g.box(0,h-.056,L/2,width,.112,length,finish(tone),0,slope)
 for(const s of sides){
  const edge=s*(width/2-.056)
  g.box(edge,h-.167,L/2,.113,.184,length,timber,0,slope)
  g.near(180).box(edge+s*.065,h-.089,L/2,.028,.067,length-.02,0x958878,0,slope)
 }
}

function bollard(g,x,y,z){
 const f=g.near(180).local(x,y,z)
 f.box(0,.018,0,.197,.036,.24,iron)
 f.rod([0,.034,0],[0,.22,0],.049,steel,8)
 f.rod([0,.206,0],[0,.258,0],.109,iron,8)
}

function pontoon(g,rise,reach,length,wide=false){
 const width=wide?2.36:1.68,edge=width/2,mid=g.near(180)
 const toe=.537
 span(g,reach,1.33,rise,toe,0x948b7c)
 for(const s of sides){
  const p=(t,h)=>[s*.61,rise+(toe-rise)*t+h,reach*t]
  for(const t of [.02,.34,.66,.98])mid.rod(p(t,-.04),p(t,.91),.031,steel)
  for(const h of [.45,.92])mid.rod(p(.02,h),p(.98,h),.028,steel)
  const q=g.local(s*.545,0,.36)
  q.rod([0,rise-1.95,0],[0,rise-.09,0],.096,iron,8)
 }
 const f=g.local(0,0,reach)
 const count=Math.ceil(length/5),step=length/count
 for(let i=0;i<count;i++){
  const section=f.local(0,0,i*step)
  if(wide)section.box(0,.44,step/2,width,.19,step-.018,cast)
  else span(section,step-.017,width,toe,toe,i%3===0?0xa29a8a:0x948978)
  for(const s of sides){
   section.box(s*edge*.58,-.018,step/2,edge*.65,.686,step-.11,rubber)
   section.box(s*edge,.298,step/2,.119,.181,step-.036,timber)
   section.near(180).box(s*(edge+.064),.341,step/2,.032,.086,step-.049,iron)
  }
 }
 f.box(0,.334,length,.002+width,.236,.103,timber)
 return f
}

// Dalsøyra has small private finger berths. Most have a narrow
// stabiliser arm, with a wider walkable divider at intervals.
function smallBerths(g,slots){
 const pitch=3.03,length=slots.length*pitch+.44
 const f=pontoon(g,1.028,8.45,length),mid=f.near(180)
 for(const s of sides)for(let i=0;i<=slots.length;i++){
  const z=.22+i*pitch,width=i%3===0?.381:.162
  const a=f.local(s*3.53,0,z)
  a.box(0,.338,0,5.24,.146,width,iron)
  a.box(0,.432,0,5.26,.052,width-.019,timber)
  a.box(s*2.08,-.012,0,.71,.56,width+.02,rubber)
  const brace=i===slots.length?-.531:.531
  mid.rod([s*.864,.27,z+brace],[s*1.73,.27,z],.031,steel)
  bollard(f,s*.716,.537,z)
  if(i===slots.length)continue
  const variant=slots[i][s>0?0:1]
  if(variant<0)continue
  const L=4.28+.242*(variant%6),x=s*(1.305+L),at=z+.5*pitch
  skiff(f.local(x,0,at,-s*Math.PI/2),L,variant)
  for(const d of [0,pitch]){
   mid.rod([s*1.33,.766,at],[s*.715,.714,z+d],.012,0x817352,5)
  }
 }
 return f.local(0,.537,length-.48)
}

// A marine dispenser on the open end, reachable by a visiting boat.
function fuel(g){
 g.box(0,.051,0,.94,.105,.657,cast)
 g.box(0,.73,0,.68,1.26,.47,0x626967)
 g.box(0,1.23,0,.761,.701,.54,0xddd9cc)
 g.box(0,1.61,0,.816,.084,.58,0x8b4030)
 const n=g.near(180)
 n.box(0,1.284,.279,.569,.261,.038,0x2c3739)
 n.box(0,1.297,.302,.391,.091,.015,0x849693)
 n.box(.351,.674,.08,.093,.343,.083,rubber)
 for(let i=0;i<12;i++){
  const p=t=>[.364+.402*Math.sin(t*Math.PI),1.28-.58*t-.729*Math.sin(t*Math.PI),.08]
  n.rod(p(i/12),p((i+1)/12),.032,rubber)
 }
}

export function dalsMoorings({x,z,g}){
 // A single hard apron seats both hinges on the sloping shore. The
 // spacing allows the 30 berths listed in Gulen's area plan (SA07).
 const quay=g.local(x-64.5,0,z+6.5,.04)
 quay.box(2.16,.592,0,4.42,.778,33.6,cast)
 const n=quay.near(180)
 for(let i=-8;i<=8;i++){
  const v=i*1.96
  n.box(1.67,.986,v,3.42,.011,.03,0x75756f)
  if(Math.abs(v)<11||Math.abs(v)>14)n.box(.087,.998,v+.23,.18,.093,1.905,0xb4b1a6)
 }
 smallBerths(g.local(x-65,0,z-6,-1.59),[[1,3],[0,-1],[-1,8],[2,6],[5,-1],[-1,1],[3,4],[-1,6]])
 const head=smallBerths(g.local(x-64,0,z+19,-1.49),[[-1,4],[3,1],[0,-1],[-1,2],[8,-1],[7,6],[3,-1]])
 fuel(head)
}

function services(f,z){
 const g=f.local(0,.535,z)
 g.box(0,.522,0,.357,1.044,.308,0xd5d5c8)
 g.box(0,1.062,0,.389,.081,.351,0x385577)
 for(const s of sides){
  const mid=g.near(180)
  mid.box(s*.188,.77,0,.044,.24,.225,iron)
  mid.rod([s*.194,.745,0],[s*.259,.745,0],.066,0x386d9b,8)
  mid.rod([s*.17,.436,0],[s*.314,.436,0],.026,steel)
  mid.rod([s*.31,.449,0],[s*.31,.378,0],.031,steel)
 }
}

// Alongside mooring on the guest pontoons, leaving the central
// service pedestals and the gangway ends unobstructed.
function guests(g,L,boats){
 const f=pontoon(g,1.81,6.55,L,true)
 for(let z=1;z<L;z+=5)for(const s of sides)bollard(f,s*.99,.535,z)
 for(let z=4;z<L;z+=10)services(f,z)
 for(const [s,z,variant] of boats){
  const length=5.87+.23*(variant%4),x=s*(1.45+.192*length)
  skiff(f.local(x,0,z),length,variant)
  for(const [a,b] of [[z,z-1],[z+length,z+4]]){
   f.near(180).rod([x,.498,a],[s*.99,.7,b],.023,0xa59370,5)
  }
 }
}

export function eivHarbour({g,buildings}){
 const shop=buildings.find(b=>b.id===920046257)
 if(!shop)return
 // Match the quay edge to the long west wall of the grocery. At the
 // outer corner the existing foundation already overhangs the water.
 const f=g.local(shop.x,0,shop.z,shop.yaw).local(shop.w/2,0,0)
 const length=shop.d+.58
 f.box(1.766,-.785,0,3.58,5.06,length,{layer:concrete,color:0x766f68})
 f.box(1.77,1.719,0,3.69,.182,length+.074,cast)
 for(let i=0;i<15;i++){
  const z=(i-7)*3.29
  if(Math.abs(z-20)<1.22||Math.abs(z+10)<1.22)continue
  bollard(f,3.284,1.81,z)
  f.box(3.611,.71,z,.221,1.389,.298,timber)
  const n=f.near(180)
  // Cut rubber tyre suspended just clear of the water.
  const p=i=>[3.845,.814+.273*Math.cos(i*Math.PI/6),z+.273*Math.sin(i*Math.PI/6)]
  for(let i=0;i<12;i++)n.rod(p(i),p(i+1),.084,rubber,5)
  n.rod(p(0),[3.659,1.67,z],.024,iron)
 }
 const slip=z=>f.local(3.494,0,z,-1.5-f.yaw)
 guests(slip(20),40,[[1,7,2],[-1,17,5],[1,27,1]])
 guests(slip(-10),35,[[-1,7,7],[1,22,2]])
}

// Dingja's short unrailed jetty rests on paired posts bored into
// the ledge. Unlike the marinas it has no rented slips or supply gear.
export function dingJetty({x,z,g,height}){
 const jetty=g.local(x-10,0,z-40,-1.75),L=11.24
 span(jetty,L,1.53,1.39,1.39,0xa59882)
 const mid=jetty.near(180)
 for(let i=0;i<=4;i++){
  const v=.42+i*2.614
  jetty.box(0,1.084,v,1.518,.147,.171,timber)
  for(const s of sides){
   const u=s*.611,p=jetty.local(u,0,v)
   const bed=Math.min(.92,height(p.x,p.z)-.29)
   jetty.rod([u,bed,v],[u,1.062,v],.102,0x584c40,8)
   if(bed<0)mid.rod([u,-.081,v],[u,.212,v],.111,0x454837,8)
   if(i>=2)mid.rod([u,.26,v],[u,1.076,v-1.25],.058,timber)
   if(i===4||i===2)bollard(jetty,u,1.39,v)
  }
 }
 for(const offset of [-.238,.238]){
  mid.rod([offset,-.72,L+.192],[offset,1.734,L+.192],.029,steel)
  mid.rod([offset,1.734,L+.192],[offset,1.734,L-.224],.029,steel)
  mid.rod([offset,1.734,L-.224],[offset,1.366,L-.224],.029,steel)
 }
 for(let i=0;i<7;i++)mid.box(0,1.243-i*.284,L+.192,.478,.042,.073,steel)
}
