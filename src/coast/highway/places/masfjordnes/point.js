import {concrete,glass,wood,tiles,zinc} from '../../../village/finishes.js'
import {parcel} from './town.js'

const {PI,hypot,atan2,cos,sin,max}=Math
const both=[-1,1],ivory=0xe9e5d7,iron=0x393c3c,oak=0x886a50,ash=0xafa28b
const stone={layer:concrete,color:0x817e75}
const clad=(g,color,lap=false)=>lap?g.finish(wood,[0,3.3,0],[4.7,0,0])(color):
 g.finish(wood,[3.6,0,0],[0,3,0])(color)

// The positive Z gable faces the fjord on the sheds. Keep boarding local to
// each wall, and the seams of the roof normal to the ridge.
function gabled(g,w,d,h,rise,paint,trim,roof,{lap=false,tiled=false,strip=false,rear=paint}={}){
 const a=w/2,b=d/2,peak=h+rise,pitch=atan2(rise,a)
 const run=a+.31,length=run/cos(pitch),mid=peak-length*sin(pitch)*.5
 const m=g.near(300),n=g.near(90)
 g.box(0,-1.17,0,w+.02,2.34,d+.02,stone)
 for(const s of both){
  const end=g.local(0,0,s*b,s<0?PI:0),wall=clad(end,s<0?rear:paint,lap)
  end.quad([-a,0,0],[a,0,0],[a,h,0],[-a,h,0],wall,[.64,.71,.85,.79])
  end.tri([-a,h,0],[a,h,0],[0,peak,0],wall,[.79,.85,.73])
  const side=g.local(s*a,0,0,s*PI/2)
  side.quad([-b,0,0],[b,0,0],[b,h,0],[-b,h,0],clad(side,paint,lap),[.65,.65,.78,.78])
  const metal=g.finish(tiled?tiles:zinc,[0,0,tiled?3:1.54],[s*3.38*cos(pitch),-3.38*sin(pitch),0])
  g.box(s*run/2,mid,0,length+.035,.145,d+.64,metal(roof),0,0,-s*pitch)
  // Pale panel on both pitches near the water end of the grey shed.
  if(strip)m.box(s*(run/2+.058),mid+.085,3.05,length-.04,.032,.95,metal(0xd5c8a4),0,0,-s*pitch)
  for(const k of both){
   m.box(a*s,h*.5,b*k,.156,h,.14,trim)
   m.box(s*run/2,mid-.033,k*(b+.337),length+.11,.197,.084,trim,0,0,-s*pitch)
  }
  const drip=2*mid-peak-.08
  m.box(s*run,drip,0,.112,.135,d+.69,iron)
  n.rod([s*run,drip,.16-b],[s*(a+.084),drip-.3,.16-b],.048,iron)
  n.rod([s*(a+.084),drip-.3,.16-b],[s*(a+.084),.06,.16-b],.048,iron)
 }
 g.box(0,peak+.064,0,.23,.115,d+.755,roof)
}

function window(g,x,y,w=1.13,h=1.19,trim=ivory,panes=2){
 const m=g.near(300).local(x,y,0),n=m.near(90)
 // Recess, paired sash and projecting sill
 m.box(0,0,.039,w+.15,h+.15,.094,trim)
 m.quad([-w/2,-h/2,.091],[w/2,-h/2,.091],[w/2,h/2,.091],[-w/2,h/2,.091],
  glass(0x354649),[1.5,1.2,.66,.48])
 for(let i=1;i<panes;i++)m.box(w*(i/panes-.5),0,.102,i===panes/2?.059:.027,h,.045,trim)
 for(const y of [-h/6,h/6])n.box(0,y,.105,w,.032,.032,trim)
 n.box(0,-h/2-.078,.094,w+.24,.058,.192,trim)
}

function doors(g,w,h,color,trim){
 const m=g.near(300),n=g.near(90)
 g.box(0,h/2,.026,w+.27,h+.14,.075,trim)
 for(const s of both){
  g.box(s*w*.25,h/2,.091,w/2-.027,h,.069,clad(g,color))
  const reach=w*.5-.32,rise=h-.49
  m.box(s*w*.25,h/2,.141,hypot(reach,rise),.097,.061,oak,0,0,-s*atan2(rise,reach))
  for(const y of [.22,h-.22]){
   m.box(s*w*.25,y,.149,w/2-.07,.139,.055,color)
   n.box(s*(w*.5-.237),y,.188,.603,.071,.026,iron)
  }
  n.box(s*.085,h*.41,.17,.036,.21,.085,iron)
 }
}

// Keep the upper run straight at the threshold. The lower run follows
// the bank to the water and continues below the surface.
function slip(g,height,length){
 const m=g.near(300),n=g.near(90),width=2.29
 const bank=z=>max(...[-1,0,1].map(x=>{
  const p=g.local(x*width/2,0,z)
  return height(p.x,p.z)-g.y
 }))
 const split=length*.57
 let middle=-g.y*.67
 // Fit the shallowest two-segment profile clearing both shoulders,
 // including the little plateau just outside each doorway.
 for(let i=1;i<24;i++){
  const z=length*i/24,t=(z-split)/(length-split)
  const limit=bank(z)+.076
  middle=max(middle,z<=split?limit*split/z:(limit+t*(g.y+.47))/(1-t))
 }
 for(const [a,b,y0,y1] of [[0,split,0,middle],[split,length,middle,-g.y-.47]]){
  const pitch=atan2(y0-y1,b-a),len=hypot(y1-y0,b-a),y=(y1+y0)/2,z=(a+b)/2
  const top=(s,d,h)=>[s*width/2,h,d]
  g.quad(top(-1,a,y0),top(-1,b,y1),top(1,b,y1),top(1,a,y0),stone)
  for(const s of both){
   // Cast sides run into the bank, including the submerged approach.
   g.quad(top(s,a,y0),top(s,b,y1),top(s,b,-g.y-3.5),top(s,a,-g.y-3.5),stone,[1,1,.35,.35])
   m.box(s*.44,y+.049,z,.136,.121,len+.026,oak,0,pitch)
   m.box(s*.44,y+.115,z,.058,.017,len,0x9c9c96,0,pitch)
  }
  const count=Math.ceil(len/.58)
  for(let i=0;i<count;i++){
   const t=(i+.5)/count
   n.box(0,y0+(y1-y0)*t+.016,a+(b-a)*t,width-.24,.06,.17,ash,0,pitch)
  }
 }
 const w=width/2,e=-g.y-.47
 g.quad([-w,e,length],[w,e,length],[w,e-3.03,length],[-w,e-3.03,length],stone)
}

// Way 920037755. The lane meets a small loft hatch in the gable.
// Two separate sloping covers follow the returns in the east wall.
function netLoft(g,height){
 const grey=0x989b98,roof=0x414b4e
 const f=g.local(1.315,0,0),sea=f.local(0,0,5.2),rear=f.local(0,0,-5.2,PI)
 gabled(f,6.825,10.4,1.91,2.04,grey,ivory,roof,{lap:true,strip:true})
 doors(sea,3.59,1.83,0x797d77,ivory)
 const land=rear.near(300)
 land.box(0,1.91,.051,6.84,.1,.08,ivory)
 land.box(0,2.59,.066,1.01,1.42,.133,ivory)
 land.box(0,2.57,.143,.84,1.32,.051,clad(rear,0x888e89))
 land.box(0,3.32,.114,1.19,.095,.23,ivory)
 for(const y of [2.11,3.05])land.near(90).box(-.3,y,.179,.24,.04,.023,iron)
 // Retain access from the rising bank without a full-width loading dock.
 const toe=rear.local(0,0,1.68),drop=max(0,rear.y+1.775-height(toe.x,toe.z))
 land.box(0,1.802-drop/2,.84,1.13,.12,hypot(1.68,drop),clad(rear,ash),0,atan2(drop,1.68))
 for(const s of both)land.box(s*.474,1.198-drop*.23,.388,.119,1.123,.119,oak)
 const wing=(x0,x1,z0,z1,h,rise)=>{
  const w=x1-x0,d=z1-z0,a=atan2(rise,w),x=(x0+x1)/2,z=(z0+z1)/2
  const side=g.local(x0,0,z,-PI/2),m=g.near(300)
  g.box(x,-.45,z,w,.9,d,stone)
  side.box(0,h/2,.002,d,h,.028,clad(side,ivory,true))
  for(const v of [z0,z1]){
   const s=v===z0?-1:1
   // Expose only the outside cheek at the 77 cm step.
   if(v!==.608||s<0){
    const end=v===.608?-3.956:x1
    const points=[[x0,0,v],[end,0,v],[end,h+rise*(end-x0)/w,v],[x0,h,v]]
    if(s<0)points.reverse()
    g.quad(...points,clad(g,ivory,true))
   }
   m.box(x,h+rise/2-.06,v+s*.189,w/cos(a)+.47,.18,.098,ivory,0,0,a)
  }
  const zincRoof=g.finish(zinc,[0,0,1.58],[w,rise,0])(roof)
  g.box(x,h+rise/2,z,w/cos(a)+.47,.124,d+.36,zincRoof,0,0,a)
  return side
 }
 const side=wing(-4.726,-2.09,.608,5.2,1.612,.298)
 wing(-3.956,-2.09,-.788,.608,1.54,.33)
 window(side,.54,1.09,1.03,.64)
 window(f.local(3.412,0,0,PI/2),-1.75,1.21,1.19,.66)
 slip(sea,height,8.92)
}

// Turned white balusters on both decks at 2754.
function rail(g,w){
 const a=g.near(300),b=g.near(90),count=Math.ceil(w/.148)
 a.box(0,.106,0,w,.199,.112,ivory)
 a.box(0,.982,0,w,.078,.14,ivory)
 for(const s of both)a.box(s*(w-.087)/2,.54,0,.098,.89,.109,ivory)
 for(let j=1;j<count;j++){
  const x=w*(j/count-.5)
  a.box(x,.559,0,.079,.781,.062,ivory)
  for(const [y,r,h] of [[.624,.057,.17],[.336,.053,.036]]){
   b.quad([x-r,y-h,.033],[x+r,y-h,.033],[x+r,y+h,.033],[x-r,y+h,.033],ivory)
  }
 }
}

function porch(street,height){
 const m=street.near(300),n=m.near(90)
 const entry=street.local(-.21,0,0)
 // The mapped projection is an open porch with angled cheeks.
 entry.box(0,1.107,.056,1.006,2.21,.11,clad(entry,ivory))
 window(entry.local(0,0,.109),0,1.676,.48,.686)
 entry.near(90).box(-.378,.964,.145,.159,.04,.078,iron)
 for(const s of both){
  const x=s*1.106
  const cheek=entry.local(x,0,.404,s*PI/2)
  cheek.box(0,1.147,0,.807,2.294,.099,clad(cheek,ivory,true))
  entry.box(x,1.163,.858,.111,2.35,.114,ivory,0,.107)
  entry.box(s*1.215,2.372,.632,.108,.164,1.416,ivory,0,.292)
 }
 entry.box(0,2.358,.638,2.4,.134,1.373,entry.finish(tiles,[3,0,0],[0,-.87,2.9])(0x77756c),0,.292)
 entry.box(0,2.148,1.286,2.516,.135,.114,ivory)
 // Keep the west end of the landing clear of the diagonal lane.
 const deck=street.local(0,-.089,0),boards=deck.finish(wood,[0,0,3.6],[3.9,0,0])(0x807363)
 deck.box(0,-.104,.72,9.58,.207,1.44,boards)
 for(const s of both){
  const x=s*4.71,edge=-.21+s*.62
  rail(deck.local((x+edge)/2,0,1.386),Math.abs(x-edge))
  rail(deck.local(x,0,.697,PI/2),1.389)
  for(const xx of [x,s*2.45,edge]){
   const p=deck.local(xx,0,1.273),h=max(.2,p.y-height(p.x,p.z)+.19)
   p.box(0,-h/2,0,.154,h,.154,stone)
  }
 }
 const bottom=deck.local(-.21,0,2.57)
 const step=max(.09,(deck.y-height(bottom.x,bottom.z)-.045)/5)
 for(let i=0;i<5;i++){
  const w=i===4?2.09:i===3?1.61:1.25
  m.box(-.21,-.089-(i+1.5)*step,1.552+.236*i,w,step+.006,.252,boards)
  n.box(-.21,-.102-(i+1)*step,1.674+.236*i,w+.014,.046,.049,ash)
 }
}

function cottage(g,height){
 const sea=g.local(0,0,5.04),street=g.local(0,0,-4.26,PI)
 // The main ridge runs parallel to the long street elevation. Use the
 // 9.30 m main depth, excluding the open 0.78 m entrance projection.
 const slate=0x74736d
 gabled(g.local(0,0,.39,PI/2),9.3,9.64,2.89,3.89,0xf0eee5,ivory,slate,{lap:true,tiled:true})
 porch(street,height)
 for(const s of both){
  const side=g.local(4.82*s,0,.39,s*PI/2)
  for(const x of [-1.19,1.19])window(side,x,4.18,1.01,1.39,ivory,4)
  side.near(300).box(0,2.749,.053,9.33,.125,.106,ivory)
  window(side,-s*1.64,1.43,.908,1.206,ivory,4)
  window(sea,s*2.924,1.462,1.45,1.332,ivory,4)
  window(street,s*3.295,1.52,1.205,1.157,ivory,4)
  window(street,-.21+s*1.491,1.52,.488,1.17)
 }
 // Exposed cellar wall at the east end, behind the evergreens.
 const cellar=g.local(-4.832,0,.39,-PI/2)
 cellar.box(-.46,-.965,.038,.889,1.93,.087,clad(cellar,0x414340))
 window(cellar,-1.75,-.583,.57,.66)
 window(cellar,2.979,-.78,.786,1.038)
 const stack=g.local(-.19,6.76,.43),brick={layer:concrete,color:0x805445}
 stack.box(0,.032,0,.533,1.28,.604,brick)
 stack.box(0,.727,0,.625,.128,.694,brick)
 for(const x of both)for(const z of both)stack.near(300).box(x*.214,.942,z*.259,.145,.31,.145,brick)
 stack.box(0,1.126,0,.76,.105,.822,iron)
 g.near(300).box(-1.57,6.461,-.155,.305,.357,.74,0x979b98,-.012,-.69)
 sea.box(0,1.114,.041,1.62,2.23,.128,0x486759)
 window(sea.local(0,0,.09),0,1.466,1.282,1.242)
 const deck=sea.local(0,-.097,0)
 deck.box(0,-.118,1.243,8.69,.235,2.486,deck.finish(wood,[0,0,3.11],[3.84,0,0])(ash))
 deck.near(300).box(0,-.311,2.343,8.69,.156,.175,oak)
 rail(deck.local(0,0,2.423),8.56)
 for(const s of both){
  rail(deck.local(s*4.28,0,1.21,PI/2),2.42)
  for(const x of [1.424,4.28])deck.box(s*x,-1.324,2.343,.18,2.65,.177,oak)
  deck.near(300).box(s*3.857,-.801,2.343,1.22,.107,.127,oak,0,0,-s*.81)
 }
}

// Weathered guard stones along the seaward shoulder of way 608336503.
// Stop at the break before the broad gravel apron, clear of the lane.
function guardStones(g,height){
 const verge=g.near(300)
 for(const [x,z,X,Z,count] of [[-26.3,890.44,-5.34,887.66,19],[-5.15,887.66,4.04,887.69,8]]){
  const yaw=atan2(z-Z,X-x)
  for(let i=0;i<count;i++){
   const t=(i+.5)/count,a=x+(X-x)*t,b=z+(Z-z)*t
   const h=.48+.072*cos(2.17*a),w=.95+.049*sin(2.4*a)
   verge.box(a,height(a,b)+.114,b,w,h,.52,stone,yaw+.064*sin(a),.062*cos(b),.067*sin(a))
  }
 }
}

export function point({g,height}){
 function plot(id,angle,step){
  const {x,z,yaw}=parcel(id)
  return g.near(1500).local(x,height(x,z)+step,z,yaw+angle)
 }
 const shed=plot(920037724,PI,.239),door=shed.local(0,0,2.73)
 gabled(shed,5.478,5.465,2.13,1.816,0x852e2b,ivory,0x3f4a45,{lap:true})
 doors(door,3.07,2.015,0x782c25,ivory)
 const rear=shed.local(0,0,-2.735,PI)
 rear.box(1.27,.981,.056,1.123,1.967,.124,clad(rear,0x686c66))
 rear.box(0,2.707,.046,1.189,1.321,.114,clad(rear,ivory,true))
 rear.near(300).box(0,2.046,.153,1.276,.095,.33,oak)
 // The loft stair climbs from the bank, above the lower side door.
 const stair=rear.near(300),rise=.181
 for(let i=0;i<8;i++)stair.box(0,1.9-i*rise,.296+i*.231,1.176,.129,.26,clad(rear,0x5e5442))
 for(const s of both)stair.box(s*.508,1.113,1.103,.141,.17,2.352,oak,0,.664)
 slip(door.local(0,0,-.18,-.189),height,10.81)

 cottage(plot(920037730,-PI/2,2.05),height)
 netLoft(plot(920037755,PI/2,.206),height)

 // The eastern shed has a blind, silvered vertical-board gable against
 // the lane. The green-trimmed openings face west along the bank.
 const east=plot(920037753,PI/2,.259),face=east.local(0,0,3.989)
 gabled(east,5.094,7.977,2.016,1.816,0x464c47,0x908c81,0x696a61,{rear:0x928d84,tiled:true})
 doors(face,3.343,1.934,0x48514a,0x9b968b)
 const west=east.local(2.547,0,0,PI/2),green=0x657565
 west.box(-1.93,.918,.042,.929,1.84,.117,clad(west,green))
 window(west,-3.079,1.147,.875,1.089,green)
 window(west,-.54,1.516,.766,.495,green)
 window(west,2.186,1.305,.986,.684,green)
 slip(face,height,14.52)
 guardStones(g,height)
}
