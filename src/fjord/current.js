// World metres, y = 0 at the surface, t in seconds. Artistic velocities in m/s.
// Tide runs along the ledge. A slower cross-current varies along that axis.
// The short surge decays faster with depth. Its small vertical component
// balances horizontal convergence since .132*.075 - .099*.080 = .165*.012.
export function current(x,y,z,t,out){
  const depth=Math.max(0,-y)
  const gain=.21+.79/(1+.058*depth)
  const tide=.076*gain*Math.sin(.00014*t+1.04)
  const crossFlow=.018*gain*Math.sin(.083*(x+z)+.028*y-.092*t)
  const envelope=Math.exp(-.165*depth)
  const phase=.132*x-.099*z-1.16*t
  const surge=envelope*Math.sin(phase)
  out.x=tide+crossFlow+.075*surge
  out.y=-.012*envelope*Math.cos(phase)
  out.z=tide-crossFlow+.080*surge
  return out
}

export const currentGLSL=`
vec3 currentAt(vec3 p,float t){
  float depth=max(0.0,-p.y);
  float gain=.21+.79/(1.0+.058*depth);
  float tide=.076*gain*sin(.00014*t+1.04);
  float crossFlow=.018*gain*sin(.083*(p.x+p.z)+.028*p.y-.092*t);
  float envelope=exp(-.165*depth);
  float phase=.132*p.x-.099*p.z-1.16*t;
  float surge=envelope*sin(phase);
  return vec3(tide+crossFlow+.075*surge,
              -.012*envelope*cos(phase),
              tide-crossFlow+.080*surge);
}
`
