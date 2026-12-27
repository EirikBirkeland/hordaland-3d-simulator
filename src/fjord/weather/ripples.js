// The ring and the little bubble underneath it share a position and age.
export const rippleGLSL=`
vec3 rainImpact(vec2 cell,float t,out float age){
 float phase=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
 float cycle=t*(1.24+.38*fract(phase*13.))+phase;
 age=fract(cycle);
 vec3 seed=fract(vec3(cell,floor(cycle))*vec3(.1031,.11369,.13787));
 seed+=dot(seed,seed.yzx+31.71);
 return fract((seed.xxy+seed.yzz)*seed.zyx);
}

vec2 rainSlope(vec2 p,float t,float rain,float distanceToSurface){
 if(rain<=0.||distanceToSurface>=18.)return vec2(0.);
 vec2 grid=p*3.125; // 32 cm spacing
 vec2 slope=vec2(0.);
 // Centre jitter <= .28 cells and the packet reaches at most .71 cells.
 // Only the four surrounding lattice points can contribute, even at a seam.
 for(int j=0;j<2;j++)for(int i=0;i<2;i++){
  vec2 cell=floor(grid)+vec2(float(i),float(j));
  // Each impact gets a fresh position and rain threshold. Drizzle produces
  // fewer hits, with a soft transition as the shower passes.
  float age;
  vec3 drop=rainImpact(cell,t,age);
  float weight=smoothstep(.91*drop.z,.91*drop.z+.09,rain);
  if(weight<=0.)continue;
  vec2 delta=grid-cell-.56*(drop.xy-.5);
  float r=length(delta);
  float size=.67+.33*fract(dot(drop,vec3(17.1,2.9,4.3)));
  float x=(r/size-.51*age)*5.25;
  if(abs(x)>=1.)continue;
  // Opposing slopes on the two sides of the crest, with a weaker outer
  // lobe. The packet and its derivative go to zero at both edges.
  float envelope=1.-x*x;
  float wave=x*(x*x-.40)*envelope*envelope;
  float decay=smoothstep(0.,.08,age)*(1.-age)*(1.-.4*age);
  slope+=delta*(2.85*wave*decay*size*weight/max(.025,r));
 }
 return slope*(1.-smoothstep(6.,18.,distanceToSurface));
}
`
