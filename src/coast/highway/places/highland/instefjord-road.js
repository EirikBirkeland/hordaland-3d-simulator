import {concrete,glass} from '../../../village/finishes.js'

const blue=0x095495, white=0xf4f2e5, post=0x9ca6a7, iron=0x525d5f

// Inlay the bus and border in a single plane. Tiny offsets between
// overlapping faces would shimmer when approaching these 400 mm signs.
function stopPlate(g){
 for(const side of [0,Math.PI]){
  const p=g.local(0,0,0,side)
  const v=(x,y)=>[x,y,.014]
  const strip=(a,b,c,d,color)=>p.quad(v(a,c),v(b,c),v(b,d),v(a,d),color)
  for(const s of [-1,1]){
   const x=.2*s,y=.13*s
   strip(-.2,.2,y-.01*s,y,white)
   strip(x-.01*s,x,-.12,.12,white)
   if(side===0){
    p.quad(v(-.2,y),v(.2,y),[.2,y,-.014],[-.2,y,-.014],post)
    p.quad(v(x,-.13),[x,-.13,-.014],[x,.13,-.014],v(x,.13),post)
   }
   // Each tyre shares its lower arc with the blue field.
   const center=.093*s
   let a=v(center-.024,-.045)
   for(let j=1;j<=8;j++){
    const u=j*Math.PI/8,b=v(center-.024*Math.cos(u),-.045-.024*Math.sin(u))
    p.tri(a,b,v(center,-.045),white)
    p.quad(v(a[0],-.12),v(b[0],-.12),b,a,blue)
    a=b
   }
  }
  for(const [a,b] of [[-.19,-.117],[-.069,.069],[.117,.19]])strip(a,b,-.12,-.045,blue)
  strip(-.19,.19,.065,.12,blue)
  strip(.15,.19,-.045,.065,blue)
  p.quad(v(-.19,-.045),v(-.15,-.045),v(-.136,.065),v(-.19,.065),blue)
  p.quad(v(-.15,-.045),v(-.13,-.045),v(-.13,.065),v(-.136,.065),white)
  strip(-.13,.15,-.045,-.024,white)
  strip(-.13,.15,.05,.065,white)
  strip(-.13,-.095,-.024,.05,blue)
  strip(-.095,.15,-.024,.008,white)
  strip(-.095,-.082,.008,.05,white)
  for(let i=0;i<4;i++){
   const x=-.082+i*.056
   strip(x,x+.047,.008,.05,blue)
   strip(x+.047,i===3?.15:x+.056,.008,.05,white)
  }
 }
}

// Street-facing timetable case. The inset cards suggest printed columns
// without presenting departure times as current service information.
function casework(g){
 const fine=g.near(80)
 g.box(0,0,.069,.323,.476,.058,iron)
 g.box(0,0,.099,.303,.455,.012,glass(0xd5d7c9))
 g.box(0,.244,.085,.348,.022,.119,post,0,.12)
 fine.box(0,.188,.11,.28,.041,.012,0x244458)
 for(const y of [-.11,.072]){
  fine.box(0,y,.11,.28,.166,.01,white)
  fine.box(-.088,y+.059,.117,.083,.021,.007,blue)
  for(let i=0;i<6;i++){
   const row=y+.024-i*.017
   fine.box(-.093,row,.118,.062,.005,.007,iron)
   for(const x of [-.016,.045,.106])fine.box(x,row,.118,.044,.005,.007,0x848e87)
  }
 }
 for(const y of [-.16,.16]){
  fine.box(.161,y,.082,.016,.057,.046,post)
  fine.rod([0,y-.014,0],[0,y+.014,0],.05,iron,12)
  g.box(0,y,.033,.224,.024,.027,post)
 }
 fine.rod([-.153,0,.089],[-.153,0,.115],.009,post,8)
}

function pole(g){
 const fine=g.near(80), cast=g.finish(concrete,[.61,0,0],[0,.5,0])
 g.rod([0,-.28,0],[0,.063,0],.126,cast(0x908c80),14)
 g.rod([0,.055,0],[0,.135,0],.075,iron,12)
 g.rod([0,.13,0],[0,2.15,0],.032,post,12)
 for(const y of [.12,2.09]){
  fine.rod([0,y-.021,0],[0,y+.021,0],.047,0x707e81,10)
  fine.rod([-.087,y,0],[.087,y,0],.012,iron,6)
 }
 g.box(0,2.135,0,.236,.038,.064,iron)
 stopPlate(g.local(0,2.278,0))
 casework(g.local(0,1.294,0,-Math.PI/2))
}

// The existing half-metre shoulder slopes down to a narrow skirt. Tuck
// the gravel below that lip and feather its outer edge into the ground.
function verge(g,ground,side){
 const grit=g.finish(concrete,[1.13,0,0],[0,0,1.37])(0x908573)
 const fine=g.near(80)
 let previous
 for(let j=0;j<=30;j++){
  const z=-2.1+j*.28, taper=Math.min(1,j/6,(30-j)/9)
  const extent=1.49*taper+.28+.06*Math.sin(j*1.6+side)
  const row=[]
  for(let i=0;i<=6;i++){
   const t=i/6,x=.34+extent*t
   const lift=(.171-.027*t-.13*t**6)*Math.min(1,j/3,(30-j)/4)-.06
   row.push([x,ground(x,z)+lift,z])
   if(previous&&i){
    const tone=.95-.32*t**4+.08*Math.sin(.6*j+i)
    g.quad(previous[i-1],row[i-1],row[i],previous[i],grit,[tone,.98*tone,.91*tone,.94*tone])
   }
  }
  previous=row
  // Loose chips at the edge of the worn standing area.
  if(j<5||j>23)continue
  for(let k=0;k<3;k++){
   const u=extent*(.74+.135*Math.sin(7*j+2*k+side))+.34
   const v=z+.086*(k-1), r=.032+.014*Math.cos(j*3+k)
   const y=ground(u,v)+.085-.13*((u-.34)/extent)**6
   const color=[0x827c73,0xa19885,0x67675f][(j+k)%3]
   const a=[u-r,y-.022,v], b=[u,y-.03,v+r], c=[u+r,y-.022,v], d=[u+.3*r,y-.026,v-r]
   const top=[u-.2*r,y+r*.44,v]
   for(const [l,h] of [[a,b],[b,c],[c,d],[d,a]])fine.tri(l,h,top,color)
  }
 }
}

// Origin at asphalt edge, +X out along the verge, +Z towards arrivals.
export function addStop(frame,ground,side=1){
 const g=frame.near(180)
 verge(g,ground,side)
 pole(g.local(1.6,ground(1.6,0)+.065,0))
}

export function addInstefjordRoad(site){
 // Instefjord nedre, just south of the elbow in Sognefjordvegen.
 // Approximate boarding points on the two verges of OSM way 38091870.
 const road=site.roads.find(r=>r.id===624)
 if(!road)return
 const i=road.points.findIndex(([x,z])=>x===site.x&&z===site.z)
 if(i<1)return
 const [a,b]=road.points[i-1], yaw=Math.atan2(site.x-a,site.z-b)
 const base=site.g.local(site.x,0,site.z,yaw)
 for(const [side,along] of [[1,-11.1],[-1,-4.9]]){
  const frame=base.local(side*road.w/2,0,along,side===1?0:Math.PI)
  const ground=(x,z)=>site.height(frame.x+frame.c*x+frame.s*z,frame.z-frame.s*x+frame.c*z)
  addStop(frame,ground,side)
 }
}
