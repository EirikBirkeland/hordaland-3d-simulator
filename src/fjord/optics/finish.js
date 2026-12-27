import * as T from '../../../vendor/three/three.module.js'
import {shared} from '../optics.js'
import {sunPass} from './sun.js'
import {contactGLSL,contactBody} from '../photo/contact.js'
import {lensGLSL,lensBody} from '../photo/lens.js'

const vertexShader=`
varying vec2 uvView;
void main(){uvView=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`

const fragmentShader=shared+`
uniform sampler2D rendered;
uniform highp sampler2D zBuffer;
uniform vec2 metres,clip,texel,projectionShift;
uniform mat3 viewToWorld;
uniform mat4 wreckUV;
uniform highp sampler3D wreckGlow;
uniform float wreckSpill;
varying vec2 uvView;

float depthM(vec2 uv){
 // The lens and contact taps can run in divergent branches. Use the one
 // depth level explicitly and keep the near term exact even at the horizon.
 float z=textureLod(zBuffer,uv,0.).x;
 return clip.x*clip.y/(clip.x+(1.-z)*(clip.y-clip.x));
}
vec3 positionAt(vec2 uv){
 return vec3((uv*2.-1.+projectionShift)*metres,-1.)*depthM(uv);
}

${contactGLSL}
${lensGLSL}

vec3 diveResponse(vec3 c){
 // A gentle rise through diffuse midtones leaves deep water untouched.
 c=max(c,vec3(0.));
 float brightness=dot(c,vec3(.2126,.7152,.0722));
 c*=1.+.075*smoothstep(.025,.28,brightness);
 // Above .5 the brightest channel follows 1 - .25 / peak, joining the
 // linear range at unit slope. One gain keeps kelp and shells in hue.
 float inversePeak=1./max(.5,max(c.r,max(c.g,c.b)));
 return c*(inversePeak*(1.-.25*inversePeak));
}

void main(){
 vec3 p=positionAt(uvView);
 vec3 d=normalize(viewToWorld*p);
 vec3 c=texture2D(rendered,uvView).rgb;
 ${contactBody}
 ${lensBody}
 float distanceM=length(p);
 // Contact shadows affect light reflected from the seabed and animals.
 // Preserve the light scattered by all the water in front of them.
 if(ao<1.){
  vec3 veil=water(d)*(1.-transmit(distanceM));
  // Leave a little cool bounce without stripping reds from crevices.
  c-=max(vec3(0.),c-veil)*((1.-ao)*vec3(.98,.88,.79));
 }
 float rays=shafts(d,distanceM);
 c+=vec3(.48,.97,.85)*rays;
 // Only integrate the light passing through water in front of this pixel.
 // The depth buffer keeps the glow behind solid hull plates and fish.
 if(wreckSpill>0.){
  float stepM=min(16.,distanceM)/14.;
  vec3 delta=mat3(wreckUV)*d*stepM;
  vec3 sampleAt=(wreckUV*vec4(cameraPosition,1.)).xyz+.5*delta;
  vec3 scatter=vec3(0.);
  for(int i=0;i<14;i++){
   vec3 flux=textureLod(wreckGlow,sampleAt,0.).rgb;
   scatter+=flux*exp(-.14*(float(i)+.5)*stepM);
   sampleAt+=delta;
  }
  c+=vec3(.004,.014,.020)*scatter*stepM*wreckSpill*(1.-smoothstep(.95,1.,clarity));
 }
 vec3 result=diveResponse(c);
 // Match the air pass as the camera dome crosses the surface.
 if(cameraPosition.y>-.12){
  vec3 high=max(c-.63,vec3(0.));
  vec3 air=min(c,vec3(.63))+.37*high/(high+.37);
  result=mix(result,air,smoothstep(-.12,0.,cameraPosition.y));
 }
 gl_FragColor=vec4(result,1.);
 #include <colorspace_fragment>
}`

// A direct dive draws geometry into the photo sample. Composited air
// and dive views already have scene depth, saving 42 MiB at 5120×2160.
function sampleDepth(photo,needed){
 if(photo&&photo.depthBuffer!==needed){
  photo.dispose()
  photo.depthBuffer=needed
 }
}

export function finish(renderer,u){
 const cast=sunPass(renderer,u)
 const size=new T.Vector2()
 // Check the attachment formats themselves. Some WebGL drivers advertise
 // MSAA on the back buffer yet cannot resolve multisampled floating point.
 const gl=renderer.getContext()
 const supported=format=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)
 const hdr=renderer.extensions.has('EXT_color_buffer_float')&&supported(gl.RGBA16F)?.length>0
 const samples=supported(hdr?gl.RGBA16F:gl.SRGB8_ALPHA8)
 const depthSamples=supported(gl.DEPTH_COMPONENT24)
 const target=new T.WebGLRenderTarget(1,1,{
  type:hdr?T.HalfFloatType:T.UnsignedByteType,colorSpace:hdr?T.LinearSRGBColorSpace:T.SRGBColorSpace,
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
  samples:[4,2].find(n=>samples?.includes(n)&&depthSamples?.includes(n))??0
 })
 const maxSamples=target.samples
 const uniforms={...u,rendered:{value:target.texture},zBuffer:{value:target.depthTexture},photoLens:{value:new T.Vector3()},
  metres:{value:new T.Vector2()},clip:{value:new T.Vector2()},texel:{value:new T.Vector2()},viewToWorld:{value:new T.Matrix3()},
  projectionShift:{value:new T.Vector2()}}
 const triangle=new T.BufferGeometry()
 triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const screen=new T.Mesh(triangle,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false}))
 screen.frustumCulled=false
 // The sea surface and the diver's lens never need concurrent full-size
 // attachments. Keep the shared depth texture across waterline crossings.
 function capture(options={},quality='high'){
  sampleDepth(options.photoTarget,false)
  renderer.getDrawingBufferSize(size)
  // Limit multisampled HDR attachments on large displays, even when the
  // canvas cap leaves no room to supersample. A sample change needs a rebuild
  // even if the canvas happens to end up at the old dimensions.
  const gain=options.supersample>1?options.supersample:1
  const count=quality!=='high'||gain>1||options.photoTarget||size.x*size.y>4_194_304?0:maxSamples
  if(count!==target.samples){
   if(target.width===size.x&&target.height===size.y)target.dispose()
   target.samples=count
  }
  target.setSize(size.x,size.y)
  return target
 }
 function renderDive(scene,camera,quality,options={}){
  // The light's projection and the caster poses are fixed across a photo.
  if(!options.photoIndex)cast(scene,camera,quality)
  const full=quality==='high'
  u.fullPass.value=full?1:0
  if(!full){
   if(target.width>1||target.height>1)target.setSize(1,1)
   sampleDepth(options.photoTarget,true)
   if(options.photoTarget)renderer.setRenderTarget(options.photoTarget)
   renderer.render(scene,camera)
   return
  }
  capture(options,quality)
  const gain=options.supersample>1?options.supersample:1
  const focus=Number.isFinite(options.focus)&&options.focus>0?options.focus:0
  uniforms.photoLens.value.set(focus,options.cinematic?1:0,gain)
  uniforms.texel.value.set(1/size.x,1/size.y)
  const p=camera.projectionMatrix.elements
  uniforms.metres.value.set(1/p[0],1/p[5])
  uniforms.projectionShift.value.set(p[8],p[9])
  uniforms.clip.value.set(camera.near,camera.far)
  uniforms.viewToWorld.value.setFromMatrix4(camera.matrixWorld)
  try{
   renderer.setRenderTarget(target)
   renderer.render(scene,camera)
  }finally{
   renderer.setRenderTarget(options.photoTarget??null)
  }
  const triangles=renderer.info.render.triangles
  renderer.render(screen,camera)
  if(renderer.info.autoReset!==false)renderer.info.render.triangles=triangles
 }
 renderDive.capture=capture
 return renderDive
}
