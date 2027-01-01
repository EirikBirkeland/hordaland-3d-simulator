import {jetModel} from './jet/model.js'
import * as T from '../../vendor/three/three.module.js'

// The air view and its reflection both draw into linear render targets.
// Match their actual lighting, including the unshadowed flight variant.
export function prepareBergen({renderer,camera,coast},city){
 const panel=document.getElementById('bergenWarm')
 const meter=panel.querySelector('progress'),label=panel.querySelector('span'),value=panel.querySelector('output')
 const target=new T.WebGLRenderTarget(1,1)
 const lightScene=new T.Scene(),sun=new T.DirectionalLight()
 lightScene.fog=coast.userData.airFog
 lightScene.add(sun,new T.HemisphereLight())
 const shaders=[],geometries=[],seen=new Set(),unique=new Set()
 const sphere=new T.Sphere(),maps=new Set(),depths=new Map()
 coast.updateMatrixWorld(true)
 // Keep these material references until the coast is released. The first
 // aircraft otherwise introduces new shader variants at take-off.
 const aircraft=jetModel(),stone=coast.getObjectByName('Hordaland · road terrain')?.material
 function collect(o,regional=false){
  if(!o.isMesh&&!o.isLine&&!o.isPoints)return
  const g=o.geometry
  if(!g?.attributes.position)return
  let nearby=true
  if(regional&&g.boundingSphere&&!o.isInstancedMesh){
   sphere.copy(g.boundingSphere).applyMatrix4(o.matrixWorld)
   nearby=Math.abs(sphere.center.z-city.matrixWorld.elements[14])<=16500+sphere.radius
  }
  if(nearby&&!unique.has(g)&&!g.isInstancedBufferGeometry){
   unique.add(g)
   geometries.push(g)
  }
  for(const material of Array.isArray(o.material)?o.material:[o.material]){
   // Terrain and forest materials are shared with distant regional tiles.
   // Their unshadowed variants first appear while crossing the city by air.
   if(!nearby&&material!==stone&&!g.isInstancedBufferGeometry)continue
   const key=[material.id,o.type,!!o.instanceColor,!!g.attributes.normal,g.attributes.color?.itemSize,!!g.attributes.tangent].join('/')
   if(seen.has(key))continue
   seen.add(key)
   // Borrow geometry and materials without reparenting the visible meshes.
   const sample=Object.create(o)
   sample.children=[]
   sample.material=material
   shaders.push(sample)
   for(const map of [material.map,material.normalMap,material.alphaMap,material.roughnessMap,material.emissiveMap]){
    if(map?.image&&!map.isRenderTargetTexture&&!map.isVideoTexture)maps.add(map)
   }
   if(o.castShadow&&!o.isInstancedMesh){
    // Match the shadow pass for cutouts, open surfaces and solid walls.
    const side=material.shadowSide??(material.side===T.DoubleSide?T.DoubleSide:material.side===T.FrontSide?T.BackSide:T.FrontSide)
    const depthKey=[side,!!material.map,!!material.alphaTest,!!g.attributes.normal].join('/')
    if(!depths.has(depthKey)){
     const depth=new T.MeshDepthMaterial({side,map:material.map,alphaTest:material.alphaTest})
     depths.set(depthKey,depth)
     const caster=Object.create(sample)
     caster.material=depth
     shaders.push(caster)
    }
   }
  }
 }
 aircraft.root.traverse(o=>collect(o))
 coast.traverse(o=>collect(o,true))
 // The upload pass binds the real buffers with one cheap material. It
 // never renders the scene or changes any object's visibility or range.
 const upload=new T.Scene(),material=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
 const batch=new T.Group(),copies=[]
 const buffers=new WeakSet(),primed=new WeakSet()
 const total=shaders.length*2,textures=[...maps]
 let textured=0
 let cancelled=false,raf,timer,compiled=0,loaded=0
 function display(title,done,count){
  if(label.textContent!==title){
   label.textContent=title
   meter.setAttribute('aria-label',title)
  }
  const percent=done===count?100:Math.floor(100*done/count)
  value.textContent=percent+'%'
  meter.max=Math.max(count,1)
  meter.value=done
  panel.hidden=false
 }
 function submit(){
  const maps=renderer.shadowMap,enabled=maps.enabled,type=maps.type
  const shadow=compiled<shaders.length
  const start=compiled%shaders.length
  batch.children=shaders.slice(start,start+24)
  try{
   maps.enabled=sun.castShadow=shadow
   maps.type=T.PCFShadowMap
   // Three submits the jobs synchronously, then polls parallel compilation.
   return renderer.compileAsync(batch,camera,lightScene)
  }finally{
   maps.enabled=enabled
   maps.type=type
  }
 }
 function uploadBatch(){
  let bytes=0
  upload.clear()
  while(loaded<geometries.length&&bytes<8*1024*1024&&upload.children.length<96){
   const g=geometries[loaded++],i=upload.children.length
   // Road tiles share the same large survey attributes.
   for(const attribute of [g.index,...Object.values(g.attributes)]){
    const a=attribute?.data??attribute
    if(!a||buffers.has(a))continue
    buffers.add(a)
    bytes+=a.array.byteLength
   }
   const mesh=copies[i]??=new T.Mesh(g,material)
   mesh.geometry=g
   mesh.frustumCulled=false
   upload.add(mesh)
  }
  renderer.render(upload,camera)
 }
 function release(){
  target.dispose()
  material.dispose()
  upload.clear()
  copies.length=shaders.length=geometries.length=batch.children.length=0
  textures.length=0
  maps.clear()
  seen.clear()
  unique.clear()
 }
 async function advance(){
  if(cancelled)return
  try{
   const previous=renderer.getRenderTarget()
   let ready
   try{
    renderer.setRenderTarget(target)
    if(compiled<total)ready=submit()
    if(loaded<geometries.length)uploadBatch()
    const end=performance.now()+1.5
    while(textured<textures.length&&performance.now()<end)renderer.initTexture(textures[textured++])
   }finally{renderer.setRenderTarget(previous)}
   if(ready){
    await ready
    if(cancelled)return
    // Three delays uniform / attribute discovery until first use. Do
    // that after the parallel compile has signalled completion.
    for(const o of batch.children){
     const program=renderer.properties.get(o.material).currentProgram
     if(!program||primed.has(program)||!program.isReady())continue
     program.getUniforms()
     program.getAttributes()
     primed.add(program)
    }
    compiled+=batch.children.length
    display('Bergen shaders',compiled,total)
   }else display('Bergen assets',loaded+textured,geometries.length+textures.length)
   if(compiled<total||loaded<geometries.length||textured<textures.length)raf=requestAnimationFrame(advance)
   else{
    release()
    timer=setTimeout(()=>{panel.hidden=true},1000)
   }
  }catch(error){
   console.warn('Bergen will prepare remaining resources on demand',error)
   dispose()
  }
 }
 function dispose(){
  if(cancelled)return
  cancelled=true
  aircraft.dispose()
  for(const depth of depths.values())depth.dispose()
  depths.clear()
  cancelAnimationFrame(raf)
  clearTimeout(timer)
  panel.hidden=true
  release()
 }
 display('Bergen shaders',0,total)
 raf=requestAnimationFrame(advance)
 return dispose
}
