import {section} from './registry.js'

const {min,max,abs,floor}=Math
const key=(i,j)=>i+j*65536
const cell=x=>floor(x/48)
const id=(x,z)=>key(cell(x),cell(z))
function insert(map,x,z,r,value){
 for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++){
  const k=key(i,j)
  if(!map.has(k))map.set(k,[])
  map.get(k).push(value)
 }
}

// A route station is measured along the same projected centreline as
// road paint, traffic signs, barriers and delineators.
function survey(road,height,protectedArea){
 const {s,width,mask,markers,signs}=section(road)
 const {points,ys}=road,length=s.at(-1)
 function sample(at,side=1,offset=0){
  let lo=0,hi=s.length-1
  while(lo+1<hi){
   const i=(lo+hi)>>1
   if(s[i]<=at)lo=i
   else hi=i
  }
  const [x,z]=points[lo],[X,Z]=points[hi],dx=X-x,dz=Z-z
  const inv=1/(Math.sqrt(dx*dx+dz*dz)||1)
  const tx=dx*inv,tz=dz*inv,nx=-tz*side,nz=tx*side
  const t=min(1,max(0,(at-s[lo])/(s[hi]-s[lo]||1)))
  const y=ys[lo]+t*(ys[hi]-ys[lo]),w=width[lo]+t*(width[hi]-width[lo])
  const u=x+t*dx+nx*(w+offset),v=z+t*dz+nz*(w+offset)
  const flags=mask[lo]|mask[hi]
  const blocked=at<16||at>length-16||!!(flags&1)||protectedArea(u,v)
  return {x:u,z:v,y,w,nx,nz,tx,tz,ref:road.refs?.[lo]??road.ref,
   ground:height(u,v),blocked,rail:!!(flags&(side>0?2:4))}
 }
 function hash(k,salt=0){
  let a=Math.imul(road.id,1597334677)^Math.imul(k,2654435761)^Math.imul(salt,2246822519)
  a=Math.imul(a^(a>>>16),0x7feb352d)
  a=Math.imul(a^(a>>>15),0x846ca68b)
  return ((a^(a>>>16))>>>0)/4294967296
 }
 const booked=signs.slice()
 function busy(at,side,r){
  return booked.some(b=>b.side===side&&abs(b.s-at)<r+b.r)
 }
 function place(at,side,r,kind,draw){
  booked.push({s:at,side,r,kind,draw})
 }
 // Don't cut a driveway or lay a boarding pad around a reflector post.
 function free(at,side,r){
  if(busy(at,side,r)||markers.some(m=>abs(m-side*at)<r+.4))return false
  for(const d of [-r,0,r]){
   const p=sample(at+d,side,1.5)
   if(p.blocked||p.rail||p.ground<.5)return false
  }
  return true
 }
 return {road,length,s,width,booked,sample,hash,busy,place,free,height}
}

function closest(span,x,z,limit,r){
 const {route,first,last}=span,{points}=route.road
 for(let i=first;i<last;i++){
  const [a,b]=points[i],[c,d]=points[i+1],dx=c-a,dz=d-b
  const t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  const u=x-a-t*dx,v=z-b-t*dz,dist=u*u+v*v
  if(!limit){
   if(dist<(r+max(route.width[i],route.width[i+1]))**2)return true
  }else if(dist<limit.dist){
   limit.dist=dist
   limit.route=route
   limit.index=i
   limit.s=route.s[i]+t*(route.s[i+1]-route.s[i])
   limit.side=v*dx>u*dz?1:-1
  }
 }
}

// Reserve hand-authored scenes before filling gaps between settlements.
// Buildings are tested as oriented rectangles including their eaves.
export function corridor(roads,height,destinations,homes){
 const exclusions=new Map(),buildings=new Map(),stretches=new Map(),clearing=new Map()
 function exclude(x,z,r){insert(exclusions,x,z,r+6,{x,z,r})}
 for(const pin of destinations)exclude(pin.x,pin.z,106)
 exclude(-2158,-2784,112) // Hosteland shopping area
 exclude(7780,-24087,106) // Brekkestranda hotel
 function protectedArea(x,z,r=0){
  const pins=exclusions.get(id(x,z))
  return !!pins&&pins.some(p=>(p.x-x)**2+(p.z-z)**2<(p.r+r)**2)
 }
 const settlements=new Map()
 for(const home of homes){
  const {x,z,w,d,yaw,kind}=home
  const c=Math.cos(yaw),s=Math.sin(yaw)
  insert(buildings,x,z,.5*Math.hypot(w,d)+6,{home,c,s})
  if(['farm','house','semidetached_house','cabin','apartments','school','retail'].includes(kind)){
   const k=key(floor(x/225),floor(z/225))
   if(!settlements.has(k))settlements.set(k,[])
   settlements.get(k).push(home)
  }
 }
 function settled(x,z){
  const i=floor(x/225),j=floor(z/225)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   const group=settlements.get(key(a,b))
   if(group&&group.some(h=>(h.x-x)**2+(h.z-z)**2<225**2))return true
  }
  return false
 }
 function clear(x,z,r=0,ignore){
  const k=id(x,z)
  if(protectedArea(x,z,r))return false
  const nearby=buildings.get(k)
  if(nearby)for(const {home,c,s} of nearby){
   if(home===ignore)continue
   const a=x-home.x,b=z-home.z
   if(abs(a*c-b*s)<home.w*.5+r+.6&&abs(a*s+b*c)<home.d*.5+r+.6)return false
  }
  const spans=stretches.get(k)
  return !spans||!spans.some(span=>closest(span,x,z,null,r))
 }
 const routes=[]
 for(const road of roads){
  if(!section(road))continue
  const route=survey(road,height,protectedArea)
  routes.push(Object.assign(route,{clear,settled}))
  const {points}=road
  for(let first=0;first<points.length-1;first+=5){
   const last=min(first+5,points.length-1)
   const [x,z]=points[first],[X,Z]=points[last]
   const pad=10+.5*(route.s[last]-route.s[first])
   insert(stretches,.5*(x+X),.5*(z+Z),pad,{route,first,last})
  }
 }
 function nearest({x,z}){
  const best={dist:36**2}
  for(let i=cell(x-36);i<=cell(x+36);i++)for(let j=cell(z-36);j<=cell(z+36);j++){
   const spans=stretches.get(key(i,j))
   if(spans)for(const span of spans)closest(span,x,z,best)
  }
  return best
 }
 // The tree generator consults only these small patches. It does not
 // depend on the order in which a rider loads or unloads road sections.
 function clearPatch(x,z,r){insert(clearing,x,z,r,{x,z,d:r*r})}
 function cleared(x,z){
  const list=clearing.get(id(x,z))
  return list?.some(a=>(x-a.x)**2+(z-a.z)**2<a.d)??false
 }
 return {routes,nearest,clearPatch,cleared}
}
