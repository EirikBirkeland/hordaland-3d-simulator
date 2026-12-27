import * as T from '../../../vendor/three/three.module.js'

const forward=new T.Vector3(),axis=new T.Vector3(),turn=new T.Quaternion()
const {DEG2RAD, RAD2DEG, smoothstep, lerp}=T.MathUtils

// Capture the coast at the surface directly above the viewer. The angular
// image is anchored to the world, so a pan doesn't slide the shore sideways.
export function windowCamera(source,destination,vp){
 source.updateWorldMatrix(true,false)
 source.matrixWorld.decompose(destination.position,destination.quaternion,destination.scale)
 destination.scale.set(1,1,1)
 destination.layers.mask=source.layers.mask
 const submerged=smoothstep(-destination.position.y,.012,.105)
 destination.position.y=.016
 forward.set(0,0,-1).applyQuaternion(destination.quaternion)
 axis.set(-forward.z,0,forward.x)
 const pitch=Math.atan2(forward.y,axis.length())
 // Aim low views a little up to include the horizon. At steeper pitches
 // refraction bends the centre ray back towards it. Preserve camera roll.
 const aim=Math.max(Math.min(22*DEG2RAD,pitch+14*DEG2RAD),
                    pitch-11*DEG2RAD*Math.sin(2*Math.max(0,pitch)))
 if(axis.lengthSq()>1e-12){
  turn.setFromAxisAngle(axis.normalize(),(aim-pitch)*submerged)
  destination.quaternion.premultiply(turn)
 }

 // One perspective pass spans most of Snell's window. Expand the two
 // extents separately, reserving detail for the direct view at the split.
 const y=Math.tan(source.getEffectiveFOV()*.5*DEG2RAD),x=y*source.aspect
 const halfY=lerp(y*1.05,Math.max(.95,y*1.73)+.88*smoothstep(forward.y,.68,.98),submerged)
 const halfX=lerp(x*1.05,Math.max(.66,x*1.90)*(1+.75*smoothstep(forward.y,.4,.97)),submerged)
 destination.fov=2*Math.atan(halfY)*RAD2DEG
 destination.aspect=halfX/halfY
 destination.zoom=1
 destination.near=.025
 destination.far=Math.max(12000,source.far)
 destination.updateProjectionMatrix()
 destination.updateMatrixWorld()
 vp.multiplyMatrices(destination.projectionMatrix,destination.matrixWorldInverse)
}

export const windowGLSL=`
vec2 shoreProjection(vec3 air){
 // Directions have no translation. The camera has already captured the
 // parallax at this waterline position, including nearby piers and boats.
 vec4 projected=shoreVP*vec4(air,0.);
 return shoreAvailable&&projected.w>.0001?projected.xy/projected.w:vec2(1.);
}

vec3 shoreWindow(vec3 air,vec2 ndc,vec2 span){
 float edge=max(abs(ndc.x),abs(ndc.y));
 vec3 captured=vec3(0.);
 if(edge<1.){
  // Follow the actual stretch of the sky across each wave. Filter the
  // captured solar disc into glints where many sky texels fit in a pixel.
  // Limit blur at the discontinuity with the fully reflecting surface.
  vec2 pixels=.5*span*vec2(textureSize(shore,0));
  float lod=.5*log2(clamp(.5*dot(pixels,pixels),1.,64.));
  captured=textureLod(shore,.5+.5*ndc,lod).rgb;
  if(edge<.87)return captured;
 }
 // Steep facets can reveal directions outside the single camera. Fade
 // to weather-matched skylight instead of stretching the last texel.
 float up=smoothstep(.0,.77,air.y);
 vec3 sky=mix(coastHaze,coastZenith,up);
 return mix(captured,sky,smoothstep(.87,1.,edge));
}

vec3 shoreDirect(vec3 d){
 return shoreWindow(d,shoreProjection(d),vec2(0.));
}
`
