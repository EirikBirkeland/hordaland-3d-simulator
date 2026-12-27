// Add this height gradient to the swell gradient before building the normal.
// Both the position in metres and the returned slope use the world XZ axes.
export const chopGLSL=`
vec2 windSlope(vec2 p,float t,float roughness,float distanceToSurface){
 if(roughness<=0.||distanceToSurface>=100.)return vec2(0.);

 // Spread four short wave trains about the surge. A slow cross swell
 // bends the fronts so the individual crests break up along their length.
 const vec4 dx=vec4(.914,.423,1.,.629);
 const vec4 dz=vec4(-.407,-.906,.009,-.777);
 const vec4 k=vec4(8.1,13.8,24.7,46.2);
 vec2 bend=sin(vec2(dot(p,vec2(1.16,2.41)),dot(p,vec2(2.94,-.67)))-t*vec2(1.52,3.41));
 vec4 phase=(dx*p.x+dz*p.y)*k-t*vec4(8.916,11.64,15.60,21.46)
           +bend.xyxy*vec4(.73,1.16,-1.85,2.38)+vec4(.8,2.9,4.2,1.5);
 // Suppress each band as its phase change approaches two radians per pixel.
 float widthM=.0025*distanceToSurface;
 vec4 resolved=1.-smoothstep(vec4(.6),vec4(2.),widthM*k);
 vec4 crest=cos(phase);
 vec4 chop=-sin(phase)*(1.+.32*roughness*crest)*resolved*vec4(.098,.078,.063,.054);
 vec2 slope=vec2(dot(dx,chop),dot(dz,chop));

 if(fullPass>.5&&distanceToSurface<10.){
  // Ripples on the shoulders of the moving crests. Frequencies include
  // surface tension, omega² = g k + (sigma/rho) k³, for the shortest waves.
  const vec4 rx=vec4(.974,.342,.970,.777);
  const vec4 rz=vec4(-.225,-.940,.242,-.629);
  const vec4 rk=vec4(84.,146.,226.,375.);
  vec4 ripple=(rx*p.x+rz*p.y)*rk-t*vec4(29.46,40.76,55.37,86.92)
             +crest.zwxy*vec4(1.15,1.32,2.17,2.81)+bend.yxyx*3.;
  vec4 fine=cos(ripple)*(1.-smoothstep(vec4(.6),vec4(2.),widthM*rk))
           *vec4(.046,.034,.032,.022);
  slope+=vec2(dot(rx,fine),dot(rz,fine))*(.88+.26*crest.x+.19*crest.y);
 }
 return roughness*slope;
}
`
