import {auto} from './auto.js'
import {passenger} from './passenger.js'
import {halfPeriod,ferryDistance} from './crossing.js'
import {itinerary,travel} from './ferryroads.js'

// Three sets of travellers rotate through the crossing. One disembarks,
// one boards and the third waits at the far quay. Each traveller returns
// to the queue via the actual shore roads or the passenger shelter.
export function commuters(ctx,_yard,ferry){
 const actors=[],drives=[],walks=[]
 function add(group,slot,foot,index){
  const {mesh,pose}=(foot?passenger:auto)(ferry.main.material,index)
  const cache=foot?walks:drives
  const routes=cache[slot]??=[false,true].map(south=>itinerary(south,slot,foot,ctx.village))
  const actor={mesh,pose,routes,group,foot}
  if(!foot){
   const high=index%2===1
   const block={dynamic:true,w:high?1.9:1.85,d:high?4.54:4.82}
   actor.height=high?1.68:1.52
   actor.block=block
   ctx.blocks.push(block)
   ferry.vehicles.push(block)
  }
  ctx.coast.add(mesh)
  actors.push(actor)
 }
 let cars=0
 for(let group=0;group<3;group++){
  for(let i=0;i<(group===1?3:2);i++)add(group,i,false,cars++)
 }
 // One walker per load. Preserve the original boarding slot and timing.
 add(0,0,true,0)
 add(1,1,true,2)
 add(2,0,true,3)

 const state={}
 function update({camera,clock=0,near}){
  const cycle=Math.floor(ferry.service/halfPeriod)
  const scale=near==='low'?.62:near==='medium'?.8:1
  for(const actor of actors){
   const {mesh,pose,routes,group,foot,block}=actor
   // Derive every pose from service time. A wait skip, a delayed gate
   // or repeated samples of the same time cannot strand a car at sea.
   const turn=Math.floor((cycle-group)/3)
   const last=3*turn+group,south=last&1
   const t=ferry.service-last*halfPeriod
   travel(routes[south],t,foot,mesh,state)
   const p=mesh.position
   if(t>=2*halfPeriod){
    const displacement=ferry.distance-(south?ferryDistance:0)
    p.x+=ferry.sin*displacement
    p.z+=ferry.cos*displacement
   }
   if(block){
    block.x=p.x
    block.z=p.z
    block.yaw=mesh.rotation.y
    block.bottom=p.y
    block.top=p.y+actor.height
   }
   const range=camera?.position?p.distanceTo(camera.position):0
   mesh.visible=!!camera?.userData?.fullRange||range<scale*(foot?265:570)
   if(!mesh.visible)continue
   const metres=state.metres+Math.floor(turn/2)*(routes[0].length+routes[1].length)
    +(turn&1?routes[1-south].length:0)
   if(foot)pose(clock,metres,state.speed,range)
   else pose(metres,state.brake,state.steer,range)
  }
 }
 return {update}
}
