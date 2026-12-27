import {shadowGLSL} from '../weather/shadow.js'

// Work in metres on the surface along the refracted sunlight direction.
export const opticsGLSL=`
${shadowGLSL}
float weatherIncident(vec3 positionM){
 // Only the high tier traces the local variations in cloud thickness.
 // The moving shade and the sun in the sky share the same cloud deck.
 if(fullPass<.5||weatherCover<=0.)return weatherDirect;
 vec2 p=positionM.xz-positionM.y*sunSlope();
 float shade=cloudShadow(p,clock,weatherCover,weatherOcclusion);
 return weatherDirect*mix(1.,shade,day);
}

uniform float causticGain;
uniform float rippleGain;
// Also used for the broad, moving pool of light on swimmers and terrain.
float lightWindow=.49;
float caustics(float distanceM){
 float depth=max(0.,-P.y);
 vec2 p=waveBasis*(P.xz+depth*sunSlope());
 vec2 footprint=fwidth(p);
 if(depth>=38.||day<=.10)return 0.;
 float daylight=smoothstep(.10,.24,day);
 float gust=textureLod(field,swellUV(p,clock),2.6).r;
 lightWindow=mix(.49,gust,daylight*(1.-smoothstep(30.,38.,depth)));

 // The rays need some distance below the surface to come to a focus.
 float strength=causticGain*daylight*min(1.,depth*1.15)*mix(.4,1.,clarity);
 strength*=(1.-smoothstep(7.,34.,depth))*(1.-smoothstep(9.,33.,distanceM));
 if(strength<=0.)return 0.;

 // Resolve the larger of the projected pixel and the spread of the solar
 // disc. The shorter waves cover more texels per metre on the same map.
 float widthM=max(max(footprint.x,footprint.y),depth*(.0036+.0024*weatherWind));
 float lod=log2(max(.5,widthM*75.));
 float drift=(gust-.49)*min(1.,depth*.28)*(.79+.34*weatherWind);
 vec2 swell=p+vec2(1.,.36)*drift;
 vec4 band=textureLod(field,swell*vec2(.110,.145)-clock*vec2(.017,.004),lod);

 // Measure both patterns relative to mean irradiance. As the short crests
 // dissolve, their glints disappear without darkening the whole seabed.
 const float mean=.171;
 float light=1.5*(band.a-mean);
 if(depth<15.&&rippleGain>0.){
  vec2 wake=mat2(.6,-.8,.8,.6)*(p+vec2(.28,-.65)*drift+vec2(.12,.082)*(band.r-.5));
  float b=textureLod(field,wake*vec2(.205,.161)+clock*vec2(.007,.015),lod+.58).a;
  float glint=(b-mean)*rippleGain*(1.-smoothstep(3.,15.,depth));
  light+=(.72+1.6*band.a)*glint;
 }
 float focus=1.+1.36*(gust-.49);
 return min(2.15,light*focus)*strength;
}
`
