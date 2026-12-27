import {slide} from './obstacles.js'

const {abs,cos,sin,min,max,hypot,ceil,sign}=Math

// This displacement happens before navigation samples the previous pose.
// Check the whole path here so the bow cannot carry someone through a bank
// or a thin pile between two valid endpoints.
function clearPath(ctx,p,dx,dz,r,below,above){
 const {nav,terrain}=ctx
 const bed=nav?.floor??terrain.height
 const bounds=terrain.bounds
 const steps=max(1,ceil(hypot(dx,dz)/.14))
 for(let i=1;i<=steps;i++){
  const x=p.x+dx*i/steps,z=p.z+dz*i/steps
  if(nav?.contains){
   if(!nav.contains(x,z,r))return false
  }else if(bounds&&(x-r<bounds[0]||z-r<bounds[1]||x+r>bounds[2]||z+r>bounds[3]))return false
  if(bed(x,z)>p.y-below)return false
  if(nav?.blocks){
   const fixed=nav.blocks(x,z).filter(b=>!b.dynamic)
   if(slide({x,y:p.y,z},p,fixed,r,below,above))return false
  }
 }
 return true
}

// Submersibles have a separate controller that probes the bed but has no
// overhead test. Ease the craft under approaching keels where depth allows.
function underpass(sub,ship,ctx,r){
 const p=sub.pos,c=cos(ship.yaw),s=sin(ship.yaw)
 let limit=Infinity
 for(const {item:b} of ship.contacts){
  if(!(b.bottom<0))continue
  const dx=p.x-b.x,dz=p.z-b.z
  const x=max(0,abs(dx*c-dz*s)-b.w*.5),z=max(0,abs(dx*s+dz*c)-b.d*.5)
  const gap=max(0,hypot(x,z)-r)
  limit=min(limit,b.bottom-sub.radius-.15+gap*.55)
 }
 if(p.y<=limit)return true
 const bed=ctx.nav?.subBed??ctx.terrain.height
 if(limit<bed(p.x,p.z)+sub.radius+.12)return false
 p.y=limit
 if(sub.velocity?.y>0)sub.velocity.y=0
 return true
}

export function clearTraffic({camera,paused,player,sub,focus,dt},vessels,ctx,elapsed=dt??0){
 if(paused||player)return
 const p=sub?.pos??camera?.position
 if(!p||(!sub&&p.y>.4))return
 const above=sub?.radius??.15,below=sub?.radius??(focus?.size<.4?.094:.21)
 if(p.y+above< -2)return
 const r=sub?max(sub.width,sub.length)*.5:p.y>=.399?.23:below
 for(const ship of vessels){
  if(!ship.speed&&!sub)continue
  if(hypot(p.x-ship.x,p.z-ship.z)>hypot(ship.length,ship.beam)*.5+r+4)continue
  if(sub&&underpass(sub,ship,ctx,r))continue
  const hull=[]
  for(const {item} of ship.contacts)if(item.bottom<p.y+above&&item.top>p.y-below)hull.push(item)
  // At double simulation speed the launch can move more than halfway
  // through its narrow bow box in one frame. Reconstruct the entry side
  // in the hull's frame, capping the interval on a clock jump.
  const c=cos(ship.yaw),s=sin(ship.yaw),travel=ship.speed*min(.16,max(0,elapsed))
  const q={x:p.x,y:p.y,z:p.z},prior={x:p.x-s*travel,z:p.z-c*travel}
  if(!slide(q,prior,hull,r,below,above))continue

  // A flat bow otherwise pushes a stationary swimmer down the entire
  // course. Divert some of the actual forward displacement to the nearer
  // side. The ferry can travel in either direction without changing yaw.
  const dx=q.x-p.x,dz=q.z-p.z
  const forward=max(0,-sign(ship.speed)*(s*dx+c*dz))
  const side=(p.x-ship.x)*c-(p.z-ship.z)*s
  const across=forward*(side<0?-.85:.85)
  if(across&&clearPath(ctx,p,dx+c*across,dz-s*across,r,below,above)){
   p.x=q.x+c*across
   p.z=q.z-s*across
  }else if(clearPath(ctx,p,dx,dz,r,below,above)){
   p.x=q.x
   p.z=q.z
  }else if(!sub){
   // A closing gap at the quay can still leave room beneath the hull.
   const y=min(...hull.map(b=>b.bottom))-above-.01
   if(y>=(ctx.nav?.subBed??ctx.terrain.height)(p.x,p.z)+below)p.y=y
  }
 }
}
