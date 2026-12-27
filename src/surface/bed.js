// The two linear RGBA tiles store brightness, mineral or crust colour,
// and signed height derivatives in the directions of increasing U and V.
export const bedGLSL = `
uniform sampler2D sandSkin,rockSkin;
varying vec3 rockLocal;

void bedDetail(inout vec3 base,inout vec3 n,inout float shine,vec3 P,
               float sediment,float distanceM,float shallow,float photoWeight){
 // The gneiss strike and dip stay fixed in the world. Use the original
 // mesh normal for projection so grains don't switch faces under a bump.
 const mat3 axes=mat3(.450,0.,.893, .405,.891,-.204, -.796,.454,.401);
 vec3 face=normalize(N)*(gl_FrontFacing?1.:-1.);
 vec3 p=P*axes;
 // Offset the layers and vary the sand on sloping ground. The warp is
 // analytic because even one step of an 8-bit map would slide a grain.
 vec2 bend=sin(p.yx*vec2(.91,1.13)+p.z*vec2(-.68,.74));
 vec2 wash=vec2(.136,.204)*sin(p.xz*vec2(1.27,.95)+p.y*vec2(.32,-.71)+1.33*bend);
 float tide=sin(1.6*P.x+.97*P.z)+.56*sin(2.6*P.z-.93*P.x);
 float line=.5+.24*tide+.19*sin(4.3*P.x+3.*P.z+1.5*tide)+.09*cos(11.*P.z+6.3*P.x);
 float sorted=smoothstep(.16,.86,line+.62*wash.x);
 float sand=sediment*smoothstep(.62,.921,face.y+.47*wash.x+.15*wash.y-.09*sorted);
 vec3 q=.492*p+vec3(.37*wash.x,.29*wash.y,.21*(wash.x-wash.y));
 vec2 s=.738*P.xz+.33*wash;
 const mat3x2 cut=mat3x2(3.17,.58,-.79,3.23,1.66,-1.51);
 vec2 inclusions=cut*p+.39;
 // Derivatives must be computed before branching on coverage. This
 // keeps trilinear filtering stable at material edges and grazing angles.
 vec3 dx=dFdx(q),dy=dFdy(q);
 vec2 sx=dFdx(s),sy=dFdy(s);
 vec2 cx=dFdx(inclusions),cy=dFdy(inclusions);
 // The crest forks as a weaker cross-current overtakes it. Dark heavy
 // grains stay in the hollows, finer warm sediment covers the crests.
 float phase=dot(P.xz,vec2(10.7,17.8))+2.5*tide+.76*sin(P.z*5.4+P.x*2.2);
 float footprint=fwidth(phase);
 float crest=sin(phase-.32*cos(phase));
 vec2 ripple=vec2(dFdx(crest),dFdy(crest));
 // Differentiate the continuous fold before wrapping it into joints.
 // This also keeps the bevel on the right side of a rotated boulder.
 vec3 r=rockLocal;
 float fold=dot(r,vec3(3.5,13.8,-5.2))+1.5*sin(3.6*r.x+2.7*r.z);
 float jointPhase=(.47*fold+.86*r.x)/3.14159265;
 vec2 across=vec2(dFdx(jointPhase),dFdy(jointPhase));
 vec3 dxP=dFdx(P),dyP=dFdy(P);
 float weight=(1.-photoWeight)*(1.-smoothstep(17.,39.,distanceM));
 if(weight<=0.)return;
 vec3 grad=vec3(0.),colour=vec3(0.);
 vec2 relief=vec2(0.);
 float gloss=0.;

 if(sand>0.){
  // Sample shell fragments and gravel at two scales. Smaller grains
  // settle between them, with more exposed fragments in the troughs.
  const mat2 coarse=mat2(.36,-.29,.29,.36);
  const mat2 fine=mat2(2.51,3.44,-3.44,2.51);
  vec4 stones=textureGrad(sandSkin,coarse*s+.11,coarse*sx,coarse*sy);
  vec4 chips=textureGrad(sandSkin,s,sx,sy);
  vec4 dust=textureGrad(sandSkin,fine*s+.59,fine*sx,fine*sy);
  // The two larger grades include broken valves. Keep their raised
  // faces clear of most of the dust, leaving grit around the lips.
  float shell=smoothstep(.64,.89,chips.g)*smoothstep(.5,.83,chips.r);
  float pale=smoothstep(.63,.93,stones.r);
  float valve=pale*smoothstep(.64,.89,stones.g);
  float loose=1.-.66*max(shell,valve);
  float gravel=.45+.83*sorted+.12*(1.-crest);
  float light=gravel*(1.42*(chips.r-.431)+.92*(stones.r-.431))+1.04*loose*(dust.r-.431);
  float stain=.79*(chips.g-.492)+.46*(stones.g-.492)+.22*loose*(dust.g-.492);
  float ridge=(1.-smoothstep(.5,2.7,footprint))*(1.-.74*sorted)*(.22+.78*shallow);
  vec3 clean=vec3(.56,.445,.29)*(.64+.70*chips.r);
  vec3 damp=vec3(.13,.119,.098)*(.58+.86*stones.r);
  vec3 substrate=mix(base,mix(clean,damp,sorted),.38+.29*shallow);
  substrate*=1.+.183*ridge*crest;
  vec3 grains=substrate*max(.08,1.+light+.24*min(0.,light)*min(0.,light))*(1.+stain*vec3(.49,.02,-.56));
  grains=mix(grains,vec3(.78,.695,.555),max(.48*shell,.32*valve));
  colour+=sand*grains;
  grad.xz+=sand*(gravel*((chips.ba-.5)*1.07+(stones.ba-.5)*coarse*1.32)
                  +(dust.ba-.5)*fine*(.15*loose));
  relief+=sand*ridge*.014*ripple;
  gloss+=sand*(.015+.021*pale+max(.064*shell,.042*valve));
 }

 if(sand<1.){
  // Three tangent planes follow the rock over crowns, walls and
  // undercuts. Blend derivatives in the same frame as the coordinates.
  vec3 w=face*axes;
  w*=w;w=w*w*w;
  w/=w.x+w.y+w.z;
  vec4 a=textureGrad(rockSkin,q.zy+.17,dx.zy,dy.zy)*w.x;
  vec4 b=textureGrad(rockSkin,q.xz+.73,dx.xz,dy.xz)*w.y;
  vec4 c=textureGrad(rockSkin,q.xy,dx.xy,dy.xy)*w.z;
  vec2 vein=(a+b+c).rg;
  vec3 slope=vec3(b.b+c.b,a.a+c.a,a.b+b.a)-.5*(1.-w);
  // Use the smaller grit as mineral inclusions. Fade the oblique
  // projection wherever it would stretch into a streak.
  vec4 fine=textureGrad(sandSkin,inclusions,cx,cy);
  float cutWeight=smoothstep(.04,.54,abs(dot(face*axes,vec3(-.30,.50,.81))));
  slope+=.166*cutWeight*((fine.ba-.5)*cut);
  float light=max(.12,1.+1.91*(vein.r-.428)+.88*cutWeight*(fine.r-.431));
  float mineral=vein.g+.30*cutWeight*(fine.g-.492)+.73*wash.y;
  float oxide=smoothstep(.53,.73,min(mineral,1.5-mineral));
  float olive=(1.-smoothstep(.12,.43,mineral))*shallow;
  float crust=smoothstep(.73,.95,mineral)*smoothstep(.06,.56,shallow);
  float quartz=smoothstep(.65,.91,vein.r);
  vec3 rock=base*(1.+vec3(.43,-.07,-.26)*oxide+vec3(-.23,.30,-.53)*olive);
  rock=mix(rock,vec3(.222,.079,.119),.67*crust);
  rock=mix(rock,vec3(.355,.337,.296),.36*quartz);
  // Layer orientation follows the individual boulder. The same veins
  // cross neighbouring ledge triangles and survive changes of rock LOD.
  float phaseR=fold+1.25*vein.r;
  float bedding=sin(phaseR+.28*sin(phaseR*2.1));
  // A shallow recess follows the cross-cutting joint. Broaden the
  // profile as it approaches pixel size, conserving its dark area.
  float slot=fract(jointPhase+.58+.043*(vein.r-.428))-.5;
  float radius=.024+.5*(abs(across.x)+abs(across.y));
  float strength=.024/radius;
  float t=min(1.,abs(slot)/radius);
  float joint=strength*(1.-t)*(1.-t)*(1.+2.*t);
  float bevel=.0015*strength*6.*t*(1.-t)*sign(slot)/radius;
  relief+=(1.-sand)*bevel*across;
  float band=smoothstep(.83,.997,bedding)*smoothstep(.19,.61,vein.r);
  rock*=.73+.32*vein.r+.22*bedding;
  rock=mix(rock,vec3(.46,.421,.34),.43*band);
  rock*=1.-.32*joint;
  float live=smoothstep(.56,.81,mineral+wash.x)*smoothstep(.12,.65,shallow);
  rock=mix(rock,vec3(.198,.084,.109)*(.42+1.2*vein.r),.46*live);
  rock=mix(rock,vec3(.40,.335,.228),.21*smoothstep(.8,.98,face.y)*smoothstep(.27,.59,vein.r));
  colour+=(1.-sand)*rock*light;
  grad+=(1.-sand)*(axes*slope)*1.58;
  gloss+=(1.-sand)*(.037+.034*quartz+.017*olive+.023*crust)*(1.-.62*joint);
 }
 // Convert the two height changes in metres to a shared tangent slope.
 // Bound the result when smooth and geometric normals diverge at a lip.
 vec3 u=cross(dyP,face),v=cross(face,dxP);
 float det=dot(dxP,u);
 vec3 rise=relief.x*u+relief.y*v;
 grad+=rise*(det/max(1e-24,det*det+dot(rise,rise)));
 base=mix(base,colour,weight);
 shine=mix(shine,gloss,weight);
 n=normalize(n-weight*(grad-n*dot(grad,n)));
}
`
