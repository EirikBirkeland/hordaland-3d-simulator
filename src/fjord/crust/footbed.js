// The chart in reef.js stores positive depth in G:B, at 160 units per metre.
// Unpack before filtering so a carry into the high byte cannot jerk a foot.
export const footbedGLSL = /* glsl */ `
uniform sampler2D dim;
float crustDepth(ivec2 cell){
  return dot(texelFetch(dim,cell,0).gb,vec2(256.,1.))*(255./160.);
}
float crustFloor(vec2 xz,vec2 grid){
  vec2 uv=clamp((xz*.01+.5)*grid-.5,vec2(0.),grid-1.);
  ivec2 cell=ivec2(min(floor(uv),grid-2.));
  vec2 f=uv-vec2(cell);
  float top=mix(crustDepth(cell),crustDepth(cell+ivec2(1,0)),f.x);
  float bottom=mix(crustDepth(cell+ivec2(0,1)),crustDepth(cell+ivec2(1,1)),f.x);
  return -mix(top,bottom,f.y);
}

// Select the flexible distal articles in the rest pose. The tips share
// local y=0 even on legs that swing up or tuck under a hermit's shell.
float crustFootWeight(vec3 q,float kind){
  float z=abs(q.z);
  if(kind<12.5)
    return smoothstep(.17,.32,z)*(1.-smoothstep(.018,.145,q.y))*(1.-smoothstep(.35,.43,q.x));
  if(kind<13.5)
    return smoothstep(.27,.52,z)*(1.-smoothstep(.03,.27,q.y))*(1.-smoothstep(.46,.57,q.x));
  if(kind==15.)
    return smoothstep(.58,.92,z+.71*max(0.,-.34-q.x))*(1.-smoothstep(.05,.48,q.y));
  if(kind==16.)
    return smoothstep(.23,.37,z)*(1.-smoothstep(.035,.24,q.y));
  return smoothstep(.45,.63,z-.76*max(0.,q.x-.36))*(1.-smoothstep(.03,.25,q.y));
}

vec3 crustFootbed(vec3 world,vec3 posed,vec3 rest,mat4 m,float size,float kind){
  if(kind==17.||kind==18.)return world;
  // Let a dipping flagellum skim an upslope instead of passing through
  // the surface. Keep the socket free and bend only the flexible end.
  if(kind<=13.&&rest.x>.68*size&&rest.y>.22*size&&posed.y<.16*size){
    vec2 grid=vec2(textureSize(dim,0));
    if(min(grid.x,grid.y)<2.)return world;
    float span=size*length(m[1].xyz);
    float low=crustFloor(world.xz,grid)+.014*span;
    world.y+=smoothstep(.68,.97,rest.x/size)*clamp(low-world.y,0.,.15*span);
    return world;
  }
  float w=crustFootWeight(rest/size,kind);
  if(w<=0.)return world;
  vec2 grid=vec2(textureSize(dim,0));
  if(min(grid.x,grid.y)<2.)return world;

  float span=size*length(m[1].xyz);
  float gap=m[3].y-crustFloor(m[3].xz,grid);
  // Ignore half a chart unit of depth noise at the body. Release the
  // feet as a harbour crab swims up or a lobster flips clear of the bed.
  const float halfUnit=.5/160.;
  w*=1.-smoothstep(.08*span,.19*span,gap-halfUnit);
  if(w<=0.)return world;

  // Project onto the already tilted stance plane, retaining horizontal
  // stride displacement. Add only the residual relief to preserve lift.
  vec3 foot=world-m[1].xyz*posed.y;
  float relief=crustFloor(foot.xz,grid)-foot.y+clamp(gap,-halfUnit,halfUnit);
  float reach=span*(kind==15.?.29:kind<12.5?.09:.16);
  world.y+=w*clamp(relief,-reach,reach);
  return world;
}
`
