import {octopus} from '../octopus/patterns.js'
import {bindOctopus,octoVertex,octoFragment} from '../octopus/skin.js'
import * as T from '../../vendor/three/three.module.js'
import {cavity} from './cavity.js'
import {anatomy,hasScales} from './anatomy.js'
import {recipe} from './recipes.js'
import {maps} from './maps.js'
import {wetGLSL,wetBody} from '../fjord/photo/wet.js'
import {transmissionGLSL,transmissionBody} from '../fjord/photo/transmission.js'

// Projection is fixed to rest coordinates, even as fins and mantles flex.
// Carry the axes of the object into the lighting space (view for a specimen,
// world for an instance). Geometry includes only uniform scales and rotations.
export const skinVertex=`
${octoVertex}
#ifdef SKIN
attribute vec4 tissue;
attribute float shelter;
varying vec3 skinP,skinN,skinX,skinY;
varying vec4 tissueMix;
varying float shadowing;
uniform vec4 weave;
void placeSkin(mat3 frame){
 skinP=position*weave.x;
 #ifdef OCTOPUS
 placeInk();
 #endif
 #ifdef USE_INSTANCING_COLOR
 // Keep each individual's scale pattern when culling repacks a school.
 skinP+=fract((instanceColor-1.)*vec3(13.3,7.5,10.8));
 #endif
 skinN=normal;
 skinX=normalize(frame[0]);skinY=normalize(frame[1]);
 tissueMix=tissue;shadowing=shelter;
}
#endif
`
export const skinFragment=`
${octoFragment}
#ifdef SKIN
varying vec3 skinP,skinN,skinX,skinY;
varying vec4 tissueMix;
varying float shadowing;
uniform sampler2D surfaceData,surfaceGradient;
uniform vec4 weave;
uniform vec3 pigmentLight,pigmentDark;
uniform vec2 nacre;
uniform float scaleCoverage;
struct Finish{
 float rough;
 float silk;
 float soft;
 float wet;
 float cavity;
 float tilt;
};
${wetGLSL}
${transmissionGLSL}
Finish textureSkin(inout vec3 colour,inout vec3 n){
 vec3 q=skinP;
 // Small, continuous changes in spacing along the animal prevent a stamped
 // grid. No scrolling noise. For scales the U direction stays headward.
 q+=.008*weave.w*sin(q.yzx*5.93+q.zxy*3.39);
 // Keep a single set of scale rows in focus around a curved flank.
 // Softer skins keep the wider crossfade between projections.
 vec3 w=skinN*skinN;
 w*=w;
 w*=mix(vec3(1.),w,scaleCoverage);
 // Opposing vertex normals can cancel at a fold. Keep the weights
 // summing to one there, avoiding a dark seam along the edge.
 w=max(w,vec3(1.e-7));
 w/=w.x+w.y+w.z;
 vec2 a=q.zy+vec2(.61,.31), b=q.xz+vec2(.14,.65), c=q.xy;
 vec4 texel=texture2D(surfaceData,a)*w.x+texture2D(surfaceData,b)*w.y+texture2D(surfaceData,c)*w.z;
 vec2 gx=texture2D(surfaceGradient,a).rg-vec2(128./255.);
 vec2 gy=texture2D(surfaceGradient,b).rg-vec2(128./255.);
 vec2 gz=texture2D(surfaceGradient,c).rg-vec2(128./255.);
 vec3 g=(vec3(0.,gx.yx)*w.x+vec3(gy.x,0.,gy.y)*w.y+vec3(gz,0.)*w.z)*.90;
 float amount=tissueMix.x*weave.y;
 float bumpGain=weave.z;
 #ifdef OCTOPUS
 vec3 response;
 colour=chromatophores(colour,texel,length(fwidth(inkPoint)),response);
 bumpGain*=response.x;
 #endif
 vec3 slope=mat3(skinX,skinY,cross(skinX,skinY))*g;
 n=normalize(n-(gl_FrontFacing?1.:-1.)*(slope-n*dot(n,slope))*bumpGain*amount);
 float chroma=texel.a-.5;
 #ifdef OCTOPUS
 chroma*=1.-response.y*.85;
 #endif
 vec3 shade=colour*(2.*texel.r);
 shade=mix(shade,pigmentLight,max(0.,chroma)*.6);
 shade=mix(shade,pigmentDark,max(0.,-chroma)*1.2);
 colour=max(vec3(.0),mix(colour,shade,amount));
 Finish f;
 f.wet=tissueMix.y;
 f.rough=mix(mix(.38,texel.b,clamp(amount,.0,1.)),.137,f.wet);
 f.silk=min(1.,nacre.x*(.69+.64*texel.r)*tissueMix.x+.48*tissueMix.w);
 // A raised free edge and a dark overlap face slightly different ways.
 // Height and pigment are already mip-filtered, so distant scales share
 // the mean orientation. The clear film above them keeps its own normal.
 float scales=scaleCoverage*tissueMix.x*(1.-f.wet);
 f.tilt=scales*clamp(.52*(texel.g-.5)+.31*chroma,-.082,.082);
 f.silk*=1.+scales*clamp(1.35*chroma+texel.r-.5,-.38,.29);
 #ifdef OCTOPUS
 f.rough=mix(f.rough,mix(.78,.155,response.z),response.y*.75);
 f.silk+=response.y*response.z*.7;
 #endif
 // Dense fin roots transmit less than the thin web. Pigment in the
 // sculpted rays interrupts that light even at the outer margin.
 float thin=tissueMix.z;
 float lightness=dot(colour,vec3(.24,.66,.10));
 float web=thin*mix(.45,.74,smoothstep(.24,.87,thin));
 f.soft=min(1.,nacre.y+web*mix(.83,1.11,smoothstep(.035,.38,lightness)));
 f.cavity=shadowing*(1.-clamp(.50-texel.g,0.,.45)*(.5+.27*scales)*amount);
 ${wetBody}
 colour*=f.cavity;
 return f;
}
// The reflective layer has more spread along the rows than across them.
// A bounded lobe widens with the filtered roughness of the clear film.
vec3 platelet(Finish f,vec3 n,vec3 v,vec3 key){
 float facing=clamp(dot(n,v),0.,1.);
 float edge=1.-facing;
 vec3 h=v+key;
 h*=inversesqrt(max(.0001,dot(h,h)));
 vec3 axis=skinX-n*dot(n,skinX);
 vec3 offset=h-n*dot(n,h)-axis*f.tilt;
 float along=dot(offset,axis);
 float spread=dot(offset,offset)-.52*scaleCoverage*tissueMix.x*along*along;
 float width=.19+.62*f.rough;
 float lobe=width*width/(width*width+spread);
 float front=smoothstep(0.,.27,dot(n,key))*smoothstep(0.,.16,facing);
 float glint=front*lobe*lobe*(.171-.114*f.rough);
 vec3 hue=mix(vec3(.74,.94,.87),vec3(.40,.64,1.),smoothstep(.19,.86,edge+f.tilt));
 return hue*f.silk*(.009+.092*edge*edge+glint)+wetReflection(f,n,v,key);
}
#endif
`

// Geometry in a dive has already been converted to metres. Geometry in
// the guide may still have a builder's unit conversion on the parent.
function uniforms(id,mesh,size,scale,level){
 const r=recipe(id)
 if(!r)return
 const pair=maps(r.tile)
 if(!pair)return
 const g=mesh.geometry
 if(!g.hasAttribute('shelter')){
  const shadow=level==='master'&&!mesh.material.transparent?cavity(mesh):new T.BufferAttribute(new Uint8Array(g.attributes.position.count).fill(255),1,true)
  g.setAttribute('shelter',shadow)
 }
 if(!g.hasAttribute('tissue'))g.setAttribute('tissue',anatomy(id,mesh,size))
 return {
  surfaceData:{value:pair.map},surfaceGradient:{value:pair.normal},
  scaleCoverage:{value:hasScales(r.tile)?1:0},
  weave:{value:new T.Vector4(r.repeats*scale/size,r.strength,r.bump,r.axis==='fish'?.4:1.8)},
  pigmentLight:{value:new T.Vector3(...r.bright)},pigmentDark:{value:new T.Vector3(...r.dark)},
  nacre:{value:new T.Vector2(r.pearl,r.scatter)}
 }
}
export function diveSkin(id,part,size,material,level){
 if(id==='cod'&&part.material.map){
  material.defines.FLANK_MAP=1
  material.uniforms.pattern.value=part.material.map
 }
 const u=uniforms(id,part,size,1,level)
 if(!u)return
 material.defines.SKIN=1
 if(id===octopus)material.defines.OCTOPUS=1
 Object.assign(material.uniforms,id===octopus?bindOctopus(u,1000):u)
}
export function dress(id,group,level){
 if(id!==octopus&&id!=='cod'&&level!=='master'&&level!=='high')return group
 group.updateMatrixWorld(true)
 group.traverse(m=>{
  if(!m.isMesh)return
  const unit=m.matrixWorld.getMaxScaleOnAxis()
  const u=uniforms(id,m,group.userData.size,unit,level)
  if(!u)return
  const mat=m.material
  mat.defines={...mat.defines,SKIN:1}
  if(id===octopus)mat.defines.OCTOPUS=1
  const quicksilver=id==='kvikksolvmonsteret'&&m.name==='Quicksilver'
  mat.customProgramCacheKey=()=>id===octopus?'vestland-octopus':quicksilver?'vestland-quicksilver':'vestland-surface'
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,id===octopus?bindOctopus(u,1000*unit):u)
   s.vertexShader=skinVertex+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n placeSkin(mat3(modelViewMatrix));')
   s.fragmentShader=skinFragment+s.fragmentShader
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      Finish finish=textureSkin(diffuseColor.rgb,normal);
      roughnessFactor=finish.rough;`)
    .replace('#include <opaque_fragment>',`
      vec3 eyeDir=normalize(vViewPosition);
      float rim=1.-max(0.,dot(eyeDir,normal));
      vec3 reflected=reflect(-eyeDir,normal);
      vec3 port=vec3(.87,.96,1.);
      float strip=smoothstep(.04,.82,reflected.y)*(.028+.058*rim*rim);
      float softBox=pow(max(0.,dot(reflected,normalize(vec3(-.52,.63,.56)))),mix(105.,12.,finish.rough));
      float portReflection=(strip+.18*softBox)*(1.-finish.rough)*(.74+1.68*finish.wet);
      vec3 plateKey=normalize(vec3(.51,.78,.44));
      #if NUM_DIR_LIGHTS > 0
       plateKey=directionalLights[0].direction;
      #endif
      outgoingLight+=finish.cavity*(port*portReflection+platelet(finish,normal,eyeDir,plateKey));
      ${transmissionBody}
      #include <opaque_fragment>` )
   if(quicksilver)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float sheet=smoothstep(.08,.46,reflected.y);
    float glint=pow(max(0.,dot(reflected,normalize(vec3(.64,.5,.56)))),22.);
    outgoingLight+=mix(vec3(.052,.073,.11),vec3(.84,.95,1.),sheet)+1.7*glint+.32*rim;
    #include <opaque_fragment>`)
  }
 })
 return group
}
