import * as T from '../../../vendor/three/three.module.js'

// Keep the light basis independent of the viewer, even far from the origin.
// Snapping depth as well as XY keeps stationary depth comparisons stable.
const span=16,half=span*.5,near=.05,far=48
const basis=new T.Matrix4(),origin=new T.Vector3(),eye=new T.Vector3(),inverse=new T.Quaternion()
export function alignSun(camera,light,sun,resolution){
 camera.getWorldDirection(light.position).multiplyScalar(2.4)
 light.position.add(eye.setFromMatrixPosition(camera.matrixWorld)).addScaledVector(sun,far*.5)
 light.quaternion.setFromRotationMatrix(basis.lookAt(sun,origin,light.up))
 const scale=resolution/span
 light.position.applyQuaternion(inverse.copy(light.quaternion).invert())
  .multiplyScalar(scale).round().multiplyScalar(1/scale).applyQuaternion(light.quaternion)
 light.updateMatrixWorld()
}

export const solarGLSL=`
uniform float shadowTexel;
uniform mat4 solar;
uniform highp sampler2DShadow penumbra;
float sunlight(vec3 p,vec3 normal){
 if(shadowTexel<=0.)return 1.;
 vec3 uv=.5+.5*(solar*vec4(p,1.)).xyz;
 vec3 edge=abs(uv-.5);
 float fade=smoothstep(.37,.493,max(max(edge.x,edge.y),edge.z));
 if(fade>=1.)return 1.;

 // Predict the receiving plane's depth at each tap using the unperturbed
 // normal. Only the bilinear footprint needs bias, plus 1.4 mm for curvature.
 float cosine=dot(normal,sun);
 vec3 n=mat3(solar)*normal*(cosine<0.?-1.:1.);
 float pitch=${span.toFixed(1)}*shadowTexel;
 float rise=pitch*dot(abs(n.xy),vec2(${half.toFixed(1)}));
 float scale=1./max(.2,abs(cosine));
 // Near grazing incidence, replace excess depth bias with a normal offset.
 uv+=n*(rise*(1.-abs(cosine)*scale));
 uv.z-=(rise+.0014)*scale/${far-near};
 vec2 slope=n.xy*(pitch*scale*${half.toFixed(1)}/${far-near});
 vec2 x=vec2(.70,.24),y=vec2(-x.y,x.x);
 vec3 a=vec3(x*shadowTexel,dot(x,slope)),b=vec3(y*shadowTexel,dot(y,slope));
 float visible=texture(penumbra,uv+a)+texture(penumbra,uv-a)
              +texture(penumbra,uv+b)+texture(penumbra,uv-b);
 return mix(.25*visible,1.,fade);
}
`

export function sunPass(renderer,uni){
 const light=new T.OrthographicCamera(-half,half,half,-half,near,far)
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
 depth.compareFunction=T.LessEqualCompare
 depth.minFilter=depth.magFilter=T.LinearFilter
 const rt=new T.WebGLRenderTarget(1,1,{depthTexture:depth,format:T.RedFormat})
 const memo=new WeakMap()
 function caster(source){
  let mat=memo.get(source)
  if(!mat){
   // Keep both passes on the exact same bending, tail and leg animation.
   mat=new T.ShaderMaterial({vertexShader:source.vertexShader,
    fragmentShader:'varying float showAnimal; void main(){ if(showAnimal<.52)discard; gl_FragColor=vec4(1.); }',
    uniforms:source.uniforms,defines:{...source.defines},
    side:T.DoubleSide,colorWrite:false})
   memo.set(source,mat)
   source.addEventListener('dispose',()=>mat.dispose())
  }
  return mat
 }
 const replaced=[],hidden=[]
 function mask(object){
  if(!object.material)return
  const mat=object.material
  if(mat.transparent||mat.uniforms?.mode==null||object.userData.grit){
   object.visible=false;hidden.push(object)
  }else{
   replaced.push(object,mat)
   object.material=caster(mat)
  }
 }
 return function draw(scene,camera,quality){
  const res=quality==='high'?2048:1024
  uni.shadowTexel.value=0
  // Bind Three's comparison fallback until the depth target is initialised.
  uni.penumbra.value=null
  if(quality==='low'||uni.day.value<.21){
   if(rt.width>1)rt.setSize(1,1)
   return
  }
  if(rt.width!==res)rt.setSize(res,res)
  alignSun(camera,light,uni.sun.value,res)
  uni.solar.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
  scene.traverseVisible(mask)
  try{
   renderer.setRenderTarget(rt)
   renderer.render(scene,light)
  }finally{
   renderer.setRenderTarget(null)
   for(let i=0;i<replaced.length;i+=2)replaced[i].material=replaced[i+1]
   for(const obj of hidden)obj.visible=true
   hidden.length=replaced.length=0
  }
  uni.shadowTexel.value=1/res
  uni.penumbra.value=depth
 }
}
