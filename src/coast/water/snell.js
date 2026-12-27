import {underwaterMirrorGLSL} from '../../fjord/optics/surface.js'

// The shore capture already contains the sun, clouds and weather lighting.
// Refraction moves their image over the same swell visible from a boat.
export const snellGLSL=`
${underwaterMirrorGLSL}

vec3 fromBelow(vec3 d,float dist){
 vec3 veil=water(d);
 float visible=(fullRange||dist<115.)?day*transmit(dist)*smoothstep(.015,.17,d.y):0.;
 vec3 hit=cameraPosition+dist*d;
 float width=0.,through=0.;
 vec3 n=vec3(0.,1.,0.),air=vec3(0.);
 if(visible>.001){
  width=seaWidth(d,dist);
  n=seaNormal(hit.xz,width,dist);
  air=windowRay(d,n,width,through);
 }

 // Evaluate derivatives with every lane active, even where a neighbouring
 // ray hits the critical angle. Only a transmitting facet samples the sky.
 vec2 ndc=through>0.?shoreProjection(air):vec2(1.);
 vec2 span=fwidth(ndc);
 if(visible<=.001)return veil;
 vec3 c=underwaterMirror(hit.xz,d,n,width);
 if(through>0.)c=mix(c,shoreWindow(air,ndc,span),through);

 if(weatherWind>.48){
  float foam=stormFoam(hit.xz,clock,weatherWind,hit.y,dist);
  c=mix(c,vec3(.74,.91,.93)*weatherAmbient(),foam);
 }
 if(fullPass>.5&&weatherRain>.56){
  vec3 eye=vec3(cameraPosition.x,-dist*d.y,cameraPosition.z);
  c+=vec3(.45,.76,.84)*rainBubbles(eye,d,clock,weatherRain,dist);
 }
 return mix(veil,c*surfaceTransmission(dist),visible);
}
`
