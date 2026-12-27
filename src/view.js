export const weatherOptions={
 clear:'Clear',drift:'Changing skies',overcast:'Overcast',rain:'Rain',storm:'Storm'
}

export function viewOptions(params){
 const weather=params.get('weather'),scale=Number(params.get('ss'))
 const focus=Number(params.get('focus'))
 return {
  weather:Object.hasOwn(weatherOptions,weather)?weather:'clear',
  cinematic:params.get('dof')==='1',
  focus:focus>=.1&&focus<=50?focus:0,
  supersample:[1.5,2].includes(scale)?scale:1
 }
}

// The main canvas and the HDR pass share an extent. Limit the larger
// render target to about 12 MP and stay inside the driver's texture limit.
export function drawingScale(width,height,dpr,requested,textureLimit){
 const native=Math.min(1.45,dpr)
 const limit=Math.min(textureLimit/Math.max(width,height),Math.sqrt(12_582_912/(width*height)))
 const ratio=Math.min(native*requested,limit)
 return {ratio,gain:Math.max(1,ratio/native)}
}
