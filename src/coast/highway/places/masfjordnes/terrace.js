import {wood,tiles,zinc,glass,concrete} from '../../../village/finishes.js'
import {parcel} from './town.js'
import {cottage,sash} from './cottage.js'

const white=0xf0efe6,iron=0x41484a,sides=[-1,1]
const stone={layer:concrete,color:0x99998e}

// The two stepped footprints are split at their long walls. Offsets are
// measured in each building's frame, along and across its ridge.
function inset(id,u,v){
 const {x,z,c,s}=parcel(id)
 return {x:x+c*u+s*v,z:z-s*u+c*v}
}

function hood(b,width,run,pitch,roof,h=2.39){
 const angle=Math.atan(pitch),m=b.near(300)
 const tin=b.finish(zinc,[3.2,0,0],[0,0,3.4])(roof)
 b.box(0,h+run*pitch/2,run/2,width,.13,run/Math.cos(angle)+.09,tin,0,angle)
 m.box(0,h-.035,run,width+.033,.156,.074,white)
 for(const s of sides)m.box(s*(width/2-.034),h+run*pitch/2-.045,run/2,.085,.15,run/Math.cos(angle),white,0,angle)
}

// The garage is lean-to construction and the white house has unequal
// pitches. Trace the measured roof section across the parcel's short axis.
// Each pair gives the position across the plan and the top of the cladding.
function section(g,id,sectionPoints,roof){
 const {x,z,level,yaw,w}=parcel(id)
 const b=g.local(x,level+.18,z,yaw),r=w/2,m=b.near(300)
 const wall=b.finish(wood,[0,3.84,0],[4,0,4])(0xe7e5de)
 const first=sectionPoints[0],last=sectionPoints.at(-1)
 const single=sectionPoints.length===2,span=r+(single?.17:.32)
 b.box(0,-.46,0,w,.92,last[0]-first[0],stone)
 for(const s of sides){
  const [v,h]=s<0?first:last
  const edge=b.local(0,0,v,s<0?Math.PI:0)
  edge.quad([-r,0,0],[r,0,0],[r,h,0],[-r,h,0],wall,[.74,.74,.94,.94])
  for(const side of sides)m.box(side*(r-.04),h/2,v,.131,h,.11,white)
  m.box(0,.048,v,w,.096,.076,white)
  m.box(s*r,.048,0,.076,.096,last[0]-first[0],white)
 }
 for(let i=1;i<sectionPoints.length;i++){
  const [a,ha]=sectionPoints[i-1],[d,hd]=sectionPoints[i]
  const pitch=(hd-ha)/(d-a),angle=-Math.atan(pitch)
  const from=a-(i===1?(single?.045:.32):0)
  const to=d+(i===sectionPoints.length-1?(single?.2:.32):0)
  const y=v=>ha+(v-a)*pitch
  const p=(u,v,lift=0)=>[u,y(v)+lift,v]
  const cover=b.finish(single?zinc:tiles,[4.38,0,0],[0,0,4.03*Math.cos(angle)])(roof)
  b.quad(p(-span,from,.18),p(-span,to,.18),p(span,to,.18),p(span,from,.18),cover)
  b.quad(p(-span,from),p(span,from),p(span,to),p(-span,to),0xb9b5ac)
  for(const s of sides){
   const u=s*r
   b.quad([u,0,a],[u,0,d],[u,hd,d],[u,ha,a],wall,[.76,.76,.92,.92])
   b.box(s*span,y((from+to)/2)+.08,(from+to)/2,.115,.197,(to-from)/Math.cos(angle),white,0,angle)
  }
  for(const v of [from,to]){
   if(v>=first[0]&&v<=last[0])continue
   b.box(0,y(v)+.09,v,2*span,.18,.072,white)
   if(single&&v<0)continue
   const sign=Math.sign(v),u=sign*(r-.21),out=v+sign*.086
   m.box(0,y(v)+.03,out,span*2,.106,.11,iron)
   const f=b.near(90),elbow=[u,y(v)-.24,(v<0?first[0]:last[0])+sign*.085]
   f.rod([u,y(v)+.04,out],elbow,.048,iron,5)
   f.rod(elbow,[u,-.06,elbow[2]],.046,iron,5)
  }
 }
 if(!single){
  const [v,h]=sectionPoints[1]
  m.box(0,h+.176,v,2*span+.11,.137,.231,roof)
 }
 return b
}

function entrance(b){
 const m=b.near(300),f=b.near(90)
 b.box(0,1.042,.027,1.01,2.084,.068,0x455954)
 m.box(0,2.144,.065,1.27,.132,.132,white)
 m.box(0,1.612,.072,.744,.631,.032,glass(0x334853))
 for(const s of sides){
  m.box(s*.556,1.052,.049,.115,2.104,.112,white)
  f.box(s*.193,.607,.071,.317,.84,.029,0x354942)
 }
 f.box(0,1.61,.107,.039,.637,.033,white)
 f.box(0,1.61,.108,.745,.039,.034,white)
 f.box(.356,1,.117,.161,.042,.051,0xe2c386)
}

// The path and the garage ramp rise from the local shoulder to the sill.
function paving(b,height,w,run,apron=false){
 const m=b.near(300),n=Math.ceil(run/.43)
 const point=(u,i)=>{
  const z=run*i/n,x=u*(w/2+(apron?.21:0)*i/n)
  const y=height(b.x+b.c*x+b.s*z,b.z-b.s*x+b.c*z)-b.y
  return [x,apron?Math.max(y+.04,-.012-.102*z):y+.047,z]
 }
 for(let i=0;i<n;i++){
  for(const x of [-1,0]){
   const p=point(x,i),q=point(x+1,i),r=point(x+1,i+1),t=point(x,i+1)
   m.quad(p,t,r,q,stone,[.8,.95,.95,.8])
   const [a,d]=x<0?[p,t]:[q,r]
   const bottom=([x,y,z])=>[x,y-.31,z]
   m.quad(a,d,bottom(d),bottom(a),stone)
  }
 }
}

function lamp(b){
 const f=b.near(90)
 f.box(0,0,.048,.13,.29,.105,iron)
 f.box(0,.025,.183,.209,.26,.182,0xe8dfc1)
 for(const s of sides)f.box(0,.025+s*.143,.183,.246,.05,.236,iron)
}

function cabin(g,height){
 // The 1 m surface model peaks along parcel Z. Rotate the roof and keep
 // both doors on their original walls, now the two gables.
 const id=677827296,red=0x934537
 const b=cottage(g,height,id,{...inset(id,.75,0),yaw:parcel(id).yaw-Math.PI/2,
  w:8.69,d:8.48,wall:red,eave:2.36,pitch:.76,flue:false,
  door:null,windows:false,floor:parcel(id).level+.32}).local(0,0,0,Math.PI/2)
 const north=b.local(4.24,0,0,Math.PI/2),east=b.local(0,0,4.345)
 entrance(east.local(.56,0,0))
 for(const s of sides){
  sash(north,s*2.19,1.3,1.14,1.33)
  sash(east,s*2.83,1.46,1.43,1.26)
 }
 sash(east,0,3.46,.87,1.01)
 const end=b.local(-4.24,0,0,-Math.PI/2)
 sash(end,-2.23,1.3,1.74,1.26)
 const room=end.local(2.565,0,0),m=room.near(300)
 const paint=room.finish(wood,[0,3.79,0],[4,0,4])(red)
 room.box(0,-.63,.75,3.56,1.26,1.5,stone)
 room.box(0,.976,.75,3.56,1.952,1.5,paint)
 hood(room,3.91,1.72,.235,iron,1.91)
 for(const s of sides){
  room.tri([s*1.78,1.95,0],[s*1.78,2.31,0],[s*1.78,1.95,1.5],paint)
  m.box(s*1.752,.956,1.475,.122,1.912,.114,white)
 }
 const bay=room.local(0,0,1.5)
 for(const s of sides)sash(bay,s*.739,1.17,1.25,1.06)
 b.near(300).box(.56,-.27,4.8,1.76,.45,.92,stone)
 lamp(b.local(-.34,1.74,4.345))
 // Timber platform on the water side, with an opening to the garden.
 const west=b.local(.72,0,-4.345,Math.PI),deck=west.near(300)
 sash(west,.72,3.46,.87,1.01)
 west.box(0,1.012,.034,1.96,2.072,.089,white)
 for(const s of sides){
  sash(west.local(0,0,.082),s*.453,1.144,.714,1.56)
  sash(west,s<0?-2.27:2.67,1.356,1.52,1.29)
  deck.near(90).box(s*.042,.91,.154,.038,.21,.047,iron)
 }
 deck.box(0,-.209,.901,6.56,.171,1.81,deck.finish(wood,[0,0,3.15],[3.5,0,0])(0xa58e73))
 for(let i=-2;i<=2;i++){
  const x=i*1.584
  deck.box(x,-.166,1.713,.132,1.96,.124,0x74614e)
  if(i<2)for(const y of [.195,.762])deck.box(x+.792,y,1.713,1.59,.096,.103,0xcab499)
 }
 for(const y of [.195,.762])deck.box(-3.168,y,.88,.106,.096,1.76,0xcab499)
}

function fence(b,height,length){
 const m=b.near(300),n=Math.ceil(length/1.87),span=length/n
 const grade=x=>height(b.x+x*b.c,b.z-x*b.s)-b.y
 for(let i=0;i<=n;i++){
  const x=span*i,y=grade(x)
  m.box(x,y+.472,0,.13,1.26,.13,white)
  if(i===n)break
  const dy=grade(x+span)-y,angle=Math.atan2(dy,span)
  for(let j=0;j<5;j++)m.box(x+span/2,y+.181+.191*j+dy/2,.079,Math.hypot(span,dy)+.01,.125,.05,white,0,0,angle)
 }
}

function whiteHouse(g,height){
 // Kartverket profiles meet a quarter metre toward the road. The back
 // slope is appreciably shallower and its eaves about 1.2 m higher.
 const id=677827297,r=parcel(id).w/2,t=parcel(id).d/2
 const peak=7.93,ridge=.25,pitch=1.03
 const b=section(g,id,[[-t,peak-.64*(t+ridge)],[ridge,peak],[t,peak-pitch*(t-ridge)]],0x535550)
 const m=b.near(300)
 const entry=b.local(0,0,t)
 entrance(entry)
 const trim=entry.near(90)
 for(const s of sides)trim.box(.173*s,1.63,.116,.024,.625,.024,white)
 for(const x of [-3.86,3.86]){
  lights(entry,x,1.36,1.13,1.39)
  for(const s of sides)trim.box(x+s*.28,1.831,.136,.027,.422,.032,white)
  trim.box(x,1.831,.137,1.13,.03,.029,white)
 }
 for(const s of sides){
  const rear=b.local(0,0,-t,Math.PI)
  lights(rear,s*3.77,1.54,1.16,1.41)
  lights(rear,s*1.25,1.54,1.16,1.41)
  const end=b.local(s*r,0,0,s*Math.PI/2)
  for(const v of sides){
   lights(end,v*1.94,1.48,1.05,1.36)
   lights(end,v*1.71,4.37,.99,1.35)
  }
  lights(end,-s*ridge,6.52,.51,.51)
  const stack=b.local(1.92*s,peak,ridge+.73)
  stack.box(0,.08,0,.568,2.39,.53,0x383b3a)
  stack.near(300).box(0,1.18,0,.671,.297,.621,0x303637)
  stack.near(300).box(0,-.53,0,.837,.084,1.02,iron,0,Math.atan(pitch))
  stack.near(90).rod([-.26,1.308,0],[.26,1.308,0],.168,iron,8)
  // Raised flashing and panes lie parallel to the street-facing roof.
  const z=2.61,y=peak+.247-pitch*(z-ridge),angle=Math.atan(pitch)
  const light=m.local(1.05*s,y,z)
  light.box(0,0,0,.711,.118,.907,iron,0,angle)
  light.box(0,.06,.06,.567,.053,.737,glass(0x314653),0,angle)
  light.near(90).box(0,.093,.093,.591,.036,.037,iron,0,angle)
  light.near(90).box(0,.093,.093,.033,.036,.746,iron,0,angle)
 }
 m.box(0,-.23,4.45,1.68,.394,.72,stone)
 fence(b.local(-6.28,0,7.91,.107),height,5.3)
 const gate=b.local(1.03,0,7.125,.107)
 fence(gate,height,5.25)
 paving(entry.local(0,0,.67),height,1.375,4.84)
}

function gardenHouse(g,height){
 const id=677827298
 const b=cottage(g,height,id,{wall:0xe9e8de,roof:0x70473e,eave:2.93,pitch:1.01,
  door:-2.96,floor:parcel(id).level+.465})
 const porch=b.local(-2.96,0,3.95),m=porch.near(300),f=porch.near(90)
 const oak=porch.finish(wood,[0,0,3.2],[4,0,0])(0xa48d71)
 hood(porch,2.86,1.69,.19,0x585c58)
 m.box(0,-.127,.83,2.59,.196,1.66,oak)
 for(const s of sides){
  const side=m.local(s*1.17,0,0)
  side.box(0,.98,1.46,.144,2.92,.144,white)
  side.box(0,.85,.73,.122,.082,1.46,white)
  side.box(0,.176,.73,.071,.084,1.46,white)
  for(let i=1;i<=8;i++)f.box(s*1.17,.514,.159*i,.064,.656,.082,white)
 }
 m.box(0,-.29,1.76,1.8,.202,.35,stone)
 lamp(porch.local(.89,1.69,0))
}

// The shallow bay looks out across the quay. A short transverse ridge
// dies into the main roof on two diagonal valleys.
function bay(b,wall,eave,pitch){
 const r=2.71,d=1.49,rise=3.16,span=r+.21
 const paint=b.finish(wood,[0,3.78,0],[4,0,4])(wall)
 b.box(0,-.62,d/2,2*r,1.24,d,stone)
 b.box(0,eave/2,d/2,2*r,eave,d,paint)
 const front=b.local(0,0,d),m=b.near(300)
 front.tri([-r,eave,0],[r,eave,0],[0,eave+rise,0],paint)
 const top=eave+rise+.18,length=rise/pitch
 const metal=b.finish(zinc,[0,0,3.25],[3.1,0,0])(iron)
 for(const s of sides){
  const foot=eave+.18-.21*rise/r
  b.quad([0,top,-length-.12],[0,top,d+.25],[s*span,foot,d+.25],[s*span,foot,-.08],metal)
  m.box(s*span,foot-.056,(d+.25)/2,.131,.141,d+.3,white)
  m.box(s*span/2,top-.08-.5*(top-foot),d+.244,Math.hypot(span,top-foot),.155,.12,white,0,0,-s*Math.atan(rise/r))
  m.box(s*(r-.018),eave/2,d,.137,eave,.13,white)
  lights(front,s*1.19,1.46,1.52,1.42)
 }
 m.box(0,top+.013,(d+.25-length)/2,.193,.093,d+.25+length,iron)
 sash(front,0,eave+1.12,.89,1.07)
}

// Tall cross-post windows have only one row of short top lights.
function lights(wall,u,h,width,height,count=2){
 const b=wall.local(u,h,0),r=width/2,t=height/2,m=b.near(300)
 b.quad([-r,-t,.052],[r,-t,.052],[r,t,.052],[-r,t,.052],glass(0x384d58),[.58,.64,1.21,1.15])
 for(let i=1;i<count;i++)m.box(-r+i*width/count,0,.083,.073,height,.067,white)
 m.box(0,.18*height,.082,width,.065,.073,white)
 for(const s of sides){
  m.box(s*(r+.06),0,.065,.12,height+.19,.104,white)
  m.box(0,s*(t+.05),.066,width+.28,.1,.12,white)
 }
 b.near(90).box(0,t+.12,.074,width+.42,.05,.219,white,0,.08)
 b.near(90).box(0,-t-.07,.108,width+.28,.057,.216,white,0,.09)
}

function dormer(front,eave,pitch,wall){
 const r=2.43,rise=3.12,z=.47
 const b=front.local(-1.23,eave-.35,z),m=b.near(300)
 const paint=b.finish(wood,[0,3.84,0],[4,0,4])(wall)
 const roof=b.finish(tiles,[0,0,4.03],[2.48,0,0])(0x5b5a54)
 const top=rise+.18,run=(rise-.35)/pitch+z
 b.tri([-r,0,0],[r,0,0],[0,rise,0],paint)
 b.box(0,-.063,-z/2,2*r,.126,z,white)
 for(const s of sides){
  b.quad([0,top,-run-.14],[0,top,.23],[s*r,.18,.23],[s*r,.18,-.13],roof)
  b.box(s*r/2,rise/2+.073,.21,.15,Math.hypot(r,rise)+.1,.148,white,0,0,s*Math.atan(r/rise))
  m.box(s*r/2,rise/2-.09,.17,.075,Math.hypot(r,rise)-.27,.09,white,0,0,s*Math.atan(r/rise))
 }
 m.box(0,top+.01,(.23-run)/2,.141,.086,run+.26,0x929991)
 m.box(0,2.48,.17,.09,1.05,.092,white)
 m.box(0,2.21,.18,1.28,.092,.087,white)
 lights(b,0,.81,1.28,1.38,3)
}

function roadHouse(g,height){
 const id=677827299,wall=0xecebe4,eave=3.85,pitch=.99
 const b=cottage(g,height,id,{...inset(id,0,.745),d:9.59,wall,roof:0x5b5a54,pitch,eave,
  flue:false,windows:false,door:null})
 const front=b.local(0,0,4.795),back=b.local(0,0,-4.795,Math.PI)
 bay(back.local(-.29,0,0),wall,eave,pitch)
 dormer(front,eave,pitch,wall)
 // May 2025, Fv570. The only four-light window sits slightly to the
 // right of the front gable. Narrow sidelights flank the red door.
 lights(front,-.91,1.40,1.76,1.27,4)
 const door=front.local(1.57,0,0),m=door.near(300),f=door.near(90)
 const red=0x853439
 door.box(0,1.067,.043,.98,2.134,.084,red)
 m.box(0,2.192,.082,2.79,.134,.172,white)
 for(const s of sides){
  m.box(s*.54,1.06,.062,.114,2.12,.122,white)
  lights(door,s*1.012,1.40,.369,1.27,1)
 }
 for(const [y,h] of [[.47,.718],[.977,.151],[1.211,.152],[1.695,.623]]){
  for(const s of sides){
   f.box(0,y+s*h/2,.104,.799,.031,.037,0x9a4648)
   f.box(s*.39,y,.104,.031,h,.037,0x9a4648)
  }
 }
 f.box(.399,.988,.146,.142,.044,.104,0xb69c6e)
 m.box(0,-.117,.26,1.104,.152,.52,red)
 m.box(0,-.038,.244,.999,.031,.433,iron)
 f.rod([0,2.36,.02],[0,2.54,.242],.03,iron)
 f.box(0,2.413,.243,.185,.152,.181,iron)
 f.box(0,2.313,.243,.122,.067,.128,0xe4dbbc)
 const peak=eave+pitch*4.795
 for(const s of sides){
  const end=b.local(6.9*s,0,0,s*Math.PI/2)
  lights(back,s*4.77,1.41,1.5,1.41)
  for(const v of sides){
   if(s>0)lights(end,2.05*v,1.4,1.11,1.51)
   lights(end,1.37*v,4.24,1.09,1.49)
   lights(end,3.32*v,4.18,.431,1.08,1)
  }
  lights(end,0,6.99,.69,.82)
  const trim=end.near(300)
  trim.box(0,7.98,.28,.091,1.33,.107,white)
  trim.box(0,7.58,.28,2.02,.095,.101,white)
  const stack=b.local(s*2.31,peak,-s*.55)
  stack.box(0,.13,0,.52,1.87,.59,0x51575a)
  stack.near(300).box(0,1.063,0,.621,.091,.678,iron)
  stack.near(300).box(0,-.25,0,.694,.668,.712,iron)
  stack.near(90).rod([-.25,1.08,0],[.25,1.08,0],.134,0x676d70)
 }
 const roof=b.near(300).local(2.58,peak+.23-2.73*pitch,2.73)
 roof.box(0,0,0,.79,.12,1.04,iron,0,Math.atan(pitch))
 roof.box(0,.06,.06,.648,.051,.879,glass(0x425b68),0,Math.atan(pitch))
}

function garage(g,height){
 // The high edge sits against the neighbouring house. The roof falls
 // toward the garden, keeping the panelled door on the road end.
 const id=920037740,r=parcel(id).w/2,t=parcel(id).d/2
 const b=section(g,id,[[-t,3.47],[t,2.13]],iron)
 const end=b.local(r,0,0,Math.PI/2),m=end.near(300),f=end.near(90)
 end.box(0,1.036,.033,2.92,2.112,.063,0x454b4c)
 for(const s of sides)m.box(s*1.484,1.09,.067,.122,2.18,.119,white)
 m.box(0,2.154,.069,3.15,.147,.12,white)
 for(let j=0;j<5;j++)m.box(0,.211+.416*j,.083,2.816,.397,.048,0xa9aaa4)
 for(const x of [-.945,0,.945]){
  m.box(x,1.872,.129,.779,.278,.048,iron)
  f.box(x,1.872,.157,.705,.217,.03,glass(0x33474f))
 }
 f.box(0,.861,.141,.278,.057,.087,iron)
 paving(end,height,2.99,2.76,true)
 sash(b.local(0,0,t),-.7,1.48,1.38,.61)
}

export function terrace({g,height}){
 cabin(g,height)
 whiteHouse(g,height)
 gardenHouse(g,height)
 roadHouse(g,height)
 garage(g,height)
}
