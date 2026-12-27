// Local metres, +X towards the snout. Work in lengths so the same field
// drives each LOD, including the separately meshed fin rays and spines.
export const wingsGLSL = `
vec3 flatMove(vec3 p, float size, vec4 pose) {
  vec3 q=p/size;
  if(q.x>=.25 && (q.x>=.36 || abs(q.z)<.06))return p;
  float k=6.2831853/max(.8,pose.z);

  // Median fins. The halibut model has a narrower trunk. Roll the free
  // edge in a second, shorter wave, strongest during the settling shimmy.
  float flank=mix(.152,.109,smoothstep(.55,1.,size));
  flank*=smoothstep(-.49,.03,q.x)*(1.-.49*smoothstep(.17,.4,q.x));
  float r=max(0.,abs(q.z)-flank);
  float rim=smoothstep(-.34,-.21,q.x)*(1.-smoothstep(.23,.36,q.x));
  float curl=r*rim*pose.w*2.85*sin(pose.x-2.38*k*(.31-q.x)-6.*r+1.4*q.z);
  // Circular arc at half-angle curl, expanded about the straight fin.
  float c2=curl*curl;
  q.y+=r*curl*(1.-c2*(.333333-.044444*c2));
  q.z-=sign(q.z)*r*c2*(.666667-.133333*c2);
  if(q.x>=.25)return q*size;

  // Integrate unit tangents from behind the gills to the tail stock.
  // The four Gauss nodes integrate the growing wave in one vector pass.
  float d=clamp(.25-q.x,0.,.60);
  vec4 u=d*vec4(.06943184,.33000948,.66999052,.93056816);
  vec4 phase=pose.x-k*u;
  vec4 slope=(pose.y/.5625)*u*(2.*sin(phase)-k*u*cos(phase));
  vec4 ds=d*vec4(.17392742,.32607258,.32607258,.17392742)
          *inversesqrt(1.+slope*slope);
  float endPhase=pose.x-k*d;
  float endSlope=(pose.y/.5625)*d*(2.*sin(endPhase)-k*d*cos(endPhase));
  vec2 tangent=normalize(vec2(-1.,endSlope));
  // Carry the broad caudal fan along the last tangent and turn each
  // cross-section with the spine, preserving the depth of the trunk.
  float fan=max(0.,-.35-q.x);
  vec2 spine=vec2(max(.25,q.x)-dot(ds,vec4(1.)),dot(ds,slope));
  q.xy=spine+fan*tangent+q.y*vec2(tangent.y,-tangent.x);
  return q*size;
}

vec3 skateMove(vec3 p, float size, vec4 pose) {
  vec3 q=p/size;
  if(q.x>=-.055 && abs(q.z)<=.066)return p;
  float k=6.2831853/max(.45,pose.z);
  // Travelling chord wave with a delayed, flexible tip. The two wings
  // share phase. The central keel, eyes and spiracles stay still.
  float span=max(0.,abs(q.z)-.066);
  float phase=pose.x-k*(.46-q.x);
  float drive=min(.68,4.3*pose.y+.164*pose.w);
  float lead=sin(phase);
  float lag=-.26*lead-.82*cos(phase);
  // Two Gauss nodes along the span, plus the local tangent for thickness.
  vec3 u=span/.27*vec3(.21132487,.78867513,1.);
  vec3 slope=drive*u*(lead+u*lag);
  vec3 run=inversesqrt(1.+slope*slope);
  vec3 rise=slope*run;
  float height=q.y-.012;
  q.z+=sign(q.z)*(.5*span*(run.x+run.y-2.)-height*rise.z);
  q.y+=.5*span*(rise.x+rise.y)+height*(run.z-1.);

  // Let the narrow tail trail the disc. Its dorsals and thorns move
  // with it, and the sculpted resting curve remains when drive stops.
  float tail=max(0.,-.055-q.x)/.445;
  float sweep=.38*pose.y*tail*tail;
  float trail=pose.x-k*(.46-.65*q.x);
  q.z+=sweep*sin(trail);
  q.y+=.33*sweep*cos(trail);
  return q*size;
}
`
