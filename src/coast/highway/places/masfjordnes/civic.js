import {wood,tiles,glass,concrete} from '../../../village/finishes.js'
import {parcel} from './town.js'

const white=0xeeeae0,trim=0xf8f6ee,metal=0x35393a,iron=0x282d2e,rust=0x77493e
const stone=color=>({layer:concrete,color})
const siding=g=>g.finish(wood,[0,3.48,0],[4,0,4])(white)
const sides=[-1,1],pi=Math.PI
const panes=[0x33464f,0x41525a,0x394648,0x536266,0x344348]
function panel(g,x,y,z,w,h,color,tones){
 const u=w/2,v=h/2
 g.quad([x-u,y-v,z],[x+u,y-v,z],[x+u,y+v,z],[x-u,y+v,z],color,tones)
}

// Dark casements against the clapboards. A few blinds part way down.
function office(g,x,y,i,w=1.105,h=1.59){
 const b=g.local(x,y,0),m=b.near(300),f=b.near(90)
 panel(b,0,0,.041,w+.11,h+.12,metal)
 panel(b,0,0,.064,w-.036,h-.05,glass(panes[i%5]),[.52,.67,1.37,1.22])
 for(const s of sides)m.box(s*(w+.04)/2,0,.046,.076,h+.13,.135,metal)
 m.box(0,-h/2-.059,.078,w+.19,.08,.24,0x717779,0,.1)
 m.box(0,h/2+.026,.047,w+.14,.093,.137,metal)

 if(i%4===1){
  const drop=i%3===1?.56:.26
  panel(f,0,h*(.5-drop/2)-.04,.071,w-.06,h*drop,0xb4b5a7,[.74,.7,.52,.59])
  for(let j=.09;j<h*drop;j+=.07)panel(f,0,h/2-.04-j,.074,w-.06,.016,0x757a71)
 }
 f.box(w*.42,-h*.09,.097,.022,.135,.035,0xb9bfc0)
}

function roof(g,w,d,escape){
 const m=g.near(300),x=w/2+.52,z=d/2+.52,r=x-z,e=3.71,top=e+.5*z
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
  if(escape&&s<0){
   // A notch in the tile skirt leads through to the upper landing.
   const v=5.37,h=top-.5*v,L=escape-.71,R=escape+.71
   g.quad([x,e,-z],[R,e,-z],[R,h,-v],[r+v,h,-v],cover)
   g.quad([L,e,-z],[-x,e,-z],[-r-v,h,-v],[L,h,-v],cover)
   g.quad([r+v,h,-v],[-r-v,h,-v],[-r,top,0],[r,top,0],cover)
  }else g.quad([-s*x,e,s*z],[s*x,e,s*z],[s*r,top,0],[-s*r,top,0],cover)
  g.tri([s*x,e,s*z],[s*x,e,-s*z],[s*r,top,0],hip)
  m.rod([-x,e-.13,s*z],[x,e-.13,s*z],.089,iron)
  for(let j=0;j<24;j++){
   const u=x*((j+.5)/12-1)
   g.near(90).box(u,e-.112,s*z,.042,.188,.199,0x49494a)
  }
  // Two horizontal tubes stop the snow over each long wall.
  const rails=escape&&s<0?[[-x+.7,escape-.76],[escape+.76,x-.7]]:[[-x+.7,x-.7]]
  for(const [lo,hi] of rails){
   for(const h of [.32,.45])m.rod([lo,e+h,s*(z-.55)],[hi,e+h,s*(z-.55)],.02,metal,4)
   for(let u=lo+.17;u<hi;u+=1.6)g.near(90).box(u,e+.363,s*(z-.55),.044,.205,.079,iron)
  }
  m.rod([s*x,e-.13,z],[s*x,e-.13,-z],.089,iron)
  for(const t of sides){
   m.rod([s*x,e,t*z],[s*r,top,0],.108,0x673e30,8)
   m.box(s*(w/2-.064),1.71,t*(d/2-.065),.19,3.6,.19,trim)
  }
 }
}

// The projecting row of upper windows runs back under the hip at each end.
// On the inland side of the south wing the second light is the escape door.
function dormer(g,n,pitch,exit=-1){
 const m=g.near(300),f=g.near(90),edge=5.54,b=n*pitch/2+.095
 const top=5.93,fall=.25,back=5.54
 const cover=g.finish(tiles,[3.84,0,0],[0,0,3.8])(rust)
 g.box(0,4.94,edge-.21,2*b,1.96,.42,siding(g))
 for(const s of sides){
  const x=s*b
  g.quad([x,3.94,edge],[x,top,edge],[x,top+fall*back,edge-back],[x,4,edge-back],siding(g))
  m.box(x,5.05,edge,.15,1.69,.136,trim)
  m.box(x+s*.155,6.55,2.84,.141,.204,6.4,white,0,Math.atan(fall))
  g.tri([x,top,edge],[x,4.1,edge],[x+s*1.72,4.1,edge],siding(g))
  m.box(x+s*.88,5.055,edge+.022,.148,2.64,.162,white,0,0,s*.775)
 }
 panel(g,0,5.65,0,2*b,3.33,siding(g))
 g.box(0,6.65,2.84,2*b+.46,.18,6.4,cover,0,Math.atan(fall))
 m.box(0,5.824,5.935,2*b+.5,.194,.16,white)
 m.rod([-b-.24,5.82,6.01],[b+.24,5.82,6.01],.083,iron)
 for(const y of [6.04,6.185])m.rod([-b,y,5.83],[b,y,5.83],.017,metal,4)
 for(let x=-b;x<=b;x+=1.5)f.box(x,6.057,5.83,.032,.28,.04,metal)
 const a=g.local(0,5.077,edge)
 for(let i=0;i<n;i++){
  const x=(i-(n-1)*.5)*pitch
  const w=pitch-.133
  if(i===exit){
   a.box(x,-.315,.067,w,2.096,.15,trim)
   panel(a,x,.08,.148,w-.2,1.056,glass(0x435966),[.8,.9,1.18,1.05])
   m.box(x,3.788,edge+.87,w,.112,1.69,0x929a9c)
   for(const s of sides)m.box(x+s*w/2,4.255,edge+.894,.068,1.098,1.82,0xb6b8b7)
  }else{
   panel(a,x,0,.045,w,1.39,metal)
   panel(a,x,0,.062,w-.153,1.237,glass(panes[(i+1)%5]),[.76,.9,1.27,1.14])
   m.box(x,4.374,edge+.086,w+.027,.085,.213,metal)
  }
  f.box(x-pitch/2,5.074,edge+.067,.126,1.486,.13,white)
 }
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
 // Two tall lockers beside the glazed notice case on the north side.
 const board=m.local(5.29,0,.24)
 board.box(0,1.413,0,1.52,1.236,.172,0x939a9a)
 board.box(0,.391,0,1.49,.87,.087,white)
 panel(board,0,1.413,.096,1.409,1.118,glass(0x9da9a7))
 for(let i=0;i<6;i++){
  const x=(i%4-1.5)*.334,y=i>3?1.212:1.709
  panel(board.near(90),x,y,.107,.278,.384,[0xe6e5d2,0xabc6d1,0xc7c6af][i%3])
  for(let j=0;j<6;j++)panel(board.near(90),x,y+.115-j*.037,.112,j?.197:.136,j?.009:.022,0x777f7f)
 }
 for(const x of [2.79,3.876]){
  const a=m.local(x,0,.49)
  a.box(0,.983,0,1.08,2.08,.672,0xa1a7a7)
  a.box(0,2.052,0,1.086,.067,.714,0xc2c6c5)
  for(let i=0;i<7;i++){
   const y=.125+i*.283
   a.box(0,y,.342,1.046,.271,.032,0xc2c6c7)
   panel(a.near(90),.391,y,.362,.088,.052,0x474d50)
  }
 }
}

// FV570 m8161 shows a round, windowless white shaft. The OSM octagon
// measures the projecting tiled eaves. The tip stands above both ridges.
function turret(b){
 const g=b.local(6.15,0,-5.32),m=g.near(300)
 const e=5.91,top=9.35,R=2.64,r=R*Math.cos(pi/8),w=R*Math.sin(pi/8)
 g.rod([0,-1.46,0],[0,e-.058,0],1.92,stone(0xf4f2e9),32)
 m.rod([0,e-.22,0],[0,e-.081,0],1.977,trim,32)
 for(let i=0;i<8;i++){
  const a=g.local(0,0,0,i*pi/4+pi/8),edge=a.near(300)
  const cover=a.finish(tiles,[3.64,0,0],[0,0,2.12])(rust)
  a.tri([-w,e,r],[w,e,r],[0,top,0],cover)
  a.tri([-w,e-.135,r],[0,e-.135,0],[w,e-.135,r],white)
  panel(a,0,e-.067,r,2*w,.136,metal)
  edge.rod([-w,e,r],[0,top,0],.082,0x6c4037)
  for(let j=0;j<4;j++)a.near(90).box((j-1.5)*w*.51,e-.12,r,.046,.114,.079,iron)
 }
 // Glazed links are on the returns behind the tower.
 for(const [x,z,yaw] of [[4.076,-5.11,pi/2],[6.043,-3.26,pi]]){
  const wall=b.local(x,0,z,yaw)
  wall.box(0,2.73,-.28,3.98,5.88,.56,siding(wall))
  for(const [y,h] of [[1.22,2.52],[4.63,1.8]]){
   panel(wall,0,y,.021,3.86,h,iron)
   for(let i=0;i<8;i++)panel(wall,(i-3.5)*.48,y,.044,.43,h-.09,glass(panes[i%5]),[.64,.7,1.03,1.33])
  }
 }
 // The two long hips meet along a transverse ridge over the link.
 const glazing=b.local(2.45,0,-5.434,pi)
 panel(glazing,0,4.68,0,3.7,1.775,metal)
 for(let i=0;i<8;i++)panel(glazing,(i-3.5)*.457,4.68,.017,.398,1.647,glass(panes[i%5]))
 const join=b.local(3.44,0,-.97,pi/2)
 join.box(0,4.58,0,8.85,2.17,5.953,siding(join))
 for(const s of sides){
  const cover=join.finish(tiles,[3.84,0,0],[0,0,s*3.62])(rust)
  join.quad([-s*4.45,5.81,s*3.065],[s*4.45,5.81,s*3.065],[s*4.45,7.31,0],[-s*4.45,7.31,0],cover)
  join.tri([s*4.45,5.81,-3.065],[s*4.45,7.31,0],[s*4.45,5.81,3.065],siding(join))
  join.box(0,5.721,s*3.065,8.9,.18,.126,metal)
 }
 join.box(0,5.704,0,8.91,.205,6.13,trim)
 join.near(300).rod([-4.46,7.31,0],[4.46,7.31,0],.089,0x714033)
}

function sideEntry(b){
 const a=b.local(2.41,0,-10.15,pi),m=a.near(300)
 a.box(0,1.225,.06,1.808,2.51,.173,metal)
 for(const s of sides)panel(a,s*.431,1.21,.154,.767,2.289,glass(0x344750),[.52,.67,1.1,1.03])
 a.box(0,2.557,.251,2.16,.232,.598,iron)
 m.box(-.082,1.12,.218,.039,.451,.074,0xc6c7c3)
 m.box(0,-.11,.534,1.995,.22,1.107,stone(0x979895))
 m.box(0,.012,.556,1.22,.026,.714,0x555b59)
}

function drain(g,x,z,low){
 const m=g.near(300),s=Math.sign(z)
 m.rod([x,3.61,z+s*.52],[x,3.1,z+s*.112],.069,metal)
 m.rod([x,3.11,z+s*.112],[x,low+.26,z+s*.112],.069,iron)
 m.rod([x,low+.26,z+s*.112],[x,low+.104,z+s*.28],.068,metal)
 for(let y=low+.53;y<3.1;y+=1.8)g.near(90).box(x,y,z+s*.11,.149,.057,.146,0x636767)
}

function wing(b,w,d,escape){
 b.box(0,-2.5,0,w+.02,4.86,d+.02,stone(0xb4b2a8))
 b.box(0,1.746,0,w,3.636,d,siding(b))
 b.near(300).box(0,-.033,0,w+.088,.148,d+.088,white)
 roof(b,w,d,escape)
}

function seaward(g,n){
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*1.655
  office(g,x,1.615,i+3)
  office(g,x,-1.73,i+1,1.05,1.43)
 }
}

export function civic({g}){
 const site=parcel(677827292)
 const b=g.local(site.x,7.32,site.z,site.yaw)
 const north=b.local(-10.45,0,-3.5),south=b.local(10.675,0,3.52)
 wing(north,28.7,13.3)
 wing(south,28.25,13.26,7.185)
 const facade=north.local(0,0,-6.65,pi)
 for(let i=0;i<7;i++)office(facade,-2.49-i*1.462,1.59,i)
 for(let i=0;i<9;i++)office(facade,2.48+i*1.37,1.59,i+1,1.04)
 entry(facade)
 sideEntry(b)
 dormer(north.local(0,0,0,pi),15,1.34)
 drain(north,-9.98,-6.65,-.12)
 drain(north,10.51,-6.65,-.12)
 drain(north,-13.98,6.65,-3.46)
 const end=north.local(-14.35,0,0,-pi/2)
 for(let i=0;i<3;i++)office(end,3.25+i*1.264,1.59,i,1.01)
 end.box(1.29,-2.321,.072,1.132,2.296,.127,0x717c79)
 panel(end,1.29,-2.338,.143,.983,2.132,0x919893)
 office(end,4.5,-1.73,2,1.03,1.43)
 seaward(north.local(-3.5,0,6.65),12)
 seaward(south.local(0,0,6.63),16)
 dormer(south,14,1.322)
 for(const s of sides)drain(south,13.78*s,6.63,-3.46)
 // The south end has a blind wall. Thirteen tall one-light windows and
 // the upper exit face the road.
 const road=b.local(0,0,-3.11,pi)
 for(let i=0;i<13;i++)office(road,-24.01+i*1.287,1.587,i+2,1.017,1.56)
 dormer(b.local(12.28,0,3.52,pi),11,1.395,1)
 drain(south,10.12,-6.63,-.175)
 drain(south,-2.18,-6.63,-.175)
 turret(b)
}
