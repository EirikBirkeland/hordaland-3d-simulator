// Blend the surface colour towards diffuse light scattered by whitecaps.
// The crest height and the viewing distance are both in metres.
export const foamGLSL=`
float stormFoam(vec2 p,float t,float roughness,float crest,float distanceToSurface){
 float scale=.019+.211*roughness;
 if(roughness<=.48||crest<=.47*scale||distanceToSurface>=55.)return 0.;
 float cap=smoothstep(.47*scale,.88*scale,crest)*smoothstep(.48,.95,roughness);

 // Drift the bubbles with the surge while the crest travels through them.
 // One filtered sample gives ragged patches, cellular rims and fine grain.
 vec2 uv=(waveBasis*p-t*vec2(.32,.05))*vec2(.31,.17);
 float lod=log2(max(1.,.4*distanceToSurface));
 vec3 bubbles=textureLod(field,uv,lod).rgb;
 float lace=smoothstep(.43,.74,bubbles.r+.31*bubbles.g+.28*(bubbles.b-.5));
 return cap*(.08+.6*lace)*(1.-smoothstep(19.,55.,distanceToSurface));
}
`
