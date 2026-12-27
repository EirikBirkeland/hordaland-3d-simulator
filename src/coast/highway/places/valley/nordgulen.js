import {wood,glass,zinc,concrete} from '../../../village/finishes.js'

// The two adjoining barn outlines share the wall facing down the slope.
// Site levels and openings below follow houses.js. Woodwork, rain goods
// and the treatment of the raised loading thresholds are scenic estimates.
const cream=0xe6e0cf,iron=0x393a37,metal=0x646b69
const timber=[0x8f7e69,0x97836b,0x847363,0x947d64]
const sides=[-1,1]

function ground(site,g,x,z){
 const p=g.local(x,0,z)
 return site.height(p.x,p.z)-g.y
}

function drain(site,g,x,h){
 const bottom=ground(site,g,x,.14)+.24,f=g.near(80)
 g.rod([x,h,.32],[x,h-.26,.102],.055,metal,8)
 g.rod([x,h-.26,.102],[x,bottom,.102],.052,metal,8)
 g.rod([x,bottom,.102],[x,bottom-.13,.34],.055,metal,8)
 for(const y of [bottom+.19,h-.46]){
  f.rod([x,y,.102],[x,y+.048,.102],.063,iron,8)
  f.box(x,y+.02,.036,.043,.044,.105,iron)
 }
}

// Build up the reveals of existing glazing without covering the panes.
function sash(g,w,h){
 const f=g.near(80)
 for(const s of sides){
  g.box(s*(w+.09)/2,0,.073,.102,h+.17,.111,cream)
  g.box(0,s*(h+.085)/2,.068,w,.097,.11,cream)
  f.box(s*w/4,0,.094,.028,h,.037,cream)
 }
 g.box(0,0,.103,.055,h,.048,cream)
 g.box(0,h*.17,.102,w,.048,.043,cream)
 g.box(0,-h/2-.067,.123,w+.29,.065,.21,0xb8b8ab,0,.09)
 f.box(0,h/2+.115,.087,w+.27,.041,.19,0x777973)
}

function loft(g,h){
 const vent=g.local(0,h+.65,.055)
 vent.box(0,0,0,.89,.82,.103,cream)
 vent.box(0,0,.056,.74,.66,.04,0x282321)
 for(let i=-2;i<=2;i++)vent.box(0,i*.122,.104,.74,.046,.138,0x766258,0,.48)
 vent.box(0,.436,.065,.99,.068,.222,metal,0,.11)
}

// Existing barn doors have a band of lights at 72% of the opening.
function barnDoor(g,h,paint,brace){
 const top=h-.22,band=top*.72,close=g.near(80)
 const plank=g.finish(wood,[3.45,0,0],[0,3,0])(paint)
 for(const s of sides){
  g.box(s*2.355,top/2,.068,.108,top,.129,cream)
  g.box(s*1.15,band/2,.103,2.276,band-.022,.041,plank)
  g.box(s*1.15,(top+band+.32)/2,.103,2.276,top-band-.336,.041,plank)
  g.box(s*1.15,band+.16,.106,2.276,.314,.032,glass(s<0?0x304045:0x394548))
  for(const x of [.057,2.245])g.box(s*x,top/2,.14,.094,top,.064,paint)
  for(const x of [.775,1.525])g.box(s*x,band+.16,.143,.047,.325,.047,0xb99e87)
  for(const y of [band-.03,band+.35])g.box(s*1.15,y,.143,2.103,.075,.049,paint)
  for(const y of [.255,band-.275,top-.153]){
   g.box(s*1.15,y,.135,2.128,.116,.061,brace)
   close.box(s*1.966,y,.184,.754,.066,.042,iron)
   close.rod([s*2.33,y-.104,.18],[s*2.33,y+.104,.18],.038,metal)
   for(const a of [1.66,2.14])close.rod([s*a,y,.202],[s*a,y,.223],.019,0xa6a499)
  }
  const dy=band-.634
  g.box(s*1.15,band*.5-.01,.139,Math.hypot(2.08,dy),.119,.063,brace,0,0,-s*Math.atan2(dy,2.08))
 }
 g.box(0,top+.043,.068,4.82,.093,.132,cream)
 close.box(0,1.034,.183,.43,.076,.041,iron)
 close.box(.092,.987,.22,.081,.121,.045,0x967847)
}

// The west doorway opens across the fall line. A ruled concrete apron
// starts at a level sill and twists to meet both sides of the farmyard.
function apron(site,g){
 const cast=g.finish(concrete,[2.8,0,0],[0,0,2.8])(0x938f86)
 const point=(x,t)=>{
  const z=5.65*t,fall=ground(site,g,x,5.65)-.025
  return [x,-.025+t*fall,z]
 }
 for(let i=0;i<12;i++){
  const x=(i-6)*.43
  for(let j=0;j<10;j++){
   const a=j/10,b=a+.1
   const worn=i===3||i===8
   g.quad(point(x,a),point(x,b),point(x+.43,b),point(x+.43,a),cast,
    worn?[.75,.75,.75,.75]:[.92,.92,.92,.92])
  }
 }
 for(const s of sides){
  const x=s*2.58
  g.quad(point(x,0),point(x,1),[x,-1.19,5.65],[x,-1.19,0],cast)
 }
 g.box(0,-.036,.111,5.22,.07,.265,metal)
}

// Both south gables stand roughly a metre above the yard. Keep each
// platform on its own sill datum, including the 15 cm step between them.
function loadingBay(site,g,stairs){
 const f=g.near(80),board=g.finish(wood,[0,0,3.84],[3,0,0])
 for(let i=0;i<9;i++)g.box(0,-.063,.075+.16*i,5.61,.093,.153,board(timber[i%4]))
 for(let i=-2;i<=2;i++){
  const x=i*1.307,y=ground(site,g,x,1.2)-.14
  g.box(x,-.181,.687,.15,.174,1.5,0x5b4b3e)
  g.box(x,(y-.25)/2,1.2,.161,-y-.25,.168,0x655544)
  g.box(x,y+.209,1.2,.286,.418,.282,0x89857c)
  if(i!==0)f.box(x,-.49,.836,.096,.92,.116,0x73614b,0,-.934)
 }
 g.box(0,-.18,1.366,5.618,.173,.104,0x685845)
 if(!stairs)return
 const drop=-ground(site,g,0,3.43)/8
 for(let i=1;i<=7;i++)g.box(0,-.052-drop*i,1.29+i*.31,1.58,.081,.313,timber[i%4])
 for(const s of sides){
  const x=s*.685
  g.box(x,-4*drop-.155,2.53,.097,.214,8*Math.hypot(.31,drop),0x645644,0,Math.atan2(drop,.31))
  g.box(x,.19,1.32,.082,1.413,.082,0x736454)
  g.box(x,.19-drop*7,3.49,.082,1.413,.082,0x736454)
  g.box(x,.884-3.5*drop,2.405,.096,.076,7.35*Math.hypot(.31,drop),0x9b856c,0,Math.atan2(drop,.31))
 }
}

// A loose farm tyre resting against the downhill side of the plinth.
// The two rows of lugs converge at the crown of the casing.
function tyre(site,g){
 const x=3.82,y=ground(site,g,x,.43)+.608
 const wheel=g.near(80).local(x,y,.325)
 const at=(t,r,d)=>[r*Math.cos(t),r*Math.sin(t),d-.215*r*Math.sin(t)]
 const casing=[[.311,.111],[.332,.142],[.46,.18],[.542,.164],[.586,.106],
  [.586,-.106],[.542,-.164],[.46,-.18],[.332,-.142],[.311,-.111]]
 const step=Math.PI/18
 for(let j=0;j<36;j++){
  const t=j*step
  for(let i=0;i<casing.length;i++){
   const a=casing[i],b=casing[(i+1)%casing.length]
   wheel.quad(at(t,...a),at(t,...b),at(t+step,...b),at(t+step,...a),i===1?0x41413d:0x2e2f2c)
  }
  const edge=(j%2?1:-1)*.148
  const lug=r=>[at(t,r,0),at(t+.082,r,0),at(t+.261,r,edge),at(t+.162,r,edge)]
  const base=lug(.54),cap=lug(.618)
  wheel.quad(...cap,0x41413b)
  for(let i=0;i<4;i++){
   const k=(i+1)%4
   wheel.quad(base[i],base[k],cap[k],cap[i],0x373835)
  }
 }
}

function barn(site,b,west){
 const g=site.g.near(180).local(b.x,b.y,b.z,b.yaw)
 const h=2.35+b.w*.107,rise=b.d*.235
 const paint=west?0x8d392e:0x694237,brace=west?0x9b4738:0x795344
 const south=g.local(b.w/2,0,0,Math.PI/2),north=g.local(-b.w/2,0,0,-Math.PI/2)
 barnDoor(south,h,paint,brace)
 loadingBay(site,south,west)
 for(const face of [north,south]){
  loft(face,h)
  face.box(0,h-.03,.053,b.d,.11,.086,paint)
  for(let j=-8;j<=8;j++){
   const x=j*(b.d-.52)/16,span=rise-.47*Math.abs(x)
   face.near(80).box(x,h+span/2,.025,.051,span,.059,paint)
  }
 }
 for(const s of sides){
  const light=north.local(s*b.d*.246,1.917,0)
  light.box(0,0,.038,1.39,1.036,.062,glass(0x35444b))
  sash(light,1.39,1.036)
 }
 const outer=west?g.local(0,0,b.d/2):g.local(0,0,-b.d/2,Math.PI)
 for(const s of sides){
  drain(site,outer,s*(b.w/2-.21),h-.12)
  for(let i=0;i<7;i++){
   outer.near(80).box(s*(2.57+.31*i),h/2,.014,.043,h,.059,paint)
  }
 }
 if(west){
  barnDoor(outer,h,paint,brace)
  apron(site,outer)
  tyre(site,outer)
  // Wall lamp hung under the exposed eave, next to the double doors.
  const lamp=outer.near(80).local(2.88,2.68,.065)
  lamp.box(0,.142,0,.11,.255,.079,iron)
  lamp.rod([0,.205,0],[0,.205,.334],.028,metal)
  lamp.rod([0,.205,.334],[0,.09,.334],.028,metal)
  lamp.rod([0,.082,.334],[0,-.097,.334],.085,glass(0xddd6bd),10)
  lamp.rod([0,.092,.334],[0,.132,.334],.179,iron,12)
  lamp.rod([0,-.112,.334],[0,-.091,.334],.079,metal,10)
  for(const s of sides)lamp.rod([s*.067,.095,.396],[s*.067,-.1,.396],.009,metal)
 }
 g.box(0,h+rise+.174,0,b.w+.72,.08,.258,metal)
 const angle=Math.atan(.47),pan=(b.d/2+.34)/Math.cos(angle)
 for(const s of sides){
  for(let i=-7;i<=7;i++){
   g.near(80).box(i*(b.w+.44)/15,h+rise+.17-pan*Math.sin(angle)/2,
    s*(b.d/2+.34)/2,.04,.046,pan,0x656865,0,s*angle)
  }
 }
}

// The simplified rectangles leave a narrow slot between the two barns.
// Restore the shared section with recessed boarding under a zinc valley.
function link(site,w,e){
 const g=site.g.near(180).local(w.x,w.y,w.z,w.yaw)
 const gap=(e.x-w.x)*-g.s-(e.z-w.z)*g.c-(w.d+e.d)/2
 if(gap<.2||gap>1.6)return
 const f=g.local(0,0,-(w.d+gap)/2)
 f.box(0,.93,0,9.52,4.53,gap+.18,f.finish(wood,[0,0,3],[0,3,0])(0x66382e))
 f.box(0,3.228,0,9.85,.091,gap+.19,f.finish(zinc,[0,0,2.5],[2,0,0])(metal))
 for(const s of sides)f.box(s*4.786,1.59,0,.091,3.218,gap+.12,0x584136)
}

// The two-storey farmhouse is a compact shell in the regional pass.
// Trim only the two faces visible from the junction.
function farmhouse(site,b){
 const g=site.g.near(180).local(b.x,b.y,b.z,b.yaw),h=2.78*b.levels
 const rise=.328*b.d
 for(const side of [0,1]){
  const width=side?b.d:b.w,n=Math.floor(width/3.3),pitch=width/n
  const face=g.local(0,0,0,side*Math.PI/2).local(0,0,(side?b.w:b.d)/2)
  for(const s of sides)face.box(s*(width-.13)/2,h/2,.039,.154,h,.126,0xc3bdac)
  if(side){
   face.box(0,h-.01,.059,width,.121,.142,0xd2cbbc)
   const attic=face.local(0,h+1.338,0)
   attic.box(0,0,.037,1.115,1.018,.073,glass(0x364248))
   sash(attic,1.115,1.018)
  }
  for(let j=0;j<n;j++)for(let k=0;k<b.levels;k++){
   const x=(j+.5)*pitch-width/2
   if(!k&&!side&&j===Math.floor(n/2)){
    const p=face.local(x,0,0)
    p.box(0,-.083,.63,2.178,.25,1.373,0x99978d)
    for(const s of sides){
     p.box(s*.595,1.094,.067,.135,2.24,.13,cream)
     p.box(s*.924,1.217,1.076,.121,2.37,.121,cream)
     p.box(s*.924,2.137,.796,.094,.723,.094,cream,0,-.77)
    }
    p.box(0,2.211,.066,1.346,.125,.137,cream)
    p.box(0,1.506,.095,.688,.687,.053,glass(0x36464a))
    p.box(0,2.481,.622,2.439,.12,1.616,0x4a4b4a,0,.19)
    p.box(0,2.282,1.391,2.458,.118,.083,cream)
   }else sash(face.local(x,k*2.78+1.495,0),Math.min(2.4,pitch*.52),1.43)
  }
 }
 const a=Math.atan(.656),span=(b.d/2+.23)/Math.cos(a)
 for(const s of sides){
  const face=g.local(0,0,s*b.d/2,s===1?0:Math.PI)
  face.box(0,h-.226,.219,b.w+.51,.181,.089,cream)
  face.box(0,h-.208,.296,b.w+.55,.097,.098,iron)
  drain(site,face,s*(b.w/2-.197),h-.208)
  g.box(b.w/2+.228,h+rise-.055-span*Math.sin(a)/2,s*(b.d/2+.23)/2,
   .121,.218,span+.143,cream,0,s*a)
 }
 g.box(-2.72,h+rise+.197,.43,.55,1.692,.68,0x775f53)
 g.box(-2.72,h+rise+1.034,.43,.7,.133,.809,iron)
}

export function build(site){
 const find=id=>site.buildings.find(b=>b.id===id)
 const west=find(920044201),east=find(920044203),farm=find(920044195)
 if(west&&!west.compact)barn(site,west,true)
 if(east&&!east.compact)barn(site,east,false)
 if(west&&east)link(site,west,east)
 if(farm?.compact)farmhouse(site,farm)
}
