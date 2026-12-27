import {wood,zinc,concrete,glass} from '../../../village/finishes.js'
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
function doors(b,w,h,color,loft=false){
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
 if(!loft)m.box(0,-.43,.184,w+.31,.857,.392,stone)
}

function gable(b,w,d,eave,pitch,wall,roof,base){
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
   m.box(s*w/2,(eave+base)/2,t*d/2,.139,eave-base,.139,white)
   m.box(s*(w/2+.41),peak-pitch*r/2-.024,t*r/2,.086,.19,r/Math.cos(a)+.18,white,0,t*a)
  }
 }
 m.box(0,peak+.164,0,w+.92,.091,.24,iron)
 return peak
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
 // The long byre has a short, narrower bay against its west gable.
 const east=site(920037963),a=east.local(1.435,0,0)
 gable(a,16.92,7.96,4.74,.61,0xb94638,0x5e6366,1.77)
 leanTo(east.local(-7.025,0,-1.435,-Math.PI/2),5.09,2.87,2.43,0x973d32)
 const front=a.local(0,0,-3.98,Math.PI)
 doors(front.local(2.6,-.78,0),3.49,3.59,0x6a302b)
 for(const x of [-6.45,-4.03,-1.61,6.21])light(front,x,1.13,1.17,.68)
 for(const x of [-6,-2,2,6])light(a.local(0,0,3.98),x,1.13,1.17,.68)
 doors(a.local(8.46,0,0,Math.PI/2),3.22,3.13,0x63483b)
 light(a.local(8.46,0,0,Math.PI/2),0,4.93,1.25,1.07)
 light(east.local(-9.895,0,-1.435,-Math.PI/2),0,1.39,1.36,.99)

 const tool=site(920037983)
 gable(tool,9.64,5.59,2.97,.68,0x976344,0x464748,.14)
 doors(tool.local(-1.63,-.49,-2.795,Math.PI),2.91,2.62,0x4e4134)
 light(tool.local(0,0,-2.795,Math.PI),-2.1,1.53,1.37,.8)
 light(tool.local(4.82,0,0,Math.PI/2),0,2.86,.77,.74)

 // Small rear projection on the larger hillside barn. Louvered stack
 // above the roof and a projecting hoist beam over the loft doors.
 const hill=site(920038330).local(0,0,-1.265)
 const ridge=gable(hill,15.22,10.42,5.21,.73,0xaa3831,0x464440,.71)
 leanTo(hill.local(-3.16,0,5.21),3.16,2.53,2.51,0x8c3731)
 const hood=hill.local(-3.3,ridge,0)
 hood.box(0,.32,0,1.25,1.72,1.08,0x514f49)
 hood.box(0,1.24,0,1.53,.16,1.33,iron)
 for(let j=0;j<4;j++)hood.near(300).box(0,.62+.143*j,0,1.38,.068,1.19,0x89857b)
 const end=hill.local(-7.61,0,0,-Math.PI/2)
 doors(end.local(0,3.88,0),2.48,2.62,0x673531,true)
 end.near(300).box(0,6.97,.65,.145,.212,1.58,iron)
 end.near(90).rod([0,6.96,1.28],[0,6.31,1.28],.028,iron)
 end.near(90).rod([-.063,6.31,1.28],[.063,6.31,1.28],.145,iron,9)
 const loft=hill.local(7.61,5.34,0,Math.PI/2)
 loft.box(0,0,.042,1.31,1.06,.1,white)
 loft.box(0,0,.094,1.09,.91,.071,iron)
 for(let j=-2;j<=2;j++)loft.near(300).box(0,.17*j,.152,1.09,.101,.137,0x995847,0,.33)
 for(const x of [-2.38,0,2.38])light(hill.local(7.61,0,0,Math.PI/2),x,1.62,1.15,.95)
 for(const s of sides)light(end,s*2.63,1.61,1.17,.93)
 doors(hill.local(-3.12,0,-5.21,Math.PI),4.56,3.77,0x88372c)
 for(const x of [.68,3.37,6.13])light(hill.local(x,0,-5.21,Math.PI),0,1.61,1.2,.93)
}

// Keep both courses close to the bank. The upper hedge follows the wall
// down towards the gravel drive and stops well short of its shoulder.
function hedge(g,height){
 const b=g.near(300).local(-66.34,0,1024.09,-1.704),f=b.near(90)
 const greens=[0x526535,0x495f37,0x53693c,0x506637]
 const rocks=[0x797369,0x85837e,0x726f67,0x968d7b,0x767576]
 for(let i=0;i<14;i++){
  const x=i+.5,y=ground(b,height,x,0)
  const pitch=Math.atan(ground(b,height,i+1,0)-ground(b,height,i,0))
  b.box(x,y+.12,0,1.06,.64,.52,stone,0,0,pitch)
  b.box(x,y+.695+.032*Math.sin(i*11),.067,1.092,.61,.71+.024*Math.cos(i),greens[i%4],0,0,pitch)
  for(let j=0;j<2;j++){
   const u=x+(j-.5)*.234
   f.box(u,ground(b,height,u,0)+.109+.208*j,-.247,.986,.209,.17,rocks[(i+j*2)%5],0,0,pitch+.043*Math.sin(i*21))
  }
 }
}

function farmhouse(g,height){
 const p=parcel(677827290)
 // Only the narrower wing reaches the northern edge of the T footprint.
 const main=cottage(g,height,p.id,{x:p.x-1.96*p.c,z:p.z+1.96*p.s,w:11.57,
  front:-1,door:1.35,levels:2,bays:4,wall:white,roof:iron,pitch:.59,gables:[-1]})
 cottage(g,height,p.id,{x:p.x+5.76*p.c,z:p.z-5.76*p.s,w:3.99,d:5.21,
  floor:main.y,door:null,flue:false,bays:2,wall:white,roof:iron,pitch:.56,gables:[1]})
 sash(main.local(5.785,0,0,Math.PI/2),0,6.34,1.01,1.22,white)
 const v=main.local(0,0,-5.3,Math.PI),m=v.near(300),f=v.near(90)
 // Glazed double doors onto the upper balcony.
 const balcony=v.local(-1.446,2.81,0)
 balcony.box(0,1.051,.123,1.65,2.12,.115,white)
 for(const s of sides){
  balcony.box(s*.353,1.259,.192,.604,1.482,.037,glass(0x34454c))
  for(const y of [.965,1.52])f.box(s*.353,y,.211,.604,.042,.024,white)
  f.box(s*.353,.276,.193,.53,.295,.045,0xc5c5b6)
 }
 v.box(0,-1.02,.91,10.94,2,1.83,stone)
 v.box(0,2.715,.91,10.96,.183,1.81,white)
 v.box(0,5.09,1.71,10.96,.22,.19,white)
 v.box(0,5.397,1.12,11.24,.148,2.01,iron,0,.193)
 for(let i=-2;i<=2;i++){
  const x=i*2.67
  v.box(x,2.54,1.71,.169,5.14,.169,white)
  for(const y of [.11,2.84,4.91])m.box(x,y,1.71,.221,.173,.221,white)
 }
 for(const y of [2.923,3.768])m.box(0,y,1.72,10.78,.091,.126,white)
 for(let j=-2;j<2;j++){
  for(let i=1;i<14;i++)f.box(2.67*(j+i/14),3.345,1.71,.063,.837,.057,white)
 }
 for(const s of sides){
  for(const y of [2.923,3.768])m.box(s*5.34,y,.86,.124,.091,1.72,white)
  for(let i=1;i<9;i++)f.box(s*5.34,3.345,.19*i,.057,.837,.063,white)
 }
 hedge(g,height)
}

// The dormer valleys intersect the large roof along its actual pitch.
function dormer(b){
 const a=b.local(0,0,3.34),width=1.27,top=5.89,pitch=.64
 const slope=x=>top+pitch*(width-Math.abs(x))
 const surface=3.46+.18+(4.215-3.34)*.86
 const retreat=x=>(surface-slope(x))/.86
 const paint=boards(a)(0xe9e5da)
 a.quad([-width,surface-.05,0],[width,surface-.05,0],[width,top,0],[-width,top,0],paint)
 a.tri([-width,top,0],[width,top,0],[0,slope(0),0],paint)
 for(const s of sides){
  const x=s*width,u=s*(width+.18)
  a.tri([x,top,retreat(x)],[x,top,0],[x,surface-.05,0],paint)
  const cover=a.finish(zinc,[0,0,3.5],[3.6,0,0])(iron)
  a.quad([0,slope(0),-.19+retreat(0)],[0,slope(0),.23],[u,slope(u),.23],[u,slope(u),-.19+retreat(u)],cover)
  a.near(300).box(u/2,(slope(0)+slope(u))/2-.066,.215,Math.hypot(u,u*pitch),.14,.083,white,0,0,-s*Math.atan(pitch))
  a.near(300).box(x,(top+surface)/2,0,.13,top-surface,.13,white)
 }
 sash(a,0,5.17,1.41,1.08,white)
}

export function farm({g,height}){
 farmhouse(g,height)
 const small=cottage(g,height,920037979,{levels:2,wall:0xe4dbbe,roof:0x5a5453,pitch:.72})
 const porch=small.near(300).local(0,0,4.135)
 porch.box(0,-.281,.631,2.29,.502,1.26,stone)
 porch.box(0,2.51,.72,2.6,.165,1.66,iron,0,.19)
 for(const s of sides){
  porch.box(s*1.036,1.18,1.121,.124,2.42,.124,white)
  porch.box(s*1.036,2.094,.915,.094,.79,.112,white,0,-.8)
 }
 // Leave clearance for the eaves at the bend in the western lane.
 const long=parcel(920037982)
 const house=cottage(g,height,long.id,{x:long.x+.16,door:0,front:-1,bays:5,eave:3.46,wall:0xdadace,roof:0x824f3d,pitch:.86})
 dormer(house.local(0,0,0,Math.PI))
 const canopy=house.local(0,0,-4.215,Math.PI).near(300)
 canopy.box(0,2.47,.282,1.94,.154,.665,iron,0,.26)
 for(const s of sides)canopy.box(s*.787,2.167,.248,.093,.638,.092,white,0,.893)
 barns(g,height)
}
