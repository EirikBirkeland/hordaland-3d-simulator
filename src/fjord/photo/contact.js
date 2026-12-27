// View-space contact shading for the high-quality pass. The depth texture is
// point sampled, so reconstruct each neighbour at its actual pixel centre.
export const contactGLSL=`
vec3 contactEdge(vec2 offset,vec3 p){
 vec3 a=positionAt(uvView+offset)-p;
 vec3 b=p-positionAt(uvView-offset);
 if(any(lessThan(uvView-offset,vec2(0.))))return a;
 if(any(greaterThan(uvView+offset,vec2(1.))))return b;
 return abs(a.z)<abs(b.z)?a:b;
}

float contactTap(vec2 offset,vec3 p,vec3 normal,float bias,float invRadius2){
 vec2 uv=uvView+round(offset/texel)*texel;
 if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 0.;
 vec3 v=positionAt(uv)-p;
 float r2=dot(v,v);
 float elevation=(dot(normal,v)-bias)*inversesqrt(max(1e-12,r2));
 float weight=max(0.,1.-r2*invRadius2);
 return max(0.,elevation-.065)*weight*weight;
}

float contact(vec3 p){
 float distanceM=length(p);
 if(distanceM>=18.)return 1.;
 float z=-p.z;
 float radius=min(.30,min(.25*z,.012+.072*z));
 float pixel=2.*z*texel.y*metres.y;
 // The eye camera on small animals can move the near plane to 0.7 mm.
 // Widen the tangent baseline as 24-bit depth steps approach a pixel.
 float depthStep=5.96046e-8*z*z/clip.x;
 float stride=clamp(ceil(8.*depthStep/pixel),1.,8.);
 vec3 dx=contactEdge(vec2(stride*texel.x,0.),p);
 vec3 dy=contactEdge(vec2(0.,stride*texel.y),p);
 // If both neighbours on an axis are distant, a fin or frond is too
 // narrow to infer a tangent. Fade out instead of shading its outline.
 float jump=max(abs(dx.z),abs(dy.z));
 float confidence=1.-smoothstep(.15*radius,.40*radius,jump);
 if(confidence<=0.)return 1.;
 vec3 plane=cross(dx,dy);
 vec3 normal=plane*inversesqrt(max(1e-32,dot(plane,plane)));
 float bias=min(.00004,.002*radius)+max(.12*pixel,2.*depthStep);
 vec2 extent=.5*radius/(z*metres);
 float invRadius2=1./(radius*radius);
 // Eight sectors each cover a close rim and a wider hollow. Rotate the
 // staggered rings per pixel to break up bands without temporal jitter.
 const mat2 turn=mat2(.92387953,.38268343,-.38268343,.92387953);
 float phase=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 vec2 axis=vec2(cos(phase),sin(phase));
 float sum=0.;
 for(int i=0;i<8;i++){
  float t=fract(.375+.618034*float(i));
  float rim=contactTap(axis*extent*(.055+.16*t),p,normal,bias,invRadius2);
  axis=turn*axis;
  float hollow=contactTap(axis*extent*(.26+.42*fract(t+.5)),p,normal,bias,invRadius2);
  axis=turn*axis;
  sum+=.6*max(rim,hollow)+.25*rim+.15*hollow;
 }
 // Baked cavities already darken deep creases. Limit extra attenuation
 // there and ease it out before the far field.
 float visibility=1.-smoothstep(7.,18.,distanceM);
 return 1.-confidence*visibility*.62*sum/(8.+.60*sum);
}
`

export const contactBody=`
 float ao=contact(p);
`
