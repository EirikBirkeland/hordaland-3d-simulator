import {forecast} from './forecast.js'
import {lightTransfer} from './light.js'

// The water, animals, plankton and post pass share references to these cells.
// Clear conditions leave the original illumination and visibility untouched.
export function weatherUniforms(){
 return {
  weatherCover:{value:0},weatherOcclusion:{value:0},weatherRain:{value:0},
  weatherWind:{value:0},weatherFlash:{value:0},weatherDirect:{value:1},
  weatherDiffuse:{value:1},weatherBlue:{value:1},weatherVisibility:{value:1}
 }
}

export function updateWeather(uni,clock,siteIndex,preset='clear'){
 const conditions=forecast(clock,siteIndex,preset)
 const transfer=lightTransfer(conditions,uni.day.value)
 uni.weatherCover.value=conditions.cover
 uni.weatherOcclusion.value=conditions.occlusion
 uni.weatherRain.value=conditions.rain
 uni.weatherWind.value=conditions.roughness
 uni.weatherFlash.value=conditions.flash
 uni.weatherDirect.value=transfer.direct
 uni.weatherDiffuse.value=transfer.ambient
 uni.weatherBlue.value=transfer.blue
 uni.weatherVisibility.value=transfer.visibility
 return conditions
}
