import {groundPose} from './ground.js'

const {sin,cos,abs,min,max,exp,atan2}=Math

// Flight is independent of the bike after the cutaway. In particular, a
// mid-flip release follows the velocity vector, not the nose of the bike.
export function paraglider(drive,surface){
 const {x,y,z,heading,airborne}=drive
 const pitch=airborne?drive.flightPitch:drive.pitch
 const speed=drive.speed*cos(pitch),vy=drive.speed*sin(pitch)
 const bike={x,y,z,heading,speed,vy,pitch:drive.pitch,spin:drive.spin,lean:drive.lean,
  steer:0,rpm:0,gear:1,braking:false,settled:false}
 // A push off the pegs makes launches from a road or ridge possible.
 const pilot={x,y:y+.45,z,heading,speed,vy:airborne?vy:max(0,vy)+7,
  bank:0,open:0,landed:false,bike,step,
  get routePoints(){return drive.routePoints},get destination(){return drive.destination},
  get south(){return drive.south}}
 let age=0
 pilot.snapshot=()=>({age,x:pilot.x,y:pilot.y,z:pilot.z,heading:pilot.heading,
  speed:pilot.speed,vy:pilot.vy,bank:pilot.bank,open:pilot.open,bike})
 pilot.restore=saved=>{
  const {age:elapsed,bike:dropped,...pose}=saved
  age=elapsed
  Object.assign(pilot,pose)
  Object.assign(bike,dropped)
 }
 function floor(x,z,level){
  return surface(x,z,level,true)?.y??0
 }
 function drop(h){
  if(bike.settled)return
  const prev=bike.y
  bike.x+=sin(heading)*bike.speed*h
  bike.z-=cos(heading)*bike.speed*h
  bike.y+=(bike.vy-4.905*h)*h
  bike.vy-=9.81*h
  bike.speed*=exp(-.00024*bike.speed*h)
  bike.spin+=h*bike.speed/.312
  const ground=floor(bike.x,bike.z,prev)
  if(bike.y>ground){
   const delta=atan2(bike.vy,bike.speed)-bike.pitch
   bike.pitch+=atan2(sin(delta),cos(delta))*(1-exp(-2*h))
   return
  }
  // Shed speed against the surface. Keep rolling until the bike stops
  // or leaves the lip of a second drop.
  if(!ground){bike.speed=0;bike.wet=bike.settled=true;return}
  bike.pitch=Math.atan((ground-prev)/max(.001,h*bike.speed))
  bike.y=ground
  bike.vy=min(0,(ground-prev)/h)
  bike.speed=max(0,bike.speed-(9+1.7*bike.speed)*h)
  if(!bike.speed){
   bike.settled=true
   const pose=groundPose((x,z)=>floor(x,z,ground),bike.x,bike.z,heading)
   if(pose)Object.assign(bike,pose)
  }
 }
 function step(dt,keys){
  const steer=+(keys.has('KeyD')||keys.has('ArrowRight'))-+(keys.has('KeyA')||keys.has('ArrowLeft'))
  const brake=keys.has('KeyS')||keys.has('ArrowDown')||keys.has('Space')
  const dive=!brake&&(keys.has('KeyW')||keys.has('ArrowUp'))
  const p=pilot
  // Travel at most a metre per probe, including at V4 nitro speeds.
  while(dt>0&&!p.landed){
   const h=min(dt,1/100,1/max(1,p.speed,bike.speed))
   dt-=h;age+=h
   const t=min(1,age/.78)
   p.open=t*t*(3-2*t)
   p.bank+=(steer*.63-p.bank)*(1-exp(-4*h))
   p.heading+=sin(p.bank)*min(1.48,20/max(1,p.speed))*p.open*h
   const trim=brake?8:dive?27:15
   const sink=(brake?1.1:dive?8:2.15)+2.3*p.bank*p.bank
   const drag=p.open*(t<1?6.3:1.8)
   p.speed+=(trim-p.speed)*(1-exp(-drag*h))
   p.vy-=9.81*(1-p.open)*h
   p.vy+=(-sink-p.vy)*(1-exp(-1.2*drag*h))
   drop(h)
   const prev=p.y
   p.x+=sin(p.heading)*p.speed*h
   p.z-=cos(p.heading)*p.speed*h
   p.y+=p.vy*h
   const ground=floor(p.x,p.z,prev)
   if(p.y<=ground){
    p.y=ground;p.landed=true
   }
  }
 }
 return pilot
}
