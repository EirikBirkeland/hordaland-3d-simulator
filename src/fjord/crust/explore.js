// A probing stroke between feeding or defensive bouts. Use the unposed
// vertices to keep each finger on the same side of its hinge as the arm moves.
export const exploreGLSL = /* glsl */ `
vec3 crustExplore(vec3 raw,vec3 posed,float kind,vec4 a,float scale){
  if(raw.x<.44 || abs(a.w)>=.32)return posed;
  float s=sign(raw.z);
  vec3 p=vec3(raw.xy,abs(raw.z));
  bool lobster=kind<13.5, squat=lobster && kind>12.5;
  bool porcelain=kind>18.5, harbour=kind>14.1 && !porcelain;
  // The lighter left claw probes more often. Ease out and pause, close
  // quickly, then lift the wrist before returning it to its resting pose.
  float u=fract(a.z*(.213-.029*s)+(s>0.?.53:0.));
  if(u>=.51)return posed;
  float open=smoothstep(.04,.24,u)*(1.-smoothstep(.29,.333,u));
  float lift=smoothstep(.29,.37,u)*(1.-smoothstep(.37,.51,u));
  float weight=(1.-smoothstep(0.,.32,abs(a.w)))*(1.-.35*a.y);
  // Exclude the short mouthparts near the midline and blend at the wrist.
  float start=lobster?.52:.46;
  weight*=smoothstep(start,start+.08,p.x);
  if(weight<=0.)return posed;
  vec3 pivot,axis,normal;
  float seam=0.,edge=.008;
  if(lobster && !squat){
    bool norway=kind>11.5;
    if(p.y>(norway?.17:.216) || p.z<.063 || (p.z<.133 && p.y>.149))return posed;
    axis=s>0.?vec3(.994,0.,-.112):vec3(.977,0.,-.211);
    normal=vec3(axis.z,0.,-axis.x);
    if(!norway)normal=normal*.98+vec3(0.,.2,0.);
    pivot=norway?vec3(.497,.118,.223):vec3(.481,.106,.234);
    pivot+=axis*(norway?.246:.219);
    edge=.004;
  }else if(squat){
    // The two squat lobsters have different palm lengths and angles.
    bool longArm=scale<.084;
    pivot=longArm?vec3(94.,14.,43.):vec3(66.,12.,32.);
    if(s<0.)pivot=pivot*vec3(.924,1.,1.11)+vec3(0.,4.,0.);
    pivot*=.001/scale;
    if(abs(p.y-pivot.y)>.068 || p.z<.12)return posed;
    axis=longArm?vec3(.936,0.,-.352):vec3(.731,0.,-.682);
    normal=vec3(axis.z,0.,-axis.x);
    seam=-.011;
  }else if(porcelain || harbour){
    if(porcelain && (p.x<1.03 || p.y>.41))return posed;
    pivot=porcelain?vec3(1.312+s*.082,.223,.656-s*.071):vec3(.636+s*.031,.227,.451+s*.015);
    axis=porcelain?vec3(.895,-.08,-.438):vec3(.374,-.216,-.902);
    normal=porcelain?vec3(-.38,.39,-.84):vec3(-.24,.94,-.325);
  }else{
    bool edible=scale>.12;
    pivot=edible?vec3(.54,.158,.318):vec3(.59,.196,.284);
    axis=edible?vec3(.325,0.,-.946):vec3(.596,0.,-.803);
    normal=vec3(0.,1.,0.);
    if(edible)seam=-.028*smoothstep(.06,.30,.318-p.z);
  }
  vec3 d=p-pivot;
  float along=dot(d,axis),across=dot(d,normal);
  if(along<=-.17 || abs(across)>.146)return posed;
  float hand=smoothstep(-.17,-.031,along);
  float moving=smoothstep(0.,.032,along)*smoothstep(-edge,edge,across-seam);
  // Small rotations in the closing plane, keeping the fixed finger planted.
  float angle=open*moving*(s>0.?.139:.178);
  vec3 delta=angle*(along*normal-across*axis)-.5*angle*angle*(along*axis+across*normal);
  delta+=hand*vec3(.007*open,.021*lift,.016*open);
  return posed+weight*delta*vec3(1.,1.,s);
}
`
