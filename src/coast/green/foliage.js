import * as T from '../../../vendor/three/three.module.js'
import {mesh} from './mesh.js'
import {sprays} from './sprays.js'

// The alpha masks are shared with Three's depth pass so light can
// filter through the same holes that the camera sees.
function atlas(needles) {
  const pixels=new Uint8Array(1024*1024*4)
  const r=mesh().rng(needles?4103:9178)
  const {floor,sin,cos}=Math
  const fibers=Array.from({length:512},r)
  // Tile zero holds the separate bark pattern. At UV (0,0) leave a
  // solid patch for the bark, fruit and individual rowan leaf polygons.
  for(let j=0;j<512;j++)for(let i=0;i<512;i++){
    const k=(j*1024+i)*4
    const bend=2*sin(j*.06136+i*.01227)+4*cos(j*.02454)
    const col=fibers[floor(i+bend)&511]*.66+fibers[(i+1)&511]*.34
    pixels[k]=38
    pixels[k+1]=44
    pixels[k+2]=Math.max(0,Math.min(255,54+126*col+52*(r()-.5)-48*Number(col<.21)))
    pixels[k+3]=i<4&&j<4?255:88
  }
  const shoot=mesh().rng(needles?7174:8404)
  for(let t=1;t<=3;t++)sprays(pixels,t,needles,shoot)
  const tex=new T.DataTexture(pixels,1024,1024)
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.anisotropy=2
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

// Keep the bark normals from computeVertexNormals. Foliage is lit
// according to the volume of each branch, even on a back-facing plane.
export function leafUV(geometry,model) {
  const {position,normal}=geometry.attributes
  const uv=new Float32Array(position.count*2)
  // Reuse the two shared corners of each spray in the vertex cache.
  // The flat-shaded stems keep independent vertices on each facet.
  const index=Uint16Array.from({length:position.count},(_,i)=>i)
  const order=[0,1,2,0,2,3]
  for(const {i,tile,normals} of model.sprays) {
    index[i+3]=i
    index[i+4]=i+2
    for(let k=0;k<6;k++){
      const j=order[k],v=i+k
      uv[2*v]=.5*(tile%2+Number(j===1||j===2))
      uv[2*v+1]=.5*((tile>>1)+Number(j>1))
      normal.setXYZ(v,...normals[j])
    }
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.setIndex(new T.BufferAttribute(index,1))
}

const leafFinish=`
  vec4 spray=texture2D(map,vMapUv,-.36);
  bool bough=dot(vMapUv,vMapUv)>0.;
  if(bough) {
    // Keep a feathered outline as the footprint approaches one texel.
    // Edge attenuation also stops adjoining atlas tiles bleeding through.
    vec2 edge=abs(fract(2.*vMapUv)*2.-1.);
    diffuseColor.a*=spray.a*(1.-smoothstep(.75,1.,max(edge.x,edge.y)));
    spray.rgb/=max(.01,spray.a);
    diffuseColor.rgb*=2.17*spray.r*mix(vec3(.83,.96,1.13),vec3(1.13,1.03,.82),spray.r);
  } else {
    float ridges=texture2D(map,.5*fract(vec2(branch.x+.83*branch.z,branch.y)*vec2(.78,.35))).b;
    float lenticels=texture2D(map,.5*fract(vec2(branch.y,.46*branch.x+.75*branch.z)*vec2(2.16,.31))).b;
    diffuseColor.rgb*=.42+.86*ridges+.36*lenticels;
  }
`

const wind=`
  #ifdef USE_INSTANCING
    vec2 foot=instanceMatrix[3].xz;
    float lag=dot(foot,vec2(.197,.126));
    #ifdef USE_COLOR
      float tone=fract(dot(foot,vec2(.773,.301)));
      vColor.rgb *= mix(vec3(.79,.88,.93),vec3(1.18,1.12,.96),tone);
      vColor.rgb *= .64+.36*smoothstep(.0,.31,position.y);
    #endif
    float gust=sin(leafClock*1.31-lag)+.48*sin(leafClock*2.25-.53*lag+position.y);
    float lift=max(0.,position.y);
    #ifdef USE_MAP
      branch=position;
      float flex=.0017*lift*lift+.016*smoothstep(.5,2.,lift);
    #else
      float flex=.054*lift;
    #endif
    vec2 drift=vec2(.92,-.38)*gust*flex*leafWind;
    transformed.xz+=vec2(dot(instanceMatrix[0].xz,drift),dot(instanceMatrix[2].xz,drift));
  #endif
`

export function foliage(){
  const time={value:0},strength={value:.6}
  function material(map=null) {
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map,alphaTest:map?.32:0})
    mat.customProgramCacheKey=()=>map?'Duesund leaf':'Duesund grass'
    mat.onBeforeCompile=shader=>{
      shader.uniforms.leafClock=time
      shader.uniforms.leafWind=strength
      shader.vertexShader='uniform float leafClock, leafWind;\nvarying vec3 branch;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n'+wind)
      if(!map)return
      shader.fragmentShader='varying vec3 branch;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',leafFinish)
        .replace('#include <normal_fragment_maps>',`
          if(bough) {
            vec3 up=viewMatrix[1].xyz;
            vec2 curl=spray.gb-.5;
            normal=normalize(vNormal+.24*up+vec3(0.,0.,.16)+.96*(curl.x*viewMatrix[0].xyz+curl.y*up));
            totalEmissiveRadiance+=.036*diffuseColor.rgb;
            // Warm light through the back of translucent leaflets.
            #if NUM_DIR_LIGHTS > 0
              float back=max(0.,-dot(normal,directionalLights[0].direction));
              totalEmissiveRadiance+=.029*back*directionalLights[0].color*diffuseColor.rgb;
            #endif
          }
        `)
    }
    return mat
  }
  function update(clock,weather) {
    time.value=clock??0
    strength.value=.39+.87*(weather?.roughness??.23)
  }
  return {tree:material(atlas(false)),needles:material(atlas(true)),small:material(),update}
}
