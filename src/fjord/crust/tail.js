// The model faces +X. Joint positions are in body lengths, measured along
// the unbent mesh. Pose.y above one carries 3.8 times the lift in lengths.
export const tailGLSL = /* glsl */ `
// Rotate by 2 atan(h). Small joint angles let us use the half-angle tangent
// directly and preserve lengths without six pairs of sin/cos per vertex.
vec2 crustTailJoint(vec2 p,vec2 pivot,float h){
  vec2 v=p-pivot;
  return p+(2.*h/(1.+h*h))*(vec2(-v.y,v.x)-h*v);
}
vec3 crustTail(vec3 q,float kind,vec4 a){
  float d=-q.x,z=abs(q.z);
  if(d<.035 || z>.19)return q;
  float walk=min(1.,a.y),flight=clamp(a.y-1.,0.,1.);
  float brace=clamp(-a.w,0.,1.),t=a.z;
  if(kind>12.5){
    // The last plates and fan turn forward under the squat lobster. Include
    // the returning tips below the sternum, leaving the dorsal shield fixed.
    float tucked=1.-smoothstep(.107,.16,q.y);
    float w=smoothstep(.18,.26,d+.072*tucked)*(1.-smoothstep(.166,.19,z));
    float pull=w*(.027*sin(3.3*t)+.029*brace+.026*walk+.29*flight);
    q.xy=crustTailJoint(q.xy,vec2(-.35,.16),.45*pull*tucked);
    q.xy=crustTailJoint(q.xy,vec2(-.21,.24),.5*pull);
    q.z*=1.+.14*w*tucked*flight;
    return q;
  }
  bool norway=kind>11.5;
  float endPlate=norway?.342:.366;
  float fan=smoothstep(endPlate-.017,endPlate+.088,d);
  // The wide leading edges of the outer blades begin before the final seam.
  float shell=1.-smoothstep(.108,.13,z-.069*smoothstep(.27,.34,d));
  if(shell<=0.)return q;

  // Paired swimmerets sweep together. Posterior pairs lead the row and
  // fold against the abdomen as the animal flicks backwards.
  float belly=norway?.092+.14*d-.82*d*d:.105-.05*d-.12*d*d;
  float blade=smoothstep(.0,.037,belly-q.y)*(1.-smoothstep(.054,.077,z));
  blade*=smoothstep(.05,.09,d)*(1.-smoothstep(endPlate-.053,endPlate,d));
  if(blade>0.){
    float phase=(norway?13.7:11.3)*t+(norway?27.:23.)*d;
    float beat=(.35+.65*walk)*(1.-flight)*sin(phase);
    q.xy+=blade*vec2(.018*beat-.009*flight,-.009*beat+.015*flight);
    q.z*=1.+blade*(.091*cos(phase)-.22*flight);
  }
  // Open the lateral uropods around the central telson before curling.
  float open=fan*smoothstep(.019,.098,z)*(.21*flight+.039*brace+.017*sin(t*2.7));
  q.xz=crustTailJoint(q.xz,vec2(-endPlate,0.),-.5*sign(q.z)*open);

  // Work from tail towards thorax so each plate carries all distal plates.
  // The narrow blends at sutures keep overlapping rims together at every LOD.
  float lift=.022+.018*sin(2.1*t)+.018*walk+.057*brace;
  float curl=shell*(flight*(.76+.24*flight)-lift);
  vec2 j5=norway?vec2(-.271,.127):vec2(-.303,.109);
  vec2 j4=norway?vec2(-.222,.151):vec2(-.253,.127);
  vec2 j3=norway?vec2(-.175,.167):vec2(-.203,.141);
  vec2 j2=norway?vec2(-.130,.174):vec2(-.153,.151);
  vec2 j1=norway?vec2(-.085,.174):vec2(-.097,.158);
  vec2 j0=norway?vec2(-.043,.170):vec2(-.050,.159);
  q.xy=crustTailJoint(q.xy,j5,.125*curl*smoothstep(-.016,.016,d+j5.x));
  q.xy=crustTailJoint(q.xy,j4,.115*curl*smoothstep(-.016,.016,d+j4.x));
  q.xy=crustTailJoint(q.xy,j3,.105*curl*smoothstep(-.016,.016,d+j3.x));
  q.xy=crustTailJoint(q.xy,j2,.095*curl*smoothstep(-.016,.016,d+j2.x));
  q.xy=crustTailJoint(q.xy,j1,.075*curl*smoothstep(-.016,.016,d+j1.x));
  q.xy=crustTailJoint(q.xy,j0,.050*curl*smoothstep(-.008,.021,d+j0.x));
  return q;
}
`
