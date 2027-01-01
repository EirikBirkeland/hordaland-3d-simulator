import * as T from '../../../vendor/three/three.module.js'

// Width in metres. One local map for the whole coast, reused by the
// reflection. More distant structures keep their baked contact shading.
const quality={
 high:{size:4096,width:192,hz:30},
 medium:{size:2048,width:152,hz:20},
 low:{size:1024,width:112,hz:12}
}

// Three flips the lighting normal on the back of a double-sided face in
// the fragment shader, after the vertex shader applied its shadow bias.
// On a roof or road wound the other way, that moves receivers *into* the
// surface. Orient the offset toward the coast's single directional sun.
export function coastalShadowReceiver(shader){
 shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_vertex>',`
  #include <shadowmap_vertex>
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
   vec4 unbiased = directionalShadowMatrix[0] * worldPosition;
   vec4 offsetFromFace = vDirectionalShadowCoord[0] - unbiased;
   #ifdef USE_REVERSED_DEPTH_BUFFER
    if (offsetFromFace.z < 0.0) vDirectionalShadowCoord[0] = unbiased - offsetFromFace;
   #else
    if (offsetFromFace.z > 0.0) vDirectionalShadowCoord[0] = unbiased - offsetFromFace;
   #endif
  #endif
 `)
}

export function shadows(ctx,light,state){
 const maps=ctx.renderer?.shadowMap
 const previous=maps&&{
  type:maps.type,enabled:maps.enabled,autoUpdate:maps.autoUpdate,needsUpdate:maps.needsUpdate
 }
 const shadow=light.shadow,view=shadow.camera
 const sun=state.sunDir
 const right=new T.Vector3().crossVectors(view.up,sun).normalize()
 const up=new T.Vector3().crossVectors(sun,right)
 const center=new T.Vector3(),target=light.target.position
 const bikePosition=new T.Vector3(),bikeRotation=new T.Quaternion()
 const jetPosition=new T.Vector3(),jetRotation=new T.Quaternion()
 let jetVisible=false
 let riding=false,lastLean,lastSteer,lastCockpit
 let lastQuality,lastTick,lastClock,texel
 light.position.copy(target).addScaledVector(sun,180)

 function update({camera,near,air,clock,shadowRange=192,motorcycle,aircraft}){
  if(!maps)return
  // A dive can start before the first air frame. The refracted shore
  // still needs direct sunlight, but has no valid shadow map to sample.
  maps.autoUpdate=false
  const base=quality[near]??quality.medium
  const width=base.width*shadowRange/192
  const q=lastQuality?.base===base&&lastQuality.width===width?lastQuality:{...base,base,width}
  // Flying high above the island, track the ground below the camera
  // and gently hand off to the baked shading as the view widens.
  center.copy(camera.position)
  const ground=air?Math.max(0,(ctx.highway?.height??ctx.terrain?.height)?.(center.x,center.z)??0):0
  const height=center.y-ground
  maps.enabled=light.castShadow=air&&height<.93*q.width
  if(!maps.enabled){
   maps.needsUpdate=false
   lastTick=undefined
   return
  }
  maps.type=T.PCFShadowMap
  if(q!==lastQuality){
   lastQuality=q
   lastTick=undefined
   const size=Math.min(q.size,ctx.renderer.capabilities?.maxTextureSize??q.size)
   shadow.mapSize.set(size,size)
   texel=q.width/size
   view.left=view.bottom=-q.width/2
   view.right=view.top=q.width/2
   view.near=1
   view.far=Math.max(360,q.width*1.6)
   view.updateProjectionMatrix()
   shadow.bias=-.7*texel/(view.far-view.near)
  }
  center.y=Math.min(center.y,ground+3)
  const cover=state.occlusion
  shadow.radius=.68+.4*cover
  shadow.normalBias=(shadow.radius+.78)*texel
  shadow.intensity=(.93-.5*cover)*(1-T.MathUtils.smoothstep(height,.24*q.width,.93*q.width))

  // The chase camera follows the bike every rendered frame, independently
  // of the weather clock. Reusing an older silhouette makes it slide back
  // and snap forward. Compare the actual pose, including landing and lean.
  const bike=motorcycle&&ctx.motorcycle
  const moved=riding!==!!bike||bike&&(
   !bikePosition.equals(bike.root.position)||!bikeRotation.equals(bike.root.quaternion)||
   lastLean!==motorcycle.lean||lastSteer!==motorcycle.steer||lastCockpit!==bike.view.cockpit)
  // A chase view can move less than the 2 m map reuse threshold while
  // the jet crosses dozens of texels. Never project the old silhouette
  // onto the new pose. Also clear it when switching to the nose camera.
  const visible=!!aircraft?.visible
  const jetMoved=jetVisible!==visible||visible&&(
   !jetPosition.equals(aircraft.position)||!jetRotation.equals(aircraft.quaternion))
  const tick=Math.floor(clock*q.hz)
  // A moving hull can travel several texels between budgeted updates.
  // Refresh with its pose at close range, but reuse paused frames.
  if(!moved&&!jetMoved&&tick===lastTick&&center.distanceToSquared(target)<4){
   if(clock===lastClock||!ctx.boats?.vessels.some(ship=>
    ship.main.visible&&ship.main.position.distanceToSquared(camera.position)<(32+ship.length*.5)**2
   ))return
  }
  jetVisible=visible
  if(visible){
   jetPosition.copy(aircraft.position)
   jetRotation.copy(aircraft.quaternion)
  }
  riding=!!bike
  if(bike){
   bikePosition.copy(bike.root.position)
   bikeRotation.copy(bike.root.quaternion)
   lastLean=motorcycle.lean
   lastSteer=motorcycle.steer
   lastCockpit=bike.view.cockpit
  }
  lastTick=tick
  lastClock=clock
  // Snap in the sun's orthographic basis so a stationary roof edge
  // keeps the same subpixel coverage as the viewer walks past it.
  const x=Math.round(center.dot(right)/texel)*texel
  const y=Math.round(center.dot(up)/texel)*texel
  const z=Math.round(center.dot(sun))
  target.copy(right).multiplyScalar(x).addScaledVector(up,y).addScaledVector(sun,z)
  light.position.copy(target).addScaledVector(sun,view.far*.5)
  maps.needsUpdate=true
 }
 function dispose(){
  // The coast owner releases light.shadow with the other scene resources.
  if(maps)Object.assign(maps,previous)
 }
 return {update,dispose}
}
