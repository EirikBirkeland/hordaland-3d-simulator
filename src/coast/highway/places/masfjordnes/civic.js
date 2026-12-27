import {wood,tiles,zinc,glass,concrete} from '../../../village/finishes.js'
import {parcel} from './town.js'

const white=0xeeeae0,trim=0xf8f6ee,metal=0x35393a,iron=0x282d2e,rust=0x754737
const stone=color=>({layer:concrete,color})
const siding=g=>g.finish(wood,[0,3.48,0],[4,0,4])(white)
const sides=[-1,1],pi=Math.PI
const panes=[0x33464f,0x41525a,0x394648,0x536266,0x344348]
function panel(g,x,y,z,w,h,color,tones){
 const u=w/2,v=h/2
 g.quad([x-u,y-v,z],[x+u,y-v,z],[x+u,y+v,z],[x-u,y+v,z],color,tones)
}

// Dark casements against the clapboards. A few blinds part way down.
function office(g,x,y,i,w=.95,h=1.59){
 const b=g.local(x,y,0),m=b.near(300),f=b.near(90)
 panel(b,0,0,.041,w+.11,h+.12,metal)
 panel(b,0,0,.064,w-.036,h-.05,glass(panes[i%5]),[.52,.67,1.37,1.22])
 for(const s of sides)m.box(s*(w+.04)/2,0,.046,.076,h+.13,.135,metal)
 m.box(0,-h/2-.059,.078,w+.19,.08,.24,0x717779,0,.1)
 m.box(0,h/2+.026,.047,w+.14,.093,.137,metal)
 m.box(0,h*.24,.082,w,.051,.054,iron)
 if(i%4===1){
  const drop=i%3===1?.56:.26
  panel(f,0,h*(.5-drop/2)-.04,.071,w-.06,h*drop,0xb4b5a7,[.74,.7,.52,.59])
  for(let j=.09;j<h*drop;j+=.07)panel(f,0,h/2-.04-j,.074,w-.06,.016,0x757a71)
 }
 f.box(w*.42,-h*.09,.097,.022,.135,.035,0xb9bfc0)
}

function roof(g,w,d){
 const m=g.near(300),x=w/2+.52,z=d/2+.52,r=x-z,e=3.71,top=e+.53*z
 g.box(0,e-.102,0,2*x,.2,2*z,0xbdbcb4)
 g.box(0,top,0,r*2+.11,.15,.22,0x60392f)
 const n=Math.ceil(2*r/.42)
 for(let i=0;i<n;i++){
  const u=(2*(i+.5)/n-1)*r
  g.near(90).box(u,top+.016,0,2*r/n-.012,.176,.26,i%4===1?0x75473a:0x6c4031)
 }
 for(const s of sides){
  const cover=g.finish(tiles,[3.84,0,0],[0,0,s*3.49])(rust)
  const hip=g.finish(tiles,[0,0,3.84],[s*3.49,0,0])(0x714433)
  g.quad([-s*x,e,s*z],[s*x,e,s*z],[s*r,top,0],[-s*r,top,0],cover)
  g.tri([s*x,e,s*z],[s*x,e,-s*z],[s*r,top,0],hip)
  m.rod([-x,e-.13,s*z],[x,e-.13,s*z],.089,iron)
  for(let j=0;j<24;j++){
   const u=x*((j+.5)/12-1)
   g.near(90).box(u,e-.112,s*z,.042,.188,.199,0x49494a)
  }
  m.rod([s*x,e-.13,z],[s*x,e-.13,-z],.089,iron)
  for(const t of sides){
   m.rod([s*x,e,t*z],[s*r,top,0],.108,0x673e30,8)
   m.box(s*(w/2-.064),1.71,t*(d/2-.065),.19,3.6,.19,trim)
  }
 }
}

function dormer(g){
 const m=g.near(300),f=g.near(90)
 const edge=6.31,b=6.65,start=3.92,top=5.74
 const cover=g.finish(tiles,[3.84,0,0],[0,0,3.84])(rust)
 g.box(0,4.81,edge-.26,2*b,1.78,.52,siding(g))
 for(const s of sides){
  const x=s*b
  g.tri([x,start,edge],[x,top,edge],[x,6.8,1.21],siding(g))
  m.box(x,4.87,edge,.16,1.75,.137,trim)
  m.box(x+s*.18,6.232,3.91,.142,.205,5.75,white,0,.204)
 }
 g.box(0,6.29,3.91,2*b+.46,.18,5.84,cover,0,.204)
 m.box(0,5.635,6.72,2*b+.5,.194,.16,white)
 m.rod([-b-.24,5.64,6.86],[b+.24,5.64,6.86],.083,iron)
 const a=g.local(0,4.9,edge)
 a.box(0,0,.042,12.91,1.24,.115,metal)
 for(let i=0;i<10;i++){
  const x=(i-4.5)*1.28
  panel(a,x,0,.106,1.176,1.104,glass(panes[(i+1)%5]),[.98,1.1,.69,.6])
  m.box(x-.64,4.9,edge+.125,.117,1.24,.096,white)
  f.box(x,5.39,edge+.119,1.17,.044,.04,0x656968)
 }
 m.box(6.4,4.9,edge+.125,.117,1.24,.096,white)
 m.box(0,4.244,edge+.104,12.98,.09,.27,0x8e9291)
}

// Individual strokes keep the name legible even in the offline build.
const glyphs={
 M:['0006234640'],A:['002640','1333'],S:['46160504133342413000'],
 F:['000646','0333'],J:['4641301001'],O:['010516364541301001'],
 R:['00063645443303','2340'],D:['00063645413000'],E:['46060040','0333'],
 N:['00064046'],K:['0600','460340'],U:['060110304146']
}
function plaque(g){
 const b=g.near(300).local(0,3.124,.116)
 b.box(0,0,0,8.41,.676,.11,trim)
 const ink=0x26282a,red=0xb12723
 const shield=b.local(-3.79,.019,.062)
 panel(shield,0,.064,0,.436,.31,red)
 shield.quad([-.218,-.091,0],[.218,-.091,0],[.13,-.2,0],[-.13,-.2,0],red)
 shield.tri([-.13,-.2,0],[.13,-.2,0],[0,-.274,0],red)
 for(let i=0;i<3;i++){
  const a=i*2*pi/3
  const p=(u,v)=>[u*Math.cos(a)-v*Math.sin(a),v*Math.cos(a)+u*Math.sin(a),.006]
  for(const s of sides){
   shield.quad(p(-.012*s,-.018),p(.034*s,-.018),p(.062*s,.11),p(.032*s,.108),0xf2c143)
   shield.quad(p(.062*s,.11),p(.024*s,.158),p(0,.138),p(.032*s,.108),0xf2c143)
  }
 }
 for(const [i,c] of [...'MASFJORDEN KOMMUNE'].entries()){
  const u=(i-8.5)*.407+.293
  for(const path of glyphs[c]||[]){
   for(let j=2;j<path.length;j+=2){
    const x=+path[j-2],y=+path[j-1],dx=path[j]-x,dy=path[j+1]-y
    const k=.365/Math.hypot(dx,dy)
    const p=(t,s)=>[u+.05*(x-2+dx*t+dy*k*s),.05*(y-3+dy*t-dx*k*s),.067]
    b.quad(p(-k*.65,1),p(1+k*.65,1),p(1+k*.65,-1),p(-k*.65,-1),ink)
   }
  }
 }
}

function entry(g){
 const m=g.near(300),f=g.near(90)
 plaque(g)
 g.box(0,1.24,.056,3.18,2.55,.163,metal)
 g.box(0,2.607,.56,3.98,.158,1.23,iron)
 m.box(0,2.692,.559,3.86,.03,1.16,0x747b7e)
 m.box(0,-.165,.844,3.85,.33,1.78,stone(0x979895))
 m.box(0,.013,.71,2.3,.02,1.14,0x525655)
 for(const s of sides){
  panel(g,s*.483,1.14,.143,.898,2.12,glass(0x30424a),[.57,.65,1.12,1.27])
  panel(g,s*1.27,1.24,.146,.467,2.28,glass(0x45565e))
  panel(m,s*.48,2.35,.164,.899,.187,glass(0x49595d))
  m.box(s*.977,1.23,.147,.091,2.44,.108,0x434a4a)
  m.box(s*.102,1.1,.236,.035,.55,.047,0xb3b9ba)
  for(const y of [.85,1.35])f.box(s*.102,y,.201,.039,.041,.094,0x969fa0)
  f.box(s*.476,.106,.162,.91,.148,.03,0x868989)
  f.rod([s*1.69,2.55,.95],[s*1.69,2.52,.95],.085,0xfff8dc,10)
  for(let i=0;i<11;i++)panel(f,s*(.09+i*.079),1.38,.159,.038,.032,white)
  const pot=m.local(1.672*s,0,1.06)
  pot.box(0,.186,0,.536,.658,.536,0x272b2a)
  pot.box(0,.49,0,.587,.096,.587,metal)
  pot.box(0,.554,0,.522,.052,.522,0x46572b)
  for(let i=0;i<9;i++){
   const x=.17*Math.sin(4.2*i),z=.162*Math.cos(2.8*i),h=.68+.084*Math.sin(i)
   pot.near(90).box(x,h-.067,z,.12,.18,.129,0x62723f,i)
   pot.near(90).box(x,h+.028,z,.105,.074,.104,i%3?0xb34555:0xffe3ce,i)
  }
 }
 f.box(1.096,1.09,.202,.103,.215,.072,0x1e2527)
 panel(f,1.096,1.15,.241,.044,.017,0x68ba80)
 // Glass notice case and the two banks of grey parcel boxes.
 m.box(2.35,1.52,.118,1.19,1.064,.193,0x889093)
 panel(m,2.35,1.52,.22,1.092,.96,glass(0x576767))
 for(let i=0;i<6;i++){
  const x=2.014+i%3*.34,y=i>2?1.302:1.754
  panel(f,x,y,.227,.278,.384,[0xe6e5d2,0xabc6d1,0xc7c6af][i%3])
  for(let j=0;j<6;j++)panel(f,x,y+.115-j*.037,.231,j?.197:.136,j?.009:.022,0x777f7f)
 }
 for(const x of [3.66,4.64]){
  const a=m.local(x,0,.331)
  a.box(0,.754,0,.961,1.837,.614,0x666d70)
  a.box(0,1.685,0,.987,.071,.654,0xb2b8b8)
  for(let i=0;i<6;i++){
   const y=.196+i*.26
   a.box(0,y,.316,.923,.246,.032,0x989fa1)
   panel(a.near(90),.35,y,.336,.088,.052,0x474d50)
  }
 }
}

// Octagonal projection in the re-entrant corner. Its two northern
// facets abut the main wing, the two western ones the lower wing.
function bay(g){
 const step=pi/4,half=pi/8,R=2.61,r=R*Math.cos(half),w=2*R*Math.sin(half)
 for(let i=0;i<8;i++){
  const a=g.local(0,0,0,i*step+half),m=a.near(300)
  a.tri([-w*.58,3.96,r*1.16],[w*.58,3.96,r*1.16],[0,5.39,0],a.finish(zinc,[3.02,0,0],[0,0,3])(0x4d4d49))
  m.box(0,3.87,r*1.16,1.16*w+.04,.178,.104,metal)
  m.rod([-w*.58,3.96,r*1.16],[0,5.39,0],.046,0x767775)
  a.tri([-w*.58,3.81,r*1.16],[0,3.81,0],[w*.58,3.81,r*1.16],0xb5b4ab)
  panel(a,0,3.883,r*1.16,1.16*w,.156,metal)
  if(i>=6)continue
  const wall=a.local(0,0,r)
  panel(wall,0,-.736,0,w,1.85,stone(0xa39f95))
  panel(wall,0,2,0,w,3.8,siding(wall))
  if(i===0||i===5)continue
  office(wall,0,1.81,i,1.48,2.62)
  if(i===1)m.box(-w/2,1.98,0,.139,3.79,.16,trim)
  m.box(w/2,1.98,0,.139,3.79,.16,trim)
  m.box(0,1.79,.089,.088,2.68,.079,white)
  m.box(0,1.4,.092,1.49,.08,.082,white)
 }
}

function drain(g,x,z,low){
 const m=g.near(300),s=Math.sign(z)
 m.rod([x,3.61,z+s*.52],[x,3.1,z+s*.112],.069,metal)
 m.rod([x,3.11,z+s*.112],[x,low+.26,z+s*.112],.069,iron)
 m.rod([x,low+.26,z+s*.112],[x,low+.104,z+s*.28],.068,metal)
 for(let y=low+.53;y<3.1;y+=1.8)g.near(90).box(x,y,z+s*.11,.149,.057,.146,0x636767)
}

function wing(b,w,d){
 b.box(0,-2.5,0,w+.02,4.86,d+.02,stone(0xb4b2a8))
 b.box(0,1.746,0,w,3.636,d,siding(b))
 b.near(300).box(0,-.033,0,w+.088,.148,d+.088,white)
 roof(b,w,d)
}

function seaward(g,n){
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*1.655
  office(g,x,1.615,i+3)
  office(g,x,-1.73,i+1,1.05,1.43)
 }
}

export function civic({g,height}){
 const site=parcel(677827292)
 const b=g.local(site.x,7.32,site.z,site.yaw)
 const north=b.local(-10.45,0,-3.5),south=b.local(10.675,0,3.52)
 wing(north,28.7,13.3)
 wing(south,28.25,13.26)
 const facade=north.local(0,0,-6.65,pi)
 for(let i=0;i<8;i++){
  office(facade,-2.25-i*1.56,1.59,i)
  if(i<2)office(facade,3.53+i*1.372,2.118,i+1,.903,.535)
  else office(facade,3.53+i*1.372,1.59,i+1,.903)
 }
 entry(facade)
 dormer(north.local(0,0,0,pi))
 drain(north,-13.98,-6.65,-.12)
 drain(north,13.98,-6.65,-.12)
 drain(north,-13.98,6.65,-3.46)
 const end=north.local(-14.35,0,0,-pi/2)
 for(let i=0;i<4;i++){
  office(end,(i-1.5)*2.3,1.59,i+1)
  if(i>1)office(end,(i-1.5)*2.3,-1.73,i+2,1.03,1.43)
 }
 seaward(north.local(-3.5,0,6.65),12)
 seaward(south.local(0,0,6.63),16)
 dormer(south)
 for(const s of sides)drain(south,13.78*s,6.63,-3.46)
 const side=south.local(14.125,0,0,pi/2)
 for(let i=0;i<5;i++){
  const x=(i-2)*2.25
  office(side,x,1.59,i+1)
  if(i<2)office(side,x,-1.73,i+3,1.05,1.43)
 }
 bay(b.local(6.15,0,-5.32))
 const retreat=b.local(17.86,0,-3.11,pi)
 for(const x of [-5.75,-4,-2.25,2.21,3.88,5.55,7.22,8.89])office(retreat,x,1.59,Math.round(x+7))
 const low=height(retreat.x,retreat.z)-b.y
 const door=retreat.local(0,Math.max(-.11,low+.057),0)
 door.box(0,1.13,.08,1.43,2.26,.18,metal)
 panel(door,0,1.12,.177,1.19,2.064,0x747e7e)
 panel(door,0,1.49,.182,.973,1.106,glass(0x364951))
 door.near(300).box(.453,.934,.206,.14,.043,.052,trim)
 door.near(300).box(0,2.37,.47,1.81,.115,1.06,metal)
}
