import {wood,tiles,zinc,glass,concrete} from '../../../village/finishes.js'
import {yard} from './yard.js'

const white=0xeae9e3,trim=0xf9f8f2,slate=0x686b70,iron=0x343a3a
const stone=color=>({layer:concrete,color}),sides=[-1,1]
const paint=g=>g.finish(wood,[0,4.56,0],[4,0,4])(white)
// Kartverket NHM roof planes rise about 1 m per metre of run. Heights
// refer to the underside of the slate, except at the folded ridge cap.
const west=-12.06,east=7.96,naveR=5.755,eaves=4.72,pitch=1
const towerR=2.09,shoulder=eaves+(naveR-towerR)*pitch
const thickness=.206,annexRise=.3

// The long windows each have four sashes of six panes. Keep the broad
// cross from the road, then add the smaller glazing bars up close.
function windowBay(g,w,h,rows=3){
 const m=g.near(300),f=g.near(90)
 const face=(b,x,y,z,u,v,color,tones)=>b.quad([x-u/2,y-v/2,z],[x+u/2,y-v/2,z],
  [x+u/2,y+v/2,z],[x-u/2,y+v/2,z],color,tones)
 face(g,0,0,.045,w+.22,h+.24,0xc8c8c1)
 face(g,0,0,.061,w,h,glass(0x35404e),[.61,.75,1.46,1.18])
 for(const s of sides){
  m.box(s*(w+.096)/2,0,.076,.125,h+.19,.091,trim)
  m.box(0,s*(h+.1)/2,.086,w+.3,.115,.185,trim)
  f.box(0,s*(h+.16)/2,.133,w+.41,.045,.233,white,0,.15)
  f.box(s*w/4,0,.087,.028,h,.036,white)
 }
 m.box(0,0,.09,.098,h,.078,trim)
 if(rows===6)m.box(0,0,.092,w,.111,.083,trim)
 for(let i=1;i<rows;i++)if(i!==3)f.box(0,h*(i/rows-.5),.087,w,.031,.036,white)
 if(rows===6){
  // The sill is flush with the wall, the projecting header casts a line.
  face(f,0,h/2-.034,.070,w,.068,0x263039)
  for(const s of sides)f.box(s*(w/2+.097),0,.118,.023,h+.14,.031,white)
 }
}

// A thin exposed bevel on each course. The full wall behind the bevels
// keeps the same board spacing when only the wood texture remains.
function siding(g,w,h,slope=0){
 const f=g.near(90)
 for(let y=.19;y<h-.06;y+=.19){
  const a=w/2-(slope?y/slope:0)
  if(a<.04)break
  f.quad([-a,y,.024],[a,y,.024],[a,y+.032,.002],[-a,y+.032,.002],0xdcdad4,[.74,.74,1,1])
 }
}

// Staggered lappskifer. One diamond per stone, with a lighter worn tip.
// A single textured slab supplies the long-distance roof and the joints.
function slates(b,l,edge,peak,angle,s,nave){
 const f=b.near(90),cos=Math.cos(angle),sin=Math.sin(angle)
 const n=Math.ceil(l/.37),step=l/n,rows=Math.ceil(edge/(cos*.23)),rise=edge/cos/rows
 const colors=[0x777c84,0x71747b,0x656970,0x62656a,0x676b71,0x797d85,0x696d75]
 const p=(x,d)=>[x,peak+(thickness+.013)/cos-d*sin,s*d*cos]
 for(let j=1;j<rows;j++){
  const offset=(j%2)*.5
  for(let i=1;i<n-(j%2);i++){
   const x=-l/2+(i+offset)*step,d=j*rise
   if(nave&&x+step/2<-l/2+2*towerR&&(d+rise)*cos<towerR)continue
   const color=colors[(i*3+j*5+i*j%13)%colors.length]
   f.quad(p(x,d-rise*.96),p(x+step*.49,d),p(x,d+rise*.96),p(x-step*.49,d),color,[.63,.9,1.19,.87])
  }
 }
}

function gable(g,x1,x2,r,eave,grade,base,nave=false){
 const l=x2-x1,b=g.local((x1+x2)/2,0,0),m=b.near(300)
 const finish=paint(b),edge=r+(x1===east ? .197 : .255),angle=Math.atan(grade),peak=eave+r*grade
 const cos=Math.cos(angle),length=edge/cos,low=peak-grade*edge
 const rise=thickness/cos,cap=peak+rise,dx=nave?.111:0,width=l+(nave?.198:.36)
 b.box(0,-1.4,0,l+.025,2.8,2*r+.026,stone(base))
 b.box(0,eave/2,0,l,eave,2*r,finish)
 m.box(0,.038,0,l+.135,.113,2*r+.14,trim)
 for(const s of sides){
  const end=s*l/2
  const belfry=nave&&s===-1
  if(belfry)b.quad([end,eave,r],[end,shoulder,towerR],[end,shoulder,-towerR],[end,eave,-r],finish)
  else b.tri([end,eave,-s*r],[end,peak,0],[end,eave,s*r],finish,[.93,1,.93])
  siding(b.local(0,0,s*r,s<0?Math.PI:0),l,eave)
  if(nave||s===1&&x1===east||s===-1&&x2===west){
   const wall=b.local(end,0,0,s*Math.PI/2)
   siding(wall,2*r,eave)
   siding(wall.local(0,eave,0),2*r,(belfry?shoulder:peak)-eave,grade)
  }
  // The west gable runs straight into the belfry with no rake across it.
  const cover=b.finish(tiles,[5.8,0,0],[0,0,s*2.86*cos])(slate)
  b.box(dx,peak-grade*edge/2+rise/2,s*edge/2,width,thickness,length+.04,cover,0,s*angle)
  slates(b.local(dx,0,0),width,edge,peak,angle,s,nave)
  // Fold the dark ridge over each course, ending at the belfry.
  const stop=nave?2*towerR:0
  b.box(dx+stop/2,cap+.031-grade*.062,s*.062,width-stop,.047,.145/cos,iron,0,s*angle)
  m.box(0,low+.015,s*edge,l+.396,.167,.126,white)
  m.box(0,low-.075,s*(r+.1),l+.046,.078,.29,0xcccac2)
  m.rod([-l/2-.18,low+.072,s*(edge+.098)],[l/2+.18,low+.072,s*(edge+.098)],.069,iron)
  for(const t of sides){
   m.box(end,eave/2,t*r,.15,eave,.148,trim)
   const cut=belfry?towerR:0,span=edge-cut
   m.box(end+s*(belfry?.055:.2),low+rise/2+grade*span/2,t*(edge+cut)/2,.103,.207,span/cos+.085,trim,0,t*angle)
  }
  // Downpipes are tucked just outside the corner boards.
  for(const t of sides){
   const x=t*(l/2-.096)
   m.rod([x,low+.052,s*(edge+.091)],[x,low-.32,s*(r+.12)],.051,iron)
   m.rod([x,low-.32,s*(r+.12)],[x,-.13,s*(r+.12)],.055,white)
  }
 }
}

// The belfry is closed white clapboard on all four sides. A small
// shutter in the north face sits above a black vent in the slate roof.
function tower(g){
 const b=g.local(west+towerR,0,0),r=towerR,top=11.52
 const m=b.near(300),f=b.near(90)
 b.box(0,(top+shoulder)/2,0,2*r,top-shoulder,2*r,paint(b))
 b.box(0,top-.08,0,2*r+.23,.16,2*r+.23,trim)
 b.box(0,top+.03,0,2*r+.44,.091,2*r+.44,iron)
 const profile=[[r+.22,top+.06],[1.66,top+.91],[.84,top+2.35],[.082,top+4.11]]
 for(let i=0;i<4;i++){
  const a=b.local(0,0,0,i*Math.PI/2),m=a.near(300)
  const copper=a.finish(zinc,[4.16,0,0],[0,4.11,0])(0x41494d)
  siding(a.local(0,shoulder,r),2*r,top-shoulder)
  m.box(r-.05,(shoulder+top)/2,r-.047,.19,top-shoulder,.191,trim)
  if(i%2===0){
   const junction=shoulder+thickness*Math.hypot(1,pitch)
   m.box(0,junction+.055,r+.038,2*r+.092,.159,.091,iron)
   m.box(0,junction-.046,r+.104,2*r+.108,.048,.23,iron,0,Math.atan(pitch))
  }
  for(let j=1;j<profile.length;j++){
   const [w,y]=profile[j-1],[v,h]=profile[j]
   a.quad([-w,y,w],[w,y,w],[v,h,v],[-v,h,v],copper,[.82,.92,1,.95])
   m.rod([-w,y,w],[-v,h,v],.03,0x536068,4)
   for(let k=-3;k<=3;k++){
    const x=k*.52
    if(Math.abs(x)>=w)continue
    const mid=Math.max(v,Math.abs(x))
    const end=h-(mid-v)*(h-y)/(w-v)
    a.near(90).rod([x,y,w+.017],[x,end,mid+.017],.017,0x566164,4)
   }
  }
 }
 const hatch=b.local(-.72,9.68,-r,Math.PI)
 hatch.near(300).box(0,0,.032,.707,.929,.023,0x9f9d94)
 for(let i=0;i<5;i++)hatch.near(90).box(0,.176*(i-2),.055,.664,.168,.04,white)
 for(const y of [-.24,.25])hatch.near(90).box(-.262,y,.082,.175,.035,.025,iron)
 const slope=Math.atan(pitch),cos=Math.cos(slope),sin=Math.sin(slope)
 const vent=b.local(.44,shoulder-.795*pitch+(thickness+.056)/cos,-r-.795)
 vent.box(0,0,0,.59,.095,.62,iron,0,-slope)
 for(let i=-1;i<=1;i++)vent.near(90).box(i*.14,.06*cos,-.06*sin,.023,.036,.58,0x94948f,0,-slope)
 for(const t of sides)vent.near(90).box(0,.064*cos+.27*t*sin,-.064*sin+.27*t*cos,.59,.041,.031,0x94948f)
 // Tapered socket, ball and a little pierced weather vane.
 const tip=profile[profile.length-1][1]
 b.rod([0,tip-.04,0],[0,tip+.79,0],.095,iron)
 b.rod([0,tip+.74,0],[0,tip+2.11,0],.032,iron)
 m.rod([0,tip+.72,0],[0,tip+.89,0],.132,iron,8)
 for(const y of [tip+1.42,tip+1.83])f.rod([0,y,0],[0,y+.052,0],.063,0xa29665)
 m.rod([-.3,tip+1.55,0],[.33,tip+1.55,0],.029,iron)
 f.tri([.13,tip+1.55,0],[.33,tip+1.55,0],[.33,tip+1.75,0],iron)
}

function entry(g,ground,x,r,main){
 const a=g.local(x,0,-r,Math.PI),m=a.near(300),f=a.near(90),w=main?1.59:1.28
 a.box(0,1.15,.06,w+.16,2.32,.131,0x263c36)
 m.box(0,2.35,.091,w+.43,.116,.243,trim)
 m.box(0,2.277,.15,w+.239,.033,.155,0xa4a8a2)
 for(const s of sides){
  const mid=s*w*.25
  m.box(mid,1.125,.135,w*.5-.025,2.247,.037,0x254439)
  for(const [y,h] of [[.35,.48],[.815,.224],[1.574,1.063]]){
   m.box(mid,y,.156,w*.5-.247,h,.015,0x162f28)
   f.box(mid,y,.167,w*.5-.278,h-.043,.023,0x28493b)
   f.box(mid,y-h*.5+.032,.18,w*.5-.238,.031,.017,0x446051)
  }
  for(const y of [.325,1.919]){
   f.box(s*(w/2-.071),y,.186,.181,.035,.028,iron)
   f.rod([s*w/2,y-.048,.193],[s*w/2,y+.048,.193],.028,iron)
  }
  f.box(s*.048,1.036,.186,.048,.155,.047,iron)
 }
 f.rod([.044,1.082,.232],[.156,1.082,.232],.02,0x988160)
 // External lamp and a small glazed parish notice case.
 const lamp=a.local(main?0:-1.18,main?2.81:2.31,0).near(300)
 lamp.rod([0,0,0],[0,0,.308],.035,iron)
 lamp.rod([0,.02,.308],[0,-.097,.308],.077,iron)
 lamp.rod([0,-.097,.308],[0,-.144,.308],.167,0x596162,8)
 lamp.rod([0,-.155,.308],[0,-.24,.308],.052,0xfff7d5)
 if(main){
  f.box(1.095,1.593,.051,.463,.63,.091,0x848986)
  f.box(1.095,1.593,.113,.422,.58,.038,glass(0xabc0cd))
  for(const s of sides)f.box(1.084+s*.093,1.609+s*.054,.143,.161,.234,.009,0xeae9df)
 }
 const run=main?2.82:1.69,drop=Math.max(.18,-ground(x,-r-run-1.34))
 const steps=Math.ceil(drop/.175),rise=drop/steps,width=main?2.67:1.86
 a.box(0,-1.22,.67,width,2.4,1.34,stone(0x817e76))
 m.box(0,-.019,.67,width+.064,.058,1.38,stone(0xaaa89f))
 for(let i=0;i<steps;i++){
  const z=1.34+(i+.5)*run/steps,y=-(i+1)*rise
  const base=-drop-.25
  m.box(0,(y+base)/2,z,width,y-base,run/steps,stone(0x6b6862))
  m.box(0,y-.018,z,width+.058,.052,run/steps+.043,stone(0x989891))
  for(let k=1;k<5;k++)f.box(width*(k/5-.5)+.07*Math.sin(i+k),y-.096,z+.5*run/steps,.016,.15,.018,0x474844)
 }
 for(const s of sides){
  // Leave a clear passage from landing to ramp.
  const u=s*(width/2-.052)
  for(const d of [0,run/2,run])m.rod([u,-d*drop/run-.176,1.34+d],[u,.92-d*drop/run,1.34+d],.028,iron)
  for(const h of [.43,.92])m.rod([u,h,1.34],[u,h-drop,1.34+run],.027,iron)
 }
 if(!main)return
 const l=14.25,fall=-ground(x-1.34-l,-r-.68),ramp=m.local(1.34,0,0)
 ramp.box(l/2,-fall/2-.082,.68,Math.hypot(l,fall),.16,1.33,stone(0x97948c),0,0,-Math.atan(fall/l))
 for(const z of [.075,1.29]){
  for(let i=0;i<=10;i++){
   const u=i*l/10,y=-fall*i/10
   ramp.rod([u,y-.136,z],[u,y+.93,z],.027,iron)
   if(i%2===0){
    const level=ground(x-1.34-u,-r-z)-.132
    ramp.box(u,(y+level)/2,z,.13,y-level,.13,iron)
   }
  }
  for(const h of [.4,.93])ramp.rod([0,h,z],[l,h-fall,z],.027,iron)
 }
}

function foundation(g,ground){
 const f=g.near(90),tones=[0x77736c,0x928c7d,0x999892,0x828687,0x87857d]
 for(const s of sides)for(let row=0;row<6;row++){
  const y=-.334*row-.168
  for(let i=0;i<25;i++){
   const x=west+.32+.798*i+(row%2)*.172+.05*Math.sin(4*i+2*row)
   if(y+.175<ground(x,s*naveR))continue
   f.box(x,y,s*(naveR+.029),.785,.32,.097+.03*Math.sin(i+row),stone(tones[(i*3+row*4)%5]),0,0,.023*Math.sin(i+2*row))
  }
 }
 for(const x of [-7,-2,3]){
  f.box(x,-.49,-naveR-.092,.49,.21,.044,0x3e4140)
  for(let i=-2;i<=2;i++)f.box(x+.09*i,-.49,-naveR-.123,.017,.21,.017,0x91978c)
 }
}

export function church({g,height}){
 // Local metres about the bounding rectangle of OSM way 381751140.
 const b=g.near(1500).local(26.082,height(26.082,973.33)+.94,973.33,-.493)
 const ground=(x,z)=>height(b.x+b.c*x+b.s*z,b.z-b.s*x+b.c*z)-b.y
 gable(b,west,east,naveR,eaves,pitch,0x696760,true)
 gable(b.local(0,0,-.04),-15.17,west,2.4,4.17,.94,0x85837c)
 // Lidén places the sacristy and parish hall level with the chancel,
 // two steps above the nave. Keep the lower stair on the existing path.
 const annex=b.local(0,annexRise,0)
 gable(annex.local(0,0,.065),east,15.17,4.265,2.68,1.01,0xa6a49b)
 tower(b)
 foundation(b,ground)
 for(const s of sides){
  const yaw=s<0?Math.PI:0
  for(const x of [-9.37,-4.48,.41,5.3])windowBay(b.local(x,2.53,s*naveR,yaw),1.31,2.67,6)
  windowBay(b.local(west,4.14,s*4.06,-Math.PI/2),1.17,1.23)
  windowBay(annex.local(15.17,1.58,s*1.63+.065,Math.PI/2),1.28,1.28)
 }
 windowBay(b.local(-15.17,4.43,-.04,-Math.PI/2),1.29,1.3)
 windowBay(b.local(-15.17,.99,-.04,-Math.PI/2),1.29,1.3)
 windowBay(annex.local(11.52,1.466,-4.2,Math.PI),1.27,1.24)
 for(const x of [9.32,11.6,13.85])windowBay(annex.local(x,1.46,4.33),1.28,1.24)
 entry(b,ground,-13.62,2.44,true)
 entry(annex,(x,z)=>ground(x,z)-annexRise,8.96,4.2,false)
 yard(b,ground)
}
