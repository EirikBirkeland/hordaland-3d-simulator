import {wood,tiles,zinc,concrete,glass} from '../../../village/finishes.js'
import {parcel} from './town.js'
import {cottage,sash} from './cottage.js'

const sides=[-1,1],white=0xeeeae0,iron=0x34383a,stone={layer:concrete,color:0x999791}
const boards=b=>b.finish(wood,[4.25,0,0],[0,4,0])
const ground=(b,height,x,z)=>height(b.x+x*b.c+z*b.s,b.z-x*b.s+z*b.c)-b.y

// Barn lights have a projecting head and sill and one broad central stile.
function light(b,x,y,w,h){
 const m=b.near(300),f=b.near(90)
 const pane=(u,v,z,color)=>b.quad([x-u,y-v,z],[x+u,y-v,z],[x+u,y+v,z],[x-u,y+v,z],color)
 pane(w/2+.095,h/2+.09,.044,white)
 pane(w/2,h/2,.061,glass(0x374648))
 m.box(x,y,.082,.064,h,.055,white)
 for(const s of sides)f.box(x,y+s*(h+.09)/2,.08,w+.28,.083,.12,white)
}

// Double plank doors. Each leaf is braced from the lower hinge corner.
function doors(b,w,h,color){
 const m=b.near(300),f=b.near(90)
 b.box(0,h/2,.065,w+.26,h+.21,.14,white)
 for(const s of sides){
  const x=s*w/4
  b.box(x,h/2,.148,w/2-.038,h,.062,boards(b)(color))
  m.box(x,h/2,.202,.096,Math.hypot(w/2-.15,h-.39),.064,0xb5aa95,0,0,s*Math.atan2(w/2-.15,h-.39))
  for(const y of [.18,h-.18]){
   m.box(x,y,.204,w/2-.045,.116,.077,0xc8c0af)
   f.box(s*(w/2-.21),y,.253,.54,.055,.032,iron)
  }
  f.box(s*.099,h*.44,.237,.047,.22,.095,iron)
 }
 m.box(0,h+.128,.137,w+.52,.076,.34,iron)
 m.box(0,-.43,.184,w+.31,.857,.392,stone)
}

function gable(b,w,d,eave,pitch,wall,roof,base,trim){
 const peak=eave+pitch*d/2,r=d/2+.35,a=Math.atan(pitch),m=b.near(300)
 b.box(0,base/2-2,0,w+.03,4+base,d+.03,stone)
 for(const s of sides){
  const face=b.local(0,0,s*d/2,s<0?Math.PI:0)
  const end=b.local(s*w/2,0,0,s*Math.PI/2)
  for(const [p,span] of [[face,w/2],[end,d/2]]){
   p.quad([-span,base,0],[span,base,0],[span,eave,0],[-span,eave,0],boards(p)(wall),[.82,.83,.72,.71])
  }
  end.tri([-d/2,eave,0],[d/2,eave,0],[0,peak,0],boards(end)(wall),[.71,.72,.89])
  const sheet=b.finish(zinc,[3.37,0,0],[0,0,s*4.3])(roof)
  b.box(0,peak-pitch*r/2+.07,s*r/2,w+.82,.16,r/Math.cos(a)+.08,sheet,0,s*a)
  m.box(0,peak-pitch*r-.069,s*r,w+.88,.18,.11,iron)
  for(const t of sides){
   m.box(s*w/2,(eave+base)/2,t*d/2,.139,eave-base,.139,trim)
   m.box(s*(w/2+.41),peak-pitch*r/2-.024,t*r/2,.086,.19,r/Math.cos(a)+.18,trim,0,t*a)
  }
 }
 m.box(0,peak+.164,0,w+.92,.091,.24,iron)
}

// Wall against the main building lies on the local X axis. The shed
// roof falls outwards along +Z, down to the low end of the extension.
function leanTo(b,w,d,h,wall){
 const slope=.26,high=h+d*slope
 b.box(0,-1.5,d/2,w+.04,3.02,d,stone)
 b.box(0,h/2,d/2,w,h,d,boards(b)(wall))
 for(const s of sides){
  b.tri([s*w/2,h,0],[s*w/2,high,0],[s*w/2,h,d],wall)
  b.near(300).box(s*w/2,h/2,d,.13,h,.13,white)
 }
 b.box(0,(h+high)/2+.023,d/2+.154,w+.53,.17,(d+.44)*Math.hypot(1,slope),b.finish(zinc,[3.3,0,0],[0,0,4])(iron),0,Math.atan(slope))
}

function barns(g,height){
 function site(id){
  const {x,z,yaw}=parcel(id)
  return g.local(x,height(x,z)+.14,z,yaw)
 }
 // Three high square lights face the church, over the low masonry storey.
 const east=site(920037963),a=east.local(1.435,0,0)
 gable(a,16.92,7.96,4.11,.55,0xa53430,0x858581,1.56,0x7a2e27)
 leanTo(east.local(-7.025,0,-1.435,-Math.PI/2),5.09,2.87,2.33,0x973d32)
 const front=a.local(0,0,-3.98,Math.PI)
 for(const x of [-5.93,-.36,5.23])light(front,x,3.09,1.21,1.13)
 a.near(300).box(0,6.46,0,16.68,.225,.48,iron)
 a.near(300).box(0,6.612,0,16.81,.092,.64,0x858581)
 for(const x of [-6,-2,2,6])light(a.local(0,0,3.98),x,1.05,1.17,.68)
 doors(a.local(8.46,0,0,Math.PI/2),3.22,3.13,0x63483b)
 light(east.local(-9.895,0,-1.435,-Math.PI/2),0,1.27,1.36,.99)

 const tool=site(920037983)
 gable(tool,9.64,5.59,2.42,.57,0xa43831,0x656566,.14,0x882d27)
 doors(tool.local(-1.63,-.31,-2.795,Math.PI),2.65,2.35,0x86322c)
 light(tool.local(0,0,-2.795,Math.PI),-2.1,1.43,1.37,1.03)
 light(tool.local(-4.82,0,0,-Math.PI/2),0,1.43,1.17,1.03)

 // Stone and rendered masonry under red boarding visible from the drive.
 // The cladding drops a storey over the south end of the downhill wall.
 const hill=site(920038330).local(0,0,-1.265)
 gable(hill,15.22,10.42,4.48,.55,0x9e3934,0x575c5f,.87,0x802d2b)
 leanTo(hill.local(-3.16,0,5.21),3.16,2.53,2.24,0x8c3731)
 const face=hill.local(0,0,-5.21,Math.PI),m=face.near(300),f=face.near(90)
 face.box(-2.65,2.17,.033,9.92,2.01,.065,{layer:concrete,color:0xadaaa0})
 face.box(0,-.555,.033,15.22,3.45,.061,{layer:concrete,color:0x68665f})
 for(let j=0;j<10;j++){
  const y=1.15-j*.27
  for(let i=0;i<17;i++){
   const x=-7.59+i*.93-(j%2)*.46,u=Math.max(x,-7.595),v=Math.min(x+.91,7.595)
   if(v<=u||y<ground(face,height,(u+v)/2,0))continue
   const c=[0x807d76,0x959389,0x787974,0x898479][(i+j*3)%4]
   f.quad([u,y-.25,.074],[v,y-.25,.074],[v,y,.074],[u,y,.074],c,[.79,.83,.95,1])
  }
 }
 for(const x of [-5.14,-1.9,1.21])light(face.local(0,0,.043),x,2.5,.69,.96)
 for(const [x,w] of [[-1.86,1.88],[4.76,1.57]]){
  const bottom=Math.min(-.15,ground(face,height,x,.25)-.06),top=Math.max(1.18,bottom+1.84),h=top-bottom
  face.box(x,bottom+h/2,.103,w,h,.063,boards(face)(0x852e2c))
  m.box(x,top+.062,.177,w+.21,.114,.274,0x4c3530)
  m.box(x,bottom+h/2,.147,.024,h,.018,0x522d27)
 }
 const end=hill.local(-7.61,0,0,-Math.PI/2)
 for(const s of sides)light(end,s*2.63,1.61,1.17,.93)
 for(const x of [-2.38,0,2.38])light(hill.local(7.61,0,0,Math.PI/2),x,1.62,1.15,.95)
}

// Keep both courses close to the bank. The upper hedge follows the wall
// down towards the gravel drive and stops well short of its shoulder.
function hedge(b,height,length){
 const f=b.near(90)
 const greens=[0x526535,0x495f37,0x53693c,0x506637]
 const rocks=[0x797369,0x85837e,0x726f67,0x968d7b,0x767576]
 for(let i=0;i<length;i++){
  const x=i+.5,y=ground(b,height,x,0)
  const pitch=Math.atan(ground(b,height,i+1,0)-ground(b,height,i,0))
  b.box(x,y+.12,0,1.06,.64,.52,stone,0,0,pitch)
  b.box(x,y+.806+.032*Math.sin(i*11),.067,1.092,.82,.86+.024*Math.cos(i),greens[i%4],0,0,pitch)
  for(let j=0;j<2;j++){
   const u=x+(j-.5)*.234
   f.box(u,ground(b,height,u,0)+.109+.208*j,-.247,.986,.209,.17,rocks[(i+j*2)%5],0,0,pitch+.043*Math.sin(i*21))
  }
 }
}

// Undivided lights and vertical mullions on the modern west elevation.
function glazing(b,x,y,w,h,bays=1){
 const m=b.near(300)
 b.box(x,y,.047,w+.19,h+.19,.105,white)
 b.quad([x-w/2,y-h/2,.117],[x+w/2,y-h/2,.117],[x+w/2,y+h/2,.117],[x-w/2,y+h/2,.117],
  glass(0x627582),[.64,.67,1.12,1.22])
 for(let i=1;i<bays;i++)m.box(x+w*(i/bays-.5),y,.125,.076,h,.04,white)
 m.box(x,y+h/2+.11,.074,w+.32,.06,.24,0xd1d1c6)
}

// Local +Z looks out over the hedge. The main roof covers the recessed
// balcony and the full 10.60 m depth includes its five braced columns.
function farmhouse(g,height){
 const p=parcel(677827290),y=height(p.x,p.z)+.15
 const b=g.local(p.x,y,p.z,p.yaw+Math.PI).local(1.97,0,0)
 const m=b.near(300),f=b.near(90)
 const paint=b.finish(wood,[0,3.84,0],[4,0,0])(white)
 const eave=5.29,pitch=.54,peak=eave+5.3*pitch,run=5.62
 // The northern wing has a shallower ridge and a tall exposed basement.
 cottage(g,height,p.id,{x:p.x+5.78*p.c+.014*p.s,z:p.z-5.78*p.s+.014*p.c,w:3.95,d:5.21,
  floor:y,door:null,windows:false,flue:false,eave:4.01,wall:white,roof:iron,pitch:.51})
 const wing=b.local(-7.75,0,2.59)
 glazing(wing,0,3.03,1.48,1.21)
 glazing(wing,.61,1.14,1.81,1.23,2)
 sash(b.local(-9.72,0,0,-Math.PI/2),0,2.97,1.37,1.18)
 // Rear block, projecting picture window and gable ends above the gallery.
 b.box(0,-.94,-1,11.56,1.88,8.6,stone)
 b.box(0,1.31,-1,11.56,2.64,8.6,{layer:concrete,color:0xb9b9ae})
 b.box(0,3.95,-1,11.56,2.68,8.6,paint)
 b.box(-3.41,3.95,4.18,4.74,2.68,1.78,paint)
 b.box(0,5.225,4.31,11.56,.13,2.02,white)
 const roof=b.finish(tiles,[4,0,0],[0,0,3.6])(iron)
 for(const s of sides){
  const end=b.local(s*5.78,0,0,s*Math.PI/2)
  end.tri([-5.3,eave,0],[5.3,eave,0],[0,peak,0],end.finish(wood,[0,3.84,0],[4,0,0])(white))
  const mid=peak-pitch*run/2
  b.box(0,mid+.066,s*run/2,12.17,.15,run*Math.hypot(1,pitch)+.046,roof,0,s*Math.atan(pitch))
  m.box(0,peak-run*pitch-.055,s*run,12.21,.143,.12,iron)
  for(const t of sides)m.box(6.09*t,mid-.019,s*run/2,.094,.184,run*Math.hypot(1,pitch)+.14,white,0,s*Math.atan(pitch))
 }
 b.box(0,peak+.147,0,12.22,.122,.24,iron)
 b.box(-1.59,peak+.21,0,.56,1.01,.53,iron)
 m.box(-1.59,peak+.74,0,.65,.09,.64,0x232629)
 const front=b.local(0,0,3.30),back=b.local(0,0,-5.3,Math.PI),end=b.local(5.78,0,0,Math.PI/2)
 for(const x of [-3.26,3.26])glazing(front,x,1.39,1.85,1.26,2)
 front.box(0,1.04,.055,.99,2.08,.137,0x7c312a)
 front.box(0,1.37,.139,.69,1.07,.035,glass(0x526575))
 glazing(b.local(0,0,5.07),-3.4,4.05,2.35,1.41)
 glazing(front,3.06,4,3.21,1.37,3)
 front.box(.78,3.695,.074,.94,2.07,.093,0x94735e)
 front.box(.78,3.96,.137,.736,1.29,.036,glass(0x4b5960))
 for(const h of [1.36,3.96]){
  for(const x of [-3.83,0,3.83])sash(back,x,h,1.36,1.24)
  for(const x of [-1.69,2.12])glazing(end,x,h,1.11,1.16)
 }
 for(const x of [-1.39,1.26])glazing(end,x,6.11,.95,1.13)
 const deck=b.local(0,2.63,5.23)
 deck.box(0,-.094,-.88,11.57,.19,1.94,white)
 const supports=deck.near(300)
 supports.box(0,-.23,-.06,11.54,.105,.175,0xd0cfc3)
 for(const x of [2.06,5.63])deck.box(x,1.28,-.16,.11,2.56,.11,white)
 for(let i=-2;i<=2;i++){
  const x=i*2.80,foot=Math.min(-2.67,ground(deck,height,x,-.062)-.1)
  deck.box(x,(foot-.11)/2,-.062,.131,-foot-.11,.132,white)
  for(const s of sides)if(i*s<2)supports.box(x+s*.265,-.47,-.06,.084,.697,.091,white,0,0,-s*.78)
 }
 for(let i=-4;i<=4;i++)supports.box(i*1.4,.48,0,.072,.985,.074,white)
 for(let j=0;j<6;j++){
  deck.box(0,.103+.159*j,.058,11.56,.131,.071,white)
  for(const s of sides)supports.box(s*5.74,.103+.159*j,-.923,.073,.131,1.93,white)
 }
 for(const s of sides)f.rod([s*5.704,5.06,-5.62],[s*5.704,0,-5.41],.046,iron,5)
 // Bare flagstaff by the end wall, beside the upper hedge.
 const post=b.local(7.86,0,.92),base=ground(post,height,0,0)
 post.near(300).rod([0,base,0],[0,base+8.68,0],.048,white,6)
 hedge(g.near(300).local(-66.34,0,1024.09,-1.704),height,14)
 hedge(m.local(8.72,-y,3.7,Math.PI/2),height,8)
}

// The smaller house's ridge crosses the short axis of the mapped rectangle.
// Keep the entrance facing the end of the farm track, now on the gable.
function upperHouse(g,height){
 const p=parcel(920037979)
 const b=cottage(g,height,p.id,{yaw:p.yaw+Math.PI/2,w:p.d,d:p.w,
  wall:white,roof:0x838485,eave:3.52,pitch:.66,door:null,windows:false})
 for(const s of sides){
  const face=b.local(0,0,s*p.w/2,s<0?Math.PI:0)
  const end=b.local(s*p.d/2,0,0,s*Math.PI/2)
  for(const x of [-2.12,2.12]){
   sash(face,x,1.77,1.29,1.36)
   sash(end,x,1.77,1.09,1.33)
  }
  for(const x of [-.87,.87])sash(end,x,4.24,.84,1.09)
 }
 const entry=b.local(-p.d/2,0,0,-Math.PI/2)
 entry.box(0,1.04,.044,1.08,2.09,.106,0x544c42)
 entry.near(300).box(0,1.5,.114,.71,.79,.042,glass(0x374449))
 entry.near(300).box(0,-.117,.31,1.76,.223,.62,stone)
}

function longHouse(g,height){
 const p=parcel(920037982)
 // Retain the 16 cm inset for gutter clearance at the bend.
 const b=cottage(g,height,p.id,{x:p.x+.16,eave:3.74,wall:white,roof:0x83817b,
  pitch:.63,flue:false,windows:false,front:-1,door:.55})
 for(const x of [-2.32,1.77]){
  b.box(x,6.79,0,.52,1.33,.56,{layer:concrete,color:0x65574e})
  b.near(300).box(x,7.42,0,.62,.095,.66,iron)
 }
 const front=b.local(0,0,-p.d/2,Math.PI),rear=b.local(0,0,p.d/2)
 for(const x of [-5.58,-2.98,1.29,5.14])sash(front,x,1.67,x>4?1.71:1.1,1.54)
 sash(front,1.29,3.15,.81,.75)
 for(const x of [-5.5,-2.82,0,2.82,5.5])sash(rear,x,1.67,1.19,1.46)
 for(const s of sides){
  const end=b.local(s*p.w/2,0,0,s*Math.PI/2)
  for(const t of sides)glazing(end,t*1.87,2.12,1.44,.45,2)
  sash(end,0,4.78,1.28,1.15)
 }
 // The raised band in the surface model is on the uphill slope.
 const dormer=b.local(.12,0,3.38),run=2.76,r=2.08
 const bottom=3.92+(p.d/2-3.38)*.63,top=bottom+run*(.63-.23)
 const finish=dormer.finish(wood,[0,3.85,0],[4,0,0])(white)
 dormer.quad([-r,bottom-.08,0],[r,bottom-.08,0],[r,top,0],[-r,top,0],finish)
 for(const s of sides){
  dormer.tri([s*r,bottom-.08,0],[s*r,top,0],[s*r,top+run*.23,-run],finish)
  sash(dormer,s*.958,(bottom+top)/2,1.34,.77)
 }
 dormer.box(0,top+.23*run/2+.037,-run/2,4.51,.13,(run+.42)*Math.hypot(1,.23),
  dormer.finish(tiles,[4.1,0,0],[0,0,3.9])(0x83817b),0,Math.atan(.23))
}

export function farm({g,height}){
 farmhouse(g,height)
 upperHouse(g,height)
 longHouse(g,height)
 barns(g,height)
}
