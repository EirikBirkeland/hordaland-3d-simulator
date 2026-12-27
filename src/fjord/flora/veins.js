export const veinsGLSL=`
// Streaks follow the growth of each ribbon, including its twists and tears.
// A zero seed marks a stipe, holdfast or other surface without blade UVs.
vec3 bladeVeins(vec3 tissue,vec3 p,inout vec3 n,vec3 blade,float bands,float pore){
 vec2 dx=dFdx(blade.xy),dy=dFdy(blade.xy);
 vec3 px=dFdx(p),py=dFdy(p);
 float width=abs(dx.x)+abs(dy.x);
 if(blade.z<=0.||blade.y<=.03||width>=.14)return tissue;

 // Two gentle bends vary the spacing and direction of the longitudinal
 // fibres independently of the larger folds already present in the mesh.
 float seed=6.283185*blade.z;
 vec2 turn=vec2(1.7,11.3)*blade.x+vec2(7.6,-4.5)*blade.y+vec2(seed,-seed);
 vec2 bend=vec2(.048,.027),drift=sin(turn);
 float across=blade.x+dot(bend,drift);
 vec2 slope=bend*cos(turn);
 vec2 grad=vec2(1.+dot(slope,vec2(1.7,11.3)),dot(slope,vec2(7.6,-4.5)));
 vec2 ds=vec2(dot(grad,dx),dot(grad,dy));
 vec2 rate=vec2(23.,88.)+blade.z*vec2(8.,31.);
 vec2 phase=rate*across+vec2(seed,-1.73*seed);

 // Fade the finer ribs first as the blade turns edge-on or recedes.
 // Use the local derivative of the bent lines for both filtering and relief.
 vec2 span=rate*max(abs(ds.x)+abs(ds.y),.66*width);
 vec2 resolved=1.-smoothstep(vec2(.63),vec2(2.55),span);
 vec2 harmonic=1.-smoothstep(vec2(.41),vec2(1.48),span);
 vec2 wave=cos(phase);
 float strength=(.19+.76*smoothstep(.29,.72,bands))*(.88+.24*pore);
 // Keep spacing constant as the streaks disappear into the shared palm.
 strength*=smoothstep(.03,.145,blade.y);
 resolved*=strength*(.82+.18*drift.yx);
 vec3 axis=ds.x*cross(py,n)+ds.y*cross(n,px);
 axis*=inversesqrt(max(1.e-20,dot(axis,axis)));
 vec2 tilt=(.5+.5*harmonic*wave)*sin(phase);
 n=normalize(n+axis*dot(tilt*resolved,vec2(.075,.04)));

 // Sharpen only resolved crests, keeping the mean ridge colour neutral.
 vec2 ridge=.5*wave+.25*harmonic*(wave*wave-.5);
 float streak=dot(ridge*resolved,vec2(.152,.082));
 return tissue*(1.+vec3(1.,1.09,.81)*streak);
}
`
