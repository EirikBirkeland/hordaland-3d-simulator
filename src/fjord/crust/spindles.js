export const spindlesGLSL = /* glsl */ `
vec3 crustSpindles(vec3 q, float kind, vec4 a) {
  bool hermit = kind > 15.5;
  float x = q.x, y = q.y, z = abs(q.z), side = sign(q.z);
  float feed = max(a.w, 0.), guard = max(-a.w, 0.);
  float leg, pair, claw, feeler;
  if (hermit) {
    // Short rear dactyls flank the shell. The low, broad right palm stays inside them.
    pair = smoothstep(.175,.335,x);
    leg = smoothstep(.23,.38,z-.30*max(.39-x,0.));
    feeler = smoothstep(.27,.34,y)*smoothstep(.34,.64,x);
    leg *= 1.-feeler;
    claw = smoothstep(.316,.59,x)*(1.-smoothstep(.215,.34,y))*(1.-smoothstep(.217,.31,z));
  } else {
    // Angular gaps between the splayed legs also separate the troll's three pairs.
    pair = smoothstep(.188*z,.466*z+.001,x+.09*y) - smoothstep(-.43*z,-.24*z+.001,x)
         + smoothstep(-1.41*z,-.98*z+.001,x-.24*y);
    leg = smoothstep(.754,1.121,z+.71*max(-x-.34,0.))*(1.-.75*smoothstep(.12,.81,y));
    feeler = smoothstep(.34,.51,y)*smoothstep(.445,.79,x)*(1.-smoothstep(.44,.61,z));
    claw = smoothstep(.413,1.16,x-.46*y)*(1.-smoothstep(.78,1.,z));
  }

  // The linear part cancels forward travel during stance, including in reverse.
  float p = fract(.159154943*a.x+.25+.25*side*(2.*pair-1.));
  float u = clamp((p-.56)/.44,0.,1.);
  float lift = 4.*u*(1.-u);
  lift *= lift;
  float stepWeight = a.y*leg;
  q.x += stepWeight*.32*(.28-p+u*u*(3.-2.*u));
  q.y += stepWeight*lift*(hermit ? .047 : .089)
       + (1.-leg)*a.y*(hermit ? .004 : .009)*(1.-cos(2.*a.x));
  q.z += side*stepWeight*lift*(hermit ? .009 : .023);

  // Alternate a low picking stroke and a return towards the maxillipeds.
  float carry = smoothstep(-.68,.92,side*sin(3.45*a.z));
  float reach = claw*feed;
  q.x -= reach*carry*(hermit ? .103 : .232);
  q.y += reach*mix(-.54*y,hermit ? .101 : .168,carry);
  q.z -= q.z*.19*reach*carry;
  q.z += side*feeler*.029*(1.-guard)*sin(4.63*a.z+side+2.1*x);
  if (hermit) {
    // Draw exposed parts back to the aperture and fold the eyes and antennae inward.
    float tuck = guard*(1.-a.y);
    float fold = tuck*smoothstep(.16,.48,x);
    q.x -= .69*tuck*max(x-.166,0.);
    q.y += .42*fold*(.25-y);
    q.z *= 1.-.36*fold;
  } else {
    q.y += .194*guard*claw;
    q.z += side*.057*guard*claw;
  }
  return q;
}
`
