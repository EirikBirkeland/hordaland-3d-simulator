// The low cumulus is integrated front to back. The two much thinner layers
// behind it need only projected opacity. All three share one mipmapped map.
export const clouds=`
vec3 paintClouds(vec3 ray,vec3 sky){
 float h=max(ray.y,0.);
 // Limit the projection at grazing angles. Keep its derivatives valid at
 // the waterline, even for pixels that only see the reflected sky.
 const float bend=.285;
 vec2 slope=ray.xz/(bend+h);
 vec2 dx=dFdx(slope),dy=dFdy(slope);
 if(h<=.009)return sky;

 // Bound the extra displacement when the forecast changes mid-dive.
 vec2 wind=vec2(.8,-.6)*(uClock+1.26*uWind*sin(.16*uClock));
 float mu=dot(ray,uSunDir);
 float beam=1.-smoothstep(.13,.85,uOcclusion);

 // High ice crystals shear into fine strands across the prevailing wind.
 mat2 shear=mat2(.072,.31,-.054,.416);
 vec2 high=slope+.00018*cameraPosition.xz-.0022*wind;
 vec2 gust=textureGrad(uNoise,.21*high,.21*dx,.21*dy).rb-.5;
 vec2 streak=shear*(high+.078*gust);
 vec4 veil=textureGrad(uNoise,streak,shear*dx,shear*dy);
 vec2 strand=streak*4.1+.06*veil.bg;
 float fibres=textureGrad(uNoise,strand,4.1*shear*dx,4.1*shear*dy).b;
 float ice=smoothstep(.51,.83,veil.r+.34*(fibres-.5));
 ice*=smoothstep(.02,.28,h)*(1.-smoothstep(.97,1.,mu));
 sky=mix(sky,vec3(.97,.94,.93),.24*ice*(1.-uCloud));

 // A distant broken shelf, compressed into the haze over the outer islands.
 if(h<.20){
  vec2 low=.14*ray.xz/(.16+h)+.000065*(cameraPosition.xz-4.*wind);
  vec4 ridge=textureGrad(uNoise,low,.22*dx,.22*dy);
  vec4 scud=textureGrad(uNoise,3.85*low+.059*ridge.bg,.83*dx,.83*dy);
  float level=h+.20*(.45-ridge.b)+.13*(.5-ridge.g)+.076*(.5-scud.r);
  float bankAlpha=smoothstep(.009,.087,h)*(1.-smoothstep(.046,.118,level));
  float day=beam*(1.-uCloud);
  float rim=smoothstep(.03,.139,h+.16*(scud.b-.5));
  vec3 bankColor=mix(.64*uHorizon+vec3(.25)*day,uHorizon+vec3(.48,.37,.24)*day,rim);
  sky=mix(sky,bankColor,.51*bankAlpha*(1.-smoothstep(.11,.20,h)));
 }

 // Distances in metres. Integrate the main bank up from the condensation
 // level. Project the solar direction into the same curved coordinates.
 const float span=9300.;
 float altitude=1540.-cameraPosition.y;
 vec2 uv=(cameraPosition.xz+slope*altitude-6.2*wind)/span+vec2(.462,.207);
 vec2 rise=slope*235./span;
 vec2 sunlight=.0105*(uSunDir.xz-.55*slope*(uSunDir.y+bend*mu));
 float threshold=.587-.282*uCloud;
 vec3 shade=mix(vec3(.178,.247,.346),vec3(.080,.107,.15),.54*uCloud+.46*uRain);
 vec3 light=mix(uSunColor*vec3(1.92,1.77,1.48),vec3(.47,.57,.65),uCloud)*(1.-.45*uRain);

 // Filter each section over its depth as well as its pixel footprint.
 // Two finer turbulent scales disturb the silhouettes and sunlit edges.
 int steps=uQuality>1.5 ? 7 : (uQuality>.5 ? 5 : 3);
 float slice=1./float(steps);
 float footprint=max(1e-10,max(dot(dx,dx),dot(dy,dy))*altitude*altitude/(span*span));
 float lod=9.+.5*log2(max(.19*dot(rise,rise)*slice*slice,footprint));
 float pixel=9.+.5*log2(footprint);
 vec4 curl=textureLod(uNoise,uv*2.87+.00017*wind,pixel+1.52)-.5;
 vec4 tufts=textureLod(uNoise,uv*8.34+.04*curl.bg+.00049*wind,pixel+3.06)-.5;
 float edge=.10*tufts.g+.05*tufts.r;
 float detail=.11*curl.r+.132*curl.g+edge;
 float diffuse=.04+.10*curl.r+.09*curl.g+.50*edge;
 const vec4 shape=vec4(.57,.43,0.,.145);
 threshold+=.5*shape.a;

 vec3 col=vec3(0.);
 float transmit=1.;
 for(int i=0;i<7;i++){
  if(i>=steps||transmit<.012)break;
  float top=(float(i)+.5+.82*curl.b)*slice;
  vec2 p=uv+top*rise+.024*curl.rb;
  vec4 bank=textureLod(uNoise,p,lod);
  float density=dot(bank,shape)+detail-threshold-.27*(top-.18)*(top-.18);
  if(density<=-.029)continue;
  float opacity=1.-exp2(-(density+.029)*87.*slice);

  // Only occupied sections need a second sample. The density gradient
  // faces the lit side, while the sunward mass darkens deeper folds.
  vec4 sunward=textureLod(uNoise,p+sunlight,lod-.18);
  float optical=dot(sunward,shape)-threshold-.27*(top+.013)*(top+.013);
  optical-=.065*curl.g+.82*edge;
  float exposure=clamp(.48+4.3*(density-optical),0.,1.);
  float lit=exp2(-max(0.,.079+.20*density+.95*optical)*19.);
  float radiance=lit*(.17+.32*top+.91*exposure)+.13*top+diffuse;
  radiance+=uCloud*(.115-.41*density+.17*(bank.b-.5)+.07*curl.r);
  col+=max(vec3(0.),shade+light*radiance)*opacity*transmit;
  transmit*=1.-opacity;
 }

 // Forward scattering is strongest on translucent edges near the sun.
 float alpha=1.-transmit;
 float facing=max(0.,mu);
 float silver=.095*facing*facing*facing*facing+(.54+2.2*transmit)/(1.+63.*(1.-mu));
 col+=alpha*(uSunColor*beam*silver+vec3(.62,.79,1.)*uFlash);
 float haze=smoothstep(.009,.164,h)*(.91+.09*h);
 return sky+(col-sky*alpha)*haze*(1.-beam*smoothstep(.998,.99998,mu));
}
`
