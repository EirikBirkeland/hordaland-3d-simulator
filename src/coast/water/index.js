import * as T from '../../../vendor/three/three.module.js'
import {airVertex,airFragment} from './air.js'
import {diveFragment} from './dive.js'
import {mirrorCamera} from './mirror.js'
import {windowCamera} from './window.js'

const cell=value=>({value})

// Three normally walks even invisible children on every render, including
// the sun pass. Update the visible branches once per view. A newly visible
// static mesh must pick up transforms its ancestors changed while hidden.
function updateVisible(node){
 if(!node.visible)return
 node.updateWorldMatrix(false,false,true)
 for(const child of node.children)updateVisible(child)
}

// A single auxiliary view alternates between two jobs. Above the waves it
// sees the mirrored shoreline. From below it sees the air side of the lens.
export function coastWater(renderer,water,renderDive){
 const {uniforms:u,sky}=water
 const cameraB=new T.PerspectiveCamera()
 cameraB.userData.waterCapture=true
 const size=new T.Vector2()
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const auxiliary=new T.WebGLRenderTarget(1,1,{
  type:hdr?T.HalfFloatType:T.UnsignedByteType,colorSpace:hdr?T.LinearSRGBColorSpace:T.SRGBColorSpace,
  minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
 })
 const projection=cell(new T.Matrix4())
 const uniforms={...u,mirror:cell(auxiliary.texture),shore:cell(auxiliary.texture),
  mirrorVP:projection,shoreVP:projection,coastHaze:cell(new T.Color()),coastDensity:cell(0),
  coastSun:cell(new T.Vector3()),projectionShift:cell(new T.Vector2()),reliefGain:cell(1),
  coastZenith:cell(new T.Color()),shoreAvailable:cell(false),
  rendered:cell(null),zBuffer:cell(null),clip:cell(new T.Vector2()),metres:cell(new T.Vector2()),
  texel:cell(new T.Vector2()),viewToWorld:cell(new T.Matrix3()),photoLens:cell(new T.Vector3())}
 const screen=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({
  uniforms,vertexShader:airVertex,fragmentShader:airFragment,depthTest:false,depthWrite:false
 }))
 screen.geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 screen.frustumCulled=false
 const under=new T.ShaderMaterial({
  uniforms,vertexShader:sky.material.vertexShader,fragmentShader:diveFragment,
  depthTest:false,depthWrite:false,side:T.BackSide
 })
 const hidden=[],covered=[],copies=new WeakMap()
 function hideCopies(subsea){
  // A boat or skerry may carry both an air material extending below
  // the waterline and a matching wet mesh lit by the diving renderer.
  if(!subsea)return
  let twins=copies.get(subsea)
  if(!twins){
   twins=[]
   subsea.traverse(node=>{if(node.userData.submergedOnly)twins.push(node)})
   copies.set(subsea,twins)
  }
  for(const node of twins){
   if(node.visible){
    covered.push(node)
    node.visible=false
   }
  }
 }
 // Keep the texture and the world-to-clip matrix as a pair. The refracted
 // ray is still evaluated for every pixel of every frame as the diver turns.
 const lastEye=new T.Vector3(),lastRotation=new T.Quaternion(),lastSize=new T.Vector2()
 let primed=false,capturedAt=-Infinity,lastQuality,lastFov
 function shoreView(scene,coast,camera,quality,options){
  const live=camera.position.y<-.45&&!camera.userData.fullRange&&!options?.photoTarget
  const age=u.clock.value-capturedAt
  if(live&&age>=0&&age<.080&&lastSize.equals(size)&&quality===lastQuality&&camera.fov===lastFov&&
   lastEye.distanceToSquared(camera.position)<.22*.22&&Math.abs(lastRotation.dot(camera.quaternion))>.996)return
  captureCoast(scene,coast,camera,quality,false,null,live)
  capturedAt=live?u.clock.value:-Infinity
  lastEye.copy(camera.position);lastRotation.copy(camera.quaternion)
  lastSize.copy(size);lastQuality=quality;lastFov=camera.fov
 }
 function captureCoast(scene,coast,camera,quality,air,resolution,live=false){
  capturedAt=-Infinity
  // The moving, low-pass filtered underwater window occupies only part
  // of the viewport. Keep full detail for the split waterline and photos.
  const budget=live?480_000:quality==='high'?1_800_000:quality==='medium'?1_000_000:500_000
  const scale=air&&resolution?resolution*(quality==='high'?1:quality==='medium'?.72:.5):
   Math.min(air?.70:.82,Math.sqrt(budget/(size.x*size.y)))
  auxiliary.setSize(Math.max(1,Math.round(size.x*scale)),Math.max(1,Math.round(size.y*scale)))
  if(air)mirrorCamera(camera,cameraB,projection.value)
  else windowCamera(camera,cameraB,projection.value)
  cameraB.layers.mask=camera.layers.mask
  cameraB.layers.disable(29) // Foreground rain belongs to the viewer only.
  const shadows=renderer.shadowMap
  const automatic=shadows?.autoUpdate,needs=shadows?.needsUpdate
  const fog=scene.fog
  try{
   // Only the coast belongs in the air capture. Hide the main camera's
   // attachments, underwater animals, bubbles and all the seabed groups.
   for(const node of scene.children){
    if(node!==coast&&node.visible){
     hidden.push(node)
     node.visible=false
    }
   }
   coast.visible=true
   scene.fog=coast.userData.airFog??fog
   if(shadows)shadows.autoUpdate=shadows.needsUpdate=false
   renderer.setRenderTarget(auxiliary)
   if(!air)updateVisible(coast)
   // The first turn often exposes the opposite bank. Upload its meshes
   // during startup too, then leave the requested projection in the target.
   if(!primed&&live){
    const orientation=cameraB.quaternion.clone()
    cameraB.rotateOnWorldAxis(new T.Vector3(0,1,0),Math.PI)
    renderer.render(scene,cameraB)
    cameraB.quaternion.copy(orientation)
   }
   renderer.render(scene,cameraB)
   primed=true
  }finally{
   renderer.setRenderTarget(null)
   if(shadows){shadows.autoUpdate=automatic;shadows.needsUpdate=needs}
   scene.fog=fog
   for(const node of hidden)node.visible=true
   hidden.length=0
  }
 }
 function precipitation(camera,rain,depth){
  // Streaks in front of the sea would otherwise be tinted as seabed.
  // Draw just the rain geometry, testing against the original scene
  // depth in its fragment shader. The main canvas has no such attachment.
  const mask=camera.layers.mask,clear=renderer.autoClear
  try{
   camera.layers.set(29)
   renderer.autoClear=false
   rain.material.uniforms.rainDepth.value=depth
   renderer.render(rain,camera)
  }finally{
   renderer.autoClear=clear
   camera.layers.mask=mask
  }
 }
 function render(scene,camera,quality,options,{coast,subsea,marine}){
  const wasSky=sky.visible,original=sky.material,wasCoast=coast.visible,particles=marine?.visible
  const air=camera.position.y>=0
  const fog=coast.userData.airFog??scene.fog
  uniforms.coastHaze.value.copy(fog?.color??fallbackHaze)
  uniforms.coastZenith.value.copy(coast.userData.airZenith??fallbackZenith)
  uniforms.coastSun.value.copy(coast.userData.airSun??fallbackSun)
  uniforms.coastDensity.value=fog?.density??.00026
  renderer.getDrawingBufferSize(size)
  camera.updateMatrixWorld()
  const w=camera.matrixWorld.elements,p=camera.projectionMatrix.elements
  uniforms.projectionShift.value.set(p[8],p[9])
  uniforms.reliefGain.value=options?.relief??1
  const span=Math.abs(w[1]/p[0])+Math.abs(w[5]/p[5])
  const minY=-w[9]-span
  uniforms.metres.value.set(1/p[0],1/p[5])
  uniforms.texel.value.set(1/size.x,1/size.y)
  const auto=scene.matrixWorldAutoUpdate
  try{
   if(!air){
    scene.matrixWorldAutoUpdate=false
    // Pay for initial GPU uploads with the first scene build instead of
    // the first time the camera happens to turn towards the surface.
    if(!primed&&camera.position.y<-.45&&!options?.photoTarget)shoreView(scene,coast,camera,quality,options)
    // Below the scattering horizon or when looking down, the original
    // pass needs no air view. A tilted swell can widen Snell's window.
    const pitch=Math.asin(T.MathUtils.clamp(-w[9],-1,1))
    const top=pitch+Math.atan2(span,Math.hypot(w[1],w[5]))
    const snellAngle=.59-.53*u.weatherWind.value
    const reach=115*Math.sin(Math.min(Math.PI*.5,top))+.27
    if(top>0&&(camera.userData?.fullRange||camera.position.y>-reach)){
     // Keep the reflected water identical as the camera tips up far
     // enough to glimpse air for the first time.
     const capture=camera.position.y>-.12||top>snellAngle
     if(capture&&!options?.photoIndex)shoreView(scene,coast,camera,quality,options)
     uniforms.shoreAvailable.value=capture
     uniforms.shore.value=capture?auxiliary.texture:null
     sky.material=under
    }
    sky.visible=true
    coast.visible=false
    updateVisible(scene)
    renderDive(scene,camera,quality,options)
    return
   }
   coast.visible=true
   sky.visible=false
   if(marine)marine.visible=false
   hideCopies(subsea)
   // Share the transforms between the surface and mirror passes as the
   // diver comes up for air. Keep the ordinary land and flight path intact.
   // Bergen also has thousands of hidden tiles. Compute visible transforms
   // once and reuse them for the reflected view, as at the waterline.
   if((camera.position.y<1||coast.userData.bergenPreview)&&auto){
    updateVisible(scene)
    scene.matrixWorldAutoUpdate=false
   }
   u.shadowTexel.value=0
   u.fullPass.value=quality==='high'?1:0
   const target=renderDive.capture(options,quality)
   uniforms.rendered.value=target.texture
   uniforms.zBuffer.value=target.depthTexture
   uniforms.viewToWorld.value.setFromMatrix4(camera.matrixWorld)
   uniforms.clip.value.set(camera.near,camera.far)
   uniforms.photoLens.value.set(options?.focus>0?options.focus:0,options?.cinematic?1:0,options?.supersample||1)
   try{
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
   }finally{
    renderer.setRenderTarget(null)
   }
   const triangles=renderer.info.render.triangles
   if(minY<0&&u.mirrorGain.value>0&&!options?.photoIndex)captureCoast(scene,coast,camera,quality,true,options?.mirrorScale)
   if(options?.photoTarget)renderer.setRenderTarget(options.photoTarget)
   renderer.render(screen,camera)
   // Back-to-front spray at the air/water interface needs the resolved
   // ocean behind it and the original hull depth in front of it.
   coast.userData.drawWakes?.(renderer,camera,target.depthTexture)
   const rain=coast.userData.rain
   if(rain?.visible&&u.weatherRain.value>0)precipitation(camera,rain,target.depthTexture)
   // F3 accumulates all submissions, including the reflected view.
   if(renderer.info.autoReset!==false)renderer.info.render.triangles=triangles
  }finally{
   scene.matrixWorldAutoUpdate=auto
   for(const node of covered)node.visible=true
   covered.length=0
   coast.visible=wasCoast
   sky.material=original
   sky.visible=wasSky
   if(marine)marine.visible=particles
  }
 }
 function dispose(){
  auxiliary.dispose()
  screen.material.dispose()
  screen.geometry.dispose()
  under.dispose()
 }
 return {render,dispose}
}
const fallbackHaze=new T.Color(.54,.66,.72)
const fallbackZenith=new T.Color(.21,.46,.74)
const fallbackSun=new T.Vector3(-.85,.49,.23).normalize()
