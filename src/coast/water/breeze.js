// Wind lanes extend well past the last individually resolvable crest.
// They change the distribution of facet slopes without displacing the
// simulation's shared sea surface, waterline or floating objects.
export const breezeGLSL=`
vec3 fjordNormal(vec2 p,vec3 d,float width,float dist,out float gust){
 // A grazing pixel covers a much longer strip along the view. Widen the
 // filter progressively, before the wave trains start to alias into lines.
 float footprint=width*max(1.,.62*inversesqrt(max(.08,-d.y)));
 vec3 n=seaNormal(p,footprint,dist);
 gust=0.;
 if(rippleGain<=0.||footprint>=96.)return n;

 vec2 q=waveBasis*p;
 float lod=log2(max(.001,footprint)*512.);
 vec2 drift=clock*vec2(.84+weatherWind,.092);
 vec2 lane=textureLod(field,(q-drift)*vec2(.00112,.0031),lod-8.3).rb-.5;
 // Wind and cross swell travel at different speeds. Offset the smaller
 // patches by the wider ones to break up the texture's repeating tile.
 vec2 across=q+vec2(.31,-.19)*q.yx-.58*drift;
 vec2 crossSea=textureLod(field,across*vec2(.0073,.0039)+lane.x*.13,lod-7.).rb-.5;
 float rake=textureLod(field,(q-1.6*drift)*vec2(.021,.0068)
                       +vec2(crossSea.x,lane.x)*.18,lod-5.5).r-.5;
 float ripple=0.;
 if(footprint<5.){
  vec2 uv=(q-.32*drift)*vec2(.11,.039)+vec2(rake,crossSea.x)*.22;
  ripple=(textureLod(field,uv,lod-3.1).r-.5)*(1.-smoothstep(1.,5.,footprint));
 }
 float strength=smoothstep(-.19,.21,lane.x+.66*crossSea.x+.37*rake);
 float wind=rippleGain*(1.-smoothstep(35.,96.,footprint));
 gust=wind*(.42+1.14*strength);
 // The long swell carries most of the near-field energy. Blend in the
 // finer, less ordered slopes as the horizontal footprint grows.
 float gain=wind*(.54+.78*strength)*(1.+.44*weatherWind);
 vec2 slope=vec2(.15*ripple+.076*rake,.051*crossSea.x+.060*ripple);
 // The finer blue channel survives as short broken fronts when the long
 // trains blur. It uses the same prefiltered taps as the wind field.
 slope+=vec2(.082*crossSea.y,.066*lane.y)*smoothstep(.06,.72,footprint);
 n.xz=n.xz*mix(1.,.62+.8*strength,wind)-
      (slope*waveBasis)*gain*(.52+.73*smoothstep(.035,.42,footprint));
 return normalize(n);
}
`
