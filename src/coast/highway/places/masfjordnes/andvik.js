import {random} from '../../../../sites.js'
import {house} from '../../../village/house.js'
import {facade} from '../../../village/facade.js'
import {deck} from '../../../village/deck.js'
import {naust} from '../../../village/naust.js'
import {concrete,wood,zinc,tiles,glass} from '../../../village/finishes.js'
import {skiff} from '../trade/skiffs.js'
import {station} from './verge.js'

const {min,max,sin,cos,abs,hypot,PI}=Math
const stone=color=>({layer:concrete,color})
const red=0x913e34,white=0xe3e0d2,slate=0x454a4e,iron=0x343b3d

// OSM way IDs and fitted rectangles, © OpenStreetMap contributors, ODbL.
// FV5434 S2D1, Statens vegvesen 15 May 2025. The white building by the
// stream has tall divided lights and a slate-grey roof. Its use is unclear.
// 920038265 includes a narrower landward addition, built separately below.
const sites=[
 [920037984,'cabin',385.88,906.67,-1.066,8.75,7.32,2.75,1.92,0xc9c5ba,0x934940],
 [920037986,'boathouse',398.53,895.98,2.272,6.57,8.33,3.22,1.86,red,0x616361],
 [920037990,'house',409.92,907.47,-.457,9.12,7.82,3.08,2.47,white,0x77706e],
 [920037991,'boathouse',426.18,901.89,1.82,5.96,7.7,3.46,2.17,0xd7d5c8,0xa5a69c],
 [920037988,'boathouse',456.89,918.66,1.58,6.02,7.4,3.17,1.68,0x774436,0x4e5253],
 [920038265,'boathouse',859.59,1100.41,-1.772,5.97,10.6,3.05,2.65,white,0x845d4f],
 [920039608,'hall',884.16,1092.67,1.35,16.85,9.28,4.58,3.37,white,slate],
 [1534773559,'industrial',922.42,1123.19,-2.108,10.7,7.39,4.28,2.8,0xb3b2a9,0x595f56],
 [1534773560,'service',919.62,1113.5,-2.074,3.23,2.39,2.14,.44,0x595b55,iron],
 [920039046,'boathouse',934.08,1082.14,-2.799,7.4,10.59,3.04,3.32,0x9da397,0x414e4b],
 [920039104,'boathouse',941.81,1080.16,-2.807,6.5,9.32,3.19,3.03,0xa64142,0x574e47],
 [920039317,'boathouse',952.07,1078.18,-2.809,6.49,8.07,3.06,2.85,0xaeb0a4,0x514e45]
].map(([id,kind,x,z,yaw,w,d,h,rise,wall,roof])=>({
 id,kind,x,z,yaw,w,d,h,rise,wall,roof,c:cos(yaw),s:sin(yaw),
 levels:1,modern:false,trim:id===920039104?red:id===920039046?iron:white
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
   // Keep the entrance level, but expose the masonry under the east
   // gable and across the downhill face of the house.
   let pad=benches[p.id]
   if(p.kind==='house')pad-=mix(0,2.19,min(u*p.c-v*p.s-1.05,-front-1.06),2.75)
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

 const homes=lots.filter(p=>p.kind==='house'||p.kind==='cabin')
 house({...v,sites:homes})
 const cabin={...v,sites:homes.filter(p=>p.kind==='cabin')}
 for(const build of [facade,deck])build(cabin)
 naust(v)
 for(const p of lots){
  const f=v.g.local(p.x,p.y,p.z,p.yaw)
  if(p.kind==='house')whiteHouse(f,p,height)
  if(p.kind==='cabin')inletCabin(f,p)
  if(p.kind==='hall')hall(v,f,p)
  if(p.kind==='industrial'||p.kind==='service')plant(f,p)
  if(p.id===920038265)annex(f,p)
  if(p.kind==='boathouse'&&p.x>930)loft(f,p,height)
 }
 return lots
}

// The inner frames are narrow enough to disappear well before the openings.
function sash(g,x,y,w,h,n=2,m=3){
 const f=g.local(x,y,.048),mid=f.near(210)
 f.box(0,0,0,w+.14,h+.14,.098,white)
 f.quad([-w/2,-h/2,.058],[w/2,-h/2,.058],[w/2,h/2,.058],[-w/2,h/2,.058],
  glass(0x39444a),[.68,.68,1.18,1.18])
 for(let i=1;i<n;i++)mid.box(w*(i/n-.5),0,.074,.038,h,.036,white)
 for(let i=1;i<m;i++)mid.box(0,h*(i/m-.5),.074,w,.038,.036,white)
 mid.box(0,h/2+.08,.046,w+.27,.052,.17,white)
 mid.box(0,-h/2-.081,.04,w+.19,.057,.15,0xaaa99d)
}

function pitched(g,p,layer,trim){
 const {w,d,h,rise}=p,slope=rise*2/d,angle=Math.atan(slope)
 const run=d/2+.32,span=w+.58,length=run/cos(angle)
 for(const side of [-1,1]){
  const z=side*run/2,y=h+rise-run*slope/2
  const finish=g.finish(layer,[layer===tiles?4.4:2.71,0,0],[0,0,4.1*cos(angle)*side])
  g.box(0,y,z,span,.21,length,finish(p.roof),0,angle*side)
  g.box(0,h-.32*slope-.05,side*run,span,.14,.125,trim)
  for(const end of [-1,1]){
   g.box(end*span/2,y,z,.111,.237,length+.056,trim,0,angle*side)
  }
 }
 g.box(0,h+rise+.091,0,span+.15,.131,.28,p.roof)
}

function chimney(g,p,x,z,r){
 const base=p.h+p.rise-2*p.rise*(z+r/2)/p.d-.06
 const top=p.h+p.rise+.91
 g.box(x,(base+top)/2,z,r,top-base,r,stone(p.kind==='house'?0x756c65:white))
 g.box(x,top+.042,z,r+.107,.089,r+.107,iron)
 if(p.kind==='house'){
  for(const dx of [-.18,.18])g.near(210).box(x+dx,top+.17,z,.048,.22,.31,iron)
  g.box(x,top+.31,z,.78,.072,.72,iron)
 }
}

// The small projection on the south-east gable is part of way 920037984.
// Its roof line follows the lower of the two red gables visible at m223.
function inletCabin(g,p){
 pitched(g,p,tiles,iron)
 const f=g.local(p.w/2,0,.03,PI/2)
 const bottom=min(-.47,p.low-p.y-.25)
 f.box(0,(bottom+2.42)/2,.295,1.89,2.42-bottom,.63,p.wall)
 f.tri([-.945,2.42,.614],[.945,2.42,.614],[0,3.18,.614],p.wall)
 pitched(f.local(0,0,.295,PI/2),{w:.69,d:1.89,h:2.42,rise:.76,roof:p.roof},tiles,iron)
}

function gate(g,height){
 const x=399.4,z=913.17,dx=x-g.x,dz=z-g.z
 const f=g.near(210).local(dx*g.c-dz*g.s,height(x,z)-g.y,dx*g.s+dz*g.c,-g.yaw)
 for(const side of [-1,1]){
  const x=side*.813
  f.box(x,.343,0,.334,1.852,.34,stone(0x98917f))
  f.box(x,1.29,0,.397,.109,.395,stone(0x79756e))
 }
 for(const y of [.278,.825])f.box(0,y,0,1.291,.111,.079,white)
 f.box(0,.537,0,1.416,.092,.08,white,0,0,-.417)
 for(let i=-3;i<=3;i++){
  const x=i*.184
  f.box(x,.563,.062,.112,.921,.044,white)
  f.tri([x-.057,1.02,.085],[x+.057,1.02,.085],[x,1.082,.085],white)
 }
}

// At m243 the roadside entrance is a single glazed leaf between two tall
// sidelights. The east gable reveals a full masonry storey below the timber.
function whiteHouse(g,p,height){
 pitched(g,p,tiles,white)
 chimney(g,p,-.83,.62,.51)
 const front=g.local(-.37,0,p.d/2)
 front.box(0,1.063,.05,1.14,2.13,.126,white)
 sash(front.local(0,0,.095),0,1.46,.68,1.02,1,1)
 for(const side of [-1,1]){
  sash(front,side*.812,1.338,.326,1.225,1,4)
  front.near(90).box(side*3.63,2.01,.045,.137,.117,.057,0x88786b)
  const end=g.local(side*p.w/2,0,0,side*PI/2)
  for(const u of [-2.66,0,2.66])sash(end,u,1.61,.901,1.414,2,4)
  sash(end,0,3.89,1.232,.972,4,3)
  for(const u of side>0?[0]:[-1.43,1.43]){
   const f=end.local(u,0,.14)
   if(height(f.x,f.z)<p.y-1.8)sash(end.local(0,0,-.084),u,-1.04,.802,1.121)
  }
 }
 // Gate beside the pull-off at m233, between two capped masonry piers.
 gate(g,height)
 const mast=g.local(6.45,0,-4.68)
 const ground=height(mast.x,mast.z)-p.y
 mast.near(520).rod([0,ground-.25,0],[0,ground+7.72,0],.062,white)
 mast.near(210).box(0,ground+.035,0,.542,.238,.542,stone(0xb1ab9e))
 const back=g.local(0,0,-p.d/2,PI)
 for(const x of [-2.87,0,2.87])sash(back,x,1.6,1.08,1.42)
 const mid=front.near(210)
 for(let i=0;i<3;i++)mid.box(0,-.34-.091*i,.192+.31*i,2.59,.52-.1*i,.34,stone(0x948e80))
}

// Six tall, twelve-light windows face the meadow. Three flush roof lights
// sit below the white stack. Preserve the blank wall facing the road.
function hall(v,g,p){
 house({...v,sites:[{...p,kind:'house'}]})
 pitched(g,p,zinc,white)
 chimney(g,p,3.69,1.17,.56)
 for(const side of [-1,1]){
  const end=g.local(side*p.w/2,0,0,side*PI/2)
  sash(end,0,p.h+.958,1.09,1.44,3,3)
  for(const x of [-1.694,1.694])sash(end,x,p.h+.659,.86,.95)
  const face=g.local(0,0,side*p.d/2,side<0?PI:0)
  for(let i=-2.5;i<3;i++)sash(face,i*2.586,1.905,1.37,2.145,3,4)
 }
 // A broad shed dormer breaks the opposite roof plane above the entrance.
 const rear=g.local(0,0,-p.d/2,PI)
 rear.box(2.586,1.122,.065,1.053,2.251,.115,0xb9b5a9)
 rear.box(2.586,1.086,.126,.892,2.141,.065,white)
 const dormer=rear.local(0,p.h,.076)
 const paint=dormer.finish(wood,[0,3.72,0],[4.62,0,0])(white)
 dormer.box(0,.967,0,9.27,2.064,.165,paint)
 for(const side of [-1,1]){
  const x=side*4.63
  dormer.tri([x,-.12,.063],[x,2.028,.063],[x,3.36,-4.71],paint)
 }
 dormer.box(0,2.704,-2.182,9.73,.17,5.196,slate,0,.276)
 dormer.box(0,1.991,.316,9.76,.154,.102,white)
 for(const x of [-3.34,0,3.34])sash(dormer.local(0,0,.079),x,.991,1.439,1.217,3,1)
 const slope=2*p.rise/p.d
 for(const x of [-2.77,.36,3.49]){
  const z=2.84,y=p.h+p.rise-z*slope
  g.box(x,y+.158,z,.968,.118,1.346,iron,0,Math.atan(slope))
  g.box(x,y+.233,z,.824,.033,1.151,glass(0x647983),0,Math.atan(slope))
 }
}

// Concrete turbine hall and the smaller board-clad cabinet beside it.
// Local +X points toward the bridge and +Z toward the gravel approach.
function plant(g,p){
 const {w,d,h,rise}=p,small=p.kind==='service',depth=max(.62,p.y-p.low+.37)
 const body=small?g.finish(wood,[3.48,0,0],[0,2.42,0])(p.wall):stone(p.wall)
 g.box(0,-depth/2,0,w+.054,depth,d+.054,stone(0x797870))
 g.box(0,h/2,0,w,h,d,body)
 pitched(g,p,zinc,iron)
 for(const side of [-1,1]){
  const end=g.local(side*w/2,0,0,side*PI/2)
  end.tri([-d/2,h,0],[d/2,h,0],[0,h+rise,0],iron)
  if(small||side<0)continue
  sash(end,0,h-1.41,1.779,2.656,2,2)
  end.quad([-.96,h,.02],[.96,h,.02],[.96,h+rise*.74,.02],[0,h+rise,.02],stone(0x96958d))
  end.tri([-.96,h,.02],[0,h+rise,.02],[-.96,h+rise*.74,.02],stone(0x96958d))
 }
 if(small)return
 const f=g.local(0,0,d/2)
 f.box(-.34,2.007,.054,4.26,4.016,.12,0x777a73)
 for(let i=0;i<4;i++){
  const x=-.34+(i-1.5)*1.046
  f.box(x,2.002,.116,1.025,3.96,.102,0xb4b6b0)
  if(i<3)for(const y of [1.411,2.73])sash(f.local(0,0,.156),x,y,.477,1.04,1,1)
 }
 sash(f,4.151,2.139,.637,2.773,1,2)
 f.box(-3.69,1.102,.065,1.102,2.2,.145,0xc8c8bf)
 sash(f.local(0,0,.129),-3.69,1.464,.567,1.019,1,1)
 const mid=f.near(210)
 for(const y of [h+.143,h+.26])mid.box(0,y,-.061,w,.038,.052,iron)
 for(let i=-8;i<=8;i++)mid.box(i*.621,h+.136,-.061,.042,.33,.071,iron)
}

function annex(g,p){
 const f=g.local(.30,0,-p.d/2-.897)
 const base=min(p.low-p.y-.26,-.44)
 f.box(0,(base+2.62)/2,0,3.77,2.62-base,1.84,p.wall)
 pitched(f.local(0,0,0,PI/2),{w:1.86,d:3.77,h:2.62,rise:.85,roof:slate},zinc,white)
 const end=f.local(0,0,-.922,PI)
 end.tri([-1.886,2.62,0],[1.886,2.62,0],[0,3.47,0],white)
}

// Roadside access is at loft level, opposite the large doors on the water.
// Bridge the short bank cut with a solid landing back to the shoulder.
function loft(g,p,height){
 const grey=p.id===920039046,redBay=p.id===920039104
 const f=g.local(0,p.h-.18,-p.d/2,PI)
 const trim=redBay?white:iron,leaf=grey?0x98502a:redBay?white:0xb8b9ae
 f.box(0,1.032,.075,1.116,2.165,.108,trim)
 f.box(0,1.013,.144,.949,2.029,.06,leaf)
 // Horizontal laps on the road-facing gables, below the suspended
 // service connection and above the lower planked walls.
 const paint=f.finish(wood,[0,3.78,0],[4.15,0,0])
 f.tri([-p.w/2,.18,.035],[p.w/2,.18,.035],[0,.18+p.rise,.035],paint(p.wall))
 const close=f.near(90)
 if(grey){
  for(const y of [.31,.72,1.13,1.54])close.box(0,y,.184,.79,.323,.045,0xad6437)
  for(const x of [-.2,.2])close.tri([x-.15,1.73,.181],[x+.15,1.73,.181],[x,1.93,.181],iron)
  f.near(210).box(-1.161,1.3,.103,.603,.792,.177,iron)
  f.near(210).box(-1.161,1.3,.20,.508,.702,.027,white)
 }else if(redBay)close.box(0,.31,.184,.872,.17,.025,iron)
 close.box(.369,.94,.2,.128,.042,.063,iron)
 const len=4.36
 const bottom=min(p.low-f.y,-p.h)-.37
 const toe=f.local(0,0,len)
 const rise=height(toe.x,toe.z)-f.y+.11
 for(let i=0;i<8;i++){
  const z=(i+.5)*len/8
  const top=-.09+rise*z/len
  if(top<=bottom)continue
  f.near(380).box(0,(bottom+top)/2,z,1.31,top-bottom,len/8,stone(0x938e82))
 }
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

// Keep the gravel connections to the two yards clear.
function yard(g,height){
 gravel(g.near(380),height,t=>[919.7-7.22*t,1120.38-10.72*t,.56,2.58-.74*sin(t*PI)])
 gravel(g.near(380),height,t=>[888.7+t*(16.04-7.3*t),1094.5+t*(2.18+7.35*t),
  Math.atan2(16.04-14.6*t,2.18+14.7*t),2.94-.72*sin(t*PI)])
}

export function andvik({g,height,road}){
 const rng=random(7481)
 const lots=buildings(g,height,road)
 moorings(g,lots,height)
 yard(g,height)
 crossing(g,road)
 stream(g,height,rng)
 outcrops(g,road,height,rng)
}
