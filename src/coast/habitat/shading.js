import {strata} from '../terrain/strata.js'

// World coordinates keep the dipping layers continuous across the stones.
// The bend follows the broad mineral bands baked into stone.js.
const finish=/* glsl */`
  const mat3 beds=mat3(.450,0.,.893, .405,.891,-.204, -.796,.454,.401);
  vec3 facet=normalize(cross(dFdx(P),dFdy(P)));
  vec3 p=P*beds;
  vec2 phase=vec2(.73*p.x+.30*p.y,1.68*p.x);
  p.y+=dot(sin(phase),vec2(.38,.11));
  vec2 bend=cos(phase)*vec2(.38,.11);
  float shear=dot(bend,vec2(.73,1.68)), stretch=1.+.30*bend.x;
  // Choose planes in the bent frame. On chipped corners, suppress cuts
  // which are edge-on to the physical face despite a smooth normal.
  vec3 face=n*beds, plane=facet*beds;
  face.y/=stretch;
  face.x-=shear*face.y;
  plane.y/=stretch;
  plane.x-=shear*plane.y;
  vec3 w=face*face;
  w=w*w*(.06+.94*smoothstep(vec3(.06),vec3(.37),abs(plane)));
  w+=.012*plane*plane;
  w/=w.x+w.y+w.z;

  // Keep the distortion smooth. A high frequency warp would stretch the
  // fine grain and cause the mip level to change as the diver moves.
  vec2 stain=texture2D(field,(p.xz+vec2(.68,-.93)*p.y)*.072).rb-.5;
  vec4 lens=texture2D(map,vec2(p.x+.64*p.z,p.y)/8.7,1.2)-.5;
  lens*=.25+.75*smoothstep(.05,.46,abs(.84*plane.z-.54*plane.x));
  vec3 q=p/2.67;
  q.xz+=.062*sin(p.zx*1.36+p.y*vec2(.54,-.83));
  vec4 a=(texture2D(map,q.zy+.21)-.5)*w.x;
  vec4 b=(texture2D(map,q.xz+.64)-.5)*w.y;
  vec4 c=(texture2D(map,q.xy)-.5)*w.z;
  vec4 grain=a+b+c;

  // A second oblique slice resolves submillimetre crystals at arm's length.
  // Fade it out where the cut would stretch into long parallel streaks.
  const mat3x2 cut=mat3x2(.7071,-.4082, 0.,.8165, -.7071,-.4082);
  float facing=smoothstep(.11,.48,abs(dot(plane,vec3(.57735))));
  vec4 grit=(texture2D(map,cut*p*2.09,-.3)-.5)*facing;
  float mica=grain.r+.55*lens.r+.31*grit.r;
  float quartz=smoothstep(.122,.27,mica);
  float colour=.56*grain.a+.39*lens.a+.76*stain.r;
  vec3 rock=vec3(1.)+vec3(.56,.06,-.48)*colour;
  rock=mix(rock,vec3(1.45,1.51,1.61),.72*quartz);

  // Patchy pink crust on illuminated faces, olive film near the surface
  // and loose ochre silt on the crowns. Use relative tints throughout to
  // retain the contact shadows in the vertex colours inside each cleft.
  float light=shallow*smoothstep(-.82,.12,n.y);
  float growth=grain.a+.52*lens.a+.40*stain.r+.35*grit.a;
  float crust=smoothstep(.09,.34,light)*smoothstep(.14,.29,growth);
  float border=crust*(1.-smoothstep(.22,.34,growth));
  float film=smoothstep(.27,.75,light)*smoothstep(.09,.25,-growth);
  float silt=smoothstep(.62,.95,n.y+.33*colour)*smoothstep(-.14,.15,stain.r-.65*grain.r);
  rock=mix(rock,vec3(1.52,.53,.79),.87*crust);
  rock+=border*vec3(.42,.35,.29);
  rock=mix(rock,vec3(.62,.84,.39),.82*film);
  rock=mix(rock,vec3(1.48,1.29,.98),.69*silt);
  float value=1.67*grain.r+.84*lens.r+1.24*grit.r+.76*stain.r+.27*stain.g;
  base*=rock*clamp(1.+value*(1.-.41*silt),.23,1.85);

  // GB encode negative height gradients. Transform them back through the
  // fold and project onto the local tangent plane before lighting.
  vec3 slope=vec3(b.g+c.g,a.b+c.b,a.g+b.b)+.71*(grit.gb*cut);
  slope.x+=shear*slope.y;
  slope.y*=stretch;
  slope=beds*slope;
  // Restore a little of the chipped profile hidden by smooth normals.
  n=normalize(mix(n,facet,.16));
  slope-=n*dot(n,slope);
  n=normalize(n+slope*(1.57-.64*silt-.29*crust));
  shine=(.027+.042*quartz+.013*crust)*(1.-.52*silt);
`

export function shading(material){
 if(!material.isShaderMaterial)return material
 material.name='Duesund · submerged gneiss'
 material.map=strata()
 material.uniforms.map={value:material.map}
 // Only replace mode zero's generic grit. Retain the shared water optics,
 // lighting, moving caustics and the same uniforms as the surrounding reef.
 material.fragmentShader='uniform sampler2D map;\n'+material.fragmentShader
  .replace(/vec2 local=vec2\(P\.x[\s\S]*?shine=\.033;/,finish)
 return material
}
