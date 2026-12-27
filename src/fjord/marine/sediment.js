// The burial front follows the resting anatomy. The sand itself is sampled
// in metres so grains cross the boundary between the fins and the bed.
export const sedimentVertex=`
#ifdef SWIMMERS
varying vec4 sandCover;
void placeSediment(vec3 rest,float amount){
 sandCover=vec4(rest,clamp(amount,0.,1.));
}
#else
void placeSediment(vec3 rest,float amount){}
#endif
`

export const sedimentFragment=`
#ifdef SWIMMERS
varying vec4 sandCover;
uniform sampler2D sandSkin;

// Fine relief uses the projection, scale and mineral channels of bed.js.
// A loose layer of sand has no rock faces, even on a steep cheek.
float flatSediment(inout vec3 base,inout vec3 n,inout float ao){
 float amount=sandCover.w;
 if(amount<=0.)return 0.;
 vec3 q=sandCover.xyz;
 const mat3 axes=mat3(.450,0.,.893, .405,.891,-.204, -.796,.454,.401);
 vec3 p=P*axes;
 vec2 bend=sin(p.yx*vec2(.91,1.13)+p.z*vec2(-.68,.74));
 vec2 wash=vec2(.136,.204)*sin(p.xz*vec2(1.27,.95)+p.y*vec2(.32,-.71)+1.33*bend);
 vec2 s=.738*P.xz+.33*wash;
 const mat2 fine=mat2(2.51,3.44,-3.44,2.51);
 const mat2 coarse=mat2(.36,-.29,.29,.36);
 vec4 chips=texture2D(sandSkin,s);
 vec4 grit=texture2D(sandSkin,fine*s+.59);
 vec4 stones=texture2D(sandSkin,coarse*s+.11);

 // Low fin rays fill first. Irregular tongues advance up the flanks,
 // leaving breaks along the spine and around the raised pair of eyes.
 vec3 drift=texture2D(field,1.91*q.xz+.29*P.xz).rgb;
 float height=smoothstep(.001,.052,q.y);
 float rise=.16+.70*height+.14*q.x+1.1*(drift.r-.5)+.42*(drift.b-.5);
 rise+=.53*(grit.r-.431)+.39*(chips.r-.431);
 float width=.065+min(.12,.38*fwidth(rise));
 float layer=smoothstep(rise-width,rise+width,amount)*smoothstep(0.,.12,amount);
 vec2 orbit=(q.xz-vec2(.402,-.019))/vec2(.058,.065);
 float eyes=(1.-smoothstep(.72,1.15,length(orbit)))*smoothstep(.018,.038,q.y);
 #ifdef SKIN
  eyes=max(eyes,smoothstep(.28,.73,tissueMix.y));
  vec3 up=normalize(skinY);
 #else
  vec3 up=vec3(0.,1.,0.);
 #endif
 layer*=(1.-eyes)*smoothstep(-.015,.001,q.y)*smoothstep(-.35,.16,dot(n,up));

 // Carry the adjoining bed's dark troughs, shell chips and warm crests
 // onto the settled layer. Use the same survey colour on mapped sites.
 float tide=sin(1.6*P.x+.97*P.z)+.56*sin(2.6*P.z-.93*P.x);
 float line=.5+.24*tide+.19*sin(4.3*P.x+3.*P.z+1.5*tide)+.09*cos(11.*P.z+6.3*P.x);
 float sorted=smoothstep(.16,.86,line+.62*wash.x);
 float phase=dot(P.xz,vec2(10.7,17.8))+2.5*tide+.76*sin(P.z*5.4+P.x*2.2);
 float crest=sin(phase-.32*cos(phase));
 float gravel=.45+.83*sorted+.12*(1.-crest);
 float light=gravel*(1.42*(chips.r-.431)+.92*(stones.r-.431))+1.04*(grit.r-.431);
 float stain=.79*(chips.g-.492)+.46*(stones.g-.492)+.22*(grit.g-.492);
 float shell=smoothstep(.64,.89,chips.g)*smoothstep(.5,.83,chips.r);
 float shallow=exp(min(0.,P.y)*.065);
 vec2 uv=P.xz+P.y*vec2(.37,.96);
 vec3 grain=texture2D(field,uv*.13).rgb;
 vec3 detail=texture2D(field,uv*.92).rgb;
 float large=texture2D(field,uv*.032).r;
 float silt=smoothstep(.21,.81,large*.57+grain.r*.35+detail.r*.14);
 vec3 sediment=mix(mix(vec3(.12,.107,.099),vec3(.30,.29,.25),silt),
                   mix(vec3(.132,.124,.084),vec3(.48,.419,.283),silt),day);
 sediment*=1.+(detail.b+grain.b*.44-.72)*.72+(.5-detail.r)*.39;
 vec3 clean=vec3(.56,.445,.29)*(.64+.70*chips.r);
 vec3 damp=vec3(.13,.119,.098)*(.58+.86*stones.r);
 sediment=mix(sediment,mix(clean,damp,sorted),.38+.29*shallow);
 sediment*=1.+.183*(1.-.74*sorted)*(.22+.78*shallow)*crest;
 sediment*=max(.08,1.+light+.24*min(0.,light)*min(0.,light))*(1.+stain*vec3(.49,.02,-.56));
 sediment=mix(sediment,vec3(.78,.695,.555),.48*shell);
 vec2 chart=P.xz*.01+.5;
 vec2 slope=gravel*((chips.ba-.5)*1.07+(stones.ba-.5)*coarse*1.32)+(grit.ba-.5)*fine*.15;
 if(photographic>.5){
  vec2 mapUV=vec2(chart.x,1.-chart.y);
  vec4 observed=texture2D(photo,mapUV);
  float weight=observed.a*smoothstep(.28,.87,textureLod(photo,mapUV,6.1).a);
  sediment=mix(sediment,observed.rgb,weight);
  slope*=1.-weight;
 }

 // Grains round off the silhouette. A very narrow contact shadow
 // separates the advancing margin from the still exposed skin.
 vec3 grad=vec3(slope.x,0.,slope.y);
 vec3 bedNormal=normalize(up-(grad-up*dot(grad,up)));
 n=normalize(mix(n,bedNormal,.82*layer));
 base=mix(base,sediment,layer);
 ao=mix(ao,texture2D(dim,chart).r,layer)*(1.-.48*layer*(1.-layer));
 return layer;
}

#ifdef SKIN
void settleSediment(inout vec3 base,inout vec3 n,inout Finish coat,inout float ao){
 float layer=flatSediment(base,n,ao);
 coat.rough=mix(coat.rough,.94,layer);
 coat.cavity*=1.-.83*layer;
 coat.soft*=1.-layer;
 coat.silk*=1.-layer;
}
#else
void settleSediment(inout vec3 base,inout vec3 n,inout float shine,inout float ao){
 float layer=flatSediment(base,n,ao);
 shine=mix(shine,.019,layer);
}
#endif
#endif
`
