import * as T from '../../../vendor/three/three.module.js'
import {lightTransfer} from '../../fjord/weather/light.js'

// Linear radiance, before the water renderer's highlight roll-off. Keep
// the colour objects stable for the dome, the mirror and the lights.
export function climate(){
 const state={
  sunDir:new T.Vector3(-.85,.49,.23).normalize(),
  horizon:new T.Color(),zenith:new T.Color(),sunColor:new T.Color(),
  hemiSky:new T.Color(),hemiGround:new T.Color(),update
 }

 function update({weather={}}={}){
  const {cover=0,occlusion=0,roughness=0,rain=0,flash=0}=weather
  state.cloud=cover
  state.occlusion=occlusion
  state.wind=roughness
  state.rain=rain
  state.flash=flash

  // Sea-level light stays independent of diving depth. The same transfer
  // as the water gives the distant flash a broad, diffuse contribution.
  const {ambient,direct,blue}=lightTransfer(weather,1)
  const veil=T.MathUtils.smootherstep(cover,.04,.95)
  state.zenith.setRGB(
   .05+.41*veil-.06*rain,
   .2+.334*veil-.04*rain,
   (.47+.12*veil-.026*rain)*blue
  ).multiplyScalar(ambient)
  state.horizon.setRGB(
   .64+.026*cover-.061*rain,
   .735-.007*cover-.04*rain,
   (.82-.07*cover-.03*rain)*blue
  ).multiplyScalar(ambient)
  // FogExp2, in inverse metres. Spray pulls the distant banks into the
  // haze much faster than a cloud passing over the sun.
  state.density=.000158+.000148*cover+.00039*rain+.00029*roughness**4

  // Three divides incident irradiance by pi for Lambertian surfaces.
  // Balance the warm key with cooler skylight on a horizontal white card.
  // Under a thick deck most of that directional light becomes diffuse.
  const shade=T.MathUtils.smoothstep(occlusion,.25,1)
  state.sunColor.setRGB(1,.815+.155*cover,.62+.31*cover)
  state.sunIntensity=6.1*direct*(1-.76*shade)
  state.hemiSky.setRGB(.47+.426*cover,.71+.24*cover,1)
  state.hemiGround.setRGB(.32-.04*rain,.36-.04*rain,.39-.034*rain)
  state.hemiIntensity=(1.25+2.14*cover)*ambient
  return state
 }
 return update()
}
