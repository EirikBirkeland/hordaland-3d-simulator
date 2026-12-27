import * as T from '../../../vendor/three/three.module.js'
import {atmosphere} from './atmosphere.js'
import {clouds} from './clouds.js'
import {cloudNoise} from './noise.js'
import {climate} from './climate.js'
import {shadows} from './shadows.js'
import {landscape} from './landscape.js'
import {precipitation} from './rain.js'

// A single triangle at infinity, seen from cameraPosition. Reconstructing
// directions from just the X and Y projection rows keeps the sky stable
// when the mirror camera replaces its near plane with the waterline.
const vertexShader=`
varying vec3 vSight;
void main(){
 vec2 scale=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
 vec2 eye=(position.xy+projectionMatrix[2].xy)/scale;
 vSight=vec3(eye,-1.)*mat3(viewMatrix);
 gl_Position=vec4(position.xy,1.,1.);
}`

const fragmentShader=`
varying vec3 vSight;
uniform vec3 uHorizon,uZenith,uSunColor,uSunDir;
uniform float uClock,uQuality,uCloud,uRain,uWind,uOcclusion,uFlash;
uniform sampler2D uNoise;
${atmosphere}
${clouds}
void main(){
 vec3 ray=normalize(vSight);
 vec3 daylight=paintClouds(ray,paintSky(ray));
 // Disperse 8-bit colour steps in the high sky, fixed to the pixel grid.
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 daylight+=.008*(grain-.5)*sqrt(max(vec3(0.),daylight));
 gl_FragColor=vec4(daylight,1.);
 #include <colorspace_fragment>
}`

const cell=value=>({value})

export function sky(ctx){
 const {coast,scene}=ctx
 const state=climate()
 const originalFog=scene.fog
 const fog=new T.FogExp2(state.horizon,state.density)
 // The water renderer can capture the coast through Snell's window even
 // while the main scene is using the original underwater scattering.
 coast.userData.airFog=fog
 coast.userData.airZenith=state.zenith
 coast.userData.airSun=state.sunDir

 const fill=new T.HemisphereLight()
 const sun=new T.DirectionalLight()
 fill.name='Fjord skylight'
 sun.name='Duesund sun'
 coast.add(fill,sun,sun.target)
 const shadow=shadows(ctx,sun,state)
 const rain=precipitation(ctx,state)

 const uniforms={
  uClock:cell(0),uQuality:cell(2),uNoise:cell(cloudNoise()),
  uHorizon:cell(state.horizon),uZenith:cell(state.zenith),
  uSunColor:cell(state.sunColor),uSunDir:cell(state.sunDir),
  uCloud:cell(0),uRain:cell(0),uWind:cell(0),uOcclusion:cell(0),uFlash:cell(0)
 }
 const geometry=new T.BufferGeometry()
 const hills=landscape(ctx,state,uniforms.uNoise)
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const dome=new T.Mesh(geometry,new T.ShaderMaterial({
  uniforms,vertexShader,fragmentShader,depthWrite:false,toneMapped:false
 }))
 dome.name='Duesund sky'
 dome.frustumCulled=false
 // Opaque depth testing skips the sky shader behind the mountains.
 dome.renderOrder=900
 coast.add(dome)

 function update(frame){
  state.update(frame)
  fog.color.copy(state.horizon)
  fog.density=state.density*(frame.haze??1)
  scene.fog=frame.air?fog:originalFog
  fill.color.copy(state.hemiSky)
  fill.groundColor.copy(state.hemiGround)
  fill.intensity=state.hemiIntensity*(frame.ambient??1)
  sun.color.copy(state.sunColor)
  sun.intensity=state.sunIntensity*(frame.sun??1)
  uniforms.uClock.value=frame.clock
  uniforms.uQuality.value=frame.near==='high'?2:frame.near==='medium'?1:0
  uniforms.uCloud.value=state.cloud
  uniforms.uRain.value=state.rain
  uniforms.uWind.value=state.wind
  uniforms.uOcclusion.value=state.occlusion
  uniforms.uFlash.value=state.flash
  shadow.update(frame)
  hills.update(frame)
  rain.update(frame)
 }
 function dispose(){
  if(scene.fog===fog)scene.fog=originalFog
  delete coast.userData.airFog
  delete coast.userData.airZenith
  delete coast.userData.airSun
  shadow.dispose()
  hills.dispose()
  rain.dispose?.()
  uniforms.uNoise.value.dispose()
 }
 return {state,update,dispose}
}
