import {wood,zinc,concrete,glass} from '../../../village/finishes.js'
import {approachSignal} from '../../../boats/crossing.js'
import {southRamp,spanHeight,forecourt,queueEntry,pierRoad,serviceLoop,moleRoad} from './slip.js'
import {service} from './service.js'

const steel=0x92a1a3,iron=0x424e53,tar=0x262e32,gold=0xe3ad38,paint=0xe3dfcd
const cast={layer:concrete,color:0xa4a49b},wet={layer:concrete,color:0x555d50}
const {apron,run,grade,level,gateY,gateZ,pivot}=southRamp

// All contact footprints use the same frame as their visible parts.
function block(ctx,{x,z,yaw},w,d,bottom,top){
 ctx?.blocks?.push({x,z,yaw,w,d,bottom,top})
}
function deck(ctx,{x,z,yaw},w,d,y,thickness,height){
 ctx?.decks?.push({x,z,yaw,w,d,y,thickness,height})
}

// The guide posts are separate from the lifting piles. Their rubber
// rubbing faces stand off the steel tubes, just outside the ferry beam.
function pile(ctx,g,height,guide){
 const m=g.near(300),n=g.near(95)
 const bottom=Math.min(-2,height(g.x,g.z)-.65)
 const top=guide?2.61:1.33
 g.rod([0,bottom,0],[0,top,0],.47,iron,12)
 block(ctx,g,.94,.94,bottom,top)
 g.rod([0,-.63,0],[0,.38,0],.482,wet,12)
 m.rod([0,.38,0],[0,.47,0],.486,0x835039,12)
 if(!guide)return
 g.rod([0,1.94,0],[0,2.56,0],.482,gold,12)
 m.rod([0,2.18,0],[0,2.32,0],.49,paint,12)
 g.rod([0,2.61,0],[0,2.76,0],.54,tar,12)
 g.box(-.57,1,0,.64,2.28,.63,iron)
 g.box(-.94,1,0,.23,2.75,1.48,tar)
 block(ctx,g.local(-.79,0,0),.74,1.48,-.375,2.375)
 for(const z of [-.47,0,.47]){
  m.box(-1.09,1,z,.12,2.68,.438,0x3c4142)
  for(const y of [.13,1.88])n.rod([-1.14,y,z],[-1.17,y,z],.047,tar)
 }
}

function lift(ctx,g,height,s){
 const m=g.near(300),n=g.near(95),x=-s*.78
 pile(ctx,g,height,false)
 block(ctx,g,1,1.1,1.29,5.06)
 g.box(0,1.4,0,.99,.22,1.1,cast)
 g.box(0,3.16,0,.48,3.3,.55,iron)
 g.box(x*.48,4.85,0,1.38,.31,.64,steel)
 g.box(x*.48,5.02,0,1.45,.07,.7,iron)
 m.box(0,1.59,0,.69,.16,.89,steel)
 for(const k of [-1,1]){
  const z=k*.309
  m.box(0,3.17,z,.52,3.01,.07,steel)
  m.box(0,3.4,z*1.14,.44,1.66,.036,gold)
  for(let i=0;i<5;i++){
   const y=2.58+i*.33,t=z*1.21
   n.quad([-.22,y,t],[.22,y+.168,t],[.22,y+.315,t],[-.22,y+.147,t],tar)
  }
  for(const j of [-1,1])n.rod([.274*j,1.666,k*.38],[.274*j,1.73,k*.38],.034,iron)
  m.tri([x*.27,4.18,k*.18],[x*.27,4.72,k*.18],[x*.76,4.72,k*.18],iron)
 }
 g.rod([x,2.83,0],[x,4.75,0],.126,0x536b75,10)
 const bearing=level(1.35)+.11
 g.rod([x,bearing,0],[x,2.89,0],.068,0xc9d1cf,8)
 m.rod([x,2.8,0],[x,2.94,0],.16,tar,10)
 m.box(x,bearing,0,.29,.28,.36,iron)
 m.rod([x,bearing,-.23],[x,bearing,.23],.084,steel,8)
 n.rod([x,3,-.116],[x,4.6,-.21],.022,tar)
 n.rod([x,4.6,-.21],[0,4.54,-.21],.022,tar)
 // Fairlead shoe and swaged end at ±5.83 m. The running wires end
 // exactly at station zero and share their elevation with the sockets.
 const a=.02*s
 g.box(a,1.25,-.501,.41,.43,.18,iron)
 g.rod([a,1.25,-.54],[a,1.25,-.91],.128,gold,10)
 m.rod([a,1.25,-.81],[a,1.25,-.89],.147,tar,10)
 g.rod([a,1.25,-.9],[a,1.25,-1.35],.033,iron)
 for(const side of [-1,1])for(const k of [-1,1]){
  const u=a+side*.157,y=1.25+k*.155
  n.rod([u,y,-.588],[u,y,-.622],.026,steel)
 }
}

// Station zero faces Duesund. Positive local Z runs inland to the hinge.
function linkspan(ctx,g,height){
 const m=g.near(300),n=g.near(95)
 const beam=(f,x,z,w,h,d,dy,tint)=>
  f.box(x,level(z)+dy,z,w,h,d*Math.hypot(1,grade),tint,0,-Math.atan(grade))
 g.box(0,-.55,run+1.6,11,5.16,3.2,cast)
 g.box(0,-.11,run+1.6,11.03,1.01,3.23,wet)
 deck(ctx,g.local(0,0,run+1.6),11,3.2,apron,5.23)
 beam(g,0,run/2,10.56,.18,run,-.09,0x606b70)
 deck(ctx,g.local(0,0,run/2),10.56,run,level(run/2),.5,spanHeight)
 for(const x of [-5,-2.5,0,2.5,5]){
  beam(g,x,run/2,.14,.47,run,-.405,iron)
  beam(m,x,run/2,.32,.06,run,-.64,steel)
 }
 for(let i=0;i<=8;i++){
  const z=.18+i*1.515
  beam(m,0,z,10.1,.34,.14,-.36,iron)
  beam(m,0,z,9.2,.01,.037,.005,tar)
 }
 for(let j=1;j<40;j++)beam(n,0,j*.31,7.65,.018,.045,.01,0x858e8f)
 for(const z of [.14,run-.14]){
  beam(g,0,z,9.2,.041,.28,.006,steel)
  for(let i=-10;i<=10;i++)n.disc(i*.43,level(z)+.029,z,.035,.035,tar)
 }
 for(const s of [-1,1]){
  lift(ctx,g.local(5.81*s,0,1.35),height,s)
  block(ctx,g.local(5.16*s,0,run/2),.13,run,1.55,apron+1.17)
  beam(g,s*4.94,run/2,.68,.1,run,.04,steel)
  beam(m,s*4.64,run/2,.098,.165,run,.085,gold)
  const line=(z,dx)=>[s*(3.58+.055*z+dx),level(z)+.033,z]
  m.quad(line(0,0),line(run,0),line(run,.128),line(0,.128),paint)
  for(let i=0;i<10;i++){
   const z=.36+i*1.15
   m.quad(line(z,.21),line(z+.14,.21),[4.52*s,level(z+.52)+.033,z+.52],
    [4.52*s,level(z+.38)+.033,z+.38],paint)
  }
  for(const z of [.14,.99,1.71,3.2,4.69,6.18,7.67,9.16,10.65,12.28]){
   g.box(5.16*s,level(z)+.61,z,.07,1.07,.067,steel)
   n.box(5.16*s,level(z)+.109,z,.19,.05,.2,iron)
  }
  for(const y of [.45,.77,1.14])for(const [a,b] of [[.14,.99],[1.71,12.28]])
   beam(g,5.16*s,(a+b)/2,.056,.06,b-a,y,y>1?gold:steel)
  // Only the gearbox and bearings are fixed. Both arms and their
  // collision stops are driven by the ferry's interlock in boats/gate.
  const f=g.local(pivot*s,gateY-1,gateZ-.277)
  block(ctx,f,.43,.6,f.y-.087,f.y+1.224)
  f.box(0,.59,0,.42,1.18,.41,gold)
  f.box(0,1.19,0,.46,.069,.46,iron)
  f.rod([0,1,-.3],[0,1,.34],.088,steel,8)
  f.near(95).box(0,.469,.207,.36,.69,.029,0xc08e2f)
  f.near(95).box(-s*.118,.63,.236,.061,.064,.032,iron)
  // Paired pivot bearings over the concrete abutment.
  const h=g.local(4.94*s,apron,run)
  h.box(0,.043,.16,.64,.17,.52,iron)
  h.rod([-.38,.081,0],[.38,.081,0],.106,steel,10)
  for(const k of [-1,1])h.near(95).rod([k*.16,.128,.277],[k*.16,.177,.277],.041,steel)
 }
 for(const z of [-5,-18])pile(ctx,g.local(7.5,0,z),height,true)
}

function lamp(ctx,g){
 block(ctx,g,.34,.34,g.y,g.y+7.6)
 const m=g.near(300)
 g.box(0,.14,0,.5,.28,.5,cast)
 g.rod([0,.28,0],[0,7.6,0],.084,steel,8)
 m.rod([0,.28,0],[0,1.42,0],.113,iron,8)
 g.box(0,7.48,0,1.49,.09,.1,iron)
 for(const s of [-1,1]){
  g.box(.49*s,7.5,.15,.53,.4,.17,iron,.33*s,.71)
  m.box(.51*s,7.43,.222,.45,.31,.046,0xeee7cc,.33*s,.71)
 }
}

// Ring and grab line hang on the inside face of the service rail.
function lifebuoy(g){
 const n=g.near(95)
 const point=(i,r,d)=>[r*Math.cos(i*Math.PI/12),r*Math.sin(i*Math.PI/12),d]
 for(let i=0;i<24;i++){
  const color=i%6===0||i%6===5?paint:0xe3572c
  g.quad(point(i,.22,.061),point(i,.357,.061),point(i+1,.357,.061),point(i+1,.22,.061),color)
  for(const r of [.22,.357])
   g.quad(point(i,r,-.048),point(i,r,.061),point(i+1,r,.061),point(i+1,r,-.048),color)
  n.rod(point(i,.37+.035*Math.abs(Math.sin(i*Math.PI/6)),0),
   point(i+1,.37+.035*Math.abs(Math.sin((i+1)*Math.PI/6)),0),.009,0xcbbc90)
 }
}

// Lower service ledges, with tide stains and ladders on the outward faces.
function ledge(ctx,g,s){
 const m=g.near(300),n=g.near(95),top=g.y+2
 deck(ctx,g,3.66,7.12,top,5.425)
 block(ctx,g.local(s*1.68,0,.755),.08,4.59,top,top+1.11)
 g.box(0,-.79,0,3.52,5.27,6.98,cast)
 g.box(0,-.13,0,3.56,1.25,7.01,wet)
 g.box(0,1.91,0,3.66,.18,7.12,cast)
 g.box(0,1.59,-3.51,3.58,.26,.15,0x685340)
 for(const x of [-1.21,1.21]){
  g.box(x,.8,-3.64,.4,2.41,.29,tar)
  m.box(x,.84,-3.8,.34,2.17,.081,0x464544)
  for(const y of [.22,1.47])n.rod([x,y,-3.83],[x,y,-3.86],.044,tar)
 }
 for(const x of [-.25,.25]){
  m.rod([x,-.4,-3.71],[x,2.63,-3.71],.035,gold)
  m.rod([x,2.63,-3.71],[x,2.63,-3.19],.035,gold)
  m.rod([x,2.63,-3.19],[x,2,-3.19],.035,gold)
 }
 for(let i=0;i<8;i++)m.rod([-.25,-.24+i*.3,-3.71],[.25,-.24+i*.3,-3.71],.029,steel)
 const x=1.16*s
 block(ctx,g.local(x,0,-2.78),.48,.48,top,top+.62)
 g.box(x,2.05,-2.78,.77,.1,.76,iron)
 g.rod([x,2.1,-2.78],[x,2.54,-2.78],.18,tar,10)
 g.rod([x,2.52,-2.78],[x,2.62,-2.78],.26,gold,10)
 for(let i=-1;i<=2;i++)m.box(s*1.68,2.54,i*1.51,.065,1.08,.065,iron)
 for(const y of [2.54,3.08])m.box(s*1.68,y,.755,.064,.06,4.59,steel)
 if(s===1){
  lamp(ctx,g.local(.78,2,.55,Math.PI))
  lifebuoy(m.local(1.54,2.76,1.68,-Math.PI/2))
 }
 else{
  block(ctx,g,1.55,.76,top,top+1.49)
  g.box(0,2.71,0,1.55,1.42,.76,steel)
  g.box(0,3.45,0,1.64,.083,.83,iron)
  for(const k of [-1,1]){
   m.box(.378*k,2.75,-.39,.716,1.24,.054,0x778580)
   for(let i=0;i<5;i++)n.box(.378*k,3.01+.059*i,-.439,.55,.027,.05,iron)
  }
 }
}

// On the seaward verge, keep the waiting room open towards the lanes.
function hut(ctx,g,open){
 const m=g.near(300),n=g.near(95),a=open?1.84:2.4,b=open ? .96 : 1.37
 const red=0x994439,panels=g.finish(wood,[2.86,0,0],[0,2.4,0])(red)
 const roof=g.finish(zinc,[2.96,0,0],[0,0,2.1])(0x434c50)
 m.shadow(0,.008,0,2*a+1.07,2*b+.92,.4)
 g.box(0,-.146,0,2*a+1.5,.292,2*b+1.03,cast)
 deck(ctx,g,2*a+1.5,2*b+1.03,g.y,.292)
 if(open){
  block(ctx,g.local(0,0,-b),2*a,.12,g.y,g.y+2.42)
  block(ctx,g.local(0,0,-.587),3.16,.55,g.y,g.y+.49)
  for(const side of [-1,1])block(ctx,g.local(a*side,0,0),.12,b*2,g.y,g.y+2.42)
 }else block(ctx,g,2*a,2*b,g.y,g.y+2.84)
 g.box(0,1.21,-b,2*a,2.42,.12,panels)
 for(const s of [-1,1]){
  const end=g.local(a*s,0,0,s*Math.PI/2)
  end.box(0,1.21,0,2*b,2.42,.11,end.finish(wood,[2.7,0,0],[0,2.4,0])(red))
  end.tri([-b,2.41,.055],[b,2.41,.055],[0,2.42+b*.49,.055],red)
  for(const k of [-1,1])g.box(a*s,1.2,b*k,.161,2.4,.167,paint)
  const pitch=s*Math.atan(.49),r=b+.3,y=2.45+.49*(b-r*.5)
  g.box(0,y,s*r*.5,2*a+.57,.137,r/Math.cos(pitch)+.04,roof,0,pitch)
  for(const k of [-1,1])m.box(k*(a+.295),y,s*r*.5,.061,.185,r/Math.cos(pitch),paint,0,pitch)
  m.rod([-a-.31,2.26,s*(r+.06)],[a+.31,2.26,s*(r+.06)],.055,steel)
  m.rod([a-.16,2.26,s*(r+.06)],[a-.16,2.01,s*(b+.13)],.047,steel)
  m.rod([a-.16,2.01,s*(b+.13)],[a-.16,.08,s*(b+.13)],.047,steel)
 }
 g.box(0,2.54+b*.49,0,2*a+.65,.078,.19,iron)
 if(open){
  g.box(0,2.26,b,2*a,.17,.155,paint)
  for(const x of [-1.22,1.22])m.box(x,.21,-.587,.091,.42,.5,iron)
  for(let i=0;i<5;i++)m.box(0,.455,-.807+i*.112,3.16,.071,.098,0xb6865a)
  // Paper timetables in a glazed notice case.
  m.box(0,1.42,-b+.12,1.62,1.13,.12,iron)
  m.box(0,1.42,-b+.19,1.53,1.03,.04,0x34617c)
  for(const u of [-.47,0,.47]){
   m.box(u,1.35,-b+.224,.426,.758,.018,paint)
   for(let i=0;i<10;i++)n.box(u,1.06+.064*i,-b+.239,.354,.016,.009,0x707e84)
  }
 }else{
  g.box(0,1.21,b,2*a,2.42,.12,panels)
  m.box(-1.34,1.09,b+.09,1.16,2.18,.085,paint)
  m.box(-1.34,1.05,b+.157,.99,2.09,.064,0x484d49)
  n.box(-.976,1.02,b+.213,.17,.035,.068,steel)
  for(const side of [-1,1]){
   const f=m.local(.717,1.47,b*side,side<0?Math.PI:0)
   f.box(0,0,.094,2.1,1.19,.128,paint)
   for(const k of [-1,1])f.box(.481*k,0,.163,.894,1.01,.038,glass(0x3a535d))
   f.box(0,-.61,.16,2.27,.061,.225,steel)
  }
 }
}

const asphalt={layer:concrete,color:0x696b69}
function stroke(g,a,b,width,color=paint){
 const [x,z]=a,dx=b[0]-x,dz=b[1]-z
 g.box(x+dx/2,.012,z+dz/2,width,.014,Math.hypot(dx,dz),color,Math.atan2(dx,dz))
}

// Stencils are stretched along the direction of travel for a low view.
function number(g,i){
 const top=[.99,-.47],right=[.99,.47],left=[0,-.47],mid=[0,.47]
 const foot=[-.99,-.47],end=[-.99,.47]
 const lines=[
  [[[.56,-.37],[.99,0],[-.99,0]]],
  [[top,right,mid,left,foot,end]],
  [[top,right,end,foot],[[0,-.29],mid]]
 ]
 for(const path of lines[i])for(let j=1;j<path.length;j++)stroke(g,path[j-1],path[j],.162)
}

function paving(ctx,g){
 const m=g.near(300),n=g.near(95)
 // Matched edges at each bend keep the asphalt continuous at the fan.
 for(const sections of [queueEntry,pierRoad,serviceLoop,moleRoad]){
  for(let i=1;i<sections.length;i++){
   const [a,b]=sections[i-1],[c,d]=sections[i]
   const point=([x,z])=>[x,0,z]
   g.quad(point(a),point(b),point(d),point(c),asphalt)
  }
 }
 // Stop the edge paint at the slip-road junction.
 for(let i=1;i<pierRoad.length;i++){
  stroke(m,pierRoad[i-1][0],pierRoad[i][0],.11)
  stroke(m,pierRoad[i-1][1],i===1?serviceLoop.at(-1)[0]:pierRoad[i][1],.11)
 }
 // The service lane is supported on a low stone embankment over
 // the original sloping shoulder behind the outer concrete pier.
 for(let i=1;i<moleRoad.length;i++)for(const k of [0,1]){
  const [x,z]=moleRoad[i-1][k],[u,v]=moleRoad[i][k]
  const dx=(k?1:-1)*.05*(z-v),dz=(k?1:-1)*.05*(u-x)
  g.quad([x,0,z],[u,0,v],[u+dx,-1.9,v+dz],[x+dx,-1.9,z+dz],
   {layer:concrete,color:0x77766f},[1,1,.66,.68])
 }
 const [[a,b],[c,d]]=moleRoad.at(-1)
 g.quad([a,0,b],[c,0,d],[c,-1.9,d],[a,-1.9,b],cast)
 const rim=forecourt
 for(let i=0;i<rim.length;i++){
  const [x,z]=rim[i],[u,v]=rim[(i+1)%rim.length]
  g.tri([111.8,0,915.8],[u,0,v],[x,0,z],asphalt)
  g.quad([x,0,z],[u,0,v],[u,-.38,v],[x,-.38,z],0x565855)
 }
 // Queue entry shares the western shoulder. Start the paint only
 // where the holding lanes have separated from through traffic.
 const q=m.local(100.5,0,918.1,Math.atan2(2,37.7))
 for(const [z,start] of [[-3.33,-34],[0,-27],[3.33,-19],[6.53,-14]]){
  stroke(q,[start,z],[-1,z],.113)
 }
 stroke(q,[-.6,-3.39],[-.6,6.59],.38)
 for(const [i,z] of [-1.67,1.67,4.93].entries()){
  number(q.local(-11,0,z),i)
  for(const x of z>3?[-6]:[-6,-16]){
   stroke(q,[x-1.57,z],[x+.58,z],.217)
   q.tri([x+.55,.02,z-.55],[x+.55,.02,z+.55],[x+1.84,.02,z],paint)
  }
  const length=z>3?12:18
  for(const k of [-1,1])q.near(95).box(-1-length/2,.004,z+k*.8,length,.006,.273,0x5b5f5c)
 }
 // Edge lines continue the taper on the steel span. Leave the
 // boarding and disembarkation paths shared beyond the throat.
 const throat=m.local(southRamp.x,0,southRamp.z,southRamp.yaw)
 for(const s of [-1,1]){
  stroke(throat,[s*4.33,run],[s*4.33,17],.13)
  stroke(throat,[s*4.33,17],[s*4.68,18.9],.13)
 }
 stroke(throat,[-4.22,14.05],[4.22,14.05],.315)
 for(let i=0;i<4;i++){
  const x=103.1+i*1.84,z=914.4-.27*i*i
  stroke(m,[x,z],[x+1.03,z-.19-.29*i],.119)
 }
 for(const x of [102,105,108,111,114,117]){
  m.tri([x-.46,.019,926.4],[x+.46,.019,926.4],[x,.019,925.17],paint)
 }
 for(const [x,z] of [[106,909.64],[120.7,916.72]]){
  n.box(x,.008,z,.5,.018,.84,tar)
  for(let j=-5;j<=5;j++)n.box(x,.024,z+.072*j,.46,.02,.027,steel)
 }
 // Two-aspect signal at the right edge of the northbound approach.
 const {x,y,z,yaw}=approachSignal,f=g.local(x,y-apron,z,yaw)
 block(ctx,f,.18,.18,f.y,f.y+2.96)
 f.rod([0,0,0],[0,2.96,0],.066,steel,8)
 f.box(0,2.56,.124,.45,.84,.281,tar)
 for(const [y,col] of [[2.746,0x532926],[2.373,0x264837]]){
  f.near(300).rod([0,y,.26],[0,y,.297],.139,col,12)
  f.near(95).box(0,y+.139,.355,.305,.028,.245,iron)
 }
}

function triangle(ctx,g){
 const m=g.near(300)
 const corners=[[129,915.45],[151.7,903.4],[154.36,914.82]]
 for(let i=0;i<3;i++){
  const [x,z]=corners[i],[u,v]=corners[(i+1)%3]
  g.tri([145,.19,912],[u,.081,v],[x,.081,z],0x849057,[1.08,.82,.91])
  g.quad([x,.081,z],[u,.081,v],[u,-.14,v],[x,-.14,z],cast)
  stroke(m,[x,z],[u,v],.19,cast)
 }
 lamp(ctx,g.local(147.1,.145,910.2,-1.8))
 block(ctx,g.local(137.73,0,914.14),3.3,.62,g.y,g.y+1.13)
 for(const x of [136.42,139.04]){
  m.rod([x,.04,914.42],[x,1.13,914.42],.041,steel)
  m.box(x,.52,914.14,.072,.065,.59,iron)
  m.box(x,.3,913.92,.081,.49,.077,steel)
 }
 for(let j=0;j<3;j++){
  m.box(137.73,.75+.158*j,914.34,3.3,.127,.058,0x795d45)
  m.box(137.73,.584,913.92+.158*j,3.3,.058,.127,0x92745a)
 }
}

// Water-facing nameboard and west-facing destination at the lane split.
function nameboard(ctx,g,label,ferry=false){
 for(const x of [-1.21,1.21]){
  block(ctx,g.local(x,0,0),.11,.11,g.y-.18,g.y+2.18)
  g.rod([x,-.18,0],[x,2.18,0],.052,steel,8)
 }
 g.box(0,1.96,.076,3.64,.76,.091,paint)
 g.box(0,1.96,.13,3.56,.68,.033,0x21577b)
 const n=g.near(300)
 // Index strokes on a three by five grid, starting in the lower left.
 const glyphs={
  M:[[0,12,7,14,2]],A:[[0,9,13,11,2],[6,8]],S:[[14,12,6,8,2,0]],
  F:[[0,12,14],[6,8]],J:[[12,14,2,0,3]],O:[[0,12,14,2,0]],
  R:[[0,12,14,8,6],[7,2]],D:[[0,12,13,11,5,1,0]],
  N:[[0,12,2,14]],E:[[14,12,0,2],[6,8]],U:[[12,0,2,14]]
 }
 if(ferry){
  const f=n.local(-1.24,1.96,.164)
  f.quad([-.31,.009,0],[.31,.009,0],[.217,-.127,0],[-.217,-.127,0],paint)
  f.box(-.028,.083,0,.314,.116,.019,paint)
  f.box(-.057,.165,0,.164,.053,.019,paint)
  for(const x of [-.108,-.028,.052])f.box(x,.089,.013,.054,.048,.013,0x21577b)
  for(let i=-3;i<3;i++)f.rod([i*.09,-.183+i%2*.031,0],[(i+1)*.09,-.183+(i+1)%2*.031,0],.015,paint)
 }
 for(const [i,ch] of [...label].entries()){
  const point=k=>[(i-(label.length-1)/2)*.302+(ferry ? .383 : 0)+(k%3-1)*.086,
   1.96+(Math.floor(k/3)-2)*.09,.164]
  for(const path of glyphs[ch])for(let j=1;j<path.length;j++)
   n.rod(point(path[j-1]),point(path[j]),.023,paint,5)
 }
}

// A low concrete path joins the shelter and service door. Tactile
// ribs lead across the lowered kerb to the edge of the forecourt.
function footway(ctx,g){
 const f=g.local(94.26,0,913.14,.055),n=f.near(95)
 f.box(0,-.09,0,13.54,.18,1.91,cast)
 deck(ctx,f,13.54,1.91,f.y,.18)
 for(let i=-3;i<=3;i++){
  const x=i*1.93
  f.near(260).box(x,.024,.886,1.916,.071,.139,0xbebeb0)
  n.box(x+.954,.002,0,.018,.005,1.69,0x737569)
 }
 for(let i=0;i<8;i++){
  const x=5.11+.189*i
  n.box(x,.008,0,.176,.015,1.55,0xc3b378)
  for(const k of [-1,1])n.box(x+k*.042,.021,0,.033,.014,1.53,0xd8c684)
 }
}

export function quay({ctx,g,height}){
 const site=g.near(1600)
 const slip=site.local(southRamp.x,0,southRamp.z,southRamp.yaw)
 linkspan(ctx,slip,height)
 for(const s of [-1,1])ledge(ctx,slip.local(7.24*s,.08,10.1),s)
 const lot=site.local(0,apron,0)
 paving(ctx,lot)
 footway(ctx,lot)
 hut(ctx,lot.local(98,.14,910.63,.055),false)
 hut(ctx,lot.local(91,.14,911.4,.055),true)
 lamp(ctx,lot.local(85.3,-.05,913,.25))
 nameboard(ctx,lot.local(101.1,-.05,907.24,Math.PI-.16),'MASFJORDNES')
 nameboard(ctx,lot.local(80.8,-.05,912.1,-1.24),'DUESUND',true)
 triangle(ctx,lot)
 service(ctx,site,height)
}
