// Distances on each valve run from the umbo to the growing lip. Fade the
// fine ridges before their spacing falls below the pixel footprint.
export const shellFinish=/* glsl */`
 #ifdef MUSSEL_FINISH
  float edge=length(st*vec2(1.,1.65));
  float bands=11.8*edge+grit.g*.16+.32*sin(18.*edge+st.y*2.8);
  float resolved=1.-smoothstep(.17,.56,fwidth(bands));
  float ridge=.5+.5*cos(bands*6.283);
  float stripe=smoothstep(.68,.99,ridge)*resolved;
  float worn=(1.-smoothstep(.045,.35,edge))*(.39+.57*dust);
  base=mix(base,vec3(.22,.145,.071),worn);
  base*=.82+.27*ridge*resolved;
  base+=vec3(.076,.095,.118)*stripe;
  vec3 reflection=reflect(d,n);
  float glimmer=smoothstep(.21,.92,reflection.y)*(.36+.64*grit.r);
  base+=glimmer*vec3(.025,.069,.093);
  shine=.134+.092*stripe+.043*glimmer;
 #endif
`
