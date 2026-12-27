// Rear-to-front paddle sequence https://academic.oup.com/icb/article/62/3/791/6602354
export const feelersGLSL = /* glsl */ `
vec3 crustFeelers(vec3 q,float kind,vec4 a){
  bool deep=kind<17.5;
  float x=q.x,y=q.y,z=abs(q.z),s=sign(q.z),t=a.z;
  float pick=max(a.w,0.),flip=max(-a.w,0.),h=y+(deep?.16:0.);
  // Long flagella trail the sockets. The short inner forks sample a smaller arc.
  if(x>.39){
    float w=smoothstep(.39,.63,x)*smoothstep(.0,.048+.29*(x-.39),z)*smoothstep(.054,.124,h);
    float beat=(2.32+.28*s)*t+1.21*s-1.63*x;
    float sweep=w*((.132+.025*pick)*sin(beat)+.033*sin(2.6*beat-x)+.11*flip);
    float pitch=w*(.069*cos(beat*1.36)-.043*pick+.07*flip);
    q.x-=(z-.046)*sweep+(x-.39)*.5*(sweep*sweep+pitch*pitch);
    q.z+=s*(x-.39)*sweep;
    q.y+=(x-.39)*pitch;
  }
  if(h<.15 && x>-.24){
    float leg=smoothstep(deep?.065:.09,deep?.132:.208,z)*(1.-smoothstep(.02,.112,h))*(1.-smoothstep(.48,.61,x));
    float stepPhase=a.x+1.571*s-x*(deep?22.:10.);
    float walk=leg*a.y*(1.-flip);
    q.x+=.032*walk*sin(stepPhase)-.033*leg*flip;
    q.y+=.024*walk*max(0.,cos(stepPhase))+.036*leg*flip;
    // Alternate gathering and lifting food towards the mouth.
    float arm=smoothstep(.18,.395,x)*(1.-smoothstep(.104,.166,z));
    arm*=1.-smoothstep(deep?.085:.026,deep?.15:.081,h);
    float gather=8.3*t+clamp(q.z*28.,-1.57,1.57)-5.*x;
    float pinch=pick*arm*(.5+.5*sin(gather));
    q.x-=.031*pinch;
    q.y+=.019*pinch-.24*max(h,0.)*arm*pick*cos(gather);
    q.z*=1.-.17*pinch;
  }
  if(x>.16)return q;
  float belly=deep?-.095+.072*smoothstep(0.,.105,-x)-.086*smoothstep(.161,.306,-x):.067;
  float row=smoothstep(0.,.053,belly-y)*(1.-smoothstep(.051,.081,z));
  row*=smoothstep(-.31,-.225,x)*(1.-smoothstep(deep?-.04:.047,deep?.006:.16,x));
  float paddle=row*(.16+.84*a.y)*(1.-flip);
  float stroke=11.*t+a.x-19.*x;
  q.x+=.02*paddle*sin(stroke);
  q.y+=.007*paddle*max(0.,cos(stroke));
  if(x>=0.)return q;
  // Bend about two centres along the abdomen. Keep each fan blade attached.
  float breath=(.022+.027*a.y)*(sin(t*3.3)-1.)*(1.-flip);
  flip*=.84+.16*flip;
  float bend=smoothstep(.122,.344,-x)*(.86*flip+breath);
  vec2 joint=vec2(-.225,deep?-.002:.108);
  float c=cos(bend),d=sin(bend);
  q.xy=joint+mat2(c,d,-d,c)*(q.xy-joint);
  bend=smoothstep(0.,.157,-x)*(.435*flip+.41*breath);
  joint=vec2(-.067,deep?.018:.133);
  c=cos(bend); d=sin(bend);
  q.xy=joint+mat2(c,d,-d,c)*(q.xy-joint);
  q.z*=1.+.23*flip*smoothstep(.31,.48,-x);
  return q;
}
`
