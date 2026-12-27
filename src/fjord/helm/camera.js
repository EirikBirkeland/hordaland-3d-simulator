import * as T from '../../../vendor/three/three.module.js'
import {asset} from '../../library.js'

const {sin,cos,tan,atan2,asin,abs,min,max,hypot,exp,PI}=Math
const {clamp}=T.MathUtils
const pivot=new T.Vector3(),dir=new T.Vector3(),target=new T.Vector3()
const lateral=new Set(['edible-crab','shore-crab','harbour-crab','long-clawed-porcelain-crab'])
const onFloor=new Set(['flat','ray','angler'])
const limits=49.94

// Each possession measures the field mesh once. A crab's stated length is
// shell width, while a jelly's diameter excludes most of its tentacles.
function rig(a,yaw){
 const box=new T.Box3()
 for(const {geometry:g} of asset(a.id,'low').parts){
  if(!g.boundingBox)g.computeBoundingBox()
  box.union(g.boundingBox)
 }
 const {id,kind,profile}=a,L=a.size*a.scale
 const plant=kind==='kelp'||kind==='wrack'
 const bell=kind==='medusa'||kind==='jelly'
 const bottom=onFloor.has(profile?.style)
 const swimmer=(a.move||a.profile?.style!=null)&&!bell&&!bottom
 const span=box.getSize(new T.Vector3()).multiplyScalar(a.scale)
 const centre=box.getCenter(new T.Vector3())
 // Bias the long jellies toward the bell. The fine threads can trail out
 // of view without reducing the body to a dot at the top of the screen.
 if(bell&&span.y>2*L){span.y=2*L;centre.y=-.46*a.size}
 if(swimmer||bottom||bell)centre.x=centre.z=0
 if(plant){centre.y=.54*a.size;centre.z*=.65}
 const pitch=plant?.24:bell?.15:bottom?.69:swimmer?.42:.62
 // Head coordinates are measured in model space, before instance scaling.
 // For animals without eyes or for plants this is a point on the crown.
 let x=0,y=box.max.y*.8
 if(swimmer){x=.39*a.size;y=.046*a.size}
 else if(bottom){x=(id==='anglerfish'?.306:.37)*a.size;y=(id==='anglerfish'?.093:.055)*a.size}
 else if(bell)y=.06*a.size
 else if(a.awake){x=.36*a.size;y=(kind==='spidercrabs'||kind==='troll'?.48:.234)*a.size}
 const extent=max(span.x,span.y,span.z)
 return {span,centre,eye:new T.Vector3(x,y,0),yaw,pitch,extent,swimmer,plant,bell,compact:!a.awake}
}

// A collision shortens the horizontal arm in favour of elevation. Sample
// the sightline, not just the destination, so a ridge between the lens
// and the subject can also change the elevation.
function clearAngle(bed,x,z,r,angle,pad){
 // Include the full horizontal sweep during pitch adjustments.
 const d=r
 let slope=-Infinity
 const steps=clamp(Math.ceil(d/.16),16,38)
 for(let i=1;i<=steps;i++){
  const u=i/steps,q=d*u
  const terrain=bed(pivot.x-x*q,pivot.z-z*q)
  const clearance=pad*(.2+.8*u)
  slope=max(slope,(terrain+clearance-pivot.y)/q)
 }
 return min(1.5,max(angle,Math.atan(slope)))
}

export function pilotView(camera,a,ground,dt){
 const p=a.pilot,side=p.sideways??lateral.has(a.id)
 dir.setFromMatrixColumn(a.mat,side?2:0).normalize()
 const heading=p.heading??atan2(-dir.z,dir.x)
 // A chase camera behind a retreating lobster would be inside solid
 // rock. Look in through the entrance until the tail has cleared it.
 const inDen=a.den?.inside(a.pos)
 const yaw=inDen&&!p.eyes?a.den.yaw+PI:heading-(p.lookX||0)
 const s=p.cameraRig??=rig(a,yaw)
 // A piloted jelly can drift under an arch. Sweep each camera arm
 // from the bell through open water to keep both views below the roof.
 const passage=(s.bell||inDen)&&ground.caverns
 const bed=passage?(ground.swimBed??passage.bed):ground.bed
 const eye=!!p.eyes,elapsed=clamp(dt||0,0,.15)
 const blend=rate=>1-exp(-rate*elapsed)
 const near=clamp(s.extent*(eye?.026:.055),.0007,.026)
 if(abs(camera.near-near)>1e-7){camera.near=near;camera.updateProjectionMatrix()}
 const pad=max(.003,near*1.8),ceiling=-max(.045,pad)
 const forward=asin(clamp(dir.y,-1,1))
 if(inDen&&!eye)s.yaw=yaw
 // Shortest arc across the -pi/+pi seam. Stabilise the horizon when the
 // animal rolls or a small crawler crosses a steep patch of rock.
 const delta=yaw-s.yaw
 const yawStep=atan2(sin(delta),cos(delta))*blend(eye?22:13)
 s.yaw+=yawStep
 const x=cos(s.yaw),z=-sin(s.yaw),look=p.lookY||0
 const pos=camera.position
 if(eye){
  pos.copy(s.eye).applyMatrix4(a.mat)
  pos.x=clamp(pos.x,-limits,limits)
  pos.z=clamp(pos.z,-limits,limits)
  pos.y=min(ceiling,max(pos.y,bed(pos.x,pos.z)+pad))
  if(passage)passage.constrain(pos,a.pos,pad,bed)
  const pitch=clamp(look+forward*(s.swimmer?.9:.4),-1.52,1.52)
  target.set(x*cos(pitch),sin(pitch),z*cos(pitch)).add(pos)
 }else{
  pivot.copy(s.centre).applyMatrix4(a.mat)
  const pitch=inDen?clamp(.24+forward-look,.08+forward,.38+forward):
   clamp(s.pitch-look-(s.swimmer?.54:.24)*forward,-1.22,1.45)
  const f=tan(camera.fov*PI/360)/camera.zoom
  // Fit the body's widest projected cross-section, including when looking
  // sideways on a portrait display. Filter changes in framing as we orbit.
  const rel=heading-s.yaw+(side?PI/2:0)
  const width=hypot(s.span.x*sin(rel),s.span.z*cos(rel))
  const height=hypot(cos(pitch)*s.span.y,sin(pitch)*hypot(s.span.x*cos(rel),s.span.z*sin(rel)))
  const fit=max((s.compact?.84:.69)*s.extent,(s.compact?.96:.8)*height,
   (s.plant?.95:.76)*width/camera.aspect)
  const zoom=clamp(p.zoom??1,.6,3)
  const radius=max(.58*s.extent+pad,fit/(f*zoom))
  s.radius=s.radius==null?radius:s.radius+(radius-s.radius)*blend(9)
  const r=s.radius
  let elevation=clearAngle(bed,x,z,r,pitch,pad)
  // At a steep lip the projected arm can be shorter than one sample
  // on the full radius. Refine that interval near the subject.
  if(ground.caverns&&elevation>1)elevation=clearAngle(bed,x,z,r*cos(elevation),elevation,pad)
  // Probe the upcoming arc of an orbit. Smooth even the approach to a
  // vertical cliff, whose clearance changes discontinuously at its edge.
  if(abs(yawStep)>.0001&&pivot.y<bed(pivot.x,pivot.z)+2+r){
   const lead=clamp(yawStep/max(.004,elapsed)*.16,-.57,.57)
   for(let j=1;j<=6;j++){
    const q=s.yaw+lead*j/6
    elevation=max(elevation,clearAngle(bed,cos(q),-sin(q),r,pitch,pad)-.125*j)
   }
  }
  // Slew toward rising obstacles and settle slowly after clearing one.
  // The final lens placement always has priority over this smoothing.
  if(s.angle==null)s.angle=elevation
  else s.angle+=min(6*elapsed,(elevation-s.angle)*blend(elevation>s.angle?32:7))
  const dy=min(ceiling-pivot.y,r*sin(s.angle))
  const reach=Math.sqrt(max(0,r*r-dy*dy))
  let arm=reach
  for(const [v,d] of [[pivot.x,x],[pivot.z,z]]){
   if(abs(d)>1e-6)arm=min(arm,max(0,(limits+Math.sign(d)*v)/abs(d)))
  }
  pos.set(pivot.x-arm*x,pivot.y+dy,pivot.z-arm*z)
  // At a chart edge, climb rather than let the camera pass through the tail.
  if(arm<reach){
   const edgeBlend=T.MathUtils.smoothstep(1-arm/reach,0,.42)
   pos.y+=edgeBlend*(Math.sqrt(max(0,r*r-arm*arm))-dy)
   pos.y=min(ceiling,pos.y)
  }
  // When a narrow rock lip falls between samples, tuck the boom closer
  // to vertical rather than jumping from the seabed to the rock's top.
  if(pos.y>pivot.y&&bed(pos.x,pos.z)+pad>pos.y+.08*r&&bed(pivot.x,pivot.z)+pad<pos.y){
   let safe=0,blocked=arm
   for(let i=0;i<7;i++){
    const d=(safe+blocked)/2
    if(bed(pivot.x-x*d,pivot.z-z*d)+pad>pos.y)blocked=d
    else safe=d
   }
   pos.x=pivot.x-safe*x;pos.z=pivot.z-safe*z
   pos.y=min(ceiling,pivot.y+Math.sqrt(max(0,r*r-safe*safe)))
   s.angle=max(s.angle,Math.atan2(pos.y-pivot.y,safe))
  }
  pos.y=min(ceiling,max(pos.y,bed(pos.x,pos.z)+pad))
  if(passage)passage.constrain(pos,a.pos,pad,bed)
  target.copy(pivot)
  target.y+=(s.compact?.055:.10)*f*pos.distanceTo(pivot)
  // Keep an azimuth even at a vertical drop directly above the animal.
  target.x+=.008*r*x;target.z+=.008*r*z
 }
 camera.lookAt(target)
 camera.updateMatrixWorld()
}
