// The E39 sightline is dominated by open, pale ladder columns and low
// triangulated beams. This is a visual reconstruction; concealed machinery
// and wiring are representative. Coordinates in metres, +Z toward E39.
import {concrete,zinc,glass} from '../../../village/finishes.js'

const chalk=0xe1e2d9, alloy=0xb9c3c0, steel=0x899698, iron=0x4c5556, wire=0x686d69
const ceramic=0x62362c, enamel=0x945142, collar=0xacb9b7, sides=[-1,1]
const cast={layer:concrete,color:0xafa99d}
const upper=14.35
// Ten bays across the E39 frontage. Portal rhythm adapted from OpenStreetMap
// contributors, ways 728195737, 728195732 and 728195738.
const bays=10

export function yardSpans(width,depth){
 const n=bays,pitch=(width-2.4)/n
 return Array.from({length:n},(_,i)=>[-.28,0,.28].map(dx=>[
  (i+.5+dx-n/2)*pitch,upper,depth/2-3.5
 ]))
}

function mast(g,h,finial){
 g.box(0,.23,0,1.3,.54,1.24,cast)
 g.shadow(0,.016,0,2.1,1.96,.44)
 const mid=g.near(420),close=g.near(180)
 mid.box(0,.54,0,1.03,.095,.98,iron)
 const count=Math.round(h/1.38),step=(h-.54)/count
 for(const s of sides){
  for(const t of sides){
   g.box(.35*s,h/2+.34,.31*t,.119,h-.4,.119,s===t?chalk:0xced5cf)
   close.rod([s*.418,.57,t*.39],[s*.418,.69,t*.39],.041,steel)
  }
  for(let j=0;j<=count;j++){
   const y=.54+j*step
   g.box(0,y,s*.31,.715,.128,.098,chalk)
   mid.box(s*.35,y,0,.102,.113,.58,alloy)
   if(j<count){
    const k=j%2?.283:-.283
    mid.rod([s*.35,y,k],[s*.35,y+step,-k],.036,alloy,4)
   }
  }
 }
 g.box(0,h+.078,0,.87,.088,.79,alloy)
 if(finial){
  g.rod([0,h+.1,0],[0,h+2.7,0],.047,steel)
  mid.rod([0,h+2.7,0],[0,h+3.4,0],.023,iron)
 }
}

function truss(g,w){
 const mid=g.near(420),n=2*Math.ceil(w/1.38),step=w/n
 for(const s of sides){
  for(const f of sides)g.box(0,f*.315,s*.225,w,.083,.085,f>0?chalk:alloy)
  for(let j=0;j<n;j++){
   const x=j*step-w/2,k=j%2?.316:-.316
   mid.rod([x,k,s*.225],[x+step,-k,s*.225],.036,chalk,4)
   if(j%4===0)mid.box(x,0,s*.225,.07,.63,.066,alloy)
  }
 }
 for(let j=0;j<=n;j+=2)mid.box(j*step-w/2,-.31,0,.068,.075,.45,alloy)
}

// Sag on short cross-yard links, without spanning across the road.
function link(g,a,b,dip,thick=.027){
 let p=a
 const steps=dip>.4?9:5
 for(let i=1;i<=steps;i++){
  const t=i/steps,q=a.map((v,j)=>v+(b[j]-v)*t)
  q[1]-=4*dip*t*(1-t)
  g.rod(p,q,thick,wire,5)
  p=q
 }
}

// Alternating, stepped skirts give the fired porcelain a ribbed silhouette.
function stack(g,a,b,r,n,glass=false){
 const ring=g.near(180)
 const lerp=t=>a.map((v,i)=>v+(b[i]-v)*t)
 g.rod(a,b,r*.59,glass?0x668482:ceramic,7)
 for(let i=0;i<n;i++){
  const f=(i+.25)/n
  ring.rod(lerp(f),lerp(f+.34/n),r*(i%2?.86:1),glass?0x93b6a9:enamel,8)
 }
 for(const f of [0,.91])g.rod(lerp(f),lerp(f+.09),r*.85,collar,8)
}

function breaker(g){
 g.shadow(0,.016,0,2.15,2.5,.41)
 g.box(0,.14,0,1.39,.32,1.66,cast)
 for(const k of sides)g.box(0,1.32,.5*k,.19,2.1,.16,alloy)
 const near=g.near(180)
 near.rod([0,.45,-.49],[0,2.28,.49],.054,steel,4)
 g.box(0,1.42,.62,.74,.89,.51,0x798887)
 near.box(0,1.42,.89,.62,.76,.036,0x9eaba6)
 near.box(.22,1.44,.92,.05,.17,.033,iron)
 near.box(0,1.65,.914,.2,.11,.016,0xd3aa36)
 g.box(0,2.36,0,.52,.18,1.48,steel)
 stack(g,[0,2.45,0],[0,3.94,0],.23,10)
 g.rod([0,3.94,-.54],[0,3.94,.54],.255,collar,9)
 for(const k of sides){
  stack(g,[0,3.94,.41*k],[0,5.11,1.04*k],.187,9)
  near.box(0,5.11,1.04*k,.19,.16,.21,steel)
 }
}

function cabinet(g){
 g.shadow(0,.018,0,5.56,3.5,.46)
 g.box(0,.15,0,4.96,.36,2.95,cast)
 g.box(0,1.32,0,3.93,2.15,1.83,0x617473)
 g.box(0,2.45,0,4.12,.16,2.07,0x899792)
 g.rod([-1.62,2.97,-.61],[1.62,2.97,-.61],.34,0x84928f,12)
 for(const s of sides){
  g.box(s*1.16,2.7,-.61,.1,.65,.25,iron)
  for(let j=0;j<21;j++)g.box((j-10)*.17,1.29,s*1.015,.065,1.74,.48,0x82908d)
 }
 for(const x of [-1.18,0,1.18])stack(g,[x,2.53,.53],[x,3.69,.53],.139,9)
}

function apron(g,w,d){
 // Full slab with a shallow curb. Staggered service-channel lids break
 // up the broad strip of crushed stone visible from the hillside.
 g.box(0,-.37,0,w,.74,d,{layer:concrete,color:0x969588})
 const mid=g.near(420),near=g.near(180)
 for(const k of sides){
  mid.box(0,.05,k*(d/2-.1),w,.126,.2,cast)
  mid.box(k*(w/2-.1),.05,0,.2,.126,d-.4,cast)
 }
 const count=Math.ceil((w-2)/1.9),step=(w-2)/count
 for(const z of [-d*.16,d*.145]){
  mid.box(0,.011,z,w-2,.031,1.14,0x676d67)
  for(let j=0;j<count;j++)near.box((j+.5-count/2)*step,.029,z,step-.032,.032,1.03,cast)
 }
}

// OSM service cabin 728195708 and stepped workshop 920039200. Footprints
// follow the survey; openings and low zinc roofs are visual estimates.
function utility(f,w,d,h,bays){
 const shop=bays===4,mid=f.near(420),near=f.near(180)
 const plaster={layer:concrete,color:0xd1cec1},datum=d/2
 const sheet=f.finish(zinc,[1.82,0,0],[0,0,3.2])
 const face=f.local(0,0,datum)
 f.box(0,-.78,0,w+.12,2,d+.12,{layer:concrete,color:0x827f76})
 f.box(0,(h+.22)*.5,0,w,h-.22,d,plaster)
 f.box(0,h+.015,0,w+.34,.135,d+.36,iron)
 f.box(0,h+.108,0,w+.41,.083,d+.43,sheet(0xb2bdbd))
 for(const sign of sides){
  mid.rod([sign*(w/2-.14),.15,datum+.12],[sign*(w/2-.14),h,datum+.12],.061,steel,8)
  near.rod([sign*(w/2-.14),.15,datum+.12],[sign*(w/2-.14),.12,datum+.35],.067,iron,8)
 }
 const step=w/bays
 for(let i=0;i<bays;i++){
  const bay=face.local((i+.5-bays*.5)*step,0,0)
  const trim=bay.near(180)
  const roller=shop&&i>0
  const size=roller?3.99:1.47,high=roller?3.88:2.41
  bay.box(0,high/2+.12,.05,size+.21,high+.22,.13,iron)
  bay.box(0,high/2+.12,.122,size,high,.064,roller?0x798887:0x647372)
  if(roller){
   for(let j=1;j<13;j++)trim.box(0,.12+j*high/13,.16,size,.031,.039,iron)
   for(const x of [-1.34,-.45,.45,1.34])trim.box(x,2.56,.188,.79,.35,.046,glass(0x26393e))
  }else{
   trim.box(-.53,1.18,.197,.24,.048,.058,alloy)
   trim.box(0,1.76,.164,.29,.26,.031,0xc6a347)
   trim.box(0,.55,.167,1.1,.44,.053,iron)
   for(let j=0;j<5;j++)trim.box(0,.39+j*.081,.202,1.06,.035,.058,steel)
  }
  if(shop){
   mid.box((i+.5-bays*.5)*step,h-.51,datum+.08,step-.45,.61,.18,iron)
   for(const j of [-1,0,1])trim.box(j*1.45,h-.51,.185,1.4,.49,.048,glass(0x56686c))
  }
 }
}

function serviceBuildings(g,height){
 const shed=g.local(.51,0,-20.27,-.0008)
 utility(shed,10.4,3.5,3.12,3)
 const apron=g.local(26.43,0,-27.94)
 const dy=height?Math.max(0,height(apron.x,apron.z)-g.y):0
 const shop=g.local(26.43,dy,-32.39,.001)
 utility(shop.local(2.48,0,0),19.98,8.78,5.18,4)
 utility(shop.local(-9.99,0,.12),4.96,6.08,3.9,1)
}

export function yard(frame,width,depth,height){
 const g=frame.near(1300),mid=g.near(420)
 const spans=yardSpans(width,depth),n=spans.length,pitch=(width-2.4)/n
 const front=spans[0][0][2],back=2.5-depth/2,lower=7.6
 apron(g,width,depth)
 serviceBuildings(g,height)
 for(let i=0;i<=n;i++){
  const x=(i-n/2)*pitch
  // Shorter gaps between the high departure pairs expose the cliff beyond.
  const tallFront=i<=2||(i>=4&&i<=6),tallBack=tallFront||i>=9
  mast(g.local(x,0,front),(tallFront?upper:lower)+.38,tallFront&&i%2===0)
  // Clear-span the service cabin between the adjoining two supports.
  if(i!==5)mast(g.local(x,0,back),(tallBack?upper:lower)+.38,tallBack&&i%2===0)
  const junction=[0,1,4,7,10].includes(i)
  if(junction){
   const f=mid.local(x,0,0)
   for(const z of [-9,5])mast(f.local(0,0,z),lower+.38,false)
   truss(f.local(0,lower,(front+back)/2,Math.PI/2),front-back)
  }
  if(i===n)continue
  const cx=x+pitch/2
  const pair=i<2||i===4||i===5
  if(pair)truss(g.local(cx,upper,front),pitch)
  if(pair||i===9)truss(g.local(cx,upper,back),pitch)
  if(i===9)for(const [u] of spans[i]){
   stack(g,[u,upper,back+.21],[u,upper-.25,back+1.81],.142,12,true)
   link(g,[u,upper-.25,back+1.81],[u,lower-1.53,back],.27)
  }
  truss(g.local(cx,lower,back),pitch)
  truss(g.local(cx,lower,front),pitch)
  for(const z of [-9,5]){
   truss(mid.local(cx,lower,z),pitch)
   for(const dx of [-.28,0,.28]){
    const dz=z+dx*9,y=lower-1.25
    mid.rod([x,y,dz],[x+pitch,y,dz],.066,alloy,7)
    const end=[cx,y,dz]
    stack(mid,[cx,lower-.28,z],end,.128,9)
   }
  }
  for(const [u] of spans[i]){
   const bay=g.local(u,0,0)
   if(pair)stack(bay,[0,upper,front-.21],[0,upper-.29,front-1.78],.135,12,true)
   stack(bay,[0,lower-.31,back],[0,lower-1.53,back],.157,10)
   if(pair)link(bay,[0,upper-.29,front-1.78],[0,lower-1.53,back],1.18)
   breaker(mid.local(u,0,0))
   link(mid,[u,lower-1.53,back],[u,5.11,-1.04],.47)
   stack(mid,[u,lower-.29,front],[u,lower-1.48,front],.147,10)
   link(mid,[u,5.11,1.04],[u,lower-1.48,front],.51)
   if(pair)mid.rod([u,lower-1.48,front],[u,upper,front+.24],.033,wire)
  }
  if(i%2===0&&front>5.35)cabinet(mid.local(cx,0,back*.65))
 }
}
