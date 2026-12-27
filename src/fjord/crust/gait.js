// The instanced meshes have no joint indices. Split the fan in the gaps
// between the walking legs, following their forward bend near the toes.
export const gaitGLSL = /* glsl */ `
vec3 crustCrabGait(vec3 q, float kind, vec4 a, float edge) {
  float x = q.x, z = abs(q.z), side = sign(q.z);
  bool porcelain = kind > 18.5, harbour = kind > 14.1 && !porcelain;
  bool edible = kind > 14.01 && kind < 14.1;
  float front, middle, rear, root, toe;
  if (harbour || porcelain) {
    float curl = smoothstep(.81,1.14,z);
    front = porcelain ? .032+(.319+.032*side)*curl : -.035+.32*smoothstep(.98,1.26,z);
    middle = -.302+.131*curl;
    rear = -.43-.26*z;
    root = .53;
    toe = (x > front || porcelain) ? 1.01 : 1.23;
  } else if (edible) {
    front = .124+.095*smoothstep(.55,.73,z);
    middle = -.09;
    rear = -.27-.09*z;
    root = .448;
    toe = x < rear ? .626 : .663;
  } else {
    front = .178+.15*smoothstep(.65,1.,z);
    middle = -.046;
    rear = -.47*z;
    root = .482;
    toe = x < rear ? .638 : (x > front ? .965 : x > middle ? 1.034 : .93);
  }
  float leg = x > front ? 0. : x > middle ? 1. : (porcelain || x > rear) ? 2. : 3.;
  float move = a.y*(1.-smoothstep(edge-.079,edge-.012,x));

  // The raised, flattened last pair on Polybius rows instead of planting.
  if (harbour && leg > 2.5) {
    float blade = move*smoothstep(.59,.88,-x);
    float beat = a.x+side*1.57079633;
    q.x -= blade*.077*cos(beat);
    q.y += blade*.068*sin(beat);
    q.z += blade*side*.082*cos(beat);
    return q;
  }

  // A small lag between alternating pairs keeps adjacent legs from
  // changing support together. The opposite side is half a cycle ahead.
  float phase = fract(.159154943*a.x + .443*leg + .25*(1.-side));
  float stance = edible ? .66 : porcelain ? .63 : harbour ? .57 : .60;
  float u = clamp((phase-stance)/(1.-stance),0.,1.);
  // Signed travel advances a.x one cycle per .32 carapace widths. Cancel
  // that exact distance during stance, even when the leading side swaps.
  float stride = .32*(.5*stance-phase+u*u*(3.-2.*u));
  float arc = 4.*u*(1.-u);
  arc *= arc;
  float bend = smoothstep(root,toe,z-.21*q.y);
  float hinge = 4.*bend*(1.-bend);
  float lift = edible ? .051 : porcelain ? .077 : harbour ? .094 : .071;
  // Flex the knee as the foot retracts. At the toe, the hinge term
  // vanishes and a planted foot stays exactly on its contact plane.
  q.z += move*bend*stride;
  q.y += move*(lift*arc*(bend+.34*hinge)-.32*side*stride*hinge);
  q.x += move*bend*arc*(.018-.013*leg);
  return q;
}
`
