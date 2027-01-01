import {regionalTrees} from './regional.js'
export function streamTrees(scene,data,T){
 const nearby=regionalTrees(scene,data), park=[], layer=new T.Group()
 layer.name='Bergen · specimen trees'
 scene.add(layer)
 scene.traverse(o=>{if(o.userData.parkTrees)park.push(...o.userData.parkTrees)})
 const active=new Map(), pending=new Set(), last=new T.Vector3(Infinity,0,0)
 const clip=new T.Matrix4(), prev=new T.Matrix4(), frustum=new T.Frustum(), sphere=new T.Sphere()
 let wanted=new Set(), lib, stopped=false, visible=true, dirty=true, photo, camera
 function refresh(){if(camera)camera.userData.treeRevision=(camera.userData.treeRevision||0)+1}
 function release(r,g){r.setHidden(false);layer.remove(g);lib.releaseTree(g);active.delete(r)}
 async function load(r){
  pending.add(r)
  try{
   lib=await import('./trees/index.js')
   if(stopped||!wanted.has(r))return
   const g=await lib.createTree(T,r)
   if(stopped||!wanted.has(r)){lib.releaseTree(g);return}
   if(visible)r.setHidden(true)
   layer.add(g);active.set(r,g)
  }catch(e){console.error('Tree upgrade',e);wanted.delete(r)}
  finally{pending.delete(r);if(!stopped)refresh()}
 }
 return {
 show(on){visible=layer.visible=on;for(const r of active.keys())r.setHidden(on);refresh()},
 update(eye,cam){
  camera=cam
  const mode=!!cam?.userData.fullRange
  if(cam)cam.updateWorldMatrix(true,false)
  if(cam)clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(scene.matrixWorld)
  if(dirty||photo!==mode||last.distanceToSquared(eye)>1||cam&&!prev.equals(clip)&&performance.now()-this.time>180){
   dirty=false;last.copy(eye);prev.copy(clip);photo=mode;this.time=performance.now()
   frustum.setFromProjectionMatrix(clip)
   const radius=mode?235:48, scores=[]
   for(const r of park.concat(nearby(eye.x,eye.z,radius))){
    sphere.center.set(r.x,r.ground+r.h*.55,r.z);sphere.radius=.65*r.h
    const d=sphere.center.distanceTo(eye)
    if(d>radius)continue
    if(cam&&d>14&&!frustum.intersectsSphere(sphere))continue
    scores.push([r,d/Math.max(5,r.h)*(active.has(r)?.82:1)])
   }
   wanted=new Set(scores.sort((a,b)=>a[1]-b[1]).slice(0,mode?48:14).map(x=>x[0]))
   for(const [r,g] of active)if(!wanted.has(r))release(r,g)
  }
  for(const r of wanted){
   if(pending.size>=(photo?3:2))break
   if(!active.has(r)&&!pending.has(r)){load(r);break}
  }
 },
 dispose(){stopped=true;for(const [r,g] of active)release(r,g);scene.remove(layer)}
 }
}
