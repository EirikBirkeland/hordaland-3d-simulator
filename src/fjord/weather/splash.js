// Unit world ray, local waterline at y=0, first opaque hit in metres.
export const splashGLSL=`
float rainBubbles(vec3 ro,vec3 rd,float t,float rain,float maxDist){
 if(rain<=.56||rd.y<=.4||ro.y>=0.||ro.y<=-4.5||maxDist<=.05)return 0.;

 // A ray through the middle of the bubble layer selects just one impact.
 // At this angle even the widest bubble stays inside its 32 cm cell.
 float mid=(-ro.y-.024)/rd.y;
 if(mid>min(4.4,maxDist)+.05)return 0.;
 vec2 cell=floor((ro.xz+rd.xz*mid)*3.125+.5);
 float age;
 vec3 drop=rainImpact(cell,t,age);
 float weight=smoothstep(.56,.74,rain-2.*drop.z);
 if(weight<=0.)return 0.;

 // A fast plunge, followed by a slower rise and dissolution.
 float u=age*(2.-age);
 float depth=.009+.12*u*(1.-u);
 vec2 hit=.32*(cell+.56*(drop.xy-.5));
 vec3 delta=vec3(hit.x,-depth,hit.y)-ro;
 float d=dot(delta,rd);
 float fade=smoothstep(.05,.22,d)*(1.-smoothstep(1.8,4.4,d));
 fade*=smoothstep(0.,.018,maxDist-d)*smoothstep(.4,.56,rd.y);
 fade*=smoothstep(0.,.09,age)*(1.-smoothstep(.56,1.,age));

 // Widen subpixel highlights and lower their contrast as they recede.
 vec3 offset=delta-rd*d;
 float radius=.0017+.0013*drop.x;
 float width=radius+.0011*max(0.,d);
 float r2=dot(offset,offset)/(width*width);
 float rim=.42+.58*smoothstep(.04,.3,r2);
 return weight*fade*rim*(1.-smoothstep(.3,1.,r2))*(radius/width);
}
`
