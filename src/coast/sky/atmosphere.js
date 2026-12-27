// The sea-level colour belongs to the same air as the distant mountains.
// Keep the horizon continuous through the reflection and the waterline.
export const atmosphere=`
vec3 paintSky(vec3 ray){
 float h=max(ray.y,0.);
 float clear=1.-uCloud;
 float lift=smoothstep(0.,.115,h);

 // The near-horizon haze clears rapidly above the ridges. Use separate
 // optical paths for the three bands, preserving both climate endpoints.
 float path=max(0.,inversesqrt(h*h+.0016)-.999201);
 vec3 through=exp(-vec3(.086,.144,.232)*path)*smoothstep(0.,.038,h);
 vec3 sky=mix(uHorizon,uZenith,through);
 float mu=dot(ray,uSunDir);
 float rayleigh=mu*mu-uSunDir.y*uSunDir.y;
 sky*=1.+vec3(.22,.19,.125)*rayleigh*clear*lift;
 sky+=vec3(.162,.054,.002)*clear*lift*exp(-7.*h);
 float r=length(ray-uSunDir);
 float r2=r*r;
 float beam=1.-smoothstep(.13,.85,uOcclusion);

 // Two angular scales of warm light in marine aerosols. The narrow lobe
 // continues into the solar disc, also in the smaller reflection pass.
 float lobe=1./(1.+13.*r2);
 float halo=.63*lobe*sqrt(lobe)+.135*lobe;
 float aa=max(.00002,.36*length(fwidth(ray)));
 float disc=1.-smoothstep(.00465-aa,.00465+aa,r);
 float glow=halo*(1.-.93*uOcclusion);
 glow+=beam*(1.56/(1.+1040.*r2)+9.*beam*disc);
 return sky+uSunColor*(lift*glow);
}
`
