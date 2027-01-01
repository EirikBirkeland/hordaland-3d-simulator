import {waveGLSL} from '../weather/waves.js'
import {chopGLSL} from '../weather/chop.js'
import {rippleGLSL} from '../weather/ripples.js'
import {foamGLSL} from '../weather/foam.js'
import {splashGLSL} from '../weather/splash.js'
import {cloudGLSL} from '../weather/clouds.js'

// Shared by the procedural sky and the real shoreline capture at Duesund.
export const underwaterMirrorGLSL=`
uniform float causticGain;

vec3 surfaceTransmission(float dist){
 // Match the final steps of the clarity control to the water column.
 float opticalPath=dist*(1.-.65*clarity)*(1.-smoothstep(.95,1.,clarity));
 return exp(-opticalPath*vec3(.071,.012,.016));
}

vec3 underwaterMirror(vec2 hit,vec3 d,vec3 n,float footprint){
 // Project onto a blurred proxy of the bed. Shallow angles see mostly
 // open water, with a longer, less distinct reflection of the bottom.
 vec3 reflected=reflect(d,n);
 float down=max(0.,-reflected.y);
 float bottom=smoothstep(.02,.76,down);
 vec2 uv=hit*.029+reflected.xz*(.25*inversesqrt(.08+down*down));
 float lod=2.1+1.2*(1.-bottom)+2.8*smoothstep(.018,.35,footprint);
 vec4 bed=textureLod(field,uv,lod);
 float shade=smoothstep(.22,.74,bed.r);
 vec3 openWater=tint*vec3(.75,.83,.95)*(.81+.38*shade);
 vec3 floorLight=tint*(.26+.67*shade)+vec3(.019,.015,.003)*shade;
 vec3 ambient=mix(openWater,floorLight,bottom)*weatherAmbient();
 // The same sample carries focused light in alpha. Keep it diffuse,
 // even across the brightest flecks and rapidly tilting wave facets.
 float focus=smoothstep(.16,.76,bed.a)*(.26+.74*shade);
 return ambient+vec3(.076,.162,.144)*focus*bottom*weatherDirect*causticGain;
}

vec3 windowRay(vec3 d,vec3 n,float footprint,out float through){
 // Trace the ray back to air. Outside Snell's window even a bright
 // solar disc cannot shine through total internal reflection.
 const float eta=1.333;
 float ci=clamp(dot(d,n),0.,1.);
 float k=1.-eta*eta*(1.-ci*ci);
 through=0.;
 if(k<=0.)return vec3(0.);
 float ct=sqrt(k);
 vec3 air=eta*d+(ct-eta*ci)*n;
 // Average the two Fresnel polarisations. Soften the inner edge by
 // footprint while preserving the compressed shoreline at close range.
 vec2 a=vec2(eta*ci,ci),b=vec2(ct,eta*ct);
 vec2 r=(a-b)/(a+b);
 through=(1.-.5*dot(r,r))*smoothstep(0.,.0012+min(.055,.21*footprint),k);
 through*=smoothstep(-.05,0.,air.y);
 return air;
}
`

// Appended to the water system's shared fragment shader.
import {interactionGLSL} from '../../coast/pond/interactive.js'
export const surfaceBody=`
${interactionGLSL}
varying vec3 ray;
uniform float rippleGain;
${waveGLSL}
${chopGLSL}
${rippleGLSL}
${foamGLSL}
${splashGLSL}
${cloudGLSL}
${underwaterMirrorGLSL}

// Wave coordinates run along and across the local surface surge. Fade the
// shortest waves first as the footprint of a pixel stretches towards the horizon.
vec3 fjordNormal(vec2 hit,float footprint,vec2 swell){
 if(rippleGain<=0.||footprint>1.2)return normalize(vec3(-swell.x,1.,-swell.y));
 vec2 p=waveBasis*hit;
 float lod=log2(max(.001,footprint)*512.);
 // Carry the small ripples in the same slow bands as the light on the bed.
 float roll=textureLod(field,swellUV(p,clock),lod-3.96).r-.465;
 float chop=textureLod(field,p*vec2(.28,.13)-vec2(.087,-.016)*clock,lod-1.84).r-.465;
 vec3 phase=vec3(2.37*p.x+.44*p.y,5.61*p.x-3.57*p.y,14.3*p.x+5.1*p.y);
 phase+=roll*vec3(4.,-6.,9.)+chop*vec3(1.1,1.8,-3.)-clock*vec3(4.86,8.08,12.20);
 vec3 resolved=1.-smoothstep(vec3(.5),vec3(2.2),footprint*vec3(2.41,6.65,15.2));
 vec3 wave=cos(phase)*resolved*vec3(.033,.021,.014);
 vec2 slope=vec2(wave.x+wave.y+wave.z,.185*wave.x-.636*wave.y+.357*wave.z);
 slope+=vec2(.14*chop+.08*roll,.14*roll-.08*chop)*(1.-smoothstep(.42,1.2,footprint));
 if(fullPass>.5&&footprint<.12){
  float capillary=textureLod(field,p*vec2(.91,.53)-vec2(.22,-.04)*clock,lod-.14).r-.465;
  slope+=vec2(.13,-.085)*capillary*(1.-smoothstep(.018,.12,footprint));
 }
 slope=rippleGain*(.93+1.5*roll)*slope*waveBasis+swell;
 return normalize(vec3(-slope.x,1.,-slope.y));
}

vec3 fjordSurface(vec2 hit,vec3 d,vec3 n,float footprint){
 vec3 mirror=underwaterMirror(hit,d,n,footprint);
 float through;
 vec3 air=windowRay(d,n,footprint,through);
 if(through<=0.)return mirror;
 // Through clear water the sky cools from a pale horizon to blue above.
 float altitude=smoothstep(.08,.97,air.y);
 vec3 sky=mix(vec3(.60,.77,.79),vec3(.215,.49,.69),altitude);
 // The direction used for underwater lighting already includes refraction.
 const float eta=1.333;
 vec3 source=normalize(vec3(sun.x*eta,sqrt(max(.001,1.-eta*eta*(1.-sun.y*sun.y))),sun.z*eta));
 float align=clamp(dot(air,source),0.,1.);
 float direct=weatherDirect;
 if(weatherCover>0.){
  float density;
  float cloud=skyCloud(air,source,clock,weatherCover,weatherOcclusion,density);
  // Banks have a bright rim and a dark base even when cloud cover is
  // continuous. A distant flash illuminates their interior diffusely.
  float thickness=smoothstep(-.17,.21,density);
  vec3 bank=mix(vec3(.96,.98,1.),vec3(.32,.43,.52),thickness*(.51+.49*weatherRain));
  bank*=1.-.31*smoothstep(.62,.97,weatherWind);
  bank+=vec3(.53,.62,.83)*weatherFlash*thickness;
  sky=mix(sky,bank,cloud);
  direct*=1.-smoothstep(.35,.87,cloud);
 }else if(fullPass>.5){
  // Thin high cloud makes the distortion of the clear sky legible even
  // at the centre of the window. Keep the solar disc visible through it.
  vec2 uv=cloudUV(air,clock)+cameraPosition.xz*cloudMetre;
  float veil=textureLod(field,uv*vec2(.93,2.27),2.3).r;
  sky=mix(sky,vec3(.85,.91,.94),.29*smoothstep(.48,.74,veil));
 }
 // Keep a small bright centre inside the softer solar halo. Suppress
 // unresolved sparkles at distance and include the clear-sky sun control.
 float disc=smoothstep(.99952,.99998,align)*(1.-smoothstep(.014,.09,footprint));
 float glint=.15*pow(align,46.)+.40*pow(align,840.)+.64*disc;
 sky=sky*weatherAmbient()+vec3(1.,.95,.78)*(glint*direct);
 if(air.y<.25){
  float ridge=textureLod(field,air.xz*.28,2.).r;
  sky=mix(vec3(.098,.223,.256)*weatherAmbient(),sky,smoothstep(.23*ridge-.07,.23*ridge+.012,air.y));
 }
 return mix(mirror,sky,through);
}

vec3 diveSurface(vec3 d){
 vec3 c=water(d);
 float dist=max(.01,-cameraPosition.y)/max(.015,d.y);
 vec2 hit=cameraPosition.xz+d.xz*dist;
 float footprint=max(length(dFdx(hit)),length(dFdy(hit)));
 float visible=day*transmit(dist)*smoothstep(.015,.17,d.y);
 if(visible<=.001)return c;
 vec2 swell=vec2(0.);
 float crest=0.,impact=0.;
 if(weatherWind>0.){
  // One correction of the flat intersection gives the swell parallax.
  // Limit the step at grazing angles and keep the nearest pilot submerged.
  crest=weatherHeight(hit,clock,weatherWind,swell);
  float lift=1.+.58*smoothstep(.55,1.,weatherWind);
  dist+=crest*min(lift,-3.5*cameraPosition.y)/max(.25,d.y);
  hit=cameraPosition.xz+d.xz*dist;
  visible=day*transmit(dist)*smoothstep(.015,.17,d.y);
  float filteredDist=max(dist,400.*footprint);
  swell=swell*lift+windSlope(hit,clock,weatherWind,filteredDist);
  if(weatherRain>0.&&footprint<.032){
   vec2 drop=rainSlope(hit,clock,weatherRain,dist)*(1.-smoothstep(.012,.032,footprint));
   swell+=drop;
   float tilt=length(drop);
   impact=smoothstep(.021,.14,tilt)*(.73+.56*dot(drop,sun.xz)/max(.021,tilt));
  }
 }
 swell+=disturbance(hit,0.).xy;
 vec3 surface=fjordSurface(hit,d,fjordNormal(hit,footprint,swell),footprint);
 if(weatherWind>0.){
  float foam=stormFoam(hit,clock,weatherWind,crest,dist);
  surface=mix(surface,vec3(.74,.91,.93)*weatherAmbient(),foam);
  // Diffuse highlights make the advancing rings visible under grey sky.
  surface+=vec3(.13,.21,.23)*weatherDiffuse*impact;
  if(fullPass>.5&&weatherRain>.56){
   vec3 localEye=vec3(cameraPosition.x,-dist*d.y,cameraPosition.z);
   surface+=vec3(.45,.76,.84)*rainBubbles(localEye,d,clock,weatherRain,dist);
  }
 }
 return mix(c,surface*surfaceTransmission(dist),visible);
}

void main(){
 vec3 d=normalize(ray);
 vec3 c=diveSurface(d);
 if(fullPass<.5)c+=vec3(.32,.64,.61)*shafts(d,22.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
