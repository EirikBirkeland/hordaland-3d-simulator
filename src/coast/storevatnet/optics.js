import * as T from '../../../vendor/three/three.module.js'
import {airVertex} from '../water/air.js'
import {contactGLSL} from '../../fjord/photo/contact.js'
import {lensGLSL,lensBody} from '../../fjord/photo/lens.js'

// Freshwater scenery and wildlife live in the mountain scene, 325 metres
// above the fjord renderer. Use distances to the first hit OR the surface,
// whichever comes first, so the far bank stays visible through the window.
import {interactionGLSL} from '../pond/interactive.js'
const fragmentShader=`
${interactionGLSL}
uniform sampler2D rendered,field;
uniform highp sampler2D zBuffer;
uniform float clock,level,beam,clarity,causticGain,rayGain,weatherDirect,weatherWind;
uniform vec2 clip,metres,offset,texel;
uniform bool detailed;
uniform vec3 sunDir;
uniform mat3 rotation;
varying vec2 uvView;

float depthM(vec2 uv){
 float z=textureLod(zBuffer,uv,0.).r;
 return clip.x*clip.y/(clip.x+(1.-z)*(clip.y-clip.x));
}
vec3 positionAt(vec2 uv){
 return vec3((uv*2.-1.+offset)*metres,-1.)*depthM(uv);
}
${contactGLSL}
${lensGLSL}
vec3 substrateColor(vec3 c,vec3 p){
 float ao=detailed?contact(p):1.;
 ${lensBody}
 return c*max(.37,1.-1.76*(1.-ao));
}
vec2 turbulence(vec2 p){
 vec2 a=texture2D(field,p*.071+clock*vec2(.009,.005)).rb;
 vec2 b=texture2D(field,p.yx*.089+clock*vec2(-.007,.011)).rb;
 return a+b-1.;
}
void main(){
 vec3 viewRay=rotation*vec3((2.*uvView-1.+offset)*metres,-1.);
 vec3 ray=normalize(viewRay);
 float eyeDepth=depthM(uvView);
 float dist=length(viewRay)*eyeDepth;
 float depth=max(.001,level-cameraPosition.y);
 float boundary=ray.y>.0001?depth/ray.y:1e6;
 float path=min(95.,min(dist,boundary));
 vec3 hit=cameraPosition+ray*path;
 float h=max(0.,level-hit.y);
 vec2 p=hit.xz-vec2(16434.,-3588.);
 vec3 sampleColor=texture2D(rendered,uvView).rgb;
 float sunlight=.30+.70*weatherDirect;
 vec3 ambient=mix(vec3(.015,.066,.062),vec3(.086,.27,.246),smoothstep(-.5,.85,ray.y))*sunlight;
 if(boundary<dist&&boundary<95.){
  vec2 waves=turbulence(p*.63)+.31*turbulence(p*2.34)-6.*disturbance(hit.xz,level).xy;
  vec3 normal=normalize(vec3(waves.x*(.12+.12*weatherWind),1.,waves.y*.15));
  float mu=dot(ray,normal);
  float window=smoothstep(.635,.68,mu);
  vec3 sky=texture2D(rendered,clamp(uvView+waves*.032,0.,1.)).rgb;
  float flash=pow(max(0.,dot(reflect(ray,normal),reflect(ray,vec3(0.,1.,0.)))),72.);
  sampleColor=mix(ambient*(.58+.26*flash+.24*waves.x),sky,window);
  sampleColor+=vec3(.34,.42,.36)*sunlight*exp(-abs(mu-.664)*59.);
 }else{
  sampleColor=substrateColor(sampleColor,vec3((uvView*2.-1.+offset)*metres,-1.)*eyeDepth);
  vec2 lightPlane=p+sunDir.xz*h*.73;
  vec2 c=turbulence(lightPlane*1.56);
  vec2 lensUV=lightPlane*.169+.03*c;
  float caustic=texture2D(field,lensUV+clock*vec2(.017,.024)).a
       +.62*texture2D(field,lensUV.yx-clock*vec2(.014,.019)).a;
  vec3 filtered=exp(-vec3(.172,.073,.083)*h);
  float torch=beam*pow(1./length(viewRay),21.)*exp(-path*.27);
  sampleColor*=filtered*(.74+2.28*caustic*weatherDirect*causticGain*exp(-.13*h))+torch*vec3(2.3,2.05,1.75);
 }
 float attenuation=mix(1.85,.59,clarity);
 vec3 transmission=exp(-vec3(.185,.091,.104)*path*attenuation);
 float lit=exp(-.072*(depth+.21*(h-depth)));
 vec2 sheet=turbulence((p+sunDir.xz*h*.73)*.13);
 float shaft=pow(max(0.,.59+sheet.x*.76),3.)*rayGain*weatherDirect;
 // The water field is sampled with moving smooth ripples. Fade shafts
 // instead of projecting high-frequency texture across the horizon.
 shaft*=1.-smoothstep(14.,42.,path);
 // Integrate low-frequency bands of sunlight along the sight line.
 // Offsets are in metres along a refracted shaft through the water.
 vec3 light=normalize(vec3(.73*sunDir.x,1.,.73*sunDir.z));
 float rays=0.;
 if(detailed&&rayGain>.0){
  float span=min(path,16.);
  for(int i=0;i<5;i++){
   vec3 q=cameraPosition+ray*(float(i)+.5)*span*.2;
   vec2 uv=(q.xz-vec2(16434.,-3588.)+light.xz*(level-q.y)/light.y)*.017;
   float gapLight=texture2D(field,uv+clock*vec2(.004,.001)).r;
   rays+=smoothstep(.51,.76,gapLight);
  }
  rays*=.16*weatherDirect*rayGain*(.48+max(0.,dot(ray,light)));
 }
 vec3 fog=ambient*lit*(.77+.61*shaft+rays)+vec3(.001,.004,.005);
 gl_FragColor=vec4(mix(fog,sampleColor,transmission),1.);
 #include <colorspace_fragment>
}`

export function optics(ctx,level){
 const {renderer,renderDive,scene,camera,water,coast,marine,lakeSurface}=ctx
 const {field,clock,clarity,beam,causticGain,rayGain,weatherDirect,weatherWind}=water.uniforms
 const uniforms={...water.wakes?.uniforms,field,clock,clarity,beam,causticGain,rayGain,weatherDirect,weatherWind,
  level:{value:level},sunDir:{value:coast.userData.airSun},rotation:{value:new T.Matrix3()},
  texel:{value:new T.Vector2()},detailed:{value:false},photoLens:{value:new T.Vector3()},
  clip:{value:new T.Vector2()},offset:{value:new T.Vector2()},metres:{value:new T.Vector2()},
  rendered:{value:null},zBuffer:{value:null}}
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const material=new T.ShaderMaterial({uniforms,vertexShader:airVertex,fragmentShader,depthTest:false,depthWrite:false})
 const screen=new T.Mesh(geometry,material)
 screen.frustumCulled=false
 function render(quality,options){
  const target=renderDive.capture(options,quality),previous=renderer.getRenderTarget()
  const hidden=[lakeSurface,water.sky,marine,coast.userData.rain].filter(o=>o?.visible)
  const p=camera.projectionMatrix.elements
  camera.updateMatrixWorld()
  uniforms.texel.value.set(1/target.width,1/target.height)
  uniforms.detailed.value=quality==='high'
  uniforms.photoLens.value.set(options?.focus>0?options.focus:0,options?.cinematic?1:0,options?.supersample||1)
  uniforms.rotation.value.setFromMatrix4(camera.matrixWorld)
  uniforms.metres.value.set(1/p[0],1/p[5])
  uniforms.offset.value.set(p[8],p[9])
  uniforms.clip.value.set(camera.near,camera.far)
  uniforms.rendered.value=target.texture
  uniforms.zBuffer.value=target.depthTexture
  try{
   for(const object of hidden)object.visible=false
   renderer.setRenderTarget(target)
   renderer.render(scene,camera)
   renderer.setRenderTarget(options?.photoTarget??previous)
   renderer.render(screen,camera)
  }finally{
   renderer.setRenderTarget(previous)
   for(const object of hidden)object.visible=true
  }
 }
 return {render,dispose(){material.dispose();geometry.dispose()}}
}
