// Fjord terrain and boulders, before the shared seabed material and lighting.
export const geologyGLSL=`
void seaBed(inout vec3 base,inout vec3 n,vec3 P,float sediment,sampler2D field,float distanceM,float shallow){
 // Project along the fjord wall so the texture keeps its scale on steep faces.
 vec2 ledge=vec2(dot(P.xz,vec2(.45,.89)),dot(P,vec3(.72,.59,-.36)));
 vec2 block=texture2D(field,ledge*vec2(.139,.17)).rg;
 float drift=texture2D(field,(P.xz+P.y*vec2(.61,-.29))*.47).r;
 // The underlying slope decides where sand settles, independent of grain.
 vec3 face=normalize(N)*(gl_FrontFacing?1.:-1.);
 float sand=sediment*smoothstep(.65,.93,face.y+.37*(block.r-.46));
 float rock=1.-sand;
 float nearWeight=1.-smoothstep(6.,23.,distanceM);

 // Bend the same dipping planes used by the rock material into folds.
 // Long quartz lenses pinch out between thinner, cool mica ribbons.
 float dip=dot(P,vec3(.405,.891,-.204))+.105*block.r+.023*drift
           +.081*sin(2.4*ledge.x-.83*ledge.y);
 vec2 layer=texture2D(field,vec2(.29*ledge.x,3.19*dip)).rg;
 float band=layer.r-.46;
 float quartz=smoothstep(.118,.245,band+.22*(drift-.46));
 float mica=1.-smoothstep(-.24,-.075,band);
 float seam=smoothstep(.23,.72,layer.g)*mica;
 base*=1.+rock*(.61*band-vec3(.23,.17,.105)*mica-.18*seam);
 base=mix(base,vec3(.52,.49,.428),.22*rock*quartz);

 // The cell edges cross the bedding. Cut a wide bevel and a narrower
 // shadowed slot, letting the fracture open farther in soft mica.
 float split=smoothstep(.26,.6,drift+.11*mica);
 float bevel=smoothstep(.115,.39,block.g)*split;
 float joint=smoothstep(.29,.78,block.g)*split;

 // Ice scours across the folds along the fjord. Jitter the spacing of
 // the grooves within 32 mm lanes, fading them before they alias.
 float polish=rock*(1.-bevel)*smoothstep(.25,.72,block.r+.18*face.y-.1*mica);
 float lane=31.*ledge.y+.61*block.r+.12*drift;
 float offset=fract(52.982*fract(floor(lane)*.06711));
 float groove=1.-smoothstep(.024,.145,abs(fract(lane)-.24-.52*offset));
 float score=groove*polish*smoothstep(.26,.64,drift+.21*offset);
 float resolved=1.-smoothstep(.06,.34,fwidth(lane));
 base*=1.+.065*polish-.24*resolved*score;
 n=normalize(mix(n,face,.78*polish));

 // Asymmetric sand crests fade in deeper water and at grazing angles.
 float phase=dot(P.xz,vec2(9.,24.))+7.5*block.r+1.4*drift;
 float strength=sand*(.22+.78*shallow)*(1.-smoothstep(.72,2.9,fwidth(phase)));
 float wave=sin(phase);
 float ridge=wave+.36*wave*wave;
 base*=1.+strength*.082*wave;

 // Intersections of the fine cell edges with pale patches give broken
 // slivers of shell among isolated dark grains, without another sampler.
 vec3 grit=texture2D(field,ledge*vec2(1.87,2.39)+.17).rgb;
 float chip=smoothstep(.57,.71,grit.r)*smoothstep(.12,.68,grit.g);
 float grain=grit.b-.5;
 float pits=1.-smoothstep(.12,.29,grit.b);
 float rough=nearWeight*(1.-.68*polish);
 base*=1.+rough*(.27*grain-.23*pits);
 base=mix(base,vec3(.63,.56,.43),nearWeight*chip*(.12+.39*sand));
 base*=1.-rock*(.16*bevel+.5*joint);

 // Differentiate heights in metres. Limit the slope where the interpolated
 // normal turns away from the geometry at a chipped edge.
 float relief=(rock-.65*polish)*(.004*band+.0013*quartz-.0007*seam)
             -rock*(.0024*bevel+.0045*joint)
             +rough*(.00064*grain+.00081*chip-.00037*pits);
 vec2 slope=vec2(dFdx(relief),dFdy(relief))
           +.0042*strength*vec2(dFdx(ridge),dFdy(ridge))
           -.00051*resolved*vec2(dFdx(score),dFdy(score));
 vec3 dx=dFdx(P),dy=dFdy(P),u=cross(dy,n),v=cross(n,dx);
 vec3 grad=u*slope.x+v*slope.y;
 float det=dot(dx,u);
 n=normalize(n-sign(det)*grad/max(1e-12,abs(det)+2.4*length(grad)));
}
`
