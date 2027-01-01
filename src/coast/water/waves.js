// Both rays meet the same long swell. The shorter waves bend light at the
// interface without shifting the silhouette of a hull or a shoreline.
export const wavesGLSL=`
uniform float rippleGain;
float seaHeight(vec2 p){
 return weatherHeight(p,clock,weatherWind)+hullWave(p).x;
}

vec3 seaNormal(vec2 p,float width,float dist){
 if(width>=3.4)return vec3(0.,1.,0.);
 vec2 slope;
 weatherHeight(p,clock,weatherWind,slope);
 slope*=1.-smoothstep(.45,2.45,width);

 // The moving light field on the bed follows these same patches of wind.
 // Sample explicitly by footprint, even near the edge of a pier where
 // neighbouring pixels can be looking at a different surface entirely.
 vec2 q=waveBasis*p;
 float lod=log2(max(.001,width)*512.);
 float gust=textureLod(field,swellUV(q,clock),lod-3.96).r-.5;
 float crossSea=textureLod(field,q*vec2(.027,.019)-clock*vec2(.017,-.006),lod-5.21).r-.5;
 float strength=.66+.73*smoothstep(-.16,.19,gust+.55*crossSea);
 vec2 drift=vec2(gust+.52*crossSea,crossSea-.36*gust);
 drift*=(.051+.065*weatherWind)*(1.-smoothstep(.62,3.4,width));

 // Four crossing trains in the gap between swell and short chop.
 // The angular velocities follow sqrt(g*k). A slowly drifting phase
 // offset breaks the parallel fronts into irregular lengths of silver.
 if(width<.95){
  const vec4 k=vec4(2.379,3.861,5.444,8.466);
  const vec4 x=vec4(2.23,3.61,5.34,7.31),y=vec4(.83,-1.37,1.06,-4.27);
  vec4 phase=q.x*x+q.y*y-clock*vec4(4.831,6.155,7.308,9.113);
  phase+=gust*vec4(4.7,-6.3,7.4,9.8)+crossSea*vec4(6.2,4.4,-8.2,11.6);
  vec4 weight=1.-smoothstep(vec4(.48),vec4(2.24),width*k);
  vec4 tilt=weight*cos(phase)*vec4(.0051,.0038,.0025,.0011);
  drift+=vec2(dot(x,tilt),dot(y,tilt))*strength*(1.+1.87*weatherWind);
 }
 slope+=drift*waveBasis;

 // windSlope uses a nominal 2.5 mm per metre footprint. Pass the
 // equivalent range so oblique views and supersampling resolve correctly.
 float range=max(.45*dist,400.*width);
 slope+=windSlope(p,clock,.105+.75*weatherWind,range)*strength;
 // A short, wind-raked skin rides over the long trains. Its footprint
 // grows rapidly near the horizon, where the glitter lobe takes over.
 if(width<.12){
  vec2 u=q*vec2(.83,.37)-clock*vec2(.19,.013);
  float a=textureLod(field,u+gust*.082,lod-.31).r-.5;
  float b=textureLod(field,u.yx*vec2(.79,-1.22)+crossSea*.092,lod-.12).r-.5;
  vec2 detail=vec2(a+.6*b,.52*b-.37*a)*waveBasis;
  slope+=detail*(.091+.16*weatherWind)*strength*(1.-smoothstep(.023,.12,width));
 }
 slope*=rippleGain;
 slope+=disturbance(p,0.).xy+hullWave(p).yz;
 if(weatherRain>0.&&width<.032){
  slope+=rainSlope(p,clock,weatherRain,dist)*(1.-smoothstep(.012,.032,width));
 }
 return normalize(vec3(-slope.x,1.,-slope.y));
}
`
// Flotation points use the same three phases as weatherHeight in
// fjord/weather/waves.js. Keep the second harmonic and its mean offset
// so a hull and its reflected contact line rise and fall together.
export function waveLevel(x,z,clock,roughness=0){
 const a=Math.sin(.576*x-.432*z-2.658*clock)
 const b=Math.sin(.588*x-.977*z-3.345*clock+2.1)
 const c=Math.sin(1.768*x-.264*z-4.188*clock+4.7)
 const sharp=.24*roughness
 return (.014+.106*roughness)*(a+sharp*(a*a-.5))
       +(.004+.066*roughness)*(b+sharp*(b*b-.5))
       +(.001+.039*roughness)*(c+sharp*(c*c-.5))
}

