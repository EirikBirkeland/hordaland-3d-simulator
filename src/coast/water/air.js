import {seaGLSL} from './surface.js'
import {breezeGLSL} from './breeze.js'
import {mirrorGLSL} from './mirror.js'
import {refractGLSL} from './refract.js'
import {glitterGLSL} from './glitter.js'
import {spumeGLSL} from './spume.js'
import {contactGLSL,contactBody} from '../../fjord/photo/contact.js'
import {lensGLSL,lensBody} from '../../fjord/photo/lens.js'

export const airVertex=`
varying vec2 uvView;
void main(){
 uvView=position.xy*.5+.5;
 gl_Position=vec4(position.xy,0.,1.);
}`

export const airFragment=seaGLSL+`
uniform sampler2D rendered,mirror;
uniform highp sampler2D zBuffer;
uniform float reliefGain;
uniform mat4 mirrorVP;
uniform mat3 viewToWorld;
uniform vec2 clip;
uniform vec2 projectionShift;
uniform vec3 coastZenith,coastSun;
varying vec2 uvView;

float depthM(vec2 uv){
 float z=textureLod(zBuffer,uv,0.).x;
 // Keep the near term exact at the far plane, even at 12 km.
 return clip.x*clip.y/(clip.x+(1.-z)*(clip.y-clip.x));
}
vec3 viewRay(vec2 uv){
 return viewToWorld*vec3((uv*2.-1.+projectionShift)*metres,-1.);
}
vec3 positionAt(vec2 uv){
 return vec3((uv*2.-1.+projectionShift)*metres,-1.)*depthM(uv);
}

${contactGLSL}
${lensGLSL}
${breezeGLSL}
${mirrorGLSL}
${refractGLSL}
${glitterGLSL}
${spumeGLSL}

// Paired samples cancel the slope of a plane. A nearby hollow retains
// its contact shadow as the camera climbs above the local shadow map.
float hollow(vec3 p,vec2 axis,float scale){
 vec2 offset=texel*axis;
 float a=depthM(uvView+offset)+p.z;
 float b=depthM(uvView-offset)+p.z;
 return clamp(-.5*(a+b)/scale,0.,1.)*
        (1.-smoothstep(1.5,4.,max(abs(a),abs(b))/scale));
}
vec3 coastalLight(vec3 p,vec3 c){
 if(fullPass>.5){
  ${contactBody}
  ${lensBody}
  if(reliefGain>0.&&-p.z>6.&&-p.z<650.){
   float px=-2.*p.z*texel.y*metres.y;
   vec2 radius=vec2(clamp(round(.94/px),2.,10.),0.);
   vec2 diag=round(vec2(.71)*radius.x);
   float scale=max(.45,px*radius.x);
   float v=hollow(p,radius,scale)+hollow(p,radius.yx,scale)
          +hollow(p,diag,scale)+hollow(p,diag*vec2(-1.,1.),scale);
   ao*=1.-.12*v*smoothstep(6.,16.,-p.z)*(1.-smoothstep(230.,650.,-p.z));
  }
  c*=max(.25,1.-(1.-ao)*reliefGain);
 }
 return c;
}

vec3 surfaceLight(vec3 d,float dist,float bottom,vec3 direct,bool openSea){
 vec3 hit=cameraPosition+d*dist;
 float width=seaWidth(d,dist);
 float gust;
 vec3 n=fjordNormal(hit.xz,d,width,dist,gust);
 vec3 color=beneath(hit,d,n,bottom,dist,direct);
 // The mirrored camera already integrates haze over the whole reflected
 // path. Only the bed, scattered skylight and sun glints need it here.
 float optical=dist*max(0.,-(mat3(viewMatrix)*d).z)*coastDensity;
 float air=exp(-optical*optical);
 color=mix(coastHaze,color,air);
 if(mirrorGain>0.){
  vec3 reflected=coastMirror(hit,d,n,width,bottom,gust,air);
  color=waterLight(reflected,color,d,n,width,air);
 }
 color=spume(color,hit,n,width,dist,bottom);
 float churn=disturbance(hit.xz,0.).z;
 color=mix(color,vec3(.73,.88,.92),churn*.56);
 if(cameraPosition.y<.12){
  // At the split, replace empty downward sky rays by deep water.
  vec3 submerged=openSea?water(d):direct;
  color=mix(submerged,color,waterline(d));
 }
 return color;
}

void main(){
 vec3 p=positionAt(uvView);
 vec3 d=normalize(viewToWorld*p);
 vec3 direct=textureLod(rendered,uvView,0.).rgb;
 float dist=d.y<0.?seaRange(d):1.e12;
 bool openSea=-p.z>=clip.y*.99999;
 float bottom=openSea?clip.y:length(p)-dist;
 // The resolved MSAA depth can be a fraction of a pixel nearer than
 // the centre ray. Keep ankle-deep sand submerged in the aerial view.
 if(bottom<=0.&&bottom> -2.&&d.y<0.){
  float flatMask=grunnevika(cameraPosition.xz+length(p)*d.xz);
  float error=min(.25,metres.y*texel.y*dist)*flatMask;
  if(-bottom*(-d.y)<error)bottom=.055/(-d.y);
 }
 vec3 c;
 if(d.y<0.&&bottom>0.){
  c=surfaceLight(d,dist,bottom,direct,openSea);
 }else{
  c=coastalLight(p,direct);
 }
 // Preserve colour in the specular shoulder. Cool the toe slightly,
 // keeping dark foliage distinct from the warm side of a cliff.
 float luma=dot(c,vec3(.2126,.7152,.0722));
 float toe=1.-smoothstep(.025,.26,luma);
 vec3 film=mix(vec3(luma),c,.95)*mix(vec3(1.13,1.09,1.025),vec3(.74,.84,.89),toe);
 film+=vec3(.0024,.0037,.0053)*toe;
 c=mix(c,film,smoothstep(.0,.52,cameraPosition.y));
 vec3 high=max(c-.63,vec3(0.));
 c=min(c,vec3(.63))+.37*high/(high+.37);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
