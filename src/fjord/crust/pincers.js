// Shape masks use carapace widths. The fractional mode selects the harbour crab's
// longer legs, paddle and upright chelae. Pisidia feeds with its paired fans.
// https://decapoda.nhm.org/pdfs/29934/29934.pdf
export const pincersGLSL = /* glsl */ `
vec3 crustPincers(vec3 q, float kind, vec4 a) {
  bool porcelain = kind > 18.5, harbour = kind > 14.1 && !porcelain;
  bool shortLegs = !(porcelain || harbour);
  float x = q.x, y = q.y, z = abs(q.z), side = sign(q.z);
  float feed = max(0., a.w), guard = max(0., -a.w), t = a.z;

  // The foremost toe curves out below the wrist of the feeding claw.
  float edge = shortLegs ? .285 + .78*(z-.56) : (harbour ? .165 : .21) + .91*(z-.60);
  edge += (shortLegs ? .05 : .20)*(1.-smoothstep(.02,.17,y))*smoothstep(.55,.68,z);
  if (z > .42 && x < edge+.06 && x < .74) return crustCrabGait(q,kind,a,edge);
  if (x < .28) return q;
  // Alternate the feeding fans. The short inner mouthparts pulse independently.
  if (z < (porcelain ? .26 : .163) && x < (porcelain ? .88 : harbour && y > .315 ? .64 : .51)) {
    float jaw = smoothstep(.29,.414,x)*(1.-smoothstep(.30,.36,y))*(1.-smoothstep(.116,.16,z));
    float beat = (.004+.016*feed)*sin(14.*t+side*smoothstep(0.,.05,z))*jaw;
    q.y += beat;
    q.z += beat*side*smoothstep(0.,.043,z);
    if (porcelain) {
      float angle = (.22*feed+(.047+.34*feed)*side*sin(5.2*t))*smoothstep(.48,.59,x)*smoothstep(.02,.08,z);
      vec2 fan = vec2(x-.47,z-.095);
      q.xz += vec2(1.,side)*((cos(angle)-1.)*fan + sin(angle)*vec2(-fan.y,fan.x));
    }
    return q;
  }
  if (porcelain && y > (x < .82 && z < .63 ? .315 : .427)) {
    q.z += .123*side*sin(2.9*t-3.*x+side)*smoothstep(.52,1.58,x);
    return q;
  }
  float grip = .5+.5*side*sin(4.6*t);
  float pick = porcelain ? 0. : feed*grip;
  vec3 pivot = porcelain ? vec3(.36,.275,.72) : harbour ? vec3(.32,.28,.67) : vec3(.31,.18,.55);
  vec3 arm = vec3(x,y,z)-pivot;
  float w = smoothstep(.034,porcelain ? .42 : .21,arm.x)*smoothstep(.06,.175,x-edge);
  float lift = w*((porcelain ? .115 : .36)*guard-.215*pick+.019*sin(2.3*t+side));
  float spread = w*((porcelain ? .18 : .32)*guard+.12*pick);
  float distal = porcelain ? x-1.31-.082*side : harbour ? .45-z : dot(arm.xz,vec2(.59,-.81))-.17;
  float gap = porcelain ? .656-.071*side-z-.44*distal : y-(harbour ? .227-.21*distal : .192);
  float open = w*smoothstep(-.026,.026,gap)*max(0.,distal-.06)*(.106*guard+.084*feed*(1.-grip));
  arm += open*(porcelain ? vec3(-.42,.41,-.81) : vec3(0.,1.,0.));
  arm.xy = cos(lift)*arm.xy + sin(lift)*vec2(-arm.y,arm.x);
  arm.xz = cos(spread)*arm.xz + sin(spread)*vec2(-arm.z,arm.x);
  return (pivot+arm)*vec3(1.,1.,side);
}
`
