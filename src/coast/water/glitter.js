// Water seen from air. The mirror already carries the sky and the shore
// lighting. Add only the narrow solar highlight lost in the filtered image.
export const glitterGLSL=`
uniform float mirrorGain;

// Add the slope variance of each wave band as it leaves seaNormal.
// The cheaper pass omits the shortest capillary waves even close up.
float seaSlopeVariance(float width){
 float fine=.011+.008*weatherWind;
 float capillary=.004+.028*weatherWind;
 float chop=.017+.063*weatherWind;
 float swell=.018+.040*weatherWind;
 float hidden=mix(1.,smoothstep(.002,.018,width),fullPass);
 float variance=fine*fine+hidden*capillary*capillary
               +smoothstep(.016,.165,width)*chop*chop
               +smoothstep(.18,1.65,width)*swell*swell;
 // A finite solar disc and rain impacts still soften a glassy sea.
 return .000016+.00030*weatherRain+rippleGain*rippleGain*variance;
}

vec3 waterLight(vec3 reflected,vec3 through,vec3 d,vec3 n,float width,float air){
 float a2=seaSlopeVariance(width);
 float v=clamp(-dot(n,d),0.,1.);
 float ci=sqrt(mix(v*v,1.,a2));

 // Average the two dielectric polarisations, using the same refractive
 // index as the diver's window. Clear flat water reflects 2% at the nadir.
 const float eta=1.333;
 float ct=sqrt(1.-(1.-ci*ci)/(eta*eta));
 vec2 a=vec2(ci,eta*ci),b=vec2(eta*ct,ct);
 vec2 r=(a-b)/(a+b);
 vec3 c=mix(through,reflected,min(1.,mirrorGain*.5*dot(r,r)));

 // GGX distribution and correlated Smith masking. The environment remains
 // visible under cloud while the small patches of direct sunlight vanish.
 float direct=weatherDirect*air*(1.-smoothstep(.13,.85,weatherOcclusion));
 float l=dot(n,coastSun);
 if(direct>0.&&l>0.&&v>0.){
  vec3 h=normalize(coastSun-d);
  float nh=clamp(dot(n,h),0.,1.);
  // Stretch the glints along the surge, preserving the area of the GGX
  // lobe. Project the wind onto each tilted facet. Using the tangent
  // directly retains precision in the tiny angle around a sun glint.
  vec3 tangent=h-n*nh;
  float along=(waveBasis*tangent.xz).x;
  float tilt=(waveBasis*n.xz).x;
  float aspect=.88-.20*weatherWind;
  float minor2=a2*aspect;
  float spread=minor2*nh*nh+dot(tangent,tangent)
              -(1.-aspect*aspect)*along*along/max(.05,1.-tilt*tilt);
  float facets=minor2*aspect/(3.141593*spread*spread);
  float visibility=.5*l/(l*ci+v*sqrt(mix(l*l,1.,a2)));
  float edge=1.-clamp(dot(coastSun,h),0.,1.);
  float fresnel=.02037+.97963*edge*edge*edge*edge*edge;
  float lit=smoothstep(.024,.23,dot(reflected,vec3(.21,.72,.07)));
  c+=vec3(.72,.59,.45)*(mirrorGain*direct*lit*facets*visibility*fresnel);
 }

 return c;
}
`
