import {brushGLSL} from '../brush.js'

// The colour and sun passes share this deformation. Coordinates and seeds
// come from the rest mesh and its holdfast, so changing detail or reordering
// visible instances cannot restart the motion.
export const floraGLSL=`
#ifdef PLANT_BRUSH
${brushGLSL}
#endif
varying vec3 plantCoord;
varying vec3 bladeSurface;
vec3 plantTurn=vec3(0.);
float plantGain=2.;

// Rotate positions and normals together. The rational half-angle form
// preserves the distance to the holdfast even at the strongest surge.
vec3 driftNormal(vec3 n){
 vec3 arc=cross(plantTurn,n);
 return n+plantGain*(arc+cross(plantTurn,arc));
}

vec3 driftPlant(vec3 p,mat4 m,float size,float t){
 vec3 anchor=m[3].xyz;
 vec3 q=p/size;
 float reach=length(q);
 float rooted=smoothstep(.025,.14,q.y);
 // Let the crown ride with the upper stipe. Keeping the bend nearly
 // constant across the crown limits shear at the bases of split blades.
 float flex=rooted*smoothstep(.0,.81,reach);
 float canopy=smoothstep(.7,1.75,size);
 vec2 seed=fract(vec2(dot(anchor,vec3(.7549,.3911,.5698)),
                      dot(anchor,vec3(-.3721,.6823,.8317))));

 // Lag increases up the stipe. Resolve the shared water velocity in the
 // tangent plane of the rock, including instances fading down to a point.
 vec3 world=anchor+mat3(m)*p;
 vec3 flow=currentAt(world,t-flex*(.32+.54*canopy+.19*seed.x));
 float scale=max(length(m[1].xyz),1e-6);
 vec2 local=vec2(dot(m[0].xyz,flow),dot(m[2].xyz,flow))/scale;
 float speed=length(flow);
 float load=speed/(.058+speed);
 float phase=dot(anchor.xz,vec2(.83,1.24))+2.8*seed.y;
 float sweep=dot(q.xz,vec2(1.57,1.29));
 vec2 swell=sin(vec2(1.37,.97)*t+phase+sweep-vec2(2.4,1.7)*reach);
 vec2 tilt=flex*((1.47+.39*canopy+.29*seed.x)*local
                 +.103*(seed-.5)+.058*load*swell);
 float twist=flex*load*(.093+.02*canopy)*swell.y;

 plantCoord=vec3(p.xz+vec2(.43,.87)*p.y+anchor.xz*.38,reach);
 bladeSurface=vec3(0.);
 if(uv.x>=2.){
  // Centres are four units apart, with one unit on either side of the rib.
  float blade=floor(uv.x*.25+.5);
  float u=uv.x-4.*blade;
  float v=clamp(uv.y,0.,1.);
  vec3 traits=fract(seed.xyx*vec3(1.,1.,3.37)+blade*vec3(.618,.414,.732));
  bladeSurface=vec3(u,v,.1+.9*traits.z);

  // The joint inherits the parent's entire bend. Further along each blade
  // a resting curl and a travelling wave develop on independent time scales.
  float freeEnd=rooted*smoothstep(.04,1.04,v)*(1.-.37*canopy);
  // Flatten the phase gradient at the lip so tightly folded tips move
  // together instead of stretching the short edges between adjacent rows.
  float lip=max(0.,v-.6);
  float trail=v-1.25*lip*lip;
  float crest=(1.56+.68*traits.x)*t+6.283*traits.y-(2.6+1.38*traits.z)*trail;
  vec2 wave=sin(vec2(crest,.79*crest+6.283*traits.x)+.61*sweep);
  tilt+=freeEnd*(.094*(traits.xy-.5)+.082*load*wave);
  twist+=freeEnd*(.137*(traits.z-.5)+.086*load*wave.x);
 }
 plantTurn=.5*vec3(tilt.y,twist,-tilt.x);
 plantGain=2./(1.+dot(plantTurn,plantTurn));
 #ifdef PLANT_BRUSH
 if(flex>0. && brushArea.w>0.){
  // Test the position after the current has lifted and turned each blade.
  // The lever and push are in metres, in the local frame of the holdfast.
  vec3 lifted=driftNormal(p);
  vec3 push=brushAt(anchor+mat3(m)*lifted);
  vec3 arm=lifted*scale;
  vec3 torque=cross(arm,transpose(mat3(m))*push/scale);
  // Short fronds fold further than a long stipe. Limit rotation as the
  // lever shortens, without stretching tips or pulling joints apart.
  float lever=dot(arm,arm)+.0025;
  plantTurn+=.5*flex*torque*inversesqrt(lever*lever+1.45*dot(torque,torque));
  plantGain=2./(1.+dot(plantTurn,plantTurn));
 }
 #endif
 return driftNormal(p);
}
`
