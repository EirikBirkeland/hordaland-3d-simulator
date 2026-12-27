import {concrete,zinc,glass} from '../../../village/finishes.js'

const pine=0x374c41,trim=0x465c50,dark=0x1c2826,galvanized=0x969e9e

function warning(g){
 // The border and centre share edges to avoid overlapping decals.
 const yellow=0xeebd35,black=0x1d2524
 const inner=[[-.094,-.052,0],[.094,-.052,0],[0,.11,0]]
 const outer=[[-.116,-.064,0],[.116,-.064,0],[0,.135,0]]
 for(let i=0;i<3;i++){
  const j=(i+1)%3
  g.quad(outer[i],outer[j],inner[j],inner[i],black)
 }
 g.tri(...inner,yellow)
 const n=g.near(80)
 n.quad([.003,.068,.004],[-.023,.011,.004],[-.004,.011,.004],[.016,.068,.004],black)
 n.tri([-.004,.011,.004],[.021,.011,.004],[-.012,-.035,.004],black)
}

function door(g){
 const n=g.near(80)
 g.box(0,1.064,0,1.295,1.63,.028,dark)
 for(const s of [-1,1]){
  g.box(s*.321,1.063,.023,.627,1.596,.038,s>0?0x42584c:0x3c5246)
  g.box(s*.619,1.059,.043,.023,1.565,.016,trim)
  for(const y of [.445,1.62]){
   n.box(s*.614,y,.052,.093,.083,.009,pine)
   n.rod([s*.644,y-.055,.058],[s*.644,y+.055,.058],.015,galvanized,8)
   for(const d of [-1,1])n.rod([s*.586,y+d*.024,.056],[s*.586,y+d*.024,.062],.008,galvanized)
  }
 }
 g.box(.084,.941,.05,.076,.276,.024,dark)
 n.box(.084,.959,.077,.034,.163,.037,galvanized,0,-.1)
 n.rod([.084,.843,.059],[.084,.843,.074],.021,0xaf985e,10)
 n.box(.084,.843,.075,.019,.005,.004,dark)
 warning(g.local(-.296,1.246,.046))
}

function vents(g){
 const sheet=g.finish(zinc,[3.44,0,0],[0,2.1,0])
 g.box(0,1.064,0,1.716,1.63,.027,sheet(pine))
 for(const x of [-.424,.424]){
  for(const y of [.541,1.559]){
   g.box(x,y,.015,.664,.344,.018,dark)
   const n=g.near(80)
   for(let i=0;i<8;i++)n.box(x,y-.142+i*.041,.033,.638,.029,.037,trim,0,.52)
   g.box(x,y+.17,.031,.687,.019,.053,trim,0,.19)
  }
 }
}

// Small two-sided halteplass sign. Approach traffic sees the bus symbol,
// passengers on the verge see the route display at right angles to it.
function busPlate(g){
 const blue=0x135792,white=0xf1f2e6
 g.box(0,0,0,.405,.268,.024,galvanized)
 for(const angle of [0,Math.PI]){
  const p=g.local(0,0,0,angle)
  const rect=(x,y,z,w,h,c)=>p.quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],c)
  rect(-.2,-.13,.014,.4,.26,blue)
  for(const x of [-.188,.178])rect(x,-.116,.017,.01,.232,white)
  for(const y of [-.116,.106])rect(-.178,y,.017,.356,.01,white)
  p.quad([-.142,-.045,.018],[.145,-.045,.018],[.145,.062,.018],[-.134,.062,.018],white)
  const n=p.near(80)
  for(const x of [-.09,.09])n.rod([x,-.05,.014],[x,-.05,.02],.026,white,12)
  for(let i=0;i<5;i++)rect(-.121+i*.051,.008,.022,.042,.041,blue)
  rect(-.121,-.032,.022,.042,.04,blue)
 }
}

function timetable(g){
 g.box(0,1.382,.068,.347,.49,.063,0x525e62)
 g.box(0,1.382,.1,.319,.464,.01,glass(0xe9e7d9))
 const n=g.near(80)
 n.box(0,1.634,.081,.368,.024,.119,galvanized,0,.094)
 for(const y of [1.238,1.527]){
  n.rod([0,y-.016,0],[0,y+.016,0],.052,0x616b6b,10)
  n.box(.174,y,.074,.017,.052,.044,galvanized)
 }
 // Route 361. Abstract linework avoids publishing fictitious times.
 const ink=0x294554
 const line=(x,y,w,h,c)=>n.quad([x,y,.11],[x+w,y,.11],[x+w,y+h,.11],[x,y+h,.11],c)
 const digits=[[7,1,7,1,7],[7,4,7,5,7],[2,6,2,2,7]]
 digits.forEach((digit,i)=>digit.forEach((row,j)=>{
  for(let k=0;k<3;k++)if(row&(4>>k))line(-.132+.046*i+.011*k,1.578-.011*j,.011,.011,ink)
 }))
 line(.023,1.557,.108,.015,ink)
 line(-.134,1.513,.268,.008,0xb76a42)
 for(let i=0;i<16;i++){
  const y=1.481-i*.019
  for(let j=0;j<4;j++)line(-.134+j*.069,y,.036+.005*((i+3*j)%5),.007,i%6===0?ink:0x939a98)
 }
}

function busStop(site){
 // The stop is mapped at the road end. Assume the outbound shoulder,
 // leaving the turning area and the garage access clear.
 const road=site.roads.find(r=>r.id===628)
 if(!road)return
 const [u,v]=road.points.at(-2)
 const yaw=Math.atan2(u-site.x,v-site.z),s=Math.sin(yaw),c=Math.cos(yaw)
 const x=site.x+7.2*s-3.83*c,z=site.z+7.2*c+3.83*s
 if(site.clearance(x,z)<.94)return
 const g=site.g.local(x,site.height(x,z),z,yaw).near(180)
 const n=g.near(80)
 g.rod([0,-.28,0],[0,.104,0],.151,{layer:concrete,color:0x8a8b80},12)
 g.rod([0,.09,0],[0,.171,0],.084,0x5d6969,12)
 g.rod([0,.162,0],[0,2.305,0],.033,galvanized,12)
 for(const y of [.143,2.257]){
  n.rod([0,y-.015,0],[0,y+.015,0],.051,0x677376,10)
  n.rod([-.106,y,0],[.106,y,0],.012,0x60696b,6)
 }
 g.box(0,2.302,0,.295,.032,.067,0x555f61)
 busPlate(g.local(0,2.439,0))
 timetable(g.local(0,0,0,Math.PI/2))
}

// Mapped BKK cabinet, OSM way 1536043647. Local +Z faces the road end.
// A compact steel distribution kiosk is a representative exterior.
export function brEdge(site){
 busStop(site)
 const {height,x,z}=site
 const X=x-28.13,Z=z-23.32,yaw=Math.PI/2-.536
 const g=site.g.local(X,height(X,Z),Z,yaw)
 const slope=(u,v)=>height(X+u*g.c+v*g.s,Z-u*g.s+v*g.c)-g.y
 const top=Math.max(slope(-.73,-.95),slope(.73,-.95),slope(-.73,.95),slope(.73,.95))+.069
 const n=g.near(180)
 n.shadow(0,.011,0,2.01,2.41,.46,0,(slope(1,0)-slope(-1,0))/2,(slope(0,1)-slope(0,-1))/2)
 g.box(0,top-.25,0,1.46,.5,1.9,{layer:concrete,color:0x898a80})
 g.box(0,top+.025,0,1.405,.054,1.836,0x506058)
 g.box(0,1.064,0,1.35,1.681,1.776,dark)
 for(const s of [-1,1]){
  g.box(s*.673,1.057,0,.046,1.644,1.797,pine)
  n.box(s*.67,1.061,s*.89,.048,1.657,.055,trim)
  n.box(s*.67,1.061,-s*.89,.048,1.657,.055,trim)
  door(n.local(0,0,s*.883,s>0?0:Math.PI))
  vents(n.local(s*.695,0,0,s*Math.PI/2))
 }
 // Low double pitch with overhanging drip edge and lifting eyes.
 g.box(0,1.912,0,1.516,.088,1.94,0x343b3e)
 const detail=n.near(80)
 for(const s of [-1,1]){
  const a=s*.758,b=s*.97
  g.quad([a,1.956,b],[a,1.956,-b],[0,2.038,-b],[0,2.038,b],0x474e52)
  g.tri([-a,1.956,b],[a,1.956,b],[0,2.038,b],0x41484b)
  for(const t of [-1,1]){
   const x=s*.53,z=t*.721
   let last=[x-.038,1.95,z]
   for(let j=0;j<=6;j++){
    const angle=j*Math.PI/6,point=[x-.038*Math.cos(angle),1.994+.038*Math.sin(angle),z]
    detail.rod(last,point,.009,galvanized)
    last=point
   }
   detail.rod(last,[x+.038,1.95,z],.009,galvanized)
  }
 }
}
