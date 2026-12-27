// X is the focal plane in view-space metres (zero picks the frame centre).
// Y opens the aperture from 0 to 1. Z is the actual supersampling gain.
export const lensGLSL=`
uniform vec3 photoLens;

float lensCircle(float z,float focusM,float scale){
 // Signed circle of confusion in pixels. Keep the aperture bounded for
 // close-ups so a small change of range doesn't throw the whole fish out.
 float limit=6.*photoLens.z;
 return photoLens.y*clamp(scale*(1.-focusM/max(.001,z)),-limit,limit);
}

vec3 lensGather(vec3 centre,float circle,float focusM,float scale){
 float radius=abs(circle);
 // Rotate the equal-area spiral per pixel, keeping it still across frames.
 float phase=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 vec2 axis=vec2(cos(phase),sin(phase));
 vec4 sum=vec4(centre,1.)*min(1.,5.*photoLens.z*photoLens.z/(radius*radius));
 float feather=.65*photoLens.z;
 // Spend the same 24 texture reads on either side of the focal plane.
 int count=circle>0.?8:12;
 for(int i=0;i<count;i++){
  float r=radius*sqrt((float(i)+1.)/(float(count)+.5));
  vec2 offset=axis*r;
  float spread;
  if(circle>0.){
   // Filter along the closest row or column. Check the depth of BOTH
   // colour texels, so even a one-pixel fin can block a background tap.
   vec2 base=round(offset);
   vec2 error=abs(offset-base);
   if(error.x<error.y)offset.x=base.x;
   else offset.y=base.y;
   float z0=depthM(uvView+base*texel);
   float z1=depthM(uvView+(base+sign(offset-base))*texel);
   spread=min(abs(lensCircle(z0,focusM,scale)),abs(lensCircle(z1,focusM,scale)));
  }else{
   // A defocused foreground edge admits light from behind it.
   spread=max(radius,abs(lensCircle(depthM(uvView+offset*texel),focusM,scale)));
  }
  float weight=smoothstep(max(0.,r-feather),r+feather,spread);
  sum+=weight*vec4(textureLod(rendered,uvView+offset*texel,0.).rgb,1.);
  axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
 }
 return sum.rgb/sum.a;
}
`

// Run on linear colour before applying contact shadows and light shafts.
export const lensBody=`
 if(photoLens.y>0.){
  float focusM=photoLens.x;
  if(focusM<=0.){
   focusM=depthM(vec2(.5));
   // Open water and the sky have no subject at the centre of the frame.
   if(focusM>=.999*clip.y)focusM=4.;
  }
  float scale=min(.008,.024/max(.001,focusM))/(2.*metres.y*texel.y);
  float circle=lensCircle(-p.z,focusM,scale);
  // Lens and AO transitions stay fixed in display space when changing
  // render resolution. Sample positions still use framebuffer pixels.
  float displayRadius=abs(circle)/photoLens.z;
  if(displayRadius>.5){
   float blend=smoothstep(.5,1.4,displayRadius);
   c=mix(c,lensGather(c,circle,focusM,scale),blend);
   ao=mix(ao,1.,.8*smoothstep(.75,5.,displayRadius));
  }
 }
`
