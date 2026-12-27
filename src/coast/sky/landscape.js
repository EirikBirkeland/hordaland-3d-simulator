import * as T from '../../../vendor/three/three.module.js'

// The local sunlight pass follows the camera closely enough for moving
// rigging and leaves. A second, fixed depth map spans the entire island.
// Draw it once from the actual terrain, buildings and crown positions.
function islandDepth({coast,renderer,terrain},sun){
 const width=Math.min(4096,renderer.capabilities.maxTextureSize)
 const height=width*5/8
 const depth=new T.DepthTexture(width,height,T.UnsignedIntType)
 depth.compareFunction=T.LessEqualCompare
 depth.magFilter=depth.minFilter=T.LinearFilter
 const target=new T.WebGLRenderTarget(width,height,{depthTexture:depth,format:T.RedFormat})
 const view=new T.OrthographicCamera(-1060,1060,662.5,-662.5,10,3210)
 const center=new T.Vector3(-16,48,-176)
 view.position.copy(center).addScaledVector(sun,1610)
 view.lookAt(center)
 view.updateMatrixWorld()
 const vp=new T.Matrix4().multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
 const scene=new T.Scene()
 const ink=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 coast.updateWorldMatrix(true,true)
 coast.traverse(node=>{
  if(!node.isMesh||node.isInstancedMesh||node.geometry.isInstancedBufferGeometry)return
  if(!node.castShadow&&node.material!==terrain.stone)return
  // Ignore moving boats, animals, spray and weather.
  if(node.parent!==coast||node.material.isShaderMaterial||node.material.transparent)return
  const copy=new T.Mesh(node.geometry,ink)
  copy.matrix.copy(node.matrixWorld)
  copy.matrixAutoUpdate=false
  scene.add(copy)
 })
 const stems=terrain.stems
 const canopy=new T.InstancedMesh(new T.IcosahedronGeometry(1),ink,stems.length/6)
 const matrix=new T.Matrix4()
 for(let i=0;i<stems.length;i+=6){
  const h=stems[i+4],r=stems[i+3]*(stems[i+5]?.81:.91)
  matrix.makeScale(r,stems[i+5]?.42*h:.32*h,r)
  matrix.setPosition(stems[i],stems[i+1]+h*(stems[i+5]?.55:.65),stems[i+2])
  canopy.setMatrixAt(i/6,matrix)
 }
 stems.length=0
 scene.add(canopy)
 const prior=renderer.getRenderTarget()
 try{
  renderer.setRenderTarget(target)
  renderer.render(scene,view)
 }finally{
  renderer.setRenderTarget(prior)
  canopy.dispose()
  canopy.geometry.dispose()
  ink.dispose()
 }
 return {target,vp}
}

const fields=`
varying vec3 hillPoint;
uniform highp sampler2DShadow islandShade;
uniform mat4 islandVP;
uniform vec4 cloudLight;
uniform sampler2D weatherField;

float coastSunlight(){
 vec3 uvw=(islandVP*vec4(hillPoint,1.)).xyz*.5+.5;
 float edge=max(abs(uvw.x-.5),abs(uvw.y-.5));
 float range=distance(cameraPosition,hillPoint);
 float coverage=smoothstep(.24,.51,range/cloudLight.w)*(1.-smoothstep(.43,.498,edge));
 float occlusion=0.;
 if(coverage>.001){
  vec2 unit=1./vec2(textureSize(islandShade,0));
  // Receiver bias and a rotated filter soften the lower resolution
  // silhouettes. The overlapping near map retains sub-branch detail.
  uvw.z-=.00032;
  vec2 p=unit*vec2(1.32,.54),q=unit*vec2(-.54,1.32);
  float light=texture(islandShade,uvw+vec3(p,0.))+texture(islandShade,uvw-vec3(p,0.))
             +texture(islandShade,uvw+vec3(q,0.))+texture(islandShade,uvw-vec3(q,0.));
  occlusion=(1.-.25*light)*coverage;
 }
 // Advect a cloud layer in world metres so that moving the camera never
 // moves the pools of sunlight. Higher ridges meet the light farther east.
 vec2 field=hillPoint.xz+vec2(1.735,-.469)*hillPoint.y-cloudLight.x*vec2(.8,-.6);
 vec2 uv=field/3030.+vec2(.284,.73);
 vec2 bank=textureLod(weatherField,uv,1.3).rg;
 float eddy=textureLod(weatherField,uv*2.83,1.).b;
 float cloud=smoothstep(.47,.658,.71*bank.x+.21*bank.y+.08*eddy);
 return (1.-.83*occlusion)*(1.-min(.93,cloudLight.y*cloud));
}
`

// Use the full optical path, including oblique and reflected rays.
// A fine blue veil in the lowlands separates each successive hillside
// before the usual weather-dependent exponential fog takes over.
const aerial=`
#if defined(USE_FOG) && defined(FOG_EXP2)
 vec3 sight=hillPoint-cameraPosition;
 float rayLength=max(.1,length(sight));
 float extinction=fogDensity*rayLength;
 float heightFade=exp(-.0015*max(0.,hillPoint.y+abs(cameraPosition.y)-95.));
 float mist=(1.-exp(-extinction*(1.38+1.44*heightFade)))*.75;
 float intoSun=pow(max(0.,dot(sight/rayLength,vec3(-.85,.49,.23))),4.);
 vec3 veil=mix(vec3(.214,.392,.61),vec3(.87,.816,.695),intoSun)*fogColor;
 gl_FragColor.rgb=mix(gl_FragColor.rgb,veil,mist);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-extinction*extinction*.83));
#else
 #include <fog_fragment>
#endif
`

export function landscape(ctx,state,noise){
 if(!ctx.renderer?.isWebGLRenderer||!ctx.terrain?.stems)return {update(){},dispose(){}}
 const {target,vp}=islandDepth(ctx,state.sunDir)
 const light=new T.Vector4()
 const visited=new Set()
 ctx.coast.traverse(node=>{
  const mat=node.material
  if(!mat||visited.has(mat)||!(mat.isMeshStandardMaterial||mat.isMeshLambertMaterial||mat.isMeshPhongMaterial))return
  visited.add(mat)
  const prepare=mat.onBeforeCompile,key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-island-light'
  mat.onBeforeCompile=function(shader,renderer){
   prepare.call(this,shader,renderer)
   Object.assign(shader.uniforms,{islandShade:{value:target.depthTexture},islandVP:{value:vp},
    cloudLight:{value:light},weatherField:noise})
   shader.vertexShader='varying vec3 hillPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    hillPoint=cameraPosition+mvPosition.xyz*mat3(viewMatrix);
   `)
   shader.fragmentShader=fields+shader.fragmentShader
    .replace('#include <lights_fragment_end>',`
     #include <lights_fragment_end>
     float beamThrough=coastSunlight();
     reflectedLight.directDiffuse*=beamThrough;
     reflectedLight.directSpecular*=beamThrough;
     reflectedLight.indirectDiffuse*=.88+.12*beamThrough;
    `).replace('#include <fog_fragment>',aerial)
  }
 })
 return {
  update({clock=0,cloudShade=1,shadowRange=192}){
   light.set(clock*(.92+state.wind*2),cloudShade*.81*(1.-.72*state.occlusion),0,shadowRange)
  },
  dispose(){target.dispose()}
 }
}
