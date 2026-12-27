// The island, reef and all generated detail fit inside this radius, even
// from the opposite limit of flight. Keep finite values in shader uniforms
// and smoothstep arithmetic. Infinity would produce NaNs during a fade.
export const wholeScene=32768

export function setDrawRange(camera,air,fullRange){
 const far=air||fullRange?12000:220
 // The jet's chase camera stays clear of the airframe. At 1,400 m a
 // pedestrian near plane quantises whole rows of seabed above sea level.
 const near=air?(camera.userData.flightNear??.12):.026
 camera.userData.fullRange=fullRange
 if(camera.far!==far||camera.near!==near){
  camera.far=far
  camera.near=near
  camera.updateProjectionMatrix()
 }
}
