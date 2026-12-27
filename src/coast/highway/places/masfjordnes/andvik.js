import {random} from '../../../../sites.js'
import {house} from '../../../village/house.js'
import {facade} from '../../../village/facade.js'
import {roof} from '../../../village/roof.js'
import {deck} from '../../../village/deck.js'
import {outbuild} from '../../../village/outbuild.js'
import {naust} from '../../../village/naust.js'
import {concrete,wood} from '../../../village/finishes.js'
import {skiff} from '../trade/skiffs.js'
import {station} from './verge.js'

const {min,max,sin,cos,abs,hypot,PI}=Math
const stone=color=>({layer:concrete,color})
const red=0x913e34,white=0xe3e0d2,slate=0x454a4e,iron=0x343b3d

// OSM way IDs and fitted rectangles, © OpenStreetMap contributors, ODbL.
// Trim the two adjoining eaves east of the stream. The unlabeled volume
// west of the bridge is treated as a workshop. Finishes are illustrative.
const sites=[
 [920037984,'cabin',386.03,906.94,-1.067,9.2,7.2,3.06,2.28,0x634b3e,slate],
 [920037986,'boathouse',398.53,895.98,2.272,6.57,8.33,3.22,1.86,red,0x616361],
 [920037990,'house',409.92,907.47,-.457,9.1,7.7,5.36,2.62,white,0x944f3d],
 [920037991,'boathouse',426.18,901.89,1.82,5.96,7.7,3.46,2.17,0xb5aea1,slate],
 [920037988,'boathouse',456.89,918.66,1.58,6.02,7.4,3.17,1.68,0x774436,0x4e5253],
 [920038265,'boathouse',860.48,1100.59,-1.772,5.97,12.4,3.62,1.95,0x99382b,slate],
 [920039608,'warehouse',884.16,1092.67,1.35,16.85,9.28,4.46,2.04,0xbcb5a3,slate],
 [1534773559,'industrial',922.42,1123.19,-2.108,10.7,7.39,4.91,1.22,0x675a4c,iron],
 [1534773560,'service',919.62,1113.5,-2.074,3.23,2.39,2.55,.11,0x50524c,iron],
 [920039046,'boathouse',934.08,1082.14,-2.799,7.4,10.59,3.92,2.03,red,0x585d60],
 [920039104,'boathouse',941.81,1080.16,-2.807,6.5,9.32,3.32,1.92,0xd7cfb7,0x703d35],
 [920039317,'boathouse',952.07,1078.18,-2.809,6.49,8.07,3.71,1.67,0x81362b,slate]
].map(([id,kind,x,z,yaw,w,d,h,rise,wall,roof])=>({
 id,kind,x,z,yaw,w,d,h,rise,wall,roof,c:cos(yaw),s:sin(yaw),
 levels:kind==='house'?2:1,modern:kind==='cabin',trim:wall===white?0x5b665d:white
}))

// Sandneselva crosses below OSM way 608336224, 9.74 m between abutments.
// Positive t runs downstream. The bed and bends between the power station
// and the fjord are fitted to the relief, as are the small slips.
const cx=928.2,cz=1099.8,angle=Math.atan2(9.2,-3.2),C=cos(angle),S=sin(angle)
const bend=t=>sin(t*.26)*min(1,abs(t)*.057)
const level=t=>1.83-t*(t>0?.072:.094)+.012*max(0,-t-20)**2
function mix(a,b,d,r){
 const t=min(1,max(0,d/r))
 return a+(b-a)*t*t*(3-2*t)
}
export function eastClearance(x,z){
 if(x<367||x>973||z<867||z>1146)return false
 if(x>885&&x<949&&z>1082&&z<1136)return true
 for(const p of sites){
  const u=x-p.x,v=z-p.z
  if(abs(u*p.c-v*p.s)<p.w/2+4&&abs(v*p.c+u*p.s)<p.d/2+5)return true
 }
 return false
}
const benches={920037984:5.54,920037990:8.81,920039608:2.64,1534773559:6.35,1534773560:5.42}
export function gradeEast(x,z,h,d){
 if(d<=4.4||x<367||x>980||z<863||z>1155||(x>490&&x<831))return h
 const initial=h
 for(const p of sites){
  const u=x-p.x,v=z-p.z
  const side=abs(u*p.c-v*p.s)-p.w/2,front=v*p.c+u*p.s-p.d/2
  if(p.kind!=='boathouse'){
   const pad=benches[p.id]
   const edge=max(side,-front-p.d,front)-1.1
   if(pad&&edge<4)h=mix(pad,h,edge,4)
   continue
  }
  // Ease out along the launch channel. Leave the submerged slope intact.
  const edge=max(side-1.15,-front-p.d-1.1,front-12)
  if(edge<5.5)h=min(h,mix(mix(.9,-2.3,front+4,6),h,edge,5.5))
 }
 // The smoothed horizon otherwise closes the western inlet with a low bar.
 const inlet=max(abs(x-846-.25*(z-1090))-4.6,z-1097.9,1076-z)
 if(inlet<4)h=min(h,mix(-1.94,h,inlet,4))
 const t=C*(x-cx)-S*(z-cz),s=S*(x-cx)+C*(z-cz)-bend(t)
 const bank=max(abs(s)-1.88,-t-26,t-28)
 if(bank<4)h=mix(level(t)-.44,h,bank,4)
 return mix(initial,h,d-4.4,2.04)
}

function buildings(g,height,road){
 const lots=sites.map(p=>{
  const samples=[]
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const x=p.x+p.c*i*p.w/4+p.s*j*p.d/4
   const z=p.z-p.s*i*p.w/4+p.c*j*p.d/4
   samples.push(height(x,z))
  }
  const low=min(...samples),high=max(...samples)
  const y=max(high+(p.kind==='boathouse'?.14:.22),1.3)
  return {...p,low,y}
 })
 // These are outside the walkable Duesund tile. Keep the porch and
 // landing records local instead of registering remote collision decks.
 const v={g:g.near(1100),height,sites:lots,roads:[road],ctx:{terrain:{height},blocks:[],decks:[]}}
 for(const build of [house,facade,roof,deck,outbuild,naust])build(v)
 // The white house sits below its verge. Its steps rise away from the
 // entrance while the standard cabin porch descends toward the water.
 const p=lots.find(s=>s.kind==='house')
 const f=g.near(210).local(p.x,p.y,p.z,p.yaw).local(p.doorX,0,p.d/2)
 const step=stone(0xa4a093)
 f.box(0,-.2,.422,1.53,.373,.862,step)
 for(let i=1;i<=10;i++)f.box(0,i*.147-.235,.667+.355*i,1.46,.47,.36,step)
 for(const side of [-1,1]){
  const x=side*.682
  for(const i of [0,5,10])f.box(x,.375+.147*i,.82+.355*i,.091,1.11,.091,p.trim)
  for(const h of [.49,.942])f.box(x,h+.735,2.595,.095,.072,4.01,p.trim,0,-Math.atan2(.147,.355))
 }
 return lots
}

// Slab fragments with a common dip but broken edges. Anchor every corner
// separately so the rear of the ledge disappears into the bank.
function rock(g,height,x,z,r,yaw,rng){
 const floor=height(x,z),paint=stone([0x606061,0x6a6d69,0x76736a,0x515458][Math.floor(rng()*4)])
 const cap=stone(rng()<.42?0x8a8a77:0x78796f)
 const w=r*(.41+.16*rng()),h=r*(.38+.42*rng())
 const low=[],high=[]
 for(let i=0;i<6;i++){
  const a=PI*(i+rng()*.33)/3,u=w*cos(a),v=r*sin(a)
  const dx=u*cos(yaw)+v*sin(yaw),dz=v*cos(yaw)-u*sin(yaw)
  low.push([x+dx,height(x+dx,z+dz)-.32*r,z+dz])
  high.push([x+.84*dx,floor+h+.23*u-.14*v,z+.84*dz])
 }
 for(let i=0;i<6;i++){
  const j=(i+1)%6
  g.quad(low[i],low[j],high[j],high[i],paint,[.37,.49,1,.82])
  if(i>0&&i<5)g.tri(high[0],high[i],high[j],cap)
 }
}

function stream(g,height,rng){
 const water=g.near(460),near=g.near(210)
 const at=(t,a)=>{
  const s=bend(t)+a
  return [cx+C*t+S*s,cz-S*t+C*s]
 }
 // The sill at each mouth spans the narrow, graded shoulder. Continue
 // through the cobble bed until the surface falls beneath the fjord.
 for(const side of [-1,1]){
  let prev
  for(let i=0;i<=64;i++){
   const t=side*(5.72+i*(side<0?.38:.356)),width=1.85+.24*sin(t*1.37)+rng()*.21
   const rim=max(0,(-t-27)*.34)
   const y=max(level(t),side>0?2.83-(t-5.72)*.821:0)-rim
   const row=[-1.38,-1,-.61,.5,1,1.38].map(a=>{
    const [x,z]=at(t,width*a)
    if(abs(a)>1)return [x,height(x,z)-.34,z]
    return [x,max(y,height(x,z)+.11-rim),z]
   })
   if(prev)for(let k=0;k<5;k++){
    const col=[0x545754,0x5c7870,0x476563,0x547173,0x575951][k]
    water.quad(prev[k],prev[k+1],row[k+1],row[k],col)
    if(k>0&&k<4&&rng()<.34){
     const [x,h,z]=row[k],q=prev[k],p=row[k+1]
     near.tri([x,h+.02,z],[q[0],q[1]+.019,q[2]],[x+(p[0]-x)*.25,h+.017+(p[1]-h)*.25,z+(p[2]-z)*.25],0x95ac9f)
    }
   }
   prev=row
   if(i%2===0&&abs(t)>7)for(const a of [-1,1]){
    const [x,z]=at(t,a*(width-.43+1.32*rng()))
    rock(near,height,x,z,.24+rng()*1.2,.2+rng(),rng)
   }
  }
 }
 for(let i=0;i<14;i++){
  const [x,z]=at(-26-4*rng(),5.6*(rng()-.5))
  rock(water,height,x,z,.9+1.38*rng(),rng(),rng)
 }
}

function crossing(g,road){
 const centre=737.64,half=4.87
 const {x,y,z}=station(road,centre),bridge=g.near(520).local(x,y,z,angle)
 const pitch=Math.atan2(station(road,centre-half).y-station(road,centre+half).y,half*2)
 const rail=road.w*.5+.51
 const block=stone(0x8a887f)
 for(const side of [-1,1]){
  const f=bridge.local(side*rail,0,0),mid=f.near(210),close=f.near(90)
  f.box(0,-.167,0,.67,.694,9.77,block,0,pitch)
  f.box(0,.178,0,.69,.062,9.79,stone(0xb1aea2),0,pitch)
  for(let i=-3;i<=3;i++){
   const u=i*1.55,h=-u*Math.tan(pitch)
   mid.box(0,h+.642,u,.108,.94,.125,0x7c8788)
   close.box(0,h+.228,u,.222,.051,.207,0x4d5557,0,pitch)
   close.box(-side*.065,h+.879,u,.034,.118,.08,0xdfddd0)
  }
  for(const h of [.47,.74,1.119])mid.box(0,h,0,.127,h===1.119?.098:.068,9.53,0x939c9c,0,pitch)
  // Wing walls lead down to a shaded cast-concrete outlet. Its mouth
  // sits outside the asphalt skirt and spans the filled road shoulder.
  f.box(side*1.29,-.56,0,2.93,.342,5.66,block,0,pitch)
  f.box(side*2.46,-2.05,0,.164,2.81,4.93,0x252d2c)
  for(const end of [-1,1]){
   f.box(side*1.31,-2.04,end*2.62,2.91,2.92,.32,block)
   f.box(side*2.97,-1.83,end*3.03,1.49,2.72,.3,stone(0x73746a),-side*end*.55)
  }
 }
}

function outcrops(g,road,height,rng){
 const mid=g.near(380),near=g.near(180)
 for(const [from,to] of [[257,315],[358,393],[604,640],[862,978],[1218,1254],
   [1420,1458],[1640,1678],[1842,2036],[2182,2201],[2270,2323]]){
  for(let s=from;s<to;s+=1+rng()*3){
   const radius=1.3+2*rng()
   const p=station(road,s,-6.1-radius*.62)
   if(height(p.x,p.z)<p.y+1.36)continue
   rock(mid,height,p.x,p.z,radius,p.yaw+.29*rng(),rng)
   for(let i=0;i<4;i++){
    const q=station(road,s+3*rng(),-4.32-rng()*1.48)
    rock(near,height,q.x,q.z,.18+.69*rng(),q.yaw+.61*rng(),rng)
   }
  }
 }
}

function moorings(g,lots,height){
 for(const [id,side,n] of [[920037986,1,1],[920038265,-1,3],[920039104,1,2]]){
  const {x,z,y,yaw,w,d,c,s}=lots.find(p=>p.id===id)
  const u=side*(w/2-.81),f=d/2+1.135
  const at=(a,b)=>height(x+c*a+s*b,z-s*a+c*b)
  if(at(u,f+4)>.1||at(u-1.88*side,f+5)>-.55)continue
  const jetty=g.near(500).local(x,0,z,yaw).local(u,0,f)
  const timber=jetty.finish(wood,[0,0,3.12],[2.84,0,0])(0xa0917d)
  const mid=jetty.near(210),detail=jetty.near(90)
  const drop=y-.47
  const length=hypot(4,drop),tilt=Math.atan2(drop,4)
  jetty.box(0,.369+drop/2,2,1.11,.16,length,timber,0,tilt)
  jetty.box(0,.17,7.14,1.35,.33,6.28,iron)
  jetty.box(0,.385,7.14,1.46,.108,6.28,timber)
  for(const side of [-1,1]){
   mid.box(side*.56,.411+drop/2,2,.073,.23,length,0x8c928d,0,tilt)
   mid.box(side*.696,.311,7.14,.096,.133,6.31,0x7f6c58)
   for(const b of [4.8,9.39]){
    detail.box(side*.59,.481,b,.076,.13,.081,iron)
    detail.box(side*.59,.548,b,.098,.047,.292,0x8c948e)
   }
  }
  const lengthBoat=4.17+.22*n
  skiff(jetty.local(-1.94*side,0,4.57),lengthBoat,n)
  for(const [a,b] of [[4.8,4.81],[9.39,4.23+lengthBoat]]){
   mid.rod([-side*.59,.55,a],[-side*(a<5?1.21:1.65),a<5?.52:.76,b],.018,0x9c8d72)
  }
 }
}

function gravel(g,height,track){
 let prev
 for(let i=0;i<=18;i++){
  const [x,z,yaw,span]=track(i/18)
  const row=[-1,-.76,-.33,.36,.73,1].map(a=>{
   const X=x+a*cos(yaw)*span,Z=z-a*sin(yaw)*span
   return [X,height(X,Z)+.049,Z]
  })
  if(prev)for(let j=0;j<5;j++){
   g.quad(prev[j],prev[j+1],row[j+1],row[j],stone(j%2?0x8e897e:0x9f998e))
  }
  prev=row
 }
}

// The sloping forecourts end at the shoulders. The turbine-house vents
// face the watercourse. Outside the workshop a pair of trestles supports
// a stack of planks, with ribbed plastic tubs against the wall.
function yard(g,height,lots){
 const p=lots.find(s=>s.id===1534773559)
 const f=g.near(210).local(p.x,p.y,p.z,p.yaw)
 for(const side of [-1,1]){
  const end=f.local(side*p.w/2,0,0,side*PI/2)
  end.box(0,.84,.052,3.83,1.23,.136,iron)
  for(let j=0;j<8;j++)end.near(90).box(0,.322+j*.15,.156,3.68,.087,.175,0x555d5d,0,-.32)
 }
 gravel(g.near(380),height,t=>[919.7-7.22*t,1120.38-10.72*t,.56,2.58-.74*sin(t*PI)])
 gravel(g.near(380),height,t=>[888.7+t*(16.04-7.3*t),1094.5+t*(2.18+7.35*t),
  Math.atan2(16.04-14.6*t,2.18+14.7*t),2.94-.72*sin(t*PI)])
 const q=lots.find(s=>s.id===920039608)
 const shed=g.near(210).local(q.x,q.y,q.z,q.yaw).local(0,0,q.d/2+.76)
 const timber=shed.finish(wood,[0,0,2.4],[3.4,0,0])
 for(const u of [-7.16,-4.56]){
  shed.box(u,.55,0,.122,.131,1.01,timber(0x8e7965))
  for(const side of [-1,1])shed.box(u,.104,side*.322,.092,1.06,.097,0x665745,0,side*.31)
 }
 for(let i=0;i<6;i++){
  shed.box(-5.93+i*.036,.66+i*.08,0,4.08-i*.055,.077,.77,timber(i%2?0xb09c7f:0xbca68a))
 }
 for(let i=0;i<3;i++){
  const x=3.89+i*1.28
  shed.box(x,.137,0,1.14,.77,.96,i===0?0x426379:0x6c8384)
  shed.box(x,.538,0,1.19,.085,1.025,0x97a9a6)
  shed.box(x,.58,0,1.06,.018,.87,0x2d3839)
  for(let j=-2;j<=2;j++)shed.near(90).box(x+.225*j,.161,.498,.043,.647,.05,0x4e666c)
 }
}

export function andvik({g,height,road}){
 const rng=random(7481)
 const lots=buildings(g,height,road)
 moorings(g,lots,height)
 yard(g,height,lots)
 crossing(g,road)
 stream(g,height,rng)
 outcrops(g,road,height,rng)
}
