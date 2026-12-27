// Posture reference for the spread and raised seizer https://doi.org/10.1242/jeb.211276
export const clawsGLSL = /* glsl */ `
vec3 crustClaws(vec3 q,float kind,vec4 a){
  bool squat=kind>12.5;
  float x=q.x,y=q.y,z=abs(q.z),s=sign(q.z),t=a.z;
  float feed=max(a.w,0.),guard=clamp(-a.w,0.,1.);
  // Beyond the guard pose the right crusher sweeps inward to meet the tines.
  float parry=kind==11. && s>0.?clamp(-a.w-1.,0.,1.):0.;
  q=crustTail(q,kind,a);
  a.y=min(1.,a.y);
  // Leg lanes fan out from the thorax. The diagonal edge excludes the elbows.
  float leg=squat?1.-smoothstep(-.025,.056,x-.72*z):1.-smoothstep(.028,.09,x-.97*z);
  // The rugose squat lobster's long lateral antenna bends over the legs.
  if(squat&&x>.48&&z>.68&&y>.245)leg=0.;
  if(a.y>0. && z>.13 && x<(squat?.57:.43) && (squat||x>-.29)){
    float w=leg*a.y*(squat?smoothstep(.27,.54,z-.19*y):smoothstep(.132,.341,z+.024-.41*y));
    vec3 lanes=squat?vec3(-.217,.02+.14*(1.-smoothstep(.02,.26,y)),1.):vec3(.062-.38*z,.036+.12*z,.034+.6*z);
    if(kind==11.){
      // Separate legs in the gaps between knees, then follow their
      // unequal splay down to the corresponding walking tips.
      float low=1.-smoothstep(.02,.16,y);
      lanes=mix(vec3(.026-.34*z,.055,.162),vec3(-.087,.098,.266),low)+vec3(.004,.003,.009)*s;
    }
    float pair=dot(smoothstep(lanes-.013,lanes+.013,vec3(x)),vec3(1.));
    float p=fract(.15915494*a.x+.44*pair+.25*s+.25)-.25;
    // Linear countertravel through stance, then a smooth return above the bed.
    float u=clamp(2.*p-.5,0.,1.),lift=4.*u*(1.-u);
    q.x+=w*.24*(u*u*(3.-2.*u)-p);
    q.yz+=w*lift*lift*vec2(squat?.067:.044,-.014*s);
  }
  if(x<.31 || leg>=1.)return q;
  if(kind==11.&&x<.43&&z<.11)q=lobsterHead(q,a);
  float reach=max(0.,x-(squat?.39:.315));
  float high=squat?.31-.066*smoothstep(.48,.96,x):kind>11.5?.169:s>0.?.225:.191;
  float inner=(1.-smoothstep(.073,.116,z))*(1.-smoothstep(.59,.706,x));
  float whisker=max(smoothstep(high,high+.021,y),inner);
  if(kind==11.){
    // Keep both branches of each antennule together beyond the rostrum.
    float width=.062+.064*smoothstep(.176,.211,y);
    whisker=max(whisker,smoothstep(.173,.205,y)*(1.-smoothstep(.137,.178,z-.31*(x-.54))));
    float forks=(1.-smoothstep(width,width+.016,z))*(1.-smoothstep(.747,.77,x));
    whisker=max(whisker,forks*smoothstep(.141,.154,y));
  }
  if(squat&&x>.48)whisker=max(smoothstep(.75,.82,z),smoothstep(.305,.352,y));
  float probe=max(0.,x-(squat?.31:.435))*whisker*smoothstep(.018,.057,z)*(1.-leg);
  if(probe>0.)q=crustSensors(q,kind,a,probe);
  float arm=(1.-whisker)*(1.-leg)*smoothstep(.054,.109,z)*smoothstep(squat?.37:.31,squat?.58:.425,x);
  if(arm>0.){
    float beat=sin(4.1*t+1.57*s),pick=feed*(.5+.5*beat);
    float raise=guard*(.196-.054*s)+.011*sin(1.85*t+s)+.088*pick-.047*feed;
    float spread=.18*guard-.119*pick+.013*sin(t*1.42+s);
    raise+=.255*parry;
    spread-=.295*parry;
    float d=reach*(squat?.6:1.);
    q.x-=arm*(.5*d*(raise*raise+spread*spread)+.039*pick);
    q.y+=arm*max(-.48*y,d*raise);
    q.z+=s*arm*d*spread;
    // Open the inner finger about its socket. Both squat species share mode 13.
    float line=(kind>11.5?.224:.233)-(x-(kind>11.5?.497:.484))*(.164-.052*s);
    float hinge=kind>11.5?.745:.691;
    if(squat){
      float longArm=smoothstep(1.3,1.455,x);
      hinge=mix(1.002,1.44,longArm)-.015*(1.-s);
      line=.341+.031*(1.-s)+.013*longArm-(x-hinge)*mix(.148,.091,longArm);
    }
    float edge=squat?.03:.022;
    float finger=smoothstep(-edge,edge,line-z)*clamp(x-hinge,0.,.31);
    q.z-=s*arm*finger*(.193*guard-.267*parry+feed*(.087+.085*cos(4.1*t+1.57*s)));
  }
  return q;
}
`
