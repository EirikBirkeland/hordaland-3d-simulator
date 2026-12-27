export const spumeGLSL=`
// A short-lived crown at the origin of each expanding rain ring. The
// crown dies within 5 cm of the drop, well inside its 32 cm lattice cell.
float rainCrown(vec2 p,float width){
 vec2 grid=p*3.125;
 vec2 cell=floor(grid+.5);
 float age;
 vec3 drop=rainImpact(cell,clock,age);
 float life=smoothstep(0.,.025,age)*(1.-smoothstep(.055,.19,age));
 float weight=smoothstep(.91*drop.z,.91*drop.z+.09,weatherRain)*life;
 if(weight<=0.)return 0.;
 float size=.67+.33*fract(dot(drop,vec3(17.1,2.9,4.3)));
 float radius=.32*length(grid-cell-.56*(drop.xy-.5));
 float edge=abs(radius-(.003+.1632*age)*size);
 float feather=.0035+.64*width;
 return weight*(1.-smoothstep(0.,feather,edge))*(.0035/feather);
}

vec3 spume(vec3 color,vec3 hit,vec3 n,float width,float dist,float bottom){
 if(dist>=55.||width>=.70)return color;
 if(weatherWind<=.48&&weatherRain<=0.&&bottom>=.40)return color;
 float foam=stormFoam(hit.xz,clock,weatherWind,hit.y,dist);
 if(foam>0.){
  // Fresh froth gathers on the forward face of a breaking crest.
  float face=(waveBasis*n.xz).x;
  foam*=(.78+.22*smoothstep(-.21,.20,face))*(1.-smoothstep(.11,.43,width));
 }
 // Leave gaps in the wash against rocks and moorings. Two scales drift
 // past each other while high water carries the bubbles farther out.
 float crest=smoothstep(-.42,.72,hit.y/(.019+.211*weatherWind));
 float reach=(.10+.48*weatherWind)*(.64+.55*crest);
 if(bottom<reach&&width<reach){
  vec2 p=waveBasis*hit.xz;
  vec2 drift=clock*vec2(.08+.21*weatherWind,.018);
  float lod=log2(max(1.,width*128.));
  float patchiness=textureLod(field,(p-drift)*vec2(.24,.17),lod).r;
  vec3 flecks=textureLod(field,(p-.73*drift)*vec2(1.7,1.1),lod+2.8).rgb;
  float cells=.26*flecks.g+.17*(flecks.b-.5)+.25*(flecks.r-.47);
  float blur=min(.11,.58*width);
  float lace=smoothstep(.49-blur,.72+blur,patchiness+cells+.06*crest);
  float shore=1.-smoothstep(.06,1.,bottom/reach);
  shore*=1.-smoothstep(.23,1.,width/reach);
  shore*=1.-smoothstep(19.,55.,dist);
  foam+=(1.-foam)*shore*lace*(.12+.52*weatherWind);
 }
 if(weatherRain>0.&&width<.016&&dist<9.){
  float crown=rainCrown(hit.xz,width)*(1.-smoothstep(.006,.016,width));
  foam+=(1.-foam)*.67*crown*(1.-smoothstep(4.,9.,dist));
 }
 if(foam<=0.)return color;
 // Thin films retain a little of the sea colour. Dense entrained air
 // scatters more neutrally, with warm sunlight on sun-facing slopes.
 vec3 bubbles=mix(vec3(.51,.66,.69),vec3(.69,.76,.77),smoothstep(.02,.56,foam));
 bubbles*=weatherAmbient()*(.86+.14*n.y);
 bubbles+=vec3(.24,.20,.15)*weatherDirect*max(0.,dot(n,coastSun));
 return mix(color,bubbles,foam);
}
`
