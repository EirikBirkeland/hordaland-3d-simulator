import * as T from '../vendor/three/three.module.js'

// Keep the animal itself as the selection. Slot numbers change whenever a
// shoal crosses the frustum, re-sorts its translucent parts or changes LOD.
const outlined=new WeakSet()
export const hasWireframe=animal=>outlined.has(animal)

export function wireframe(scene,camera,button,notify){
 let all=false,animal=null,target=null,instanceId,overlay
 const ray=new T.Raycaster()
 const lines=new T.MeshBasicMaterial({wireframe:true,color:0x73ffda,side:T.DoubleSide,depthWrite:false})
 // Give the triangles a small depth bias over the original surface.
 lines.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n gl_Position.z -= 0.00002 * gl_Position.w;')
 }
 function clear(){
  if(animal)outlined.delete(animal)
  animal=null
  overlay?.removeFromParent()
  overlay=target=instanceId=null
 }
 function updateButton(){
  button.setAttribute('aria-pressed',String(all||!!animal||!!target))
  button.title=animal||target?'Clear object wireframe (F4)':'Scene wireframe (F4) · Right-click an object to inspect it'
 }
 function reset(){
  clear()
  all=false
  updateButton()
 }
 function toggle(){
  if(target||animal||all)reset()
  else {all=true;updateButton()}
  notify(all?'Wireframe · Right-click to isolate one object':'Normal view')
 }
 function hit(e){
  const rect=e.currentTarget.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
  ray.far=camera.far
  let closest
  const hits=[]
  scene.traverseVisible(mesh=>{
   if(!mesh.isMesh||mesh===overlay||!mesh.layers.test(camera.layers)||
      mesh.material?.visible===false||mesh.material?.defines?.SWIMMERS||
      mesh.material?.colorWrite===false||!mesh.geometry.attributes.position||
      mesh.isInstancedMesh&&!mesh.count||/\b(sky|rain)\b/i.test(mesh.name))return
   hits.length=0
   mesh.raycast(ray,hits)
   for(const h of hits)if(h.distance>=camera.near&&h.distance<ray.far){
    closest=h
    ray.far=h.distance
   }
  })
  return closest
 }
 function inspect(e,picked){
  const model=picked?.isObject3D?picked:null
  const actor=model?null:picked
  const h=picked?null:hit(e)
  const object=model??h?.object
  const same=actor?actor===animal:object===target&&h?.instanceId===instanceId
  reset()
  if(same||!object&&!actor)return
  if(actor){
   animal=actor
   outlined.add(actor)
  }else{
   target=object
   instanceId=h?.instanceId
   if(!model){
    // Never edit the shared material or change its siblings. In a forest
    // display exactly the picked instance using its local transformation.
    overlay=new T.Mesh(object.geometry,lines)
    overlay.raycast=()=>{}
    overlay.matrixAutoUpdate=false
    overlay.layers.mask=object.layers.mask
    overlay.renderOrder=object.renderOrder+1
    object.add(overlay)
   }
  }
  updateButton()
 }
 function draw(render){
  if(overlay){
   if(instanceId!=null){
    overlay.visible=instanceId<target.count
    if(overlay.visible)target.getMatrixAt(instanceId,overlay.matrix)
    overlay.matrixWorldNeedsUpdate=true
   }
   overlay.geometry=target.geometry
   overlay.morphTargetInfluences=target.morphTargetInfluences
  }
  const root=all?scene:animal?.airMesh??(!overlay&&target)
  if(!root)return render()
  // The same scene feeds the water and reflection passes. Scope changes
  // to this frame, including new geometry streamed in since the last frame.
  const changed=[]
  function enable(m){
   if(m?.wireframe===false){changed.push(m);m.wireframe=true}
  }
  try{
   root.traverseVisible(o=>{
    if(!o.isMesh||/\bsky\b/i.test(o.name))return
    if(Array.isArray(o.material))o.material.forEach(enable)
    else enable(o.material)
   })
   return render()
  }finally{
   for(const m of changed)m.wireframe=false
  }
 }
 return {toggle,reset,inspect,draw}
}
