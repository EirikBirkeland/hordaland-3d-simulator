import * as T from '../../../vendor/three/three.module.js'
import {asset} from '../../library.js'
import {mammals} from '../../fjord/marine/profiles.js'
import {mammalGLSL} from '../../fjord/marine/body.js'
import {forage} from '../../fjord/marine/hunt.js'
import {waveLevel} from '../water/waves.js'

const {cos,sin,atan2,hypot,exp,max,min,PI}=Math
const {clamp,smoothstep,RAD2DEG}=T.MathUtils
const id='harbour-seal',profile=mammals[id]

// Look for enough open water over a shoal to turn, pursue it and surface.
// Keep an extra margin at the perimeter for the observation camera.
function station({shoals=[],sites,valid}){
 const options=shoals.filter(s=>s.fish.some(a=>profile.prey.includes(a.id)))
 const cost=s=>hypot(s.x+80,s.z+76)+3*Math.abs(-9-s.y)
 options.sort((a,b)=>cost(a)-cost(b))
 outer:for(const s of [...options,...sites.open]){
  if(!valid(s.x,-11,s.z,1))continue
  for(let i=0;i<16;i++){
   const x=s.x+22*cos(i*PI/8),z=s.z+22*sin(i*PI/8)
   if(!valid(x,-8,z,2)||!valid(x,-2,z,2))continue outer
  }
  return s
 }
}

// Use the same lateral spine bend and hind flipper twist in the coast
// capture as in the dive shader. Only this one seal crosses the surface.
function surface(ctx,a){
 const pose=new T.Vector4(),lod={}
 const material=new T.MeshPhongMaterial({vertexColors:true,shininess:64,specular:0x555a5c})
 material.onBeforeCompile=shader=>{
  shader.uniforms.sealPose={value:pose}
  shader.vertexShader='uniform vec4 sealPose;\n'+mammalGLSL+
   shader.vertexShader.replace('#include <begin_vertex>',
    'vec3 transformed=mammalMove(position,'+a.size.toFixed(6)+',sealPose);')
 }
 return frame=>{
  const d=frame.camera.position.distanceTo(a.pos)
  a.airTwin=a.pos.y>-1.1&&(frame.fullRange||d<105)
  const level=d<10?frame.near??'high':'low'
  for(const l in lod)lod[l].visible=false
  if(!a.airTwin)return
  let mesh=lod[level]
  if(!mesh){
   mesh=lod[level]=new T.Mesh(asset(id,level).parts[0].geometry.clone(),material)
   mesh.name='Harbour seal'
   mesh.matrixAutoUpdate=false
   ctx.coast.add(mesh)
  }
  pose.fromArray(a.pose)
  a.airMesh=mesh
  mesh.matrix.copy(a.mat)
  mesh.matrixWorldNeedsUpdate=true
  mesh.visible=true
 }
}

export function seal(env){
 const {ctx,add,swim,valid,height,shoals=[]}=env
 const home=station(env)
 if(!home)return
 const a=add(id,home.x,-.27,home.z,1)
 env.seals=[a]
 const p=a.pos,spot={id:'seal-watch',name:'Harbour seal'}
 ctx.spots.push(spot)
 Object.assign(a,{profile,seed:.38,phase:1.6,length:a.size,vel:new T.Vector3(),
  speed:.09,pitch:.43,heading:-.4,fear:0,hunt:0,activity:'Breathing at the surface'})
 const draw=surface(ctx,a)
 const prey=shoals.filter(s=>hypot(s.x-p.x,s.z-p.z)<36).flatMap(s=>s.fish)
 let focus,forgetAt=0
 const hunt=forage(prey,[a],(hunter,target,t)=>{
  const caught=env.strike?.(hunter,target,t,focus)
  if(caught)forgetAt=t+profile.dive+profile.air
  return caught
 })
 const depth=clamp(-home.y,5,profile.depth)
 let turn=0,breath=profile.air,remaining=profile.dive,bank=0,effort=.12,beat=0
 function advance({clock:t,weather,camera,diving,sub},h){
  const diver=sub?.pos??(diving?camera.position:null)
  const alarm=diver?1-smoothstep(p.distanceTo(diver)-(sub?.radius??0),1.5,profile.alert+1):0
  a.fear+=(alarm-a.fear)*(1-exp(-h*(alarm>a.fear?6:1.3)))
  if(breath>0){
   breath=max(0,breath-h)
   if(a.fear>.3)breath=0
   if(!breath)remaining=profile.dive*(.73+.15*cos(.28*t))
  }else remaining-=h
  const up=remaining<=0||breath>0
  const distance=hypot(p.x-home.x,p.z-home.z)
  const searching=!up&&remaining>1.5&&a.fear<.18&&distance<14&&env.near(p.x,p.z,48)
  hunt(a,t,h,searching&&!(a.fedUntil>t))
  const chase=up?0:a.hunt,drive=max(chase,a.fear)
  const angle=t*.108+.34*sin(t*.21)
  let dx=home.x-p.x+8*cos(angle),dz=home.z-p.z+7*sin(angle*1.42)
  let y=-depth+1.85*sin(.46*t)+1.3*sin(.12*t)
  const meal=a.meal
  const revisit=searching&&!chase&&meal&&t>=meal.until-5&&t<forgetAt
  if(revisit){
   // Approach as digestion ends. Tighten the search to a short loop
   // at the remembered depth, then resume patrol if nothing turns up.
   const d2=p.distanceToSquared(meal)
   forgetAt=min(forgetAt,t+(d2<9?5:20))
   const radius=2.2*(1-smoothstep(d2,5,25))
   dx=meal.x-p.x+radius*cos(.5*t)
   dz=meal.z-p.z+radius*sin(.5*t)
   y=meal.y+.35*sin(.82*t)
  }
  if(chase){
   const weight=min(1,chase*3)
   dx+=(a.target.x-p.x-dx)*weight
   dz+=(a.target.z-p.z-dz)*weight
   y+=(a.target.y-y)*weight
  }
  if(diver&&a.fear>.02){
   const away=27*a.fear/max(.25,hypot(p.x-diver.x,p.z-diver.z))
   dx+=(p.x-diver.x)*away
   dz+=(p.z-diver.z)*away
   y+=clamp((p.y-diver.y)*a.fear,-2,2)
  }
  if(distance>14){
   const pull=1.6*smoothstep(distance,14,17)
   dx+=(home.x-p.x)*pull
   dz+=(home.z-p.z)*pull
  }
  const diff=atan2(-dz,dx)-a.heading
  const wanted=clamp(atan2(sin(diff),cos(diff))*(2.3+3*chase),-profile.turn,profile.turn)
  turn+=((breath?.24*sin(t*.92):wanted)-turn)*(1-exp(-h*4))
  a.heading+=turn*h
  const fx=cos(a.heading),fz=-sin(a.heading)
  const lift=waveLevel(p.x+.58*fx,p.z+.58*fz,t,weather?.roughness??0)
  const contact=-.265+lift
  const near=up?1-smoothstep(contact-p.y,.04,1.4):0
  const glide=1-smoothstep(Math.abs(sin(t*.43)),.1,.48)
  const speed=profile.cruise*(1-.19*glide)*(1-drive)+drive*profile.burst
  a.speed+=((breath?.09:speed*(1-.48*near))-a.speed)*(1-exp(-h*(1.8+drive)))
  const ahead=height(p.x+fx*2.7,p.z+fz*2.7)
  const goal=up?contact:min(-1.1,max(y,ahead+1.5))
  const run=chase>.4?hypot(dx,dz):a.speed
  const pitch=clamp(atan2(goal-p.y,max(.7,run)),-.89,.89)
  a.pitch+=(pitch+near*(.43+.04*cos(1.7*t)-pitch)-a.pitch)*(1-exp(-h*(3.8+5*chase)))
  const pace=a.speed*cos(a.pitch)
  const x=p.x+pace*fx*h,z=p.z+pace*fz*h
  const low=height(x,z)+1.3
  let ny=p.y+h*a.speed*sin(a.pitch)
  if(up){
   if(!breath&&ny>=contact-.045)breath=profile.air*(1+.23*sin(t*.33))
   ny=breath?contact:min(ny,contact)
  }
  // Test the whole body, including its lateral sweep. Check a vertical
  // clearance column at the surface where the centre can follow a crest.
  if(ny>=low&&valid(x,min(ny,-1),z,1)){
   a.vel.set((x-p.x)/h,(ny-p.y)/h,(z-p.z)/h)
   p.set(x,ny,z)
  }else{
   a.vel.setScalar(0)
   turn=profile.turn
   a.heading+=turn*h
  }
  bank+=(-.39*turn*(1-near)+.06*sin(.86*t)-bank)*(1-exp(-h*3))
  effort+=((1-.85*near)*(1-.8*glide*(1-drive)+.3*drive)-effort)*(1-exp(-h*4))
  beat=(beat+2*PI*h*profile.beat*(.4+.42*a.speed)*(.58+.42*effort))%(2*PI)
  a.memoryNote=revisit?'Revisiting the site of its last catch.':''
  a.activity=breath?'Breathing at the surface':up?'Surfacing':a.fear>.3?'Turning away':
   t-a.lastMeal<.7?'Feeding':chase>.3?'Pursuing prey':revisit?'Searching for prey':
   a.pitch<-.42?'Diving':glide>.7?'Gliding':'Cruising'
 }
 function pose(){
  swim(a,p.x,p.y,p.z,-a.heading,a.pitch,bank,beat,effort)
  a.pose[3]=clamp(turn*a.length/max(.4,a.speed),-1,1)
  const yaw=1.16-a.heading,air=p.y>-.48
  spot.x=p.x+3.7*cos(yaw)
  spot.z=p.z+3.7*sin(yaw)
  spot.y=air?.52:min(-.45,p.y+.35)
  spot.heading=(atan2(p.x-spot.x,spot.z-p.z)*RAD2DEG+360)%360
  spot.tilt=atan2((air?.035:p.y)-spot.y,3.7)*RAD2DEG
 }
 pose()
 return frame=>{
  if(!frame.paused&&frame.dt>0){
   focus=frame.focus
   advance(frame,min(.08,frame.dt))
   pose()
  }
  draw(frame)
 }
}
