// Called from crustClaws for modes 11–13. q is in body lengths, a is the
// crustacean pose and probe is distance from the socket times the whisker mask.
export const sensorsGLSL = /* glsl */ `
vec3 crustSensors(vec3 q,float kind,vec4 a,float probe){
  bool squat=kind>12.5;
  float s=sign(q.z),t=a.z,feed=max(a.w,0.),guard=clamp(-a.w,0.,1.);
  float d=q.x-(squat?.31:.435);
  float outer=smoothstep(.048,.084,abs(q.z)-.29*min(d,.32));
  float tip=smoothstep(.19,squat?.89:.73,d);

  // Stagger sampling bursts and delay each tip behind its socket. The
  // inner forks dip on each pulse but sweep through a smaller arc.
  float scan=(1.57+.24*s)*t+1.38*s-.85*d;
  float burst=smoothstep(-.24,.77,sin(.93*t+1.62*s));
  float tap=smoothstep(-.58,.98,sin((7.9+.73*s)*t+1.5*s-1.36*d));
  tap*=mix(burst,1.,.54*feed);
  float sweep=(.13+.05*a.y+.05*burst)*sin(scan)+.035*sin(2.39*scan-d);
  sweep*=mix(.44,1.,outer)*(1.-.37*tap);
  float rise=.074*cos(1.37*scan);
  float dip=squat?.22+.018*s:.35+.068*s;
  rise=mix(rise,-dip*(.51+.49*feed),tap*mix(.85,.24+.76*tip,outer));
  // Raised antennae keep sampling during a standoff. Reduce their span
  // but leave the independent short pulses and tip lag in the guard pose.
  vec2 bend=vec2(rise,sweep)*(1.-.69*guard)+guard*vec2(.28,.16);
  // Hold the right antenna inside the raised crusher during a fork parry.
  if(kind==11.&&s>0.)bend+=clamp(-a.w-1.,0.,1.)*vec2(.18,-.11);

  // Rotate around the socket using half-angle tangents. The masked rotation
  // shortens the forward reach on a wide sweep without stretching the shaft.
  vec2 socket=squat?vec2(.27,.19):vec2(.176,.094);
  socket.y=mix(.042,socket.y,outer);
  vec2 yz=vec2(q.y,abs(q.z))-socket;
  vec2 h=.5*bend;
  float w=2.*probe/(max(.045,d)*(1.+dot(h,h)));
  vec2 shift=h*(d-dot(h,yz));
  return q+w*vec3(-dot(h,yz+d*h),shift.x,s*shift.y);
}

// Homarus has paired mobile eyestalks above a second, shorter pair of
// forked sensors. Draw the stalks back under the hoods on a close parry.
vec3 lobsterHead(vec3 q,vec4 a){
  float side=sign(q.z),z=abs(q.z),t=a.z;
  vec3 socket=vec3(q.xy,z)-vec3(.378,.206,.066);
  float eye=1.-smoothstep(.00043,.00116,dot(socket,socket));
  if(eye>0.){
    float watch=.5+.5*sin(1.13*t+side);
    float pull=smoothstep(.5,1.48,-a.w);
    q+=eye*vec3(.005*watch-.016*pull,.004*watch-.011*pull,side*(.004-.007*pull));
  }
  // Brush the mouth towards the centre on alternate strokes.
  float comb=smoothstep(.306,.38,q.x)*(1.-smoothstep(.039,.064,z));
  comb*=1.-smoothstep(.107,.151,q.y);
  if(comb>0.){
    float beat=sin(13.1*t-8.*q.y+1.57*side);
    q+=comb*(.35+.65*max(0.,a.w))*vec3(-.008*beat,.011*beat,-side*.005*beat);
  }
  return q;
}
`
