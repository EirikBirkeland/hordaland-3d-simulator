import {solarGLSL} from './optics/sun.js'
import {shaftsGLSL} from './optics/shafts.js'
import {lampGLSL} from './optics/lamp.js'
import {surfaceBody} from './optics/surface.js'

export {opticsGLSL} from './optics/caustics.js'
export {plankton} from './optics/plankton.js'
export {weatherUniforms,updateWeather} from './weather/index.js'

// The same incident light and distance falloff apply on both sides of a
// silhouette. All colours stay linear until Three's output transform.
export const shared = `
uniform sampler2D field;
uniform bool fullRange;
uniform float clock,clarity,day,beam,fjord,fullPass;
uniform float weatherCover,weatherOcclusion,weatherRain,weatherWind,weatherFlash;
uniform float weatherDirect,weatherDiffuse,weatherBlue,weatherVisibility;
uniform vec3 tint,sun,gaze;
${solarGLSL}
${lampGLSL}

// Surface normals, shafts and caustics share a frame aligned with the surge.
// The shafts drift more slowly than the pattern on the bottom.
const mat2 waveBasis=mat2(.8,.6,-.6,.8);
const vec2 swellScale=vec2(.064,.036);
vec2 sunSlope(){
  return sun.xz/max(.1,sun.y);
}
vec2 swellUV(vec2 p,float t){
  return p*swellScale-t*vec2(.02048,.002);
}

vec3 weatherAmbient(){
  return vec3(1.,1.,weatherBlue)*weatherDiffuse;
}

vec3 water(vec3 d){
  float forwardSun=clamp(dot(d,sun),0.,1.);
  float look=dot(d,gaze);
  // Only the light scattered back by the water belongs in the dark
  // background. Keep the much brighter lamp reflection on solids.
  float halo=.79*lampCone(look)+.21*smoothstep(.52,1.,look);
  float scatterGain=(1.-smoothstep(.95,1.,clarity))*(1.-.47*clarity);
  vec3 lamp=vec3(.009,.021,.029)*beam*halo*scatterGain*(1.-day*.8);
  if(fjord<.5){
    float u=clamp(.25+d.y*.95,0.,1.);
    vec3 haze=mix(vec3(.00085,.0058,.014),tint*weatherAmbient(),day)*(.40+1.15*u+1.6*u*u);
    vec3 scatter=day*weatherDirect*vec3(.35,.73,.76)*(pow(forwardSun,6.)*.29+pow(forwardSun,55.)*.64);
    return mix(haze,haze*vec3(.26,.38,.61),day)+scatter*.36+lamp;
  }

  // Looking down the wall, light has travelled farther through the water.
  // The green surface wash gradually gives way to blue along this path.
  float up=.5+.5*d.y;
  float skylight=.34+.20*up+2.08*up*up*up;
  float shallows=smoothstep(.0,.93,day*(.91+.41*d.y));
  vec3 hue=mix(vec3(.56,.65,1.08),vec3(1.03,1.,.93),shallows);
  vec3 ambient=mix(vec3(.001,.006,.014),tint*hue*weatherAmbient(),day)*skylight;

  // Wide forward scatter and a narrower glow along the sunward path.
  float phase=.07*forwardSun*forwardSun+.21*pow(forwardSun,6.)+.50*pow(forwardSun,55.);
  vec3 scatter=vec3(.33,.61,.58)*phase*day*(.55+.45*day)*weatherDirect;
  return mix(ambient,ambient*vec3(.23,.32,.59),day)+scatter*.34+lamp;
}

${shaftsGLSL}

float transmit(float d){
  // The final few slider steps remove optical attenuation entirely.
  // Keep the finite horizon so the edge of the simulated patch fades out.
  float haze=mix(.155,.024-.003*fjord,clarity)+(.024-.010*fjord)*(1.-day);
  float extinction=haze*(1.-smoothstep(.95,1.,clarity))/weatherVisibility;
  // Ease the near-field veil on close specimens while leaving the
  // distant haze and the silhouette fade essentially unchanged.
  float path=d*(1.-.32*clarity/(1.+.58*d));
  return exp(-path*extinction)*(fullRange?1.:(1.-smoothstep(58.,115.,d)));
}
`

export const surfaceFragment = shared + surfaceBody
