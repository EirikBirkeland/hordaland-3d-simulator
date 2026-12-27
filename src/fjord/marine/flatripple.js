// Local cross-section motion before flatMove carries each section along
// the spine. All distances here use the body lengths in bottomfish.js.
export const flatRippleGLSL = `
vec3 flatRipple(vec3 p,float size,vec4 pose){
 vec3 q=p/size;
 float x=q.x,span=abs(q.z);
 float cover=max(0.,-pose.y);
 float drive=max(0.,pose.y);
 float k=6.2831853/max(.8,pose.z);

 // Left and right margins alternately scoop sediment. Only the landing
 // shuffle pushes fin effort above the strongest free-swimming glide.
 float dig=smoothstep(1.48,1.78,pose.w);
 if(dig>0.){
  float trunk=smoothstep(-.36,-.14,x)*(1.-smoothstep(.12,.35,x));
  float twist=.102*trunk*dig*sin(pose.x-k*(.31-x));
  float c=cos(twist),s=sin(twist);
  q.yz=mat2(c,s,-s,c)*q.yz;
 }

 // The tail stock leads the flexible fan. Bend the rays into an arc
 // opposing the stock velocity, with the longest outer rays lagging most.
 if(x<-.38 && drive>0.){
  float ray=-.38-x;
  float load=cos(pose.x-.60*k-.51);
  float halfAngle=-min(.14,drive)*ray*(9.+440.*span*span)*load;
  float a2=halfAngle*halfAngle;
  q.xy+=ray*vec2(.666667*a2,halfAngle*(1.-.333333*a2))
       +q.y*vec2(2.*halfAngle,-2.*a2);
 }

 // The gill cover opens just behind the cheek. The raised pectoral
 // trails it, sculling gently above the sand while the tail stays planted.
 if(x>.095 && x<.35 && q.y>0.){
  float breath=.5+.5*sin(pose.x-4.*(.32-x));
  float gill=smoothstep(.19,.261,x)*(1.-smoothstep(.302,.35,x));
  gill*=smoothstep(0.,.024,q.y)*(1.-smoothstep(.058,.112,span));
  q.y+=.0042*gill*breath*(1.-.75*dig);
  float arm=smoothstep(.095,.14,x)*(1.-smoothstep(.214,.278,x));
  arm*=smoothstep(.047,.065,q.y)*smoothstep(-.01,.01,q.z);
  float fan=arm*(.18+.82*min(1.,pose.w))*sin(pose.x-.87-9.*q.z);
  q.yz+=vec2(.009,.012)*fan;
 }

 // The negative stroke channel measures depth under sand. Leave the
 // body still there and let the posterior margin catch the current.
 float rear=smoothstep(-.33,-.21,x)*(1.-smoothstep(-.10,.08,x));
 float rest=1.-smoothstep(.002,.025,drive);
 float fin=pose.w*(1.+1.65*rear*rest*(1.-dig));
 vec4 stroke=vec4(pose.x,drive,pose.z,min(2.,fin));
 return flatMove(q*size,size,stroke)-vec3(0.,size*cover,0.);
}
`
