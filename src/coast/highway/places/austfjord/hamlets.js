import {wood,tiles,zinc,concrete,glass} from '../../../village/finishes.js'
import {sash} from '../masfjordnes/cottage.js'
import {shopSign} from '../masfjordnes/waterfront.js'
import {windows} from '../hosteland/shop.js'
import {footprints} from './footprints.js'
import {lakes} from './lakes.js'

const {PI,sin,cos,abs,min,max,hypot,floor}=Math
const sides=[-1,1]
const white=0xeeeadd,iron=0x373e40,stone={layer:concrete,color:0x96948a}
const panes=[0x304048,0x405158,0x293a40,0x445052].map(glass)
const lake=lakes.find(l=>l.name==='Sørkvingevatnet')
const houses=[white,0xd8d4c6,0xab503b,0xe4dec9,0xc89f65,0xefead6,0x969995]
const cabins=[0x785741,0x53473f,0x7d4236,0x584338,0x655348,0x5d5c57]
const barns=[0x96372b,0x86372a,0x775243,0x903d30,0xa34e3e]
const sheds=[0x934436,0xb6aa98,0x8b6a56,0x6c5d51,0x964e38]
const sheet=[0x62686a,0x535857,0x404545,0x6d6d67,0x45494c]
const tile=[0x3b4043,0x91422e,0x5c5b57,0x484c4c,0x884737,0x434649]

// Sills, storeys, openings and colours are interpretations. A common frame
// for each mapped range keeps boards, ridges and glazing aligned to its walls.
const cells=new Map()
const key=(x,z)=>floor(x/64)+512*floor(z/64)
for(const [id,kind,x,z,w,d,yaw] of footprints){
 const margin=kind==='farm'||kind==='barn'?12:kind==='boathouse'?4:7
 const lot={id,x,z,a:w/2,b:d/2,c:cos(yaw),s:sin(yaw),margin}
 const r=hypot(lot.a+margin,lot.b+margin)
 for(let i=floor((x-r)/64);i<=floor((x+r)/64);i++){
  for(let j=floor((z-r)/64);j<=floor((z+r)/64);j++){
   const k=i+512*j
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(lot)
  }
 }
}

function distance(p,x,z){
 const u=x-p.x,v=z-p.z
 return max(abs(u*p.c-v*p.s)-p.a,abs(u*p.s+v*p.c)-p.b)
}

// Farm edges on the Hope, Nordkvingo and Dyrdal approaches, in metres.
// OSM ways 424387303, 424387301 and 422222477. See footprints.js for licence.
const hope=[[1872,5908],[1869,5898],[1859,5898],[1796,5874],[1767,5836],[1761,5822],[1773,5804],
 [1771,5793],[1712,5746],[1705,5755],[1707,5800],[1717,5818],[1718,5834],[1743,5844],[1831,5946],
 [1853,5930],[1867,5923],[1872,5918]]
const nord=[[3831,6265],[3839,6272],[3835,6305],[3824,6330],[3808,6340],[3791,6337],[3774,6330],
 [3721,6327],[3723,6320],[3657,6320],[3649,6301],[3658,6282],[3779,6273]]
const dyrdal=[[7972,13474],[7979,13489],[7983,13513],[7967,13526],[7956,13520],[7936,13498],[7953,13489]]
function field(x,z,ring){
 let inside=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[j],[u,v]=ring[i]
  if((z<b)!==(z<v)&&x<a+(u-a)*(z-b)/(v-b))inside=!inside
 }
 return inside
}

export function hamletClear(x,z){
 if(x<1700||x>9400||z<4400||z>15400)return false
 const local=cells.get(key(x,z))
 if(local)for(const p of local)if(distance(p,x,z)<p.margin)return true
 if(x<1875&&z>=5746&&z<=5946)return field(x,z,hope)
 if(x>3648&&x<3840&&z>=6265&&z<=6340)return field(x,z,nord)
 if(x>7935&&x<7984&&z>=13474&&z<=13526)return field(x,z,dyrdal)
 // Keep the sloping yards between the clustered byres open to the road.
 if(x>2400&&x<2710&&z<4730)return ((x-2560)/97)**2+((z-4630)/70)**2<1
 if(x>4050&&x<4320&&z>6270&&z<6460)return ((x-4194)/101)**2+((z-6379)/50)**2<1
 if(x>5240&&x<5470&&z>7860&&z<8100)return ((x-5378)/77)**2+((z-7986)/102)**2<1
 if(x>7910&&x<8170&&z>13190&&z<13430)return ((x-8066)/94)**2+((z-13313)/82)**2<1
 if(x>4560&&x<4640&&z>7050&&z<7120)return ((x-4602)/38)**2+((z-7090)/24)**2<1
 return false
}

function grade(g,height,u,v){
 return height(g.x+u*g.c+v*g.s,g.z-u*g.s+v*g.c)
}

function site(g,height,[id,kind,x,z,w,d,yaw,gap,wing]){
 const cabin=kind==='cabin',farm=kind==='farm',naust=kind==='boathouse'
 const home=farm||cabin||kind==='house'||kind==='hotel'
 const barn=kind==='barn'||kind==='farm_auxiliary'
 const shop=kind==='retail',hall=kind==='religious'||kind==='civic'
 const works=kind==='industrial'||kind==='warehouse'||(kind==='yes'&&w>16)
 const levels=!wing&&(farm||kind==='hotel'||kind==='house'&&w>11&&id%3!==0)?2:1
 const h=home?levels*2.69+.22:naust?min(3.85,2.34+d*.17):hall?4.06:shop?4.28:
  works?min(6.4,3.35+w*.1):barn?min(5.45,2.48+w*.142):2.72
 const pitch=works?.20:shop?.29:cabin?.46:home||hall?.68:naust?.76:.52
 const rise=min(4.25,d*pitch/2)
 const paint=cabin?cabins:home?houses:naust||barn?barns:sheds
 const wall=hall?white:works?0x979fa0:shop?0xdcd6bf:paint[id%paint.length]
 const trim=wall===white||wall===0xe4dec9?[0x485658,0x435b53,0x834536][id%3]:white
 const ceramic=home&&!cabin||hall
 const roof=ceramic?tile[id%tile.length]:sheet[id%sheet.length]
 const b=g.local(x,0,z,yaw)
 let low=Infinity,high=-Infinity
 const nx=max(2,Math.ceil(w/5)),nz=max(2,Math.ceil(d/5))
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const y=grade(b,height,w*(i/nx-.5),d*(j/nz-.5))
  low=min(low,y)
  high=max(high,y)
 }
 const ground=height(x,z)
 if(!Number.isFinite(low)||!Number.isFinite(high)||!Number.isFinite(ground))return
 // Naust at the southern end of Sørkvingevatnet stand at lake level.
 // All other boat sheds on this strip face the tide in the fjord.
 const water=naust&&x>5100&&z>7400&&z<7700?lake.y:0
 if(naust){
  if(high<water-2.4||high>water+8.5)return
  if(grade(b,height,-w*.82,0)<grade(b,height,w*.82,0))yaw+=PI
 }else if(ground<-.3||high-low>min(9,3.75+.22*w))return
 const y=naust?max(water+.72,min(water+1.85,ground+.21),high-h+.74):
  max(.75,ground+(home?.45:.18),high-(home?.16:.3))
 return {id,kind,w,d,h,rise,gap,wing,cabin,home,barn,shop,naust,works,hall,ceramic,
  levels,wall,trim,roof,low,y,water,frame:g.local(x,y,z,yaw)}
}

function panel(g,x,y,z,w,h,color,tones){
 const a=x-w/2,b=x+w/2
 g.quad([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],color,tones)
}

// Slopes meet on the ridge line. The hanging verge and folded gutters
// disappear before the large, continuous roof planes do.
function cover(g,p){
 const {w,d,rise,h,roof,trim,ceramic,home,gap,wing}=p
 const r=w/2+.31,run=d/2+.31,slope=2*rise/d,peak=h+rise
 const edge=peak-slope*run
 for(const sign of sides){
  const f=g.local(0,0,0,sign===1?0:PI),mid=f.near(300)
  const material=f.finish(ceramic?tiles:zinc,[3.92,0,0],[0,0,4/hypot(1,slope)])(roof)
  const top=(x,z)=>[x,peak-z*slope+.12,z]
  f.quad(top(-r,0),top(-r,run),top(r,run),top(r,0),material,[1,.85,.84,1])
  // Continuous closure under the tiles at the eaves and gables.
  panel(f,0,edge-.04,run,2*r,.16,iron)
  for(const side of sides){
   const u=r*side
   f.quad([u,peak-.04,0],[u,edge-.04,run],top(u,run),top(u,0),trim)
  }
  if(gap>95)continue
  mid.quad([-r,edge-.04,run],[r,edge-.04,run],[r,h-.04,d/2],[-r,h-.04,d/2],0x605952)
  mid.box(0,edge-.025,run+.044,2*r,.093,.113,iron)
  if(gap<45){
   const fine=f.near(90),x=r-.56
   fine.rod([x,edge-.04,run+.04],[x,edge-.37,d/2+.085],.05,iron,5)
   fine.rod([x,edge-.37,d/2+.085],[x,-.18,d/2+.085],.05,iron,5)
  }
 }
 if(gap<95)g.near(300).box(0,peak+.128,0,2*r,.106,.219,roof)
 if(home&&!wing){
  const x=w*(p.id%2?.22:-.24)
  g.box(x,peak+.23,.44,.58,1.46,.56,p.cabin?iron:0x76625a)
  if(gap<95)g.near(300).box(x,peak+1.01,.44,.71,.127,.69,iron)
 }
}

function windowPane(f,p,x,y,w,h,seed){
 if(p.gap<=39&&!p.wing&&p.home&&!p.cabin){
  sash(f,x,y+h/2,w,h,p.trim)
  return
 }
 panel(f,x,y,.061,w,h,panes[seed%4],[.54,.59,1.31,1.22])
 if(p.gap>98)return
 const m=f.near(300)
 for(const s of sides){
  panel(m,x+s*(w/2+.045),y,.076,.09,h,p.trim)
  panel(m,x,y+h*(s+1)/2-.044,.077,w+.18,.088,p.trim)
 }
 if(w>1.06)panel(m,x,y,.083,.053,h,p.trim)
 if(h>1.15&&!p.cabin)panel(m,x,y+.66*h,.085,w,.045,p.trim)
}

// Sloped clerestory glazing above the living room in the newer cabins.
function loft(f,p){
 const {rise,h,d,trim}=p
 if(rise<1.25)return
 if(!p.cabin){
  windowPane(f,p,0,h+.24,min(1.12,d*.22),min(1.1,rise*.48),p.id)
  return
 }
 const top=rise+h-.35
 for(const sign of sides){
  const edge=sign*d*.27,mid=sign*.055
  f.quad([mid,h+.13,.052],[edge,h+.13,.052],[edge,top-rise*.54,.052],[mid,top,.052],panes[1],[.65,.65,1.3,1])
  if(p.gap<90){
   const m=f.near(300)
   panel(m,edge,h+.1,.074,.093,top-rise*.54-h-.06,trim)
   panel(m,edge/2,h+.047,.074,abs(edge),.086,trim)
   m.quad([mid,top,.075],[edge,top-rise*.54,.075],[edge,top-rise*.54+.093,.075],[mid,top+.093,.075],trim)
  }
 }
}

function entrance(f,p,x,height){
 const trim=p.trim,m=f.near(300),door=f.local(x,0,0)
 panel(f,x,0,.047,1.05,2.1,[0x465759,0x714638,0x795333][p.id%3])
 if(p.gap>98)return
 for(const s of sides)panel(m,x+.58*s,0,.062,.11,2.22,trim)
 panel(m,x,2.1,.062,1.16,.12,trim)
 panel(m,x,1.16,.076,.68,.77,panes[0])
 const foot=door.local(0,0,1.31)
 const local=cells.get(key(foot.x,foot.z))
 if(p.gap<9||local?.some(q=>q.id!==p.id&&distance(q,foot.x,foot.z)<1.68))return
 const depth=max(.19,p.y-height(foot.x,foot.z)+.28)
 m.box(x,-depth/2-.045,.63,2.05,depth,1.32,stone)
 m.box(x,2.48,.7,2.45,.125,1.6,iron,0,.11)
 m.box(x,2.39,1.5,2.46,.15,.082,trim)
 for(const s of sides)m.box(x+s*.88,1.17,1.23,.11,2.44,.11,trim)
 if(p.gap>47)return
 const near=m.near(90)
 near.box(x+.352,1.024,.123,.144,.038,.096,0xa4a598)
 for(let i=1;i<=5;i++){
  const v=1.16+.274*i,y=-.043-.181*i
  const bottom=grade(door,height,0,v)-p.y-.24
  if(bottom>=y-.2)break
  near.box(x,(y+bottom)/2,v,1.64,y-bottom,.28,stone)
 }
}

// Boat sheds open at the downhill gable. Workshops use a sectional door
// on the road side, while the farm buildings have boarded double leaves.
function doors(f,p,span){
 const {barn,naust,h,gap,trim}=p,board=barn||naust
 const w=min(span*.74,naust?3.8:4.4),top=min(h-.28,naust?2.65:3.85)
 const paint=board?f.finish(wood,[3.5,0,0],[0,3,0])(naust?0x663e30:0x682e26):0x696f70
 panel(f,0,0,.048,w,top,paint,[.61,.64,1,.97])
 if(gap>110)return
 const m=f.near(300)
 for(const s of sides)panel(m,s*(w/2+.073),0,.069,.146,top+.14,trim)
 panel(m,0,top,.069,w,.14,trim)
 if(board){
  panel(m,0,0,.088,.057,top,iron)
  for(const s of sides){
   const x=s*w/4
   for(const y of [.18,top-.24])panel(m,x,y,.076,w/2-.07,.113,0x995142)
   const u=w/2-.06
   m.quad([s*u,.22,.075],[s*u,.38,.075],[s*.06,top-.19,.075],[s*.06,top-.35,.075],0xa35443)
   if(gap<48)for(const y of [.20,top-.21])panel(m.near(90),s*(u-.21),y,.094,.47,.055,iron)
  }
 }else{
  for(let i=1;i<6;i++)panel(m,0,i*top/6,.07,w,.032,iron)
  for(const k of [-1,0,1])panel(m,k*w*.29,top*.67,.078,w*.24,top*.144,panes[1])
 }
}

function outbuilding(f,p,side,span){
 const end=side%2
 if(p.naust?side===1:side===0){
  doors(f,p,span)
  if(!end&&span>12){
   for(const s of sides)windowPane(f,p,span*.33*s,1.51,1.73,.78,p.id)
  }
  return
 }
 if(p.naust||p.kind==='shed'){
  if(!end&&span>6)windowPane(f,p,0,1.42,.82,.72,p.id)
  return
 }
 if(!end){
  const n=max(1,floor(span/(p.works?4.2:5)))
  for(let i=0;i<n;i++){
   const x=((i+.5)/n-.5)*span
   windowPane(f,p,x,p.h*.55,min(1.68,.49*span/n),.66,p.id+i)
  }
 }else if(p.barn&&p.rise>1.45){
  panel(f,0,p.h-.37,.046,min(1.56,span*.38),1.19,0x5c322b)
  if(p.gap<78)panel(f.near(300),0,p.h-.37,.073,.041,1.19,iron)
 }
}

function domestic(f,p,i,span,height){
 const n=max(1,floor(span/(p.cabin?3.52:3.06))),step=span/n
 for(let j=0;j<n;j++){
  const x=(j+.5-n/2)*step
  for(let k=0;k<p.levels;k++){
   if(!i&&!k&&!p.wing&&j===floor(n/2))entrance(f,p,x,height)
   else{
    const w=min(step*.62,p.cabin?2.12:1.32)
    windowPane(f,p,x,2.69*k+(p.cabin?.55:.78),w,p.cabin?1.65:1.29,p.id+j+i+k)
   }
  }
 }
 if(i%2&&!p.wing)loft(f,p)
}

// The projecting centre of Nærbutikken Kvingo looks out on the Posten box.
// The mapped café and shop share the same footprint at Austfjordvegen 1190.
// https://narbutikken.no/finn-butikk/narbutikken-kvingo
function shopfront(f){
 const green=0x23504b
 for(const s of sides){
  windows(f,s*4.28,1.44,0,4.47,1.78,3,white)
  windows(f,s*.62,1.2,0,1.08,2.32,1,green)
  f.box(s*1.63,1.39,1.45,.14,2.78,.14,green)
 }
 f.box(0,2.93,.9,4.18,.16,1.96,iron,0,.11)
 f.box(0,2.84,1.88,4.18,.34,.13,green)
 shopSign(f.local(0,3.42,1.88))
 f.box(0,-.27,.83,4,.56,1.8,stone)
 const mid=f.near(300)
 mid.box(2.49,.67,.35,.69,1.34,.61,0xaa3327)
 mid.box(2.49,1.328,.35,.74,.125,.66,0xb73a2c)
 panel(mid,2.49,1.12,.665,.54,.058,iron)
 panel(mid,2.49,.72,.666,.32,.25,white)
}

function wall(f,p,i,height){
 // Meet the underside of the roof covering even on the shallow workshops.
 const end=i%2,span=end?p.d:p.w,h=p.h+.12
 const boards=p.home&&!p.cabin||p.hall||p.shop
 const paint=boards?f.finish(wood,[0,3.63,0],[4,0,0]):f.finish(p.works?zinc:wood,[3.81,0,0],[0,3.5,0])
 const cladding=paint(p.wall)
 panel(f,0,0,0,span,h,cladding,[.72,.74,1,.92])
 if(end)f.tri([-span/2,h,0],[span/2,h,0],[0,h+p.rise,0],cladding,[.92,1,.72])
 if(p.gap<98){
  const m=f.near(300)
  for(const s of sides)panel(m,s*(span/2-.076),0,.019,.15,p.h,p.trim)
  if(!end)panel(m,0,p.h-.18,.018,span,.18,0x443e36,[.64,.64,.35,.35])
 }
 if(p.home)domestic(f,p,i,span,height)
 else if(p.hall||p.shop){
  if(p.id===920037465&&p.wing===1&&i===2)return shopfront(f)
  if(p.wing)return
  const count=max(2,floor(span/3.11))
  for(let j=0;j<count;j++){
   const x=span*((j+.5)/count-.5)
   if(p.hall&&i===1&&j===floor(count/2))entrance(f,p,x,height)
   else windowPane(f,p,x,.91,p.hall?1.13:1.91,p.hall?2.14:1.68,p.id+j)
  }
 }else outbuilding(f,p,i,span)
}

function footing(p,height){
 const {frame:g,low,y,w,d,naust}=p
 const drop=max(.65,y-low+.66)
 if(!naust){
  g.box(0,-drop/2,0,w,drop,d,stone)
  return
 }
 // Open space under the seaward sill. Keep the runners short on sites
 // where the landing is backed immediately by the bank.
 g.box(0,-.116,0,w,.232,d,0x605342)
 for(const s of sides){
  const z=s*(d/2-.25)
  g.box(0,-drop/2,z,w-.17,drop,.36,stone)
 }
 g.box(-w*.43,-drop/2,0,w*.13,drop,d-.5,stone)
 const f=g.near(300).local(w/2,0,0,PI/2)
 const end=grade(f,height,0,2.84)
 if(end>p.water+.49||y-p.water>2.46)return
 for(const s of sides){
  const x=s*min(.92,.22*d)
  f.rod([x,-.1,0],[x,p.water-y-.18,2.84],.096,0x6e5741,5)
 }
}

export function hamlets({g,height,road}){
 if(road?.id!==663)return
 const scene=g.near(1260)
 for(const row of footprints){
  const p=site(scene,height,row)
  if(!p)continue
  const f=p.frame
  footing(p,height)
  for(let i=0;i<4;i++){
   const face=f.local(0,0,0,i*PI/2).local(0,0,(i%2?p.w:p.d)/2)
   wall(face,p,i,height)
  }
  cover(f,p)
 }
}
