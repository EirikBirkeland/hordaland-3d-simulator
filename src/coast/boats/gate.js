import * as T from '../../../vendor/three/three.module.js'
import {Builder} from './build.js'
import {halfLength,southLandingGate,approachSignal} from './crossing.js'
import {apron,barrels,rods,boom,ramHead,ramPose,raisedAngle} from './ferrydeck.js'

const deckY=1.55, hinge=17.5, length=halfLength-hinge
const {cos,sin,min,max,PI}=Math

// Only the joint transforms change. Keep the steelwork in its parent's
// visibility and shadow passes without rebuilding the vessel every frame.
function fitting(parent,name,build,material=parent.material){
 const b=new Builder()
 build(b)
 const mesh=new T.Mesh(b.geometry(),material)
 mesh.name=name
 mesh.castShadow=mesh.receiveShadow=true
 parent.add(mesh)
 return mesh
}

function place(item,ship,x,z){
 const c=cos(ship.yaw),s=sin(ship.yaw)
 item.x=ship.x+c*x+s*z
 item.z=ship.z+c*z-s*x
 item.yaw=ship.yaw
}

function barriers(ctx,parent,ship,half,y,z){
 const left=fitting(parent,'Ferry stop arm',b=>boom(b,half))
 const right=left.clone()
 parent.add(right)
 left.position.set(-half,y,z)
 right.position.set(half,y,z)
 const stop={d:.135,bottom:y-.23,top:y+.08,dynamic:true}
 ctx.blocks.push(stop)
 return (travel,locked)=>{
  const angle=1.535*(1-travel)
  left.rotation.z=angle
  right.rotation.z=PI-angle
  // Reserve the opening as soon as the arms start descending. When
  // released the contact folds away against the port post.
  stop.w=locked?2*half:.15
  place(stop,ship,locked?0:-half,z)
 }
}

function landing(ctx,yard,dock,name){
 if(!dock)return
 const {x,z,yaw,signalY,gateY,gateZ,pivot}=dock
 const b=new Builder()
 if(dock===southLandingGate){
  // The Masfjordnes signal faces the approach lanes, angled to the slip.
  // Keep the lens and gate pivots in one stationary landing frame.
  const dx=approachSignal.x-x,dz=approachSignal.z-z
  b.at([cos(yaw)*dx-sin(yaw)*dz,approachSignal.y,sin(yaw)*dx+cos(yaw)*dz],
   [0,approachSignal.yaw-yaw,0],()=>{
    b.rod([0,2.373,.296],[0,2.373,.304],.13,0x66dd87,12)
    b.rod([0,2.746,.296],[0,2.746,.304],.13,0xff4126,12)
   })
 }else{
  b.rod([-5.34,signalY+2.29,-14.586],[-5.34,signalY+2.29,-14.594],.106,0x66dd87,12)
  b.rod([-5.34,signalY+2.61,-14.586],[-5.34,signalY+2.61,-14.594],.106,0xff4126,12)
 }
 const lens=b.indices.length/2
 const {main}=yard.install(name+' stop signal',b,x,z,yaw,265)
 const move=barriers(ctx,main,dock,pivot,gateY,gateZ)
 main.material=new T.MeshBasicMaterial({vertexColors:true})
 main.castShadow=main.receiveShadow=false
 return (travel,locked)=>{
  main.geometry.setDrawRange(locked?lens:0,lens)
  move(travel,locked)
 }
}

function endGear(ctx,yard,ferry,end,dock,name){
 const root=new T.Group()
 root.name=name+' apron'
 root.position.set(0,deckY,end*hinge)
 root.rotation.y=end<0?PI:0
 const material=ferry.main.material
 ferry.main.add(root)
 const ramp=fitting(root,'Loading apron',apron,material)
 const barrel=fitting(root,'Lift cylinders',barrels,material)
 const piston=fitting(root,'Lift rods',rods,material)
 barrel.position.set(...ramHead)
 const onboard=barriers(ctx,ferry.main,ferry,3.52,deckY+1.014,end*15.14)
 const shore=landing(ctx,yard,dock,name)
 for(const side of [-1,1])yard.obstacle(ferry,3.61*side,end*15.29,.415,.54,deckY,deckY+1.17)

 // Use the sloping deck for both the walking surface and head clearance.
 // The vertical contact covers only the portion crossing the hinge plane.
 let grade=0
 const deck={dynamic:true,w:7.1,y:deckY,thickness:.25,height(x,z){
  const along=(x-this.x)*sin(this.yaw)+(z-this.z)*cos(this.yaw)
  return deckY+grade*min(this.d,max(0,this.d*.5+end*along))
 }}
 const plate={dynamic:true,w:7.1,bottom:1.30,top:deckY}
 const rails=[-1,1].map(side=>({dynamic:true,side,w:.11,bottom:deckY}))
 ctx.decks.push(deck)
 ctx.blocks.push(plate,...rails)

 let last=-1
 return gate=>{
  const locked=gate>0
  // Lower both barriers before lifting the toe out of the landing seat.
  // Return through the same poses in reverse on arrival.
  const travel=T.MathUtils.smoothstep(gate,0,.42)
  const angle=raisedAngle*T.MathUtils.smoothstep(gate,.42,1)
  onboard(travel,locked)
  if(gate!==last){
   shore?.(travel,locked)
   const {foot,pitch}=ramPose(angle)
   ramp.rotation.x=-angle
   barrel.rotation.x=piston.rotation.x=pitch
   piston.position.set(...foot)
   grade=Math.tan(angle)
   deck.d=length*cos(angle)
   plate.d=grade?min(deck.d,deck.thickness/grade):deck.d
   for(const rail of rails){
    rail.d=6.38*cos(angle)
    rail.top=deckY+1.06*cos(angle)+6.38*sin(angle)
   }
   last=gate
  }
  place(deck,ferry,0,end*(hinge+deck.d*.5))
  place(plate,ferry,0,end*(hinge+plate.d*.5))
  for(const rail of rails)place(rail,ferry,3.49*rail.side,end*(hinge+rail.d*.5))
 }
}

export function gates(ctx,yard,ferry){
 const north=endGear(ctx,yard,ferry,-1,ctx.landingGate,'Duesund')
 const south=endGear(ctx,yard,ferry,1,southLandingGate,'Masfjordnes')
 function update(){
  north(ferry.northGate??ferry.gate??0)
  south(ferry.southGate??1)
 }
 update()
 return {update}
}
