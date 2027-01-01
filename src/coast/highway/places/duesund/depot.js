import {scrub} from '../../../village/duesund/shoulders.js'
import {random} from '../../../../sites.js'
import {cars} from '../../../village/cars.js'
import {concrete,glass,wood} from '../../../village/finishes.js'
import {gable,windows} from '../hosteland/shop.js'

const white=0xe2e1d7,coal=0x242930,slate=0x373c42,blue=0x244364,steel=0x81898a
const slab={layer:concrete,color:0x8a8a84}

// Fensfjordvegen. The two adjoining outlines come from OSM ways
// 920039284 and 920039322. The detached store and fence are estimated
// from the road view. Local +Z faces Fv570, -X points to Hosteland.
function wing(g,w,d,h,rise,wall=white){
 g.box(0,-.53,0,w,1.06,d,slab)
 const boards=g.finish(wood,[0,3,0],[3.5,0,0])(wall)
 g.box(0,h/2,0,w,h,d,boards)
 for(const s of [-1,1]){
  const end=g.local(s*w/2,0,0,s*Math.PI/2)
  end.box(0,h/2,0,d,h,.035,end.finish(wood,[0,3,0],[3.5,0,0])(wall))
 }
 gable(g,w,d,h,rise,wall,wall===white?slate:coal)
 return g.local(0,0,d/2)
}

function garages(g){
 const office=wing(g.local(-23.5,0,1.25),20,11.5,6.45,2.14)
 for(const x of [-7.65,-2.88,2.95,7.72])windows(office,x,5.15,0,3.46,1.54,3,white)
 windows(g.local(-13.44,0,5.56,Math.PI/2),0,5.15,0,1.3,1.54,1,white)
 const doors=wing(g.local(-4.3,0,1.25),18.38,11.5,4.04,2.05)
 const store=wing(g.local(9.15,0,0),8.48,14,4.25,2.24)
 for(const [front,x,w,h,color] of [
  [office,-7.2,3.64,3.38,blue],[office,-2.6,3.64,3.38,blue],[office,4.8,4.22,3.63,blue],
  [doors,-6.7,3.66,3.35,blue],[doors,-2.3,3.66,3.35,blue],
  [doors,2.3,3.66,3.35,blue],[doors,6.7,3.66,3.35,blue],[store,0,5.68,3.53,0x834433]
 ]){
  const f=front.local(x,0,0),detail=f.near(175)
  f.box(0,h/2,.05,w+.19,h+.09,.12,white)
  f.box(0,h/2,.13,w,h,.05,color)
  for(let i=1;i<7;i++)detail.box(0,h*i/7,.163,w,.023,.02,coal)
  windows(f,0,h*.64,.165,w-.28,.56,5,coal)
 }
 office.box(.97,1.18,.09,1.22,2.36,.17,blue)
 windows(office,.97,1.53,.18,.89,1.14,1,coal)
 office.box(.97,2.68,.66,2.31,.13,1.52,steel,0,.16)
 // Light timber lean-to off the short end.
 const canopy=g.local(13.45,0,2.65,Math.PI/2)
 for(const x of [-2.48,2.48])canopy.box(x,1.41,2.9,.13,2.86,.13,0xa27b52)
 canopy.box(0,2.78,2.9,5.58,.2,.14,0x916d49)
 canopy.box(0,3.05,1.68,5.9,.13,3.57,steel,0,.14)
 const shed=g.local(27.8,.21,12.3,Math.PI/2)
 wing(shed,15.4,10.7,4.18,1.95,coal)
 const end=shed.local(-7.73,0,0,-Math.PI/2)
 for(const x of [-1.64,1.64]){
  end.box(x,3.24,.04,1.39,1.21,.095,0xb38d62)
  end.box(x,3.24,.093,1.19,1.05,.047,white)
  end.box(x,3.24,.125,1.04,.89,.032,glass(0x192329))
 }
 shed.box(0,1.76,5.4,5,3.52,.12,slate)
}

function boundary(g,l,r,y){
 const n=Math.ceil((r-l)/2.9),dx=(r-l)/n,wire=0x4e5a55
 const near=g.near(115)
 for(let i=0;i<=n;i++){
  const x=l+i*dx,h=y(x)
  g.rod([x,h-.35,0],[x,h+1.96,0],.036,steel,5)
  g.rod([x,h+1.95,0],[x,h+2.38,.29],.028,steel,5)
  if(i===n)break
  const k=y(x+dx)
  for(const [u,z] of [[.08,0],[1.91,0],[2.13,.12],[2.34,.26]]){
   g.rod([x,h+u,z],[x+dx,k+u,z],.012,wire,3)
  }
  // Each diagonal is a thin double-sided strip clipped at the posts.
  for(const sign of [-1,1])for(let j=-9;j<14;j++){
   const offset=j*dx/14,a=Math.max(0,offset),b=Math.min(dx,offset+1.83)
   if(b<=a)continue
   const p=(u,t)=>[x+u,h+(k-h)*u/dx+(sign>0?.08:1.91)+sign*(u-offset)+t,0]
   near.quad(p(a,0),p(b,0),p(b,.011),p(a,.011),wire)
  }
 }
}

export function depot(g,height,ctx){
 const yard=g.near(1300).local(450.5,49.96,-1332.6,-2.0309)
 garages(yard)
 const lot=yard.near(560)
 const level=(u,v)=>height(yard.x+yard.c*u+yard.s*v,yard.z-yard.s*u+yard.c*v)-yard.y
 // Follow the bank up to the road. Leave an entrance at the north end.
 const asphalt={layer:concrete,color:0x78797a}
 function pave(l,r,a,b){
  const point=(x,z)=>[x,level(x,z)+.05,z]
  for(let x=l;x<r;x+=2)for(let z=a;z<b;z+=2){
   const x1=Math.min(x+2,r),z1=Math.min(z+2,b)
   lot.quad(point(x,z),point(x,z1),point(x1,z1),point(x1,z),asphalt)
  }
 }
 pave(-42,36,6,28)
 pave(14,36,2,6)
 pave(-42,-33,28,33.65)
 boundary(lot.local(0,0,28),-33,36,x=>level(x,28))
 boundary(lot.local(-33,0,0,Math.PI/2),-28,-8,x=>level(-33,-x))
 boundary(lot.local(36,0,0,Math.PI/2),-28,-3,x=>level(36,-x))
 for(const x of [-32,-21,-10,1,12]){
  const y=level(x,26.9)
  lot.rod([x,y-.16,26.9],[x,y+3.1,26.9],.048,coal)
  lot.rod([x,y+2.85,26.9],[x,y+3.16,26.9],.124,white,8)
  lot.rod([x,y+3.16,26.9],[x,y+3.24,26.9],.35,steel,10)
 }
 const rand=random(920039284)
 // Broken patches of scrub at the wire, clearing the driveway and gate.
 for(const [start,end] of [[-27,-24],[-17,-12],[-6,-4],[2,11],[14,19],[23,33]]){
  for(let x=start;x<end;x+=.32+rand()*.5){
   const z=28.3+rand()*.78
   scrub(lot.local(x,level(x,z),z),rand,.75+rand()*2.42,true)
  }
 }
 const verge=lot.near(115)
 for(let i=0;i<1300;i++){
  const x=-32+rand()*68,z=28+rand()*3.55
  const grass=verge.local(x,level(x,z),z,rand()*6.28)
  for(let j=0;j<5;j++){
   const h=.07+rand()*.29
   grass.tri([-.025,-.04,0],[.025,-.04,0],[rand()*.32-.16,h,.13*rand()],
    j%2?0x899147:0x817647,[.55,.68,1.3])
  }
 }
 const van=yard.local(14.5,level(14.5,11.4)+.05,11.4,Math.PI)
 cars({g:g.near(380),ctx,parking:[{x:van.x,y:van.y,z:van.z,yaw:van.yaw,height}]})
 const lines=yard.near(300)
 for(const x of [-64,-28,8,44]){
  const h=level(x,30)
  lines.rod([x,h-.4,30],[x,h+7.8,30],.12,0x625247,8)
  if(x===44)continue
  const next=level(x+36,30)
  for(const high of [5.73,6.68,6.96,7.58]){
   const p=t=>[x+36*t,h+t*(next-h)+high-3*t*(1-t),30.12]
   for(let i=0;i<12;i++)lines.rod(p(i/12),p((i+1)/12),.021,coal,3)
  }
 }
}
