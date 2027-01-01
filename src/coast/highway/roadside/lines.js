import {wood} from '../../village/finishes.js'
import {grid} from './grid.js'

const bark=[0x665747,0x786959,0x6e5c47,0x675948]
const steel=0x737e7f,iron=0x485255,wire=0x2b3031
const phases=[-1.13,0,1.13],bundle=[-.19]
const excluded=(p,main)=>p.blocked||(!main&&/^E\s?39$/.test(p.ref))

// Local +Z looks towards the carriageway. Keep the grain vertical around
// the whole taper and darken the treated wood where it enters the earth.
function pole(g,h,r,color){
 const at=(angle,y,width)=>[width*Math.cos(angle),y,width*Math.sin(angle)]
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,u=a-Math.PI/8,v=a+Math.PI/8
  const woodFace=g.finish(wood,[-4*Math.sin(a),0,4*Math.cos(a),(i+.5)/24],[0,3.2,0])(color)
  const l=at(u,.54,r),k=at(v,.54,r)
  g.quad(at(u,-.48,r+.005),l,k,at(v,-.48,r+.005),woodFace,[.26,.8,.8,.26])
  g.quad(l,at(u,h,r*.65),at(v,h,r*.65),k,woodFace,[.8,1,1,.8])
 }
}

// At motorcycle eye level the enamel plate and the folded steel boot on
// the cable descent distinguish a terminal from an intermediate support.
function fittings(g,p,end){
 const y=p.top-p.ground,near=g.near(100)
 if(p.main){
  pole(g,y-.36,.15,p.color)
  g.box(0,y-.4,0,.15,.143,2.72,steel)
  for(const z of [-1,1])g.rod([.063,y-1.35,0],[.063,y-.43,z],.036,iron,3)
  for(const z of phases){
   g.rod([0,y-.34,z],[0,y+.015,z],.066,0x607d7a,4)
   for(const h of [y-.21,y-.11]){
    near.quad([-.105,h,z],[0,h,z-.105],[.105,h,z],[0,h,z+.105],0x879a90)
   }
   if(end){
    // Take each lead round the arm and into its own slot behind the boot.
    const elbow=[.2,y-.18,z],drop=[.17,y-1.33,z*.062]
    g.rod([0,y,z],elbow,.022,wire,3)
    g.rod(elbow,drop,.022,wire,3)
    g.rod(drop,[.17,2.19,z*.062],.022,wire,3)
   }
  }
 }else{
  pole(g,y+.32,.128,p.color)
  near.rod([0,y+.286,0],[0,y+.334,0],.094,iron,8)
  // Through-bolt, bent suspension hook and black insulated clamp.
  near.rod([0,y+.114,-.11],[0,y+.114,.196],.019,steel,4)
  near.rod([0,y+.114,.19],[0,y+.012,.19],.018,steel,4)
  g.box(0,y,.19,.177,.073,.081,wire)
  if(end)g.rod([0,y,.19],[0,2.19,.174],.032,wire,4)
 }
 if(end){
  const x=p.main ? .17 : 0,z=p.main ? 0 : .174,d=p.main ? .248 : .14
  g.box(x,1,z,.132,2.44,d,steel)
  for(const h of [.41,2.03])near.box(x,h,z,.147,.034,d+.015,iron)
 }
 const z=p.main ? .143 : end ? .248 : .122
 near.quad([-.073,1.67,z],[.073,1.67,z],[.073,1.84,z],[-.073,1.84,z],0xd8d5bf)
 if(p.main){
  near.tri([-.068,1.697,z+.005],[.068,1.697,z+.005],[0,1.826,z+.005],wire)
  near.tri([-.054,1.705,z+.009],[.054,1.705,z+.009],[0,1.808,z+.009],0xe6bb44)
  near.tri([.009,1.78,z+.013],[-.02,1.73,z+.013],[.01,1.74,z+.013],wire)
  near.tri([-.012,1.74,z+.013],[.014,1.714,z+.013],[.007,1.747,z+.013],wire)
 }else{
  for(const [h,w] of [[1.782,.055],[1.724,.038]]){
   near.quad([-w,h,z+.005],[w,h,z+.005],[w,h+.016,z+.005],[-w,h+.016,z+.005],iron)
  }
 }
}

function sag(a,b){
 const d2=(a.x-b.x)**2+(a.z-b.z)**2
 return a.main ? .0002*d2+.12 : .00067*d2
}

// The supports follow the verge, but the cable in plan is a straight
// chord. Check the entire crossarm width on the inside of a bend.
function link(site,a,b){
 if(!a||!b||a.side!==b.side||a.main!==b.main)return false
 const dip=sag(a,b),steps=Math.ceil((b.s-a.s)/2.6)
 for(let n=1;n<steps;n++){
  const t=n/steps,k=1-t,x=k*a.x+t*b.x,z=k*a.z+t*b.z
  if(excluded(site.sample(k*a.s+t*b.s,a.side),a.main)||!site.clear(x,z,a.main?2.25:1.3))return false
  const y=k*a.top+t*b.top-4*t*k*dip
  if(y<site.height(x,z)+(a.main?7.5:5.5))return false
 }
 return true
}

// Continuous triangular sleeves leave no open joints in the sagging wire.
function span(g,a,b){
 const dip=sag(a,b),r=a.main ? .018 : .026
 const steps=Math.ceil(4+3*dip)
 for(const u of a.main?phases:bundle){
  let prior
  for(let i=0;i<=steps;i++){
   const t=i/steps,k=1-t,y=k*a.top+t*b.top-4*t*k*dip
   const nx=k*a.nx+t*b.nx,nz=k*a.nz+t*b.nz
   const x=k*a.x+t*b.x+u*nx,z=k*a.z+t*b.z+u*nz
   const ring=[[x,y+r,z],[x+.87*r*nx,y-.5*r,z+.87*r*nz],[x-.87*r*nx,y-.5*r,z-.87*r*nz]]
   if(prior)for(let j=0;j<3;j++){
    const m=(j+1)%3
    g.quad(prior[j],prior[m],ring[m],ring[j],wire)
   }
   prior=ring
  }
 }
}

function candidate(site,i,s,routes){
 const {hash}=site,group=Math.floor(i/17)
 const route=routes?.find(([a,b])=>a<=s&&s<=b)
 // Mapped distribution corridors take priority over inferred single
 // overhead services. Keep the latter close to houses and off trunk roads.
 if(!route&&(site.road.kind==='trunk'||hash(group,821)>.66))return
 const side=route?.[2]??(hash(group,822)<.5?-1:1)
 const offset=(route?3.56:2.91)+.39*hash(i,823)
 // Keep the service pole off the gravel entrance at the Duesund farm.
 if(site.road.id===500&&side===1&&s>81&&s<97)s=78
 const p=site.sample(s,side,offset)
 if(excluded(p,route)||p.ground<1||Math.abs(p.ground-p.y)>2.45||site.busy(s,side,1.6))return
 if(!route&&!site.settled(p.x,p.z))return
 if(!site.clear(p.x,p.z,route?2.25:1.3))return
 const top=Math.max(p.ground,p.y-.32)+(route?10.8:6.93)+.3*hash(i,824)
 return {...p,top,side,s,main:!!route,color:bark[Math.floor(4*hash(i,825))]}
}

export function lines(site){
 const {start,end,g,hash}=site,routes=grid[site.road.id],points=[]
 // Two neighbouring stations plus the 14 m reservation margin fit in
 // the 74 m overlap. Evaluate them all before making any reservations.
 const first=Math.floor((start-74)/27),last=Math.floor((end+74)/27)
 for(let i=first;i<=last;i++){
  const s=(i+.5)*27+4*hash(i,820)-2
  points.push(s>=start-74&&s<=end+74&&s>=0&&s<site.length?candidate(site,i,s,routes):null)
 }
 const joins=points.map((a,i)=>link(site,a,points[i+1]))
 // A distribution line can skip alternate supports on open, straight
 // stretches. Reinstate them on tight curves and over rising ground.
 const skip=points.map((a,i)=>a?.main&&(first+i)%2&&joins[i-1]&&joins[i]&&link(site,points[i-1],points[i+1]))
 for(let i=0;i<points.length;i++){
  const p=points[i]
  if(!p||p.s<start-14||p.s>end+14||skip[i])continue
  const before=joins[i-1]&&(joins[i-2]||joins[i])
  const after=joins[i]&&(joins[i-1]||joins[i+1])
  if(!before&&!after)continue
  site.reserve(p.s,p.side,1)
  if(p.s<start||p.s>=end)continue
  fittings(g.local(p.x,p.ground,p.z,Math.atan2(-p.nx,-p.nz)),p,!before||!after)
  if(after)span(g,p,points[i+(skip[i+1]?2:1)])
 }
}
