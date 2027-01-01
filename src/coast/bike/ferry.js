import {northLandingGate,halfLength,crossingLength} from '../boats/crossing.js'
import {southRamp,southApron} from '../highway/places/masfjordnes/slip.js'

const {abs,cos,sin}=Math
const {x:x0,z:z0,yaw}=northLandingGate
const c=cos(yaw),s=sin(yaw),deckY=1.55

// This spur follows the pavement already drawn by the quay. Only the
// two shore roads belong to the route graph. The ship is never a road.
const southPoint=t=>[southRamp.x+s*t,southRamp.z+c*t]
export const southLink={
 id:443,paved:true,w:9.2,ref:'570',
 points:[southPoint(0),southPoint(southRamp.run),southPoint(24),[113.75,921],[114.08,929.2],[114.2,932.3]],
 ys:[deckY,southRamp.apron,southRamp.apron,southRamp.apron,southRamp.apron,2.17]
}

export function ferryRide(ship,road){
 let lastX=ship.x,lastZ=ship.z
 const fittings=ship.contacts.filter(({item})=>item.top>deckY)
 // On this cable route the yaw never changes. Test the old tyre contact
 // against the old hull, then apply exactly one translation per frame.
 function carry(b){
  const dx=ship.x-lastX,dz=ship.z-lastZ
  const u=b.x-lastX,v=b.z-lastZ
  lastX=ship.x;lastZ=ship.z
  if(!b.airborne&&abs(b.y-deckY)<.01&&abs(c*u-s*v)<5.47&&abs(s*u+c*v)<17.5){
   b.x+=dx;b.z+=dz
   return !!(dx||dz)
  }
  return false
 }
 function aboard(x,z,inside=false){
  const u=x-ship.x,v=z-ship.z
  const along=s*u+c*v,side=abs(c*u-s*v)
  if(inside)return abs(along)<14.5&&side<5
  if(abs(along)<=17.5)return side<=5.47
  return side<=3.55&&abs(along)<=halfLength+1e-6&&
   (along<0?ship.northGate===0:ship.southGate===0)
 }
 function surface(x,z,level,falling,heading){
  if(aboard(x,z))return {y:deckY,ref:'570'}
  // Clip the rounded ends produced by a normal road query. Beyond
  // either shore station there is only water if the apron is raised.
  const u=x-x0,v=z-z0,t=s*u+c*v
  if(t>0&&t<crossingLength&&abs(c*u-s*v)<5.47)return null
  const p=road(x,z,level,falling,heading)
  if(p?.seg?.id===440)return p
  const y=southApron(x,z)
  if(y!=null&&p?.seg?.id!==443)return {y,ref:'570'}
  return p
 }
 function obstructed(b,x,z){
  if(x<50||x>370||z<110||z>940||b.y>4)return false
  const u=x-x0,v=z-z0,lateral=abs(c*u-s*v),t=s*u+c*v
  const along=t-halfLength-ship.distance
  if(lateral<6){
   // Leave room for both tyres on the safe side of the interlock.
   if(ship.northGate>0&&abs(t-northLandingGate.gateZ)<1.32||
      ship.southGate>0&&abs(t-crossingLength-southRamp.gateZ)<1.32)return true
   if(abs(along)<halfLength+1){
    if((along<0?ship.northGate:ship.southGate)>0&&abs(abs(along)-15.14)<1.32)return true
    if(abs(along)>14.3&&lateral>3.08)return true
   }
   if(lateral>4.55&&(t>=-7.65&&t<=0||t>=crossingLength&&t<=crossingLength+southRamp.run))return true
  }
  // Expand each contact along the wheelbase. Allow the bike to turn
  // clear of a moving car even when it is already touching the car.
  function hit(o){
   const dx=x-o.x,dz=z-o.z
   if(abs(dx)>10||abs(dz)>20||o.w<=0||o.d<=0)return false
   const a=cos(o.yaw),f=sin(o.yaw),h=b.heading+o.yaw
   const side=o.w/2+.36+.68*abs(sin(h)),end=o.d/2+.36+.68*abs(cos(h))
   const reach=(u,v)=>Math.max(abs(a*u-f*v)-side,abs(f*u+a*v)-end)
   const depth=reach(dx,dz)
   return depth<0&&depth<reach(b.x-o.x,b.z-o.z)
  }
  if(abs(along)<19)for(const {item} of fittings)if(hit(item))return true
  for(const car of ship.vehicles??[])if(hit(car))return true
  return false
 }
 return {surface,obstructed,carry,aboard,
  // Match the open strip beside the car lanes. Q faces the ferry.
  parking:{heading:-yaw,x:x0-2.2*c-16*s,z:z0+2.2*s-16*c}}
}
