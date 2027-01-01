import * as T from '../../../../../vendor/three/three.module.js'
import {mirrorCamera} from '../../../water/mirror.js'
import {interactionGLSL} from '../../../pond/interactive.js'
import {lakes} from './lakes.js'

const vertexShader=`
varying vec3 point;
varying vec2 bank;
void main(){
 point=position;
 bank=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`
${interactionGLSL}
varying vec3 point;
varying vec2 bank;
uniform sampler2D field,coastline,reflection;
uniform float clock,weatherWind,weatherDirect,rippleGain,reflectivity,density;
uniform vec3 zenith,haze,sunDir;
uniform mat4 vp;
#ifdef LIVING_LAKE
uniform vec4 rises[12];
#endif
void main(){
 vec3 ray=point-cameraPosition;
 float distanceM=max(.01,length(ray));
 ray/=distanceM;
 vec2 p=mat2(.8,.6,-.6,.8)*point.xz;
 vec2 wind=vec2(.45+.52*weatherWind,.084)*clock;
 vec2 gust=texture2D(field,(p-wind)*vec2(.002,.005)).rb-.5;
 vec2 ripple=texture2D(field,(p-.44*wind)*vec2(.051,.018)+gust*.15).rb-.5;
 vec2 chop=texture2D(field,(p.yx+.18*wind)*vec2(.227,.63)+ripple*.07).rb-.5;
 float shallow=texture2D(coastline,bank).r;
 float strength=(.84+.68*gust.x+.63*weatherWind)*rippleGain;
 vec2 tilt=(.027*gust+.086*ripple+.12*chop)*strength*(1.-.64*shallow);
 #ifdef LIVING_LAKE
 if(distanceM<130.){
  for(int i=0;i<12;i++){
   vec4 rise=rises[i];
   float age=clock-rise.z;
   if(age<0.||age>3.4)continue;
   vec2 delta=point.xz-rise.xy;
   float d=length(delta),phase=d-age*(.38+.29*rise.w);
   float wave=sin(phase*34.)*exp(-phase*phase*21.);
   tilt+=wave*delta/max(.035,d)*rise.w*.145*(1.-smoothstep(.18,3.4,age));
  }
 }
 #endif
 vec3 wake=disturbance(point.xz,point.y);
 tilt-=wake.xy;
 vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
 vec3 r=reflect(ray,n);
 r.y=abs(r.y);
 float azimuth=atan(r.z,r.x)/6.2831853+.5;
 float ridge=textureLod(coastline,vec2(azimuth,.5/float(textureSize(coastline,0).y)),0.).g;
 vec3 sky=mix(haze,zenith,smoothstep(.01,.72,r.y));
 vec3 hills=haze*vec3(.12,.19,.193)*(.94+.37*gust.y+.12*ripple.x);
 vec3 scene=mix(hills,sky,smoothstep(ridge-.018,ridge+.025,r.y));
 if(reflectivity>0.){
  vec4 ref=vp*vec4(r,0.);
  vec2 uv=.5+.5*ref.xy/max(.001,ref.w);
  vec2 edge=abs(uv-.5);
  float valid=1.-smoothstep(.45,.5,max(edge.x,edge.y));
  scene=mix(scene,textureLod(reflection,uv,.36+.8*weatherWind).rgb,valid*reflectivity);
 }
 vec3 bed=mix(vec3(.009,.064,.077),vec3(.113,.173,.134),shallow)*haze*1.3;
 float fresnel=.078+.90*pow(1.-clamp(-dot(ray,n),0.,1.),4.4);
 vec3 color=mix(bed,scene,fresnel);
 float sparkle=pow(clamp(dot(r,sunDir),0.,1.),490.);
 color+=vec3(1.,.89,.74)*sparkle*weatherDirect*(.22+1.8*fresnel);
 float fog=density*distanceM;
 float opacity=1.;
 #ifdef LIVING_LAKE
 // Grazing angles stay reflective. At the bank the viewer sees through
 // to the real stones and submerged animals under the surface.
 float opening=max(.16,shallow)*(1.-smoothstep(8.,72.,distanceM));
 opacity=1.-min(.83,opening*1.04)*(1.-fresnel);
 color+=scene*fresnel*(1./opacity-1.);
 #endif
 color=mix(color,vec3(.73,.88,.92),.56*wake.z);
 gl_FragColor=vec4(mix(haze,color,exp(-fog*fog)),opacity);
 #include <colorspace_fragment>
}`

// One small map per basin. Red records the littoral band, including islands.
// The green row stores the apparent elevation of the local skyline by bearing.
function basinMap(rings,box,y,height,limit){
 const span=box.getSize(new T.Vector2()),centre=box.getCenter(new T.Vector2())
 const scale=Math.min(.8,limit/Math.max(span.x,span.y))
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(128,Math.ceil(span.x*scale)+4)
 canvas.height=Math.ceil(span.y*scale)+4
 const pen=canvas.getContext('2d')
 pen.fillStyle='#000';pen.fillRect(0,0,canvas.width,canvas.height)
 pen.lineJoin='round'
 for(const ring of rings){
  pen.beginPath()
  for(const v of ring)pen.lineTo((v.x-box.min.x)*scale+2,(v.y-box.min.y)*scale+2)
  pen.closePath()
  for(const w of [32,22,15,10,6,3]){
   pen.strokeStyle='rgba(255,0,0,.27)'
   pen.lineWidth=scale*w
   pen.stroke()
  }
 }
 const row=pen.getImageData(0,0,canvas.width,1)
 for(let i=0;i<canvas.width;i++){
  const angle=((i+.5)/canvas.width-.5)*2*Math.PI
  const dx=Math.cos(angle),dz=Math.sin(angle)
  let peak=0
  for(let d=60;d<4400;d*=1.42){
   const rise=height(centre.x+d*dx,centre.y+d*dz)-y
   peak=Math.max(peak,rise/Math.hypot(d,rise))
  }
  row.data[i*4+1]=Math.round(255*peak)
 }
 pen.putImageData(row,0,0)
 const texture=new T.CanvasTexture(canvas)
 texture.flipY=false
 const uv=rings.flat().flatMap(v=>[((v.x-box.min.x)*scale+2)/canvas.width,((v.y-box.min.y)*scale+2)/canvas.height])
 return {texture,uv}
}

// Reuse the fjord's oblique clip projection in lake-relative coordinates.
// A single bounded target, never rendered recursively from the sea mirror.
function planar(mesh,group,level,box){
 const source=new T.PerspectiveCamera(),mirror=new T.PerspectiveCamera()
 mirror.userData.waterCapture=true
 const size=new T.Vector2(),u=mesh.material.uniforms
 const frustum=new T.Frustum(),projection=new T.Matrix4()
 const bounds=new T.Box3(new T.Vector3(box.min.x,level,box.min.y),new T.Vector3(box.max.x,level,box.max.y))
 let target
 mesh.material.addEventListener('dispose',()=>target?.dispose())
 return (renderer,scene,camera)=>{
  u.reflectivity.value=0
  if(camera.userData.waterCapture||camera.position.y<=level)return
  const dist=box.distanceToPoint(size.set(camera.position.x,camera.position.z))
  if(dist>=1050)return
  frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  if(!frustum.intersectsBox(bounds))return
  renderer.getDrawingBufferSize(size)
  const scale=Math.min(.55,Math.sqrt(520000/(size.x*size.y)))
  target??=new T.WebGLRenderTarget(1,1,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  target.setSize(Math.round(size.x*scale),Math.round(size.y*scale))
  source.fov=camera.fov;source.aspect=camera.aspect;source.zoom=camera.zoom
  source.near=camera.near;source.far=camera.far;source.layers.mask=camera.layers.mask
  camera.matrixWorld.decompose(source.position,source.quaternion,source.scale)
  source.position.y-=level
  mirrorCamera(source,mirror,u.vp.value)
  mirror.position.y+=level
  mirror.updateMatrixWorld()
  mirror.layers.disable(29)
  const previous=renderer.getRenderTarget(),shadow=renderer.shadowMap
  const auto=shadow.autoUpdate,dirty=shadow.needsUpdate
  try{
   group.visible=false
   shadow.autoUpdate=shadow.needsUpdate=false
   renderer.setRenderTarget(target)
   if(!renderer.autoClear)renderer.clear()
   renderer.render(scene,mirror)
  }finally{
   renderer.setRenderTarget(previous)
   shadow.autoUpdate=auto;shadow.needsUpdate=dirty
   group.visible=true
  }
  u.reflection.value=target.texture
  u.reflectivity.value=1-T.MathUtils.smoothstep(dist,740,1050)
 }
}

// The sampled terrain may meet water just outside the surveyed ring.
// Extend only the edge beneath the bank, without changing triangulation
// around narrow channels or islands. Reuse the shallow edge colour.
function overlapBanks(rings,margin,y,positions,uv,faces){
 const incoming=new T.Vector2(),outgoing=new T.Vector2()
 let start=0
 for(const ring of rings){
  const n=ring.length,outer=positions.length/3
  const sign=T.ShapeUtils.isClockWise(ring)===(start===0)?1:-1
  for(let i=0;i<n;i++){
   const p=ring[i],next=(i+1)%n
   incoming.subVectors(p,ring[(i+n-1)%n]).normalize()
   outgoing.subVectors(ring[next],p).normalize()
   const k=sign*margin/Math.max(.75,1+incoming.dot(outgoing))
   positions.push(p.x-k*(incoming.y+outgoing.y),y,p.y+k*(incoming.x+outgoing.x))
   uv.push(uv[2*(start+i)],uv[2*(start+i)+1])
   faces.push([start+i,start+next,outer+i],[outer+i,start+next,outer+next])
  }
  start+=n
 }
}

export function water({ctx,height},basins=lakes,margin=0){
 const mountain=basins===lakes
 const group=new T.Group()
 group.name=mountain?'Romarheim · mountain lakes':'E39 · lakes'
 ctx.coast.add(group)
 const {field,clock,weatherWind,weatherDirect,rippleGain}=ctx.water.uniforms
 for(const {name,y,points,holes=[]} of basins){
  const rings=[points,...holes].map(ring=>ring.map(([x,z])=>new T.Vector2(x,z)))
  const faces=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1))
  const box=new T.Box2().setFromPoints(rings[0])
  const {texture,uv}=basinMap(rings,box,y,height,mountain?1000:384)
  const geometry=new T.BufferGeometry()
  const positions=rings.flat().flatMap(v=>[v.x,y,v.y])
  if(margin)overlapBanks(rings,margin,y,positions,uv,faces)
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(faces.flat())
  ctx.water.wakes?.register((x,z)=>{
   if(x<box.min.x||x>box.max.x||z<box.min.y||z>box.max.y)return
   let inside=false
   for(const ring of rings){
    let a=ring[ring.length-1]
    for(const b of ring){
     if((a.y>z)!==(b.y>z)&&x<(b.x-a.x)*(z-a.y)/(b.y-a.y)+a.x)inside=!inside
     a=b
    }
   }
   if(inside)return y
  })
  const uniforms={...ctx.water.wakes?.uniforms,field,clock,weatherWind,weatherDirect,rippleGain,coastline:{value:texture},
   zenith:{value:null},haze:{value:null},density:{value:0},sunDir:{value:null},
   vp:{value:new T.Matrix4()},reflection:{value:null},reflectivity:{value:0}}
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide})
  material.addEventListener('dispose',()=>texture.dispose())
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  const capture=mountain&&name==='Storevatnet'?planar(mesh,group,y,box):null
  if(capture){
   ctx.lakeSurface=mesh
   uniforms.rises={value:Array.from({length:12},()=>new T.Vector4(0,0,-10,0))}
   material.defines.LIVING_LAKE=1
   material.transparent=true
   material.forceSinglePass=true
   mesh.renderOrder=-1
  }
  mesh.onBeforeRender=(renderer,scene,camera)=>{
   const {airZenith,airFog,airSun}=ctx.coast.userData
   uniforms.zenith.value=airZenith
   uniforms.haze.value=airFog.color
   uniforms.density.value=airFog.density
   uniforms.sunDir.value=airSun
   capture?.(renderer,scene,camera)
  }
  group.add(mesh)
 }
}
