import {brushUniforms} from './fjord/brush.js'
import {refract} from './fjord/optics/lenses.js'
import {skinVertex,skinFragment} from './surface/skin.js'
import {maps} from './surface/maps.js'
import {bedGLSL} from './surface/bed.js'
import {sandFlatGLSL,sandFlatMap} from './coast/terrain/grunnevika.js'
import {pilotBenthicGLSL} from './fjord/helm/invertebrates.js'
import {marineGLSL} from './fjord/marine.js'
import {motionGLSL} from './fjord/articulation.js'
import {sedimentVertex,sedimentFragment} from './fjord/marine/sediment.js'
import {floorGLSL} from './fjord/floorfish.js'
import {floraGLSL,floraFragmentGLSL} from './fjord/flora.js'
import {geologyGLSL} from './fjord/geology.js'
import {shellFinish} from './fjord/colonies/finish.js'
import {crustGLSL} from './fjord/crustaceans.js'
import {shared,surfaceFragment,opticsGLSL,weatherUniforms} from './fjord/optics.js'
export {plankton} from './fjord/optics.js'
import {currentGLSL} from './fjord/current.js'
import * as T from '../vendor/three/three.module.js'
import {random} from './sites.js'

// Tileable noise and the distance to the edge of a water lens.
// Generate once so all organisms and terrain share a moving light field.
function noiseMap(){
 const n=512,data=new Uint8Array(n*n*4),rand=random(957),lut=Float32Array.from({length:n*n},rand)
 function noise(u,v,m){
  const x=u*m,y=v*m,i=x|0,j=y|0,a=x-i,b=y-j
  const t=a*a*(3-2*a),s=b*b*(3-2*b)
  const p=j*m,q=(j+1)%m*m,k=(i+1)%m
  return (1-s)*((1-t)*lut[p+i]+t*lut[p+k])+s*((1-t)*lut[q+i]+t*lut[q+k])
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=j/n,k=4*(i+j*n)
  let a=9,b=9
  const x=u*9+noise(u,v,6)*.51,y=v*9+noise(u,v,8)*.45
  for(let l=Math.floor(x)-1;l<=Math.floor(x)+1;l++)for(let s=Math.floor(y)-1;s<=Math.floor(y)+1;s++){
   const h=((l+9)%9)*9+(s+9)%9, r=x-l-.08-.84*lut[h],t=y-s-.08-.84*lut[h+81],d=r*r+t*t
   if(d<a){b=a;a=d}else if(d<b)b=d
  }
  data[k]=255*(noise(u,v,8)*.4+noise(u,v,16)*.23+noise(u,v,32)*.16+noise(u,v,64)*.12+noise(u,v,128)*.09)
  data[k+1]=255*Math.exp(-22*(Math.sqrt(b)-Math.sqrt(a)))
  data[k+2]=255*(noise(u,v,128)*.5+rand()*.5)
  data[k+3]=255
 }
 refract(data,n)
 const tex=new T.DataTexture(data,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
const surfaceVertex=`
varying vec3 ray;
void main(){
 ray=position;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position.z=gl_Position.w;
}`
const vertex=`
${currentGLSL}
${skinVertex}
// Unbound constants can be reset when the renderer changes VAOs.
// A piece of terrain must never borrow an animal's visibility or pose.
#ifdef SWIMMERS
 attribute vec4 pose;
 attribute float presence;
 attribute float glow;
 ${motionGLSL}
#else
 const vec4 pose=vec4(0.);
 const float presence=1.;
 const float glow=0.;
#endif
varying float showAnimal;
${floraGLSL}
${crustGLSL}
${floorGLSL}
${marineGLSL}
${pilotBenthicGLSL}
${sedimentVertex}
uniform float clock,mode,size;
varying vec3 P,N,C;
#ifndef SWIMMERS
varying vec3 rockLocal;
#endif
varying float lum,opacity;
varying vec2 st;
#ifdef GLASS
 attribute vec4 color;
#else
 attribute vec3 color;
#endif
void main(){
 mat4 m=modelMatrix;
 #ifdef USE_INSTANCING
 m=m*instanceMatrix;
 #endif
 vec3 p=position;
 float s=max(.01,size);
 placeSediment(position/s,mode==9.?flatCover(pose):0.);
 showAnimal=presence;
 plantCoord=vec3(0.);
 bladeSurface=vec3(0.);
 if(mode==2.||mode==4.)p=marineMove(p,mode,size,pose);
 else if(mode==3.)p=driftPlant(p,m,s,clock);
 else if(mode==5.||mode==9.||mode==10.)p=bottomMove(p,mode,size,pose);
 else if(mode>=11.&&mode<=19.)p=crustMove(p,mode,size,pose);
 else if(mode==0. && pose.z<0.)p=pilotBenthic(p,size,pose);
 else if(mode==21.){
  float tail=1.-smoothstep(-7.,2.8,p.x);
  float beat=pose.x-tail*6.283/max(.23,pose.z);
  float limb=smoothstep(1.7,3.8,abs(p.z));
  float feeler=smoothstep(1.4,3.4,-p.y);
  float gulp=.5+.5*sin(clock*1.64);
  p.z+=tail*tail*s*pose.y*sin(beat)+feeler*.30*cos(clock*1.81+p.x*1.44+p.z);
  p.y+=limb*.33*sin(clock*.82+p.x)+tail*.32*sin(beat*.63);
  p.y-=smoothstep(2.4,4.9,p.x)*(1.-smoothstep(-1.,0.,p.y))*.36*gulp;
  p.x+=.28*feeler*sin(p.z*2.+clock*1.38);
 }
 else if(pose.z>.0){
  float tail=clamp(.5-p.x/s,0.,1.);
  float wave=pose.x-tail*6.283/max(.22,pose.z);
  float sweep=mode==8.?pow(tail,1.16):tail*tail;
  float bend=sin(wave)*sweep*s*pose.y;
  p.z+=bend;
  float fins=smoothstep(.065,.16,abs(position.z)/s);
  p.y+=sin(pose.x*.6+tail*4.)*fins*abs(position.z)*pose.w*(mode==20.?.46:.15);
  p.x+=.035*tail*abs(bend);
 }
 #ifdef FISH_MOTION
 p=articulate(p,position,normal,color.rgb,pose,size,mode,clock);
 #endif
 P=(m*vec4(p,1.)).xyz;
 #ifdef SWIMMERS
 if(mode>=11.&&mode<=19.)P=crustFootbed(P,p,position,m,size,mode);
 #endif
 #ifndef SWIMMERS
 rockLocal=P;
 #ifdef USE_INSTANCING
 rockLocal=p*length(m[0].xyz)+m[3].xyz;
 #endif
 #endif
 mat3 basis=mat3(m);
 #ifdef FISH_MOTION
 basis=basis*swimBasis;
 #endif
 #ifdef SKIN
 placeSkin(basis);
 #endif
 N=basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
 #ifdef CROWN_ARMS
 N=basis*armNormal;
 #endif
 if(mode==3.)N=basis*driftNormal(normal);
 C=color.rgb;
 #ifdef USE_INSTANCING_COLOR
 C*=instanceColor;
 #endif
 lum=glow;st=uv;opacity=1.;
 #ifdef GLASS
 opacity=color.a;
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 #ifdef SWIMMERS
 // Keep an arriving animal's pose live without occluding others on frame zero.
 if(presence<=0.)gl_Position=vec4(2.,2.,2.,1.);
 #endif
}`
const fragment=shared+`
uniform float mode,photographic,wreckSpill;
uniform highp sampler3D wreckGlow;
uniform mat4 wreckUV;
uniform sampler2D dim,photo,pattern,contacts;
uniform vec2 contactCentre;
varying vec3 P,N,C;
varying float showAnimal;
${sandFlatGLSL}
${floraFragmentGLSL}
${geologyGLSL}
${skinFragment}
${sedimentFragment}
#ifndef SWIMMERS
${bedGLSL}
#endif
${opticsGLSL}
varying float lum,opacity;
varying vec2 st;
void main(){
 vec3 diff=P-cameraPosition;
 float distanceM=length(diff);
 vec3 d=normalize(diff),n=normalize(N)*(gl_FrontFacing?1.:-1.);
 vec3 base=C;
 float ao=1.,shine=.15;
 float alpha=opacity;
 vec2 surf=P.xz+P.y*vec2(.4,.14);
 float shallow=exp(min(0.,P.y)*.065);
 float flats=fjord>.5?grunnevika(P.xz):0.;
 #ifndef SWIMMERS
 if(mode==6.||mode==7.){
  float photoWeight=0.;
  vec2 uv=P.xz+P.y*vec2(.37,.96);
  vec4 grain=texture2D(field,uv*.13);
  vec4 detail=texture2D(field,uv*.92);
  vec4 large=texture2D(field,uv*.032);
  float fleck=detail.b+grain.b*.44-.72;
  vec2 coord=P.xz*.01+.5;
  vec4 chart=textureLod(dim,coord,0.);
  float skirting=chart.a;
  float exposed=P.y+dot(chart.gb,vec2(256.,1.))*(255./160.);
  // Even the flatter ledges along the sound are mostly scoured gneiss.
  // Let sediment collect again in deeper pockets and on the wading flat.
  float ledge=fjord*(1.-flats)*smoothstep(-7.,-2.,P.y+3.*(large.r-.5));
  float sediment=mode==6.?1.-ledge:0.;
  if(mode==6.){
   float silt=smoothstep(.21,.81,large.r*.57+grain.r*.35+detail.r*.14);
   float ridge=sin(P.z*31.+grain.r*11.+large.r*30.+P.x*4.);
   float rock=1.-sediment*smoothstep(.53,.94,n.y);
   base=mix(mix(vec3(.132,.124,.084),vec3(.48,.419,.283),silt),vec3(.085,.095,.088),rock);
   base=mix(base,mix(vec3(.12,.107,.099),vec3(.30,.29,.25),silt),1.-day);
   base*=1.+fleck*.72+ridge*.055*silt+(.5-detail.r)*.39;
   ao=texture2D(dim,coord).r;
   vec2 patchUV=(P.xz-contactCentre)*.1+.5;
   float edge=max(abs(patchUV.x-.5),abs(patchUV.y-.5));
   if(edge<.5)ao*=1.-(1.-smoothstep(.39,.5,edge))*texture2D(contacts,patchUV).r;
   if(photographic>.5 && max(abs(coord.x-.5),abs(coord.y-.5))<.5){
    vec2 mapUV=vec2(coord.x,1.-coord.y);
    vec4 observed=texture2D(photo,mapUV);
    float falloff=textureLod(photo,mapUV,6.1).a;
    observed.a*=smoothstep(.28,.87,falloff);
    base=mix(base,observed.rgb,observed.a);
    photoWeight=observed.a;
   }
  }else{
   float stripe=sin(P.y*21.+P.x*5.+P.z*2.+grain.r*13.+detail.r*4.);
   base*=.53+grain.r*.66+detail.r*.39+fleck*.52+stripe*.078;
   base=mix(base,vec3(.19,.095,.108),.72*smoothstep(.62,.8,grain.r+detail.r*.12)*shallow);
   base=mix(base,vec3(.112,.14,.034),smoothstep(.50,.8,detail.r*.3+large.r*.6+.17*n.y)*shallow);
   ao=.48+.52*smoothstep(-.32,.7,n.y);
  }
  n=normalize(n+vec3(detail.b-.5,detail.r-.5,grain.b-.5)*.27);
  if(fjord>.5)seaBed(base,n,P,sediment,field,distanceM,shallow);
  shine=.024;
  bedDetail(base,n,shine,P,sediment,distanceM,shallow,photoWeight);
  float deposit=mode==7.?1.-smoothstep(.001,.055,exposed+.031*(detail.r-.5)):
                  smoothstep(.13,.62,skirting+.24*(grain.r-.5))*.64;
  deposit*=1.-photoWeight;
  base=mix(base,vec3(.246,.199,.135)*(.83+.42*fleck),.48*deposit);
  ao*=1.-.38*deposit;
  if(mode==7.)ao*=.56+.44*smoothstep(-.025,.133,exposed);
 }else if(mode==0.){
  vec2 local=vec2(P.x+.61*P.z,P.y+.37*P.z-.26*P.x);
  vec3 grit=texture2D(field,local*3.38).rgb;
  float dust=texture2D(field,local*.72).r;
  base*=.42+.64*grit.r+.42*dust+.26*(grit.b-.5);
  n=normalize(n+.22*(grit-.43));
  shine=.033;
  ${shellFinish}
 }
 #endif
 if(mode==3.){base=colourPlant(base,P,n,d,shallow,field);shine=.055;}
 #ifdef FLANK_MAP
 base*=texture2D(pattern,st).rgb;
 #endif
 #ifdef GLASS
  vec4 g=texture2D(pattern,st);
  base*=g.rgb;
  alpha*=g.a;
 #endif
 #ifdef SKIN
  Finish coat=textureSkin(base,n);
 if(mode==9.)settleSediment(base,n,coat,ao);
 #elif defined(SWIMMERS)
 if(mode==9.)settleSediment(base,n,shine,ao);
 #endif
 float net=caustics(distanceM);
 float visibleSun=mix(1.,sunlight(P,normalize(N)),smoothstep(.21,.34,day));
 // The broad pool of light follows the same wave as the finer caustic
 // net, so it can use the sample already taken by caustics().
 float gate=mix(1.,.68+.57*smoothstep(.33,.61,lightWindow),shallow);
 float incident=visibleSun*gate*max(.24,1.+net*1.48);
 incident*=weatherIncident(P);
 float nd=max(.0,dot(n,sun));
 float facing=clamp(dot(-d,n),0.,1.);
 float torch=lampAt(dot(d,gaze),distanceM);
 // Parallax from a light slightly above and beside the lens reveals
 // raised scales and the dip of the rock, especially on close passes.
 vec3 lampOffset=vec3(.17,.12,0.)*mat3(viewMatrix);
 vec3 toLamp=normalize(lampOffset-d*(distanceM+.42));
 float lampFace=clamp(dot(n,toLamp),0.,1.);
 float lampSpec=clamp(dot(n,normalize(toLamp-d)),0.,1.);
 float shadow=ao*(.79+.27*texture2D(field,surf*.065).r);
 // Cool skylight comes from above. A smaller warm component is light
 // returned from sand and rock onto undersides in the shallows.
 vec3 sky=vec3(.38,.79,1.06)*day*(.255+.145*n.y);
 sky+=vec3(.043,.037,.021)*shallow*(1.-n.y);
 sky*=weatherAmbient();
 // The sun loses red first. Do not leave a directional highlight or
 // a projection of the waves on the deep seabed after daylight fades.
 vec3 key=mix(vec3(.018,.19,.30)*day,vec3(1.76,1.78,1.30),shallow);
 key.r*=.72+.28*shallow;
 vec3 fill=mix(vec3(.016,.039,.067)*(.78+.22*n.y),vec3(.033,.066,.094),day);
 vec3 radiance=sky+key*nd*incident+fill+torch*vec3(2.37,2.28,2.12)*(.21+.79*lampFace);
 // Broad, cooler spill from the camera rig complements the warm spot.
 // Keep macro subjects clear of the extra light and honour lamp-off.
 if(wreckSpill>0.){
  float flood=beam*wreckSpill*smoothstep(.6,.96,dot(d,gaze));
  flood*=smoothstep(.8,3.8,distanceM)/(1.+.024*distanceM*distanceM);
  radiance+=vec3(.57,.87,1.02)*flood*(.26+.74*lampFace);
  vec4 garden=texture(wreckGlow,(wreckUV*vec4(P,1.)).xyz)*wreckSpill;
  radiance+=garden.rgb*1.53;
  shadow*=1.-.83*garden.a;
 }
 float rim=(1.-facing)*(1.-facing)*(1.-facing);
 // The halfway direction degenerates when looking into the sun.
 // Suppress its lobe there and on backlit membranes.
 vec3 halfSun=sun-d;
 float sunSpec=clamp(dot(halfSun,n)*inversesqrt(max(.0001,dot(halfSun,halfSun))),0.,1.);
 float specEnergy=day*incident*smoothstep(0.,.12,nd);

 #ifdef SKIN
 float polish=1.-coat.rough;
 float lobe=mix(9.,156.,polish*polish*polish);
 float direct=pow(sunSpec,lobe)*specEnergy*(.27+.73*shallow);
 float front=pow(lampSpec,lobe)*torch;
 vec3 sheen=vec3(.79,.92,1.)*direct+vec3(1.,.98,.92)*(.64*front);
 sheen*=.052+.19*polish*polish+.21*coat.wet;
 vec3 skyGlint=vec3(.42,.71,.86)*(.027+.09*rim)*day*smoothstep(-.12,.94,reflect(d,n).y)*polish;
 vec3 soft=tissueTransmission(coat,base,n,-d,sun)*day*incident*mix(vec3(.13,.35,.53),vec3(1.,.98,.84),shallow);
 vec3 reflection=skyGlint*weatherAmbient()+platelet(coat,n,-d,sun)*weatherAmbient()*day*(.38+.62*min(1.4,incident));
 reflection+=vec3(.86,.98,1.)*coat.silk*torch*(.014+.044*rim+.057*lampSpec*lampSpec);
 vec3 c=base*radiance*shadow+coat.cavity*(soft+sheen+reflection);
 #else
 float gloss=pow(sunSpec,25.)*specEnergy;
 vec3 reflected=vec3(.56,.86,1.)*(rim*.29*day*weatherDiffuse+gloss);
 reflected+=vec3(.92,.98,1.)*torch*(.53*pow(lampSpec,25.)+.073*rim);
 vec3 c=base*radiance*shadow+shine*reflected;
 #endif
 if(mode==3.){
  float tip=smoothstep(.05,.65,plantCoord.z);
  float through=clamp(.19-dot(n,sun),0.,1.);
  float spread=.55+1.1*max(0.,dot(d,sun));
  float glow=through*spread*shallow*day*(.32+.68*tip)*(.12+incident*.88);
  c+=sqrt(max(base,vec3(0.)))*vec3(.84,.54,.14)*glow;
 }
 #ifdef QUICKSILVER
  vec3 ray=reflect(d,n);
  float run=.07*sin(5.*P.y+3.8*P.z+clock*1.7);
  float skyBand=smoothstep(.08,.47,ray.y+run);
  float silver=pow(max(0.,dot(ray,sun)),31.)*2.9+.36*rim;
  c=mix(vec3(.033,.054,.10),vec3(.72,.91,1.),skyBand)*(.54+.46*day)+silver;
 #endif
 if(mode==21.){
  // Light from the lure catches the jaws and turns across wet shell.
  c+=base*vec3(.25,.38,.44)*(.35+.65*max(0.,n.y));
  c+=vec3(.21,.30,.33)*pow(sunSpec,58.);
  c+=vec3(.05,.11,.14)*rim;
 }
 c+=lum*vec3(.23,.9,1.16);
 float adaptation=.27+.73*min(1.,day+torch);
 if(mode<=2.||mode==5.||mode==8.)c+=(.048*base+.056*rim*vec3(.16,.42,.55))*adaptation;
 #ifdef CROWN_BELL
 // A thin, wine-coloured outer layer softens the outlines of the stomach.
 // The warm light at the skirt is transmitted lamp light.
 float arc=length(st-.5)/.48;
 float groove=exp(-pow(77.*abs(arc-.50),2.));
 float veil=1.-smoothstep(.36,.61,arc);
 float jellyRim=pow(1.-facing,1.35);
 float glossLight=pow(max(0.,dot(n,normalize(-d+vec3(-.6,.53,0.)*mat3(viewMatrix)))),13.);
 c*=mix(.53,.4,veil);
 c+=torch*g.rgb*(vec3(.025,.032,.047)*veil*(.45+.55*jellyRim)
                  +vec3(.054,.079,.119)*glossLight*(.28+.72*veil));
 c+=torch*vec3(.23,.003,.002)*groove*(.23+.77*lampFace);
 c+=vec3(.022,.039,.064)*jellyRim*adaptation;
 alpha=min(1.,alpha*(1.+.34*rim));
 #elif defined(CROWN_TISSUE)
 c*=vec3(.91,.65,.48);
 #elif defined(CROWN_ARMS)
 c=base*(.088+1.08*torch*(.29+.71*lampFace)+.26*day);
 c+=torch*(.16*pow(lampSpec,43.)+.033*rim)*vec3(1.,.78,.72);
 alpha=1.;
 #elif defined(GLASS)
 c+=(.45*base+rim*vec3(.13,.32,.35))*adaptation;
 #endif
 float coverage=showAnimal;
 #ifdef SWIMMERS
 // Near the bed, mixing an arriving animal with open water would
 // leave a blue silhouette over the rock. Let the rock show through
 // the unoccupied pixels. At long range keep the smooth haze fade.
 #if defined(GLASS) && !defined(CROWN_ARMS)
 alpha*=coverage;
 coverage=1.;
 #else
 if(coverage<1.&&distanceM<17.){
  float ratio=mix(1.,coverage,smoothstep(8.,17.,distanceM));
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  if(coverage<=noise*ratio)discard;
  coverage=ratio;
 }
 #endif
 #endif
 // In the surface pass only the part below the waterline is turbid.
 // Air haze and reflection are composited later in the coast pass.
 if(cameraPosition.y>0.&&flats>0.){
  float underwater=clamp(-P.y/max(.001,cameraPosition.y-P.y),0.,1.);
  distanceM*=mix(1.,underwater,smoothstep(0.,.45,flats));
 }
 float t=transmit(distanceM)*coverage;
 c.r*=exp(-distanceM*(.078-.057*clarity)*(1.-smoothstep(.95,1.,clarity)));
 c=mix(water(d),c,t);
 if(fullPass<.5)c+=vec3(.32,.64,.61)*shafts(d,distanceM);
 gl_FragColor=vec4(c,alpha);
 #include <colorspace_fragment>
}`
const uniform=value=>({value})
import {hullUniforms} from './coast/boats/hull-waves.js'
import {interactions} from './coast/pond/interactive.js'
export function waterSystem(enabled=true){
 const wakes=interactions(enabled)
 const noise=noiseMap()
 const white=new T.DataTexture(Uint8Array.of(255,255,255,255),1,1)
 white.needsUpdate=true
 const uniforms={...hullUniforms(),...wakes.uniforms,wreckSpill:uniform(0),fullRange:uniform(false),mirrorGain:uniform(1),rippleGain:uniform(1),rayGain:uniform(1),causticGain:uniform(1),solar:uniform(new T.Matrix4()),shadowTexel:uniform(0),penumbra:uniform(null),fullPass:uniform(0),fjord:uniform(0),clock:uniform(0),beam:uniform(.33),day:uniform(1),clarity:uniform(.78),
  wreckGlow:uniform(null),wreckUV:uniform(new T.Matrix4()),
  ...weatherUniforms(),...brushUniforms(),
  field:uniform(noise),sandFlat:uniform(sandFlatMap()),tint:uniform(new T.Vector3(.018,.275,.345)),sun:uniform(new T.Vector3(.41,.69,-.60).normalize()),gaze:uniform(new T.Vector3()),
  contacts:uniform(null),contactCentre:uniform(new T.Vector2()),dim:uniform(white),photo:uniform(white),photographic:uniform(0)}
 const sky=new T.Mesh(new T.SphereGeometry(1,22,16),new T.ShaderMaterial({uniforms,vertexShader:surfaceVertex,fragmentShader:surfaceFragment,depthTest:false,depthWrite:false,side:T.BackSide}))
 sky.renderOrder=-3;sky.frustumCulled=false
 function material(mode,size=1,glass=null){
  const m=new T.ShaderMaterial({uniforms:{...uniforms,mode:uniform(mode),size:uniform(size),pattern:uniform(glass?.map||white),
   sandSkin:uniform(maps('bed_sand')?.map||noise),rockSkin:uniform(maps('bed_rock')?.map||noise)},
   vertexShader:vertex,fragmentShader:fragment,transparent:!!glass,depthWrite:!glass,side:T.DoubleSide,defines:glass?{GLASS:1}:{}})
  if(mode===3)m.defines.PLANT_BRUSH=1
  const crown=glass?.userData?.periphylla
  if(crown==='bell'){
   m.defines.CROWN_BELL=1
   m.side=T.FrontSide
  }
  if(crown==='tissue'){
   m.defines.CROWN_TISSUE=1
   m.depthWrite=true
  }
  if(crown==='arms'){
   // Solid tentacles occlude the internal folds only on the near side.
   m.defines.CROWN_ARMS=1
   m.depthWrite=true
   m.transparent=false
  }
  m.defaultAttributeValues.glow=[0]
  m.defaultAttributeValues.pose=[0,0,0,0]
  m.defaultAttributeValues.presence=[1]
  return m
 }
 return {sky,material,uniforms,wakes}
}
