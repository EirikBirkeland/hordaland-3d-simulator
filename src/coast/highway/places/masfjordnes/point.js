import {concrete,glass,wood,tiles,zinc} from '../../../village/finishes.js'
import {parcel} from './town.js'

const {PI,hypot,atan2,cos,sin,max}=Math
const both=[-1,1],ivory=0xe9e5d7,iron=0x393c3c,oak=0x886a50,ash=0xafa28b
const stone={layer:concrete,color:0x817e75}
const clad=(g,color,lap=false)=>lap?g.finish(wood,[0,3.3,0],[4.7,0,0])(color):
 g.finish(wood,[3.6,0,0],[0,3,0])(color)

// The positive Z gable faces the fjord. Keep the boarding local to
// each wall, and the seams of the roof normal to the ridge.
function gabled(g,w,d,h,rise,paint,trim,roof,house=false){
 const a=w/2,b=d/2,peak=h+rise,pitch=atan2(rise,a)
 const run=a+.31,length=run/cos(pitch),mid=peak-length*sin(pitch)*.5
 const m=g.near(300),n=g.near(90)
 g.box(0,-1.17,0,w+.02,2.34,d+.02,stone)
 for(const s of both){
  const end=g.local(0,0,s*b,s<0?PI:0),wall=clad(end,paint,house)
  end.quad([-a,0,0],[a,0,0],[a,h,0],[-a,h,0],wall,[.64,.71,.85,.79])
  end.tri([-a,h,0],[a,h,0],[0,peak,0],wall,[.79,.85,.73])
  const side=g.local(s*a,0,0,s*PI/2)
  side.quad([-b,0,0],[b,0,0],[b,h,0],[-b,h,0],clad(side,paint,house),[.65,.65,.78,.78])
  const metal=g.finish(house?tiles:zinc,[0,0,house?3:3.6],[s*3.38*cos(pitch),-3.38*sin(pitch),0])
  g.box(s*run/2,mid,0,length+.035,.145,d+.64,metal(roof),0,0,-s*pitch)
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

function window(g,x,y,w=1.13,h=1.19){
 const m=g.near(300).local(x,y,0),n=m.near(90)
 // Recess, paired sash and projecting sill
 m.box(0,0,.039,w+.19,h+.19,.094,ivory)
 m.quad([-w/2,-h/2,.091],[w/2,-h/2,.091],[w/2,h/2,.091],[-w/2,h/2,.091],
  glass(0x354649),[1.5,1.2,.66,.48])
 m.box(0,0,.102,.064,h,.045,ivory)
 n.box(0,h*.12,.105,w,.037,.032,ivory)
 n.box(0,-h/2-.089,.094,w+.28,.058,.192,ash)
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

// Wooden net floats and their cork line, draped across two wall pegs.
function line(g){
 const n=g.near(90),m=g.near(300)
 for(const x of [-1.32,1.32])m.box(x,0,.125,.087,.094,.28,oak)
 function pt(i){
  const u=i/12-1
  return [u*1.32,.44*(u*u-1)+.06,.166]
 }
 for(let i=0;i<24;i++){
  const a=pt(i),b=pt(i+1)
  n.rod(a,b,.018,ash,4)
  if(i%3===1)m.rod(a,b,.074,i%2?0xc2884b:0xdbb277)
 }
 for(const s of both){
  const x=s*1.32,y=s<0?-.68:-.92
  n.rod([x,.07,.17],[x,y,.14],.018,ash,5)
  m.rod([x,y+.06,.141],[x,y+.24,.141],.126,s<0?ivory:0xc66138,8)
  m.rod([x,y,.141],[x,y+.06,.141],.079,iron,8)
 }
}

// A double-ended rowing boat hauled up on the long slip. Plank widths
// taper at the stems. The sheer rises independently of the keel.
function faering(g,slope){
 const m=g.near(300),n=g.near(90),angle=atan2(-slope,1)
 for(const s of both){
  let last
  for(let i=-5;i<=5;i++){
   const t=i/5,z=t*2.32,x=s*.82*(1-t*t),y=slope*z+.096+.32*t**4
   const row=[[0,y,z],[x*.48,y+.074,z],[x*.84,y+.246,z],[x,y+.484,z],[x,y+.538,z],[x*.914,y+.538,z]]
   if(last)for(let j=0;j<5;j++)m.quad(last[j],last[j+1],row[j+1],row[j],
    [0x76513a,0xb58354,0x9c6745,0x22494a,ash][j])
   last=row
  }
  const x=s*.236
  n.rod([x,.57-1.21*slope,-1.21],[x,.57+1.16*slope,1.16],.036,oak)
  n.box(x,.57+1.41*slope,1.41,.14,.044,.63,oak,0,angle)
  m.box(0,s*2.32*slope+.677,s*2.32,.072,.66,.067,oak)
  for(const z of [-.91,.91])m.box(s*.31,slope*z+.093,z,.273,.19,.153,oak,0,angle,s*.21)
 }
 for(const z of [-1,0,1])m.box(0,.492+slope*z,z,1.50-.28*z*z,.057,.228,ash,0,angle)
}

// Keep the upper run straight under the boat. The lower run follows
// the bank to the water and continues below the surface.
function slip(g,height,length,boat=false){
 const m=g.near(300),n=g.near(90),width=boat?2.65:2.29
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
 const grade=middle/split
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
 if(boat)faering(g.local(0,middle*.5+.108,split/2),grade)
}

// The stepped addition on the large net shed is 4.59 m deep at
// the outer wall. A 1.4 m return brings the door under the eave.
function leanTo(g){
 const m=g.near(300),n=g.near(90),finish=0x805848
 const side=g.local(-4.728,0,2.905,-PI/2),front=g.local(-3.41,0,5.2)
 side.box(0,1.14,0,4.59,2.28,.087,clad(side,finish))
 g.box(-3.41,-.742,2.907,2.63,1.5,4.59,stone)
 for(const z of [.61,5.2]){
  g.quad([-4.73,0,z],[-2.09,0,z],[-2.09,3.24,z],[-4.73,2.28,z],clad(g,finish))
 }
 g.box(-3.49,2.725,2.91,3.22,.125,5.14,g.finish(zinc,[0,0,3.3],[3.1,1.13,0])(0x5c6061),0,0,.35)
 m.box(-3.49,2.698,5.5,3.29,.173,.095,ash,0,0,.35)
 g.box(-3.03,.657,-.09,1.86,3.8,1.405,clad(g,finish))
 g.box(-3.146,2.588,-.034,2.14,.11,1.91,iron)
 m.box(-3.041,1.081,-.811,1.076,2.162,.083,clad(g,0x594137))
 window(side,0,1.29,1.17,.68)
 window(front,0,1.43,.82,.8)
 // Oars under the eaves
 for(const y of [.48,.66]){
  n.rod([-1.26,y,.142],[.79,y,.142],.043,oak)
  n.box(1.076,y,.142,.602,.148,.049,ash)
 }
 for(const x of [-.71,.65])n.box(x,.54,.171,.061,.593,.12,iron)
}

function netLoft(g,height){
 const f=g.local(1.315,0,0),sea=f.local(0,0,5.2),m=sea.near(300),n=sea.near(90)
 gabled(f,6.83,10.4,3.81,2.11,0x6a4d42,ash,0x44494d)
 leanTo(g)
 doors(sea,3.98,2.73,0x664338,ash)
 // Load the loft from the high bank above the seaward threshold.
 const rear=f.local(0,1.6,-5.2,PI)
 doors(rear,2.32,2.23,0x594339,ash)
 rear.box(0,-.098,.688,2.88,.194,1.39,rear.finish(wood,[0,0,3.2],[3.6,0,0])(ash))
 for(const s of both){
  rear.box(s*1.296,-.742,1.11,.154,1.384,.167,oak)
  rear.near(300).box(s*1.296,-.417,.57,.126,.137,1.32,oak,0,-.525)
 }
 for(const s of both){
  const side=f.local(s*3.415,0,0,s*PI/2)
  window(side,s*2.91,1.97,.99,.91)
  if(s>0)window(side,-2.59,1.97,.99,.91)
 }
 // Loft shutter and a projecting beam with an iron pulley
 m.box(0,3.865,.078,1.58,1.59,.157,ash)
 m.box(0,3.865,.178,1.38,1.42,.085,clad(m,0x694535))
 m.box(0,5.04,.696,.177,.197,1.43,oak)
 n.rod([0,5.67,.176],[0,5.102,1.284],.032,iron)
 n.rod([-.082,4.855,1.207],[.082,4.855,1.207],.138,iron,9)
 for(const j of [-1,1])n.rod([0,4.855,1.207+j*.114],[0,3.074,.218+j*.099],.016,ash)
 slip(sea,height,8.92)
}

function cottage(g){
 // The entry porch accounts for the extra 0.78 m in the survey.
 const f=g.local(0,0,.39),sea=g.local(0,0,5.04),street=g.local(0,0,-4.26,PI)
 gabled(f,9.64,9.3,4.16,2.94,0xeee9d9,ivory,0x984b39,true)
 gabled(g.local(.21,.004,-4.64),2.32,.8,2.46,.75,0xd9d5c2,ivory,0x994831,true)
 const entry=street.local(-.21,0,.78),m=g.near(300),n=g.near(90)
 entry.box(0,1.06,.054,1.116,2.14,.124,0x36574f)
 window(entry.local(0,0,.11),0,1.55,.62,.55)
 entry.near(90).box(.385,.973,.153,.153,.038,.08,iron)
 entry.near(300).box(0,-.385,.567,1.89,.713,1.132,stone)
 for(const s of both){
  const side=f.local(4.82*s,0,0,s*PI/2)
  for(const x of [-3.06,0,3.06])window(side,x,1.659,1.38,1.38)
  window(sea,s*2.924,1.633,1.68,1.454)
  window(street,s*3.032,1.633,1.21,1.373)
  for(const face of [sea,street])window(face,s*1.376,4.464,1.025,1.273)
 }
 g.box(.47,6.965,-1.413,.654,2.24,.722,{layer:concrete,color:0x955645})
 m.box(.47,8.116,-1.413,.841,.135,.864,iron)
 for(const s of both)n.box(.47+s*.157,8.217,-1.413,.21,.071,.21,0x292725)
 sea.box(0,1.146,.041,1.62,2.31,.128,0x486759)
 window(sea.local(0,0,.09),0,1.466,1.282,1.242)
 // Veranda, with a view over the inlet
 const deck=sea.local(0,-.097,0)
 deck.box(0,-.118,1.243,8.69,.235,2.486,deck.finish(wood,[0,0,3.11],[3.84,0,0])(ash))
 deck.near(300).box(0,-.311,2.343,8.69,.156,.175,oak)
 const rail=(p,w,count)=>{
  const a=p.near(300),b=p.near(90)
  for(const y of [.112,.98])a.box(0,y,0,w,.092,.123,ivory)
  for(let j=0;j<=count;j++){
   const x=w*(j/count-.5)
   a.box(x,.508,0,.109,1.03,.109,ivory)
   if(j<count)for(let k=1;k<7;k++)b.box(x+w*k/(7*count),.535,0,.055,.845,.052,ivory)
  }
 }
 rail(deck.local(0,0,2.423),8.56,6)
 for(const s of both){
  rail(deck.local(s*4.28,0,1.21,PI/2),2.42,2)
  for(const x of [1.424,4.28])deck.box(s*x,-1.324,2.343,.18,2.65,.177,oak)
  deck.near(300).box(s*3.857,-.801,2.343,1.22,.107,.127,oak,0,0,-s*.81)
  const planter=deck.local(s*2.84,.84,2.564).near(90)
  planter.box(0,0,0,1.246,.213,.23,0x87533a)
  for(let i=-3;i<=3;i++){
   planter.box(i*.15,.173,.045,.182,.168,.193,0x546941,.25*i)
   planter.box(i*.15,.261+.049*sin(i),.051,.125,.116,.112,i%3?0xbc504b:ivory,.43*i)
  }
 }
}

export function point({g,height}){
 function plot(id,angle,step){
  const {x,z,yaw}=parcel(id)
  return g.near(1500).local(x,height(x,z)+step,z,yaw+angle)
 }
 const shed=plot(920037724,PI,.239),door=shed.local(0,0,2.735)
 gabled(shed,5.48,5.47,2.43,1.52,0x735341,ash,0x565755)
 doors(door,3.07,2.141,0x674533,ash)
 line(shed.local(-2.74,1.895,0,-PI/2))
 window(shed.local(0,0,-2.735,PI),0,1.457,.934,.714)
 slip(door.local(0,0,-.18,-.156),height,10.81)
 cottage(plot(920037730,-PI/2,1.289))
 netLoft(plot(920037755,PI/2,.289),height)
 const red=plot(920037753,PI/2,.326),face=red.local(0,0,3.99)
 gabled(red,5.09,7.98,2.86,1.783,0x993c33,ivory,0x484d51)
 doors(face,3.343,2.305,0x86302a,ivory)
 window(face,0,3.207,.803,.618)
 doors(red.local(0,0,-3.99,PI),1.065,2.107,0x74372d,ivory)
 for(const s of both)window(red.local(s*2.545,0,0,s*PI/2),s*.62,1.62,1.253,.817)
 slip(face,height,14.52,true)
}
