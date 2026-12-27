import * as T from '../../../vendor/three/three.module.js'
import {rockRange,fadeStart2} from '../../fjord/rock-range.js'

// Eye heights and stations in the local frames of motorboat and sjarkhouse.
// The launch has a raised starboard helm, the sjark a central forward watch.
const cabins={
 launch:{eye:[.37,1.763,-.396],sill:1.07,glass:[0x28414c,0x344f58,0x3d5862]},
 netter:{eye:[.015,2.343,-1.53],sill:1.8,glass:[
  0x21323b,0x354c55,0x243b45,0x425c69,0x1e303a,0x3b525e,0x27343a,0x394950
 ]}
}

// The shell, rubber surrounds, glass and reflected sky are all opaque.
// Reuse just the glass triangles so the wipers, seals and bars still occlude
// the figure. Each triangle in a Builder batch has one colour.
function panes(source,{glass,sill}){
 const {position,color}=source.attributes,paint=new T.Color(),indices=[]
 const ids=source.index.array
 for(let i=0;i<ids.length;i+=3){
  const a=ids[i]
  if(position.getY(a)<sill||!glass.includes(paint.fromBufferAttribute(color,a).getHex()))continue
  indices.push(a,ids[i+1],ids[i+2])
 }
 const subset=new T.BufferGeometry().setIndex(indices)
 for(const name of ['position','normal','color'])subset.setAttribute(name,source.attributes[name])
 return subset
}

// Trace the view through each pane, including for the water mirror camera.
// The closest point on a ray in a unit sphere gives a soft silhouette of
// an ellipsoid in cabin space. No alpha sorting, extra lights or textures.
const trace=/* glsl */`
 varying vec3 helmPane,helmRay;
 uniform vec4 helmPose;
 float formAt(vec3 p,vec3 dir,vec3 centre,vec3 radius){
  vec3 v=(p-centre)/radius, d=dir/radius;
  vec3 q=v+d*max(0.,-dot(v,d)/dot(d,d));
  return 1.-smoothstep(.75,1.15,dot(q,q));
 }
 float skipper(){
  vec3 p=helmPane,d=normalize(helmRay);
  // Jacket, sloped shoulders, high collar and a sleeve reaching forward.
  float coat=formAt(p,d,vec3(0.,-.49,.055),vec3(.221,.309,.143));
  coat=max(coat,formAt(p,d,vec3(0.,-.282,.031),vec3(.247,.099,.125)));
  coat=max(coat,formAt(p,d,vec3(0.,-.184,.018),vec3(.113,.091,.114)));
  vec3 arm=p-vec3(.175,-.379,-.139);
  arm.y-=.41*arm.z;
  coat=max(coat,formAt(arm,vec3(d.x,d.y-.41*d.z,d.z),vec3(0.),vec3(.074,.078,.234)));
  // A brief glance to either side. The netter wears a knit cap, the
  // launch driver a short peak. Both face the bow along local -Z.
  mat2 turn=mat2(helmPose.x,helmPose.y,-helmPose.y,helmPose.x);
  p.xz=turn*p.xz;
  d.xz=turn*d.xz;
  float head=formAt(p,d,vec3(0.,.006,0.),vec3(.083,.117,.099));
  head=max(head,formAt(p,d,vec3(0.,-.061,-.034),vec3(.063,.067,.069)));
  head=max(head,formAt(p,d,vec3(0.,-.028,-.097),vec3(.017,.025,.021)));
  float cap=formAt(p,d,vec3(0.,.079,.006),vec3(.094,.055+.022*helmPose.z,.106));
  if(helmPose.z<.5)cap=max(cap,formAt(p,d,vec3(0.,.052,-.088),vec3(.08,.013,.078)));
  return helmPose.w*max(.58*coat,max(.47*head,.65*cap));
 }
`

function watch({kind,main}){
 const cabin=cabins[kind],station=new T.Vector3(...cabin.eye)
 const pose=new T.Vector4(1,0,Number(kind==='netter'),0)
 const material=main.material.clone()
 material.depthFunc=T.EqualDepth
 material.depthWrite=false
 material.onBeforeCompile=shader=>{
  shader.uniforms.helmStation={value:station}
  shader.uniforms.helmPose={value:pose}
  shader.vertexShader='varying vec3 helmPane,helmRay; uniform vec3 helmStation;\n'+
   shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    helmPane=position-helmStation;
    helmRay=position-(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
   `)
  shader.fragmentShader=trace+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   diffuseColor.rgb*=1.-skipper();
  `)
 }
 const mesh=new T.Mesh(panes(main.geometry,cabin),material)
 mesh.name='Helmsman'
 mesh.renderOrder=main.renderOrder+1
 mesh.receiveShadow=main.receiveShadow
 mesh.visible=false
 main.add(mesh)
 return {mesh,main,pose,station}
}

export function helms(ctx,vessels){
 const crew=vessels.filter(ship=>cabins[ship.kind]).map(watch)
 const eye=new T.Vector3()
 return {update({clock=0,camera,detailMeters=rockRange.initial}){
  const limit=detailMeters**2
  for(const {mesh,main,pose,station} of crew){
   eye.copy(station).applyQuaternion(main.quaternion).add(main.position)
   const distance=eye.distanceToSquared(camera.position)
   mesh.visible=main.visible&&distance<limit
   if(!mesh.visible)continue
   const t=clock+pose.z*6.4
   const yaw=.33*Math.sin(.58*t)*Math.cos(.26*t)**6
   pose.set(Math.cos(yaw),Math.sin(yaw),pose.z,1-T.MathUtils.smoothstep(distance,limit*fadeStart2,limit))
  }
 }}
}
