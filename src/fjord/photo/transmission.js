// The guide uses view space and the dive uses world space. Both supply
// unit vectors pointing from the surface to the eye and light respectively.
export const transmissionGLSL=`
vec3 tissueTransmission(Finish f,vec3 pigment,vec3 n,vec3 v,vec3 key){
 // The anatomy mask rises from .39 at fin roots to .91 at their tips.
 // Lenses and their catchlights have a separate gloss override.
 float thin=tissueMix.z;
 float scatter=f.soft*(1.-smoothstep(.45,.9,tissueMix.y));
 float facing=clamp(dot(n,v),0.,1.);
 float back=clamp(-dot(n,key),-1.,1.);
 float wrap=max(0.,(back+.35)/1.35);

 // Approximate the optical path through a slab. Limit the extra distance
 // at oblique angles to keep the scattering smooth across the silhouette.
 float thickness=.18+1.5*(1.-thin)*(1.-thin);
 float path=thickness/(.33+.335*(facing+max(0.,back)));
 vec3 filterRGB=exp2(-path*vec3(.94,1.44,1.86));
 float forwardScatter=max(0.,-dot(v,key));
 float gain=.18+thin*(.11+.16*forwardScatter*forwardScatter);
 return sqrt(max(pigment,vec3(0.)))*filterRGB*(scatter*wrap*gain);
}
`

// Insert in the standard material after lighting, before tone mapping.
export const transmissionBody=`
 #if NUM_DIR_LIGHTS > 0
 for(int j=0;j<NUM_DIR_LIGHTS;j++){
  vec3 through=tissueTransmission(finish,diffuseColor.rgb,normal,eyeDir,directionalLights[j].direction);
  outgoingLight+=through*directionalLights[j].color*(finish.cavity*RECIPROCAL_PI);
 }
 #endif
`
