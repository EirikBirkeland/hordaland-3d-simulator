import {zones} from './zones.js'
import {airtime} from './airtime.js'
import {groundPose,tyreHeight} from './ground.js'
import {routes} from './routes.js'
import {southLink} from './ferry.js'
import {section} from '../highway/roadside/registry.js'

// Distances in metres, heading clockwise from north. Follow the actual
// pavement sections, including the bridge deck heights above the sound.
const {sin,cos,hypot,atan2,abs,min,max,exp,sqrt,PI}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const mix=(a,b,t)=>a+t*(b-a)
const delta=x=>atan2(sin(x),cos(x))
export const top=1200/3.6
const redline=[100,160,238,335,456,1230]
const sixth=.97*redline[4]/3.6
// Retain the original acceleration through fifth. The tall sixth covers
// the rest of the range with progressively less thrust at high speed.
export function acceleration(v,nitro=false){
 const base=9.6-6.1*(min(v,sixth)/(600/3.6))**2
 return (nitro?3:1)*(base-2.8*max(0,(v-sixth)/(top-sixth))**2)
}
const main=[114,7,115,23,6,5,4,25,500,501,502]

export function transmission(bike){
 const kmh=bike.speed*3.6
 if(bike.gear<6&&kmh>redline[bike.gear-1]*.97)bike.gear++
 if(bike.gear>1&&kmh<redline[bike.gear-2]*.78)bike.gear--
 bike.rpm=max(1300,Math.round(14200*kmh/redline[bike.gear-1]))
}

export function roadNetwork(roads,terrain,destinations=[],cityHeight){
 if(roads.some(r=>r.id===440)&&!roads.some(r=>r.id===443))roads=roads.concat(southLink)
 const segments=[],grid=new Map()
 const route=[],paths={Hosteland:route},ends={}
 const cell=x=>Math.floor(x/32)
 const key=(x,z)=>x+65536*z
 let distance=0,fork=Infinity
 const byId=new Map(roads.map(r=>[r.id,r]))
 const apron=section(byId.get(663))?.apron

 for(const id of [...main,...roads.filter(r=>!main.includes(r.id)).map(r=>r.id)]){
  const r=byId.get(id)
  if(!r||id===117)continue
  const primary=main.includes(id)
  const south=id>=440&&id<=443||id===663
  const branch=id===501?'Hosteland':id===502?'Matre':null
  if(id===501)fork=distance
  if(id===502){
   paths.Matre=route.filter(s=>!s.branch)
   distance=fork
  }
  // Store the zone on the segment itself so both directions, route
  // samples and manual tyre contacts use the same local limit.
  const changes=zones[id]??[]
  let zone=0,speedLimit=r.speedLimit??80
  for(let i=1;i<r.points.length;i++){
   if(changes[zone]?.[0]===i-1)speedLimit=changes[zone++][1]
   const [x,z]=r.points[i-1],[X,Z]=r.points[i],len=hypot(X-x,Z-z)
   if(len<.001)continue
   const seg={id,south,branch,a:-1,b:-1,speedLimit:r.limits?.[i-1]??speedLimit,paved:r.paved,flag:r.flags?.[i-1]??0,ref:r.refs?.[i-1]??r.ref,x,z,dx:(X-x)/len,dz:(Z-z)/len,len,
    y:r.ys[i-1],grade:(r.ys[i]-r.ys[i-1])/len,
    width0:r.halfWidths?.[i-1]??r.w/2,width1:r.halfWidths?.[i]??r.w/2,
    s:primary?distance:id>=600||south?0:null}
   segments.push(seg)
   if(primary){
    const dest=branch??'Hosteland'
    paths[dest].push(seg)
    distance+=len
    ends[dest]=distance-14
   }
  }
 }
 // Sparse 32 m cells with one packed array of segment references.
 // The 8 m overlap keeps tyre and camera probes to a single lookup.
 function indexGrid(offset,refs){
  for(let i=segments.length-1;i>=0;i--){
   const {x,z,dx,dz,len}=segments[i],X=x+dx*len,Z=z+dz*len
   for(let a=cell(min(x,X)-8);a<=cell(max(x,X)+8);a++)
    for(let b=cell(min(z,Z)-8);b<=cell(max(z,Z)+8);b++){
     const k=key(a,b)
     const id=grid.get(k)
     if(refs)refs[--offset[id]]=i
     else if(id===undefined){grid.set(k,offset.length);offset.push(1)}
     else offset[id]++
    }
  }
 }
 const counts=[]
 indexGrid(counts)
 counts.push(0)
 for(let i=1;i<counts.length;i++)counts[i]+=counts[i-1]
 const offset=new Uint32Array(counts),refs=new Uint32Array(counts.at(-1))
 indexGrid(offset,refs)
 function point(seg,t,offset){
  const x=seg.x+seg.dx*t-seg.dz*offset,z=seg.z+seg.dz*t+seg.dx*offset
  const width=mix(seg.width0,seg.width1,t/seg.len)
  let y=seg.y+t*seg.grade
  if(seg.s===null&&!seg.paved&&seg.id!==127)y=max(y-.09,terrain(x,z)+.07)
  return {x,z,y,width,speedLimit:seg.speedLimit,flag:seg.flag,ref:seg.ref,branch:seg.branch}
 }
 function at(s,dest,via){
  if(via&&s<fork){dest=via;s=2*fork-s}
  s=clamp(s,0,ends[dest]+14)
  const route=paths[dest]
  let i=0,j=route.length
  while(j-i>1){
   const mid=(i+j)>>1
   if(route[mid].s>s)j=mid
   else i=mid
  }
  return point(route[i],s-route[i].s,0)
 }
 // Ease over the kinks between survey chords. Keep both tyres inside
 // the asphalt rather than following a spline that cuts across bends.
 function sample(s,offset=0,dest='Hosteland',via=null){
  const p=at(s,dest,via),a=at(s-3,dest,via),b=at(s+3,dest,via)
  const heading=atan2(b.x-a.x,a.z-b.z)
  p.x+=(a.x+b.x-2*p.x)*.19+cos(heading)*offset
  p.z+=(a.z+b.z-2*p.z)*.19+sin(heading)*offset
  p.heading=heading
  return p
 }
 function contact(seg,t,d2,x,z){
  if(!seg)return
  const offset=-seg.dz*(x-seg.x)+seg.dx*(z-seg.z)
  const p=point(seg,t,offset)
  p.seg=seg;p.t=t;p.offset=offset;p.d=sqrt(d2)
  p.heading=atan2(seg.dx,-seg.dz)
  p.s=seg.s===null?null:seg.s+t
  return p
 }
 // Spawn clicks and pins can lie outside the contact grid. Expand in
 // rings until the best road is closer than any unsearched cell.
 function nearest(x,z,onlyMain,level,vertex=false){
  let best=Infinity,seg,t,d2
  function check(s){
   if(onlyMain&&s.s===null)return
   const u=x-s.x,v=z-s.z,dot=s.dx*u+s.dz*v
   const along=vertex?(dot<s.len/2?0:s.len):clamp(dot,0,s.len)
   const d=(u-along*s.dx)**2+(v-along*s.dz)**2
   const dy=level==null?0:max(0,abs(s.y+along*s.grade-level)-.5)
   const score=d+dy*dy
   if(score<best){best=score;seg=s;t=along;d2=d}
  }
  function visit(a,b){
   const id=grid.get(key(a,b))
   if(id!==undefined)for(let i=offset[id];i<offset[id+1];i++)check(segments[refs[i]])
  }
  const a=cell(x),b=cell(z)
  visit(a,b)
  for(let r=1;best>((r-1)*32+8)**2;r++){
   // A click far out at sea is cheaper to resolve in one pass.
   if(r>64){for(const s of segments)check(s);break}
   for(let j=-r;j<r;j++){
    visit(a+j,b-r);visit(a+r,b+j);visit(a-j,b+r);visit(a-r,b-j)
   }
  }
  return vertex?(t?seg.b:seg.a):contact(seg,t,d2,x,z)
 }
 function closest(x,z,onlyMain=false,nearby=false,level){
  if(!nearby)return nearest(x,z,onlyMain,level)
  const id=grid.get(key(cell(x),cell(z)))
  if(id===undefined)return null
  // Only construct contacts for the winning segments. Each wheel sample
  // can pass many short survey chords before reaching the nearest one.
  let best=Infinity,mainSeg,mainT,mainD2
  let sideBest=Infinity,sideSeg,sideT,sideD2

  for(let i=offset[id];i<offset[id+1];i++){
   const seg=segments[refs[i]]
   if(onlyMain&&seg.s===null)continue
   const u=x-seg.x,v=z-seg.z
   const t=clamp(seg.dx*u+seg.dz*v,0,seg.len)
   const d2=(u-t*seg.dx)**2+(v-t*seg.dz)**2
   const lane=seg.s===null
   // At an overpass, the strip directly overhead may be closer in plan
   // view. Prefer the bike's own deck while the two pavements overlap.
   const dy=level==null?0:max(0,abs(seg.y+t*seg.grade-level)-.5)
   const score=d2+dy*dy
   if(score>=(lane?sideBest:best))continue
   if(lane){sideSeg=seg;sideT=t;sideD2=d2;sideBest=score}
   else{mainSeg=seg;mainT=t;mainD2=d2;best=score}
  }
  if(min(best,sideBest)>64)return null
  // A narrow driveway often starts *inside* the main road. Its centre
  // can be closer than the centre of the lane the rider is already in.
  const hit=contact(mainSeg,mainT,mainD2,x,z),side=contact(sideSeg,sideT,sideD2,x,z)
  if(!side)return hit
  if(!hit)return side
  const score=p=>hypot(p.d,level==null?0:p.y-level)-p.width
  return score(hit)<=score(side)?hit:side
 }
 // Reuse the surveyed pavement height for the entire road width (including
 // bridges and tunnels). Ease into the local triangle over the gravel verge.
 function blocked(x,z){
  // The closing booms sit 65 cm inland from the regional linkspans.
  // Leave clearance for the front tyre, including on a manual approach.
  for(const g of gates){
   const u=x-g.x,v=z-g.z
   if(abs(u*g.dx+v*g.dz-.65)<1.1&&abs(v*g.dx-u*g.dz)<g.width+.2)return true
  }
  return false
 }
 function surface(x,z,level,falling=false,heading){
  if(!falling&&blocked(x,z))return null
  const p=closest(x,z,false,true,level)
  // A covered regional tunnel or bridge can be metres away from the
  // rendered road. Keep its route metadata but never use its elevation.
  const city=cityHeight&&tyreHeight(cityHeight,x,z,heading,level)
  if(city!=null){
   if(!Number.isFinite(city)||city<=.04)return null
   if(p&&p.d<=p.width){p.y=city;p.flag=0;return p}
   return {y:city,offroad:true}
  }
  if(p&&apron){
   const y=apron(x,z)
   if(y!==undefined){p.y=y;return p}
  }
  // The hillside is a second surface over the tunnel. Never interpolate
  // between its elevation and the kerb under the rock.
  if(p?.flag===1&&p.d<=p.width+1.25){
   if(falling||level>p.y+5.5){
    const hill=terrain(x,z)
    if(hill>p.y+3)return {y:hill,offroad:true}
   }
   return p
  }
  if(p&&p.d<=p.width)return p
  const land=terrain(x,z)
  if(!Number.isFinite(land)||land<=.04)return null
  const t=p?clamp((p.d-p.width)/1.25,0,1):1
  return {y:t===1?land:mix(p.y,land,t*t*(3-2*t)),offroad:true}
 }
 const {plan,goals,gates,southDefault,islands}=routes(segments,destinations,point,(x,z)=>nearest(x,z,true,undefined,true))
 return {segments,sample,closest,surface,cityHeight,blocked,plan,goals,southDefault,islands,start:13,end:ends.Hosteland,ends,fork}
}

export function motorcycleDrive(network){
 const {sample,closest,surface,plan,ferry,cityHeight}=network
 function cityPose(p,level){
  if(!cityHeight)return true
  const y=tyreHeight(cityHeight,p.x,p.z,p.heading,level)
  if(y==null)return true
  const pose=groundPose((x,z)=>x===p.x&&z===p.z?y:cityHeight(x,z,y)??surface(x,z,y)?.y,p.x,p.z,p.heading)
  if(!pose)return false
  Object.assign(p,pose,{flag:0})
  return true
 }
 let route,cursor,pending
 const bike={snapshot,restore,reset,spawn,step,turn,toggleAssist,stop,choose,arrive,destination:'Hosteland',south:false,
  get isolated(){return network.goals.get(bike.destination)?.island?.name},
  get homeName(){return network.goals.get(bike.destination)?.island?.home??homeQuay(bike.south)},
  get aboard(){return !!ferry&&!bike.airborne&&abs(bike.y-1.55)<.01&&ferry.aboard(bike.x,bike.z)},
  get routePoints(){return (pending?.path??route).points},
  get mustTurn(){return !!pending},
  get remaining(){return max(0,pending?pending.path.end-pending.u:ahead())},
  get atEnd(){return bike.speed<.1&&(bike.deadEnd||(bike.assisted&&ahead()<.1))}}
 const air=airtime(bike,network)
 function ahead(){
  return route.end-cursor
 }
 function nearest(){
  return closest(bike.x,bike.z,true,false,bike.y)
 }
 const defaultRoute=south=>south?network.southDefault??'Hosteland':'Hosteland'
 const homeQuay=south=>south?'Masfjordnes':'Duesund'
 // Start a new ride at the landing, retaining this return quay until
 // the next crossing, reset or spawn.
 function arrive(p){
  const south=!!p.seg?.south
  bike.south=south
  bike.direction=1
  pending=null
  bike.destination=defaultRoute(south)
  route=plan(bike.destination,p)??plan(bike.destination)
  cursor=route.locate(p)?.u??0
 }
 // Selecting a destination changes the highlighted route immediately.
 // If a U-turn is required, maintain the old alignment until Q is pressed.
 function select(p,name,returning){
  const path=plan(name,p,returning,bike.south)
  if(!path)return false
  const pos=path.locate(p)
  if(cos(bike.heading-pos.heading)<0){
   pending={path,u:pos.u,returning,follow:bike.assisted&&(!pending||pending.follow),
    road:p.seg.id,against:cos(bike.heading-p.heading)<0}
  }else{
   route=path
   cursor=pos.u
   bike.offset=pos.offset
   bike.direction=returning?-1:1
   pending=null
  }
  return true
 }
 function choose(name){
  if(!select(nearest(),name,false))return false
  bike.destination=name
  return true
 }
 // Keep the start of each planned path so the saved distance still
 // identifies the same point, even partway through a pending U-turn.
 function routeState({name,origin,returning}){
  return {name,returning,start:origin&&[origin.seg.id,origin.seg.x,origin.seg.z,origin.t]}
 }
 function rebuild({name,returning,start},south){
  if(!start)return plan(name,undefined,returning,south)
  const [id,x,z,t]=start
  const seg=network.segments.find(s=>s.id===id&&s.x===x&&s.z===z)
  return seg&&plan(name,{seg,t},returning,south)
 }
 function snapshot(){
  const state={}
  for(const [key,field] of Object.entries(Object.getOwnPropertyDescriptors(bike))){
   if('value' in field&&typeof field.value!=='function')state[key]=field.value
  }
  return {state,air:air.snapshot(),route:routeState(route),cursor,
   pending:pending&&{...pending,path:routeState(pending.path)}}
 }
 function restore(saved){
  const next=rebuild(saved.route,saved.state.south),turn=saved.pending&&rebuild(saved.pending.path,saved.state.south)
  if(!next||(saved.pending&&!turn)||!Number.isFinite(saved.cursor))return false
  const {x,y,z,heading,speed}=saved.state
  if(![x,y,z,heading,speed].every(Number.isFinite)||speed<0||speed>1000)return false
  air.restore(saved.air)
  for(const [key,value] of Object.entries(saved.state)){
   const field=Object.getOwnPropertyDescriptor(bike,key)
   if(field?.writable&&typeof field.value!=='function')bike[key]=value
  }
  if(!bike.airborne)cityPose(bike,bike.y)
  if(saved.state.speedLimit===undefined)bike.speedLimit=surface(x,z,y)?.speedLimit
  route=next;cursor=saved.cursor
  pending=saved.pending&&{...saved.pending,path:turn}
  return true
 }
 function stop(){
  air.reset()
  bike.speed=bike.lateral=bike.steer=bike.tightTurn=bike.lean=bike.accel=0
  bike.braking=bike.nitro=false
  bike.gear=1
  bike.rpm=1300
 }
 function reset(){
  stop();pending=null
  if(bike.south||bike.isolated||bike.destination==='Duesund'){bike.south=false;bike.destination='Hosteland'}
  route=plan(bike.destination,undefined,false,false);cursor=16
  Object.assign(bike,{assisted:false,deadEnd:false,waiting:false,offroad:false,merging:true,s:16,offset:ferry?-2.2:3.76,direction:1,spin:0})
  Object.assign(bike,sample(bike.s,bike.offset))
  if(ferry)Object.assign(bike,ferry.parking)
  bike.pitch=Math.atan((sample(16.7).y-sample(15.3).y)/1.4)
 }
 // Snap to the connected pavement, including the actual deck of a bridge
 // or tunnel. Keep the current destination when it is reachable from here.
 function spawn({x,z,exact,name},destination){
  const pin=network.goals.get(name)
  const p=pin?.start??closest(x,z,true)
  if(!p)return false
  // A pin at the junction belongs to its signed road even when the
  // nearest centreline lookup ties with an E39 segment.
  const south=pin?.south??p.seg.south
  const island=network.islands.get(p.seg.a),home=island?.home??homeQuay(south)
  const fallback=island?home:south===bike.south&&!bike.isolated?bike.destination:defaultRoute(south)
  let path=plan(destination,p)??plan(fallback,p)
  if(!path)return false
  let u=path.locate(p).u
  // At the destination, face back along the road instead of into its end.
  if(path.end-u<25){
   path=path.name===home?plan(island?.away??defaultRoute(south),p):plan(path.name,p,true,south)
   if(!path)return false
   u=path.locate(p).u
  }
  const start=clamp(u+(exact?0:4),0,path.end)
  const lane=min(1.45,path.sample(start).width*.45)
  const position=path.sample(start,lane)
  position.offset=lane
  position.pitch=Math.atan((path.sample(start+.72).y-path.sample(start-.72).y)/1.44)
  if(exact){
   const ground=surface(x,z,undefined,true,position.heading)
   if(!ground||network.blocked(x,z))return false
   const heading=ground.offroad?atan2(position.x-x,z-position.z):
    ground.s==null?ground.heading??position.heading:position.heading
   const pose=groundPose((a,b)=>a===x&&b===z&&cityHeight?.(x,z)!=null?ground.y:surface(a,b,ground.y)?.y,x,z,heading)
   if(!pose)return false
   Object.assign(position,pose,{x,z,heading,offset:ground.offset??0,offroad:!!ground.offroad,
    flag:ground.flag??0,ref:ground.ref,branch:ground.branch,speedLimit:ground.speedLimit})
  }else if(!cityPose(position))return false
  stop()
  pending=null
  route=path
  cursor=start
  Object.assign(bike,{offroad:false},position,{south,destination:path.name,
   s:path.returning?path.length-cursor:cursor,direction:path.returning?-1:1,
   assisted:false,deadEnd:false,waiting:false,merging:false,spin:0})
  return true
 }
 function turn(){
  if(bike.airborne||bike.speed>1)return false
  stop()
  bike.heading=delta(bike.heading+PI)
  bike.deadEnd=bike.waiting=false
  if(!bike.aboard){
   // Turning away from an explicitly selected home quay needs an
   // outbound destination, just as at the start of a new ride.
   const outbound=!pending&&bike.destination===bike.homeName
   if(outbound)bike.destination=network.goals.get(bike.destination)?.island?.away??defaultRoute(bike.south)
   select(nearest(),bike.destination,pending?.returning??(!outbound&&!route.returning))
  }
  bike.pitch*=-1
  return true
 }
 function toggleAssist(){
  if(bike.airborne||bike.aboard)return false
  if(bike.assisted){bike.assisted=false;return true}
  const p=nearest()
  const deck=cityHeight?.(bike.x,bike.z,bike.y)??p.y
  if(p.d>p.width-.2||abs(deck-bike.y)>1.5)return false
  if(!select(p,bike.destination,pending?.returning??route.returning))return false
  bike.branch=p.branch
  bike.lateral=0
  air.reset()
  bike.assisted=true
  bike.offroad=bike.deadEnd=false
  return true
 }
 function step(dt,keys,mouseSteer=0){
  ferry?.carry(bike)
  const throttle=keys.has('KeyW')||keys.has('ArrowUp')
  const boost=throttle&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))
  const back=keys.has('KeyS')||keys.has('ArrowDown')
  const tilt=Number(back)-Number(throttle)
  const brake=back||keys.has('Space')
  const axis=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
  const steering=axis||mouseSteer
  // Reserve the extra turning range for the outer end of the mouse travel.
  // A/D keep their original rate and fine corrections retain their resolution.
  const tightTurn=axis?0:mouseSteer**3
  // Keep collision samples within half a metre even at top speed.
  while(dt>0){
   const h=min(dt,1/180,.5/(bike.speed+1))
   dt-=h
   if(bike.contact)bike.contact.age+=h
   if(bike.airborne){
    air.fly(h,tilt,steering)
    if(bike.deadEnd)return
    continue
   }
   const v=bike.speed
   const d=bike.direction
   if(steering||bike.s>66||d<0)bike.merging=false
   const remaining=ahead()
   // Brake before running out of mapped road or entering the ferry.
   const turning=bike.assisted&&bike.mustTurn
   const following=bike.assisted&&(!turning||pending.follow)
   const limit=following?sqrt(2*12*max(0,remaining)):top
   bike.braking=brake||turning||(following&&limit<=v)
   bike.nitro=boost&&!bike.braking&&v<top
   const drag=bike.offroad ? .6+.00135*v*v : 0
   const force=(brake||turning?-13.8:throttle?acceleration(v,bike.nitro):-.95-.0002*v*v)-drag
   bike.speed=max(0,min(v+force*h,top,limit))
   bike.accel=mix(bike.accel,(bike.speed-v)/h,1-exp(-7*h))
   const ds=bike.speed*h
   bike.steer=mix(bike.steer,steering,1-exp((mouseSteer&&!axis?-16:-9)*h))
   bike.tightTurn=mix(bike.tightTurn,tightTurn,1-exp(-18*h))
   if(!ds){
    if(bike.deadEnd||bike.waiting)bike.heading=delta(bike.heading+steering*h*1.5)
    bike.lateral=0;bike.lean*=exp(-8*h);continue
   }
   const old=bike.heading
   let grade
   if(following){
    const next=min(route.end,cursor+ds)
    const p=route.sample(next),bound=p.width-.68
    const merge=clamp((bike.offset-1.4)*.8,-1.3,1.3)
    const target=bike.steer*min(5,.48*bike.speed)-(bike.merging?merge:0)
    bike.lateral=mix(bike.lateral,target,1-exp(-10*h))
    const side=clamp(bike.offset+bike.lateral*h,-bound,bound)
    const slip=atan2(side-bike.offset,ds)
    const x=p.x+cos(p.heading)*side,z=p.z+sin(p.heading)*side
    const heading=delta(p.heading+slip)
    const city=cityHeight&&tyreHeight(cityHeight,x,z,heading,bike.y)
    if((city!=null&&city<=.04)||network.barrier?.(x,z,bike.y)){
     stop()
     bike.assisted=false
     bike.waiting=true
     return
    }
    if(turning)pending.u-=ds
    cursor=next
    bike.s=route.returning?route.length-cursor:cursor
    bike.branch=p.branch
    bike.flag=city==null?p.flag:0
    bike.ref=p.ref;bike.speedLimit=p.speedLimit
    bike.offset=side
    bike.x=x;bike.z=z
    bike.heading=heading
    grade=city==null?(route.sample(cursor+.72).y-route.sample(cursor-.72).y)/1.44:(city-bike.y)/ds
    bike.y=city??p.y
   }else{
    const yawRate=bike.deadEnd||bike.waiting?steering*1.5:
     bike.steer*min(.41*v,1.62,27/max(1,v))+bike.tightTurn*min(.27*v,1.5,.5+70/max(1,v))
    bike.heading=delta(bike.heading+yawRate*h)
    const x=bike.x+sin(bike.heading)*ds,z=bike.z-cos(bike.heading)*ds
    if(ferry?.obstructed(bike,x,z)||network.barrier?.(x,z,bike.y)){
     stop()
     bike.waiting=true
     return
    }
    bike.waiting=false
    const p=surface(x,z,bike.y,false,bike.heading)
    if((p||!network.blocked(x,z))&&air.leavesGround(p,h,ds,tilt)){
     air.fly(h,tilt,steering)
     if(bike.deadEnd)return
     continue
    }
    if(!p||p.flag===1&&p.d>p.width+.08){
     bike.deadEnd=true
     stop()
     return
    }
    bike.deadEnd=false
    bike.offroad=!!p.offroad
    if(p.s!=null){
     // Only a deck-to-shore transition changes the return quay. Riding
     // across Andåskrysset must keep the chosen route in either direction.
     if(bike.aboard)arrive(p)
     bike.branch=p.branch
     const here=(pending?.path??route).locate(p)
     // A requested U-turn can remain pending for a kilometre at full
     // speed. Don't reconstruct its route at every survey point.
     if(!here&&pending?.road===p.seg.id&&(cos(bike.heading-p.heading)<0)===pending.against)pending.u-=ds
     else if(!here)select(p,bike.destination,pending?.returning??route.returning)
     else if(!pending)cursor=here.u
     else if(cos(bike.heading-here.heading)>0)select(p,bike.destination,pending.returning)
     else pending.u=here.u
     bike.s=route.returning?route.length-cursor:cursor
    }
    bike.flag=p.flag??0;bike.ref=p.ref;bike.speedLimit=p.speedLimit
    bike.offset=p.offset??0
    grade=(p.y-bike.y)/ds
    bike.x=x;bike.y=p.y;bike.z=z
   }
   // Match steeper ground on the hillside. At speed the suspension
   // follows the slope over distance, avoiding a long lag past a ridge.
   const incline=bike.offroad?1.55:.42
   bike.pitch=mix(bike.pitch,Math.atan(clamp(grade,-incline,incline)),1-exp(-max(15*h,ds*.64)))
   const lean=Math.atan(delta(bike.heading-old)*v/(h*13))
   bike.lean=mix(bike.lean,clamp(lean,-.82,.82),1-exp(-6*h))
   bike.spin=(bike.spin+ds/.312)%(PI*2)
  }
  transmission(bike)
 }
 reset()
 return bike
}
