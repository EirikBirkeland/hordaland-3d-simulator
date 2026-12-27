// All pivots are in body lengths, shared by the four bottomfish meshes.
export const lureGLSL = `
vec2 anglerTurn(vec2 v,float a){
 float c=cos(a),s=sin(a);
 return mat2(c,s,-s,c)*v;
}
vec3 anglerMove(vec3 p,float size,vec4 pose){
 vec3 q=p/size;
 float x=q.x,b=abs(q.z),phase=pose.x;
 float swim=smoothstep(.012,.10,pose.y);
 float strike=clamp(-pose.w,0.,1.);

 // The wide pectoral fans overlap the trunk in X. Only the narrow
 // midline behind the head carries the travelling wave to the upright tail.
 if(x<0. && b<.13){
  float d=-x;
  float k=6.2831853/max(.64,pose.z);
  float turn=pose.y*(7.68+.68*k)*d;
  // Integrate unit tangents with four-point Gauss quadrature, then
  // rotate each cross section into the tangent frame at its station.
  const vec4 t=vec4(.06943184,.33000948,.66999052,.93056816);
  const vec4 w=vec4(.17392742,.32607258,.32607258,.17392742);
  vec4 a=turn*t*sin(phase-k*d*t);
  float tip=turn*sin(phase-k*d);
  vec2 spine=d*vec2(-dot(w,cos(a)),dot(w,sin(a)));
  vec2 bent=spine+q.z*vec2(sin(tip),cos(tip));
  q.xz=mix(bent,q.xz,smoothstep(.075,.13,b));
 }

 // Gill covers pulse behind the cheeks. A brace raises the scalloped
 // margins first, leaving the short pelvic props planted on the bottom.
 if(x>-.15 && x<.235 && b>.06){
  float side=sign(q.z);
  float gill=smoothstep(-.045,.05,x)*(1.-smoothstep(.128,.235,x));
  gill*=smoothstep(.06,.12,b)*(1.-smoothstep(.157,.196,b));
  gill*=1.-smoothstep(.018,.057,abs(q.y));
  float breath=gill*(.5+.5*sin(phase+.25*sin(phase)))*(1.-.55*swim);
  q.yz+=vec2(.0018,.005*side)*breath;
  float hand=smoothstep(.118,.198,b)*(1.-smoothstep(.108,.158,x));
  float beat=.5+.5*sin(phase+5.*x-6.*b);
  float lift=hand*max(0.,pose.w)*mix(.115,.06+.26*beat,swim);
  vec2 wrist=vec2(-.014,side*.125);
  q.yz=wrist+anglerTurn(q.yz-wrist,-side*lift);
 }

 // The illicium rises between the eyes. Keep the root embedded and
 // let the hook follow the leading sweep with a delayed second flick.
 if(x>.321 && q.y>.079 && b<.045){
  float freeRod=smoothstep(.079,.109,q.y);
  float hunt=(1.-swim)*(1.-strike);
  float flick=phase-.62*sin(phase);
  float nod=.28*(1.-hunt)+hunt*(.15*sin(flick)-.042*cos(2.*flick));
  float sway=.018*sin(phase)+hunt*.24*sin(flick+.91);
  vec2 hook=vec2(.386,.226);
  float lag=.098*hunt*sin(2.*flick-.85)*smoothstep(.366,.408,x);
  q.xy=hook+anglerTurn(q.xy-hook,lag);
  vec3 root=vec3(.337,.087,.005);
  q-=root;
  q.xy=anglerTurn(q.xy,nod*freeRod);
  q.yz=anglerTurn(q.yz,sway*freeRod);
  q+=root;
 }

 // Negative fin channel marks a strike. Lift the skull and rod together
 // about the jaw joint, keeping the projecting chin against the sand.
 if(strike>0. && x>.15){
  // UV.x carries the skull weight from piscatorius.js. The overlapping
  // tooth rows belong to different jaws even at the same height.
  float roof=uv.x;
  vec2 hinge=vec2(.226,-.017);
  q.xy=hinge+anglerTurn(q.xy-hinge,.205*strike*roof*smoothstep(.15,.25,x));
 }
 return q*size;
}
`
