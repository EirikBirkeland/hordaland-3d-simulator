// The clouds and their shadows use the same deck and wind.
export const cloudMapGLSL=`
#ifndef FJORD_CLOUD_MAP
#define FJORD_CLOUD_MAP
const float cloudMetre=.36/680.;
vec2 cloudUV(vec3 sky,float t){
 // Limit stretching at the horizon.
 return sky.xz*(.36/(max(0.,sky.y)+.32))+vec2(.367,.182)+t*vec2(-.0028,.0012);
}
float cloudBase(vec2 uv,float lod){
 // The water field contains five octaves of noise with median .465.
 return textureLod(field,uv,lod).r-.465;
}
float cloudOpacity(float density,float cover){
 // Keep both ends of the cover control fully clear or fully overcast.
 float c=cover-.5;
 return smoothstep(-.065,.065,clamp(density,-.145,.145)+c*(.32+.42*c*c));
}
#endif
`

export const cloudGLSL=cloudMapGLSL+`
float skyCloud(vec3 skyRay,vec3 sunRay,float t,float cover,float occlusion,out float density){
 vec2 uv=cloudUV(skyRay,t)+cameraPosition.xz*cloudMetre;
 float h=max(0.,skyRay.y);
 float lod=1.75+1.5*(1.-h)*(1.-h);
 density=cloudBase(uv,lod);
 if(fullPass>.5){
  // Smaller billows drift with the bank, with a little crosswind shear.
  vec2 curl=mat2(1.68,-1.26,1.26,1.68)*uv+t*vec2(.0005,.0008);
  density=.91*density+.40*cloudBase(curl,lod+.7);
 }
 float opacity=cloudOpacity(density,cover);

 // Lock the solar disc to the light reaching the sea. Vary the width of
 // the transition with the cloud shapes to avoid a circular boundary.
 float reach=.040+.13*clamp(density,-.145,.145);
 return mix(occlusion,opacity,smoothstep(.0006,reach,1.-dot(skyRay,sunRay)));
}
`
