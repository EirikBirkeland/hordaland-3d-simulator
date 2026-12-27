// Stroke planes and foil pitch informed by Fish's kinematic studies.
// https://www.wcupa.edu/sciences-mathematics/biology/fFish/documents/1998FlukeMech.pdf
// https://www.wcupa.edu/sciences-mathematics/biology/fFish/documents/1988JEBSealKinematics.pdf
// Joint positions follow the local models. Stroke gains are animation tuning.
export const mammalGLSL = `
vec3 mammalMove(vec3 p,float size,vec4 pose){
 vec3 q=p/size;
 float aft=.5-q.x;
 if(aft<.16)return p;
 bool seal=pose.z<0.;
 bool hump=pose.z>3.5;
 float reach=clamp(pose.y,0.,.18);
 float heave=reach*sin(pose.x), rate=reach*cos(pose.x);
 float span=abs(q.z), side=sign(q.z);

 // Rotate the free part of each pectoral about its shoulder. The
 // inside fin dips on turns, with extra travel for the humpback.
 if(aft<.55 && span>.07 && q.y<-.023){
  float root=seal ? .093 : pose.z==2. ? .085 : .07;
  float arm=smoothstep(root,root+.043,span)*smoothstep(.023,.052,-q.y);
  float trim=(hump ? .34 : .22)*pose.w;
  float lift=seal ? 1.15*heave+.52*rate : .44*rate-.28*heave;
  float angle=arm*(side*lift+trim);
  vec2 joint=vec2(-.04,side*root);
  vec2 d=q.yz-joint;
  q.yz=joint+d*cos(angle)+vec2(d.y,-d.x)*sin(angle);
 }
 if(aft<.32)return q*size;

 // Webbed hind feet roll onto their edges during a lateral sweep.
 // A broad fluke instead bows a little at the tips under load.
 if(seal){
  float twist=(5.6*rate+1.4*heave)*smoothstep(.805,.95,aft);
  q.yz=q.yz*cos(twist)+vec2(-q.z,q.y)*sin(twist);
 }else{
  q.y-=span*span*(2.7*rate+.85*heave)*smoothstep(.84,.94,aft);
 }

 // The trunk leads the tail stock. Match the integrated excursion
 // at the base of the foil, then pitch it against the stroke velocity.
 vec3 pivot=seal ? vec3(.46,.66,.835) : vec3(.49,.705,hump ? .861 : .883);
 vec3 width=seal ? vec3(.26,.14,.115) : vec3(.26,.16,.079);
 float gain=seal ? 1.98 : pose.z<1.5 ? 1.53 : pose.z<2.5 ? 1.37 : hump ? 1.84 : 1.66;
 float lead=gain*heave+(seal ? 1.4 : 1.04)*rate;
 float stock=(heave-(pivot.y-pivot.x)*lead)/(pivot.z-pivot.y);
 float foil=-(seal ? 2.45 : hump ? 3.25 : 3.8)*rate;
 vec3 rise=vec3(lead,stock,foil);
 vec3 run=sqrt(max(vec3(.01),1.-rise*rise));
 if(seal){
  // Steering and sculling share a plane. Combine their rotations
  // before integration so turning cannot lengthen a sweep.
  vec3 turn=pose.w*vec3(.21,.39,.55);
  vec3 s=sin(turn), c=cos(turn);
  vec3 lateral=rise*c-run*s;
  run=run*c+rise*s;
  rise=lateral;
 }

 // Integrate the tangent along the spine, blending through each
 // bend. Restore the length lost by blending two unit vectors.
 vec3 u=clamp((aft-pivot)/width+.5,0.,1.);
 vec3 arc=max(aft-pivot-.5*width,0.)+.5*width*u*u;
 vec3 dr=run-vec3(1.,run.xy), dh=rise-vec3(0.,rise.xy);
 vec3 loss=.5*(dh*dh+dr*dr)*width*u*u*(.5-u/3.);
 vec2 tangent=normalize(vec2(1.+dot(dr,u),dot(dh,u)));
 vec2 spine=vec2(q.x-dot(dr,arc)-dot(loss,vec3(1.)),dot(dh,arc));
 vec2 section=spine+tangent.yx*(seal ? q.z : q.y);
 if(seal)return vec3(section.x,q.y,section.y)*size;
 q.xy=section;

 // Follow the turn behind the shoulders. A positive yaw curves the
 // path toward -Z. Use short-arc series so straight travel is regular.
 float back=max(0.,.18-q.x), yaw=pose.w*back, y2=yaw*yaw;
 float sine=yaw*(1.-y2/6.+y2*y2/120.);
 float drop=yaw*(.5-y2/24.+y2*y2/720.);
 q.xz+=vec2(back*y2*(1./6.-y2/120.)-q.z*sine,
            -(back+q.z*yaw)*drop);
 return q*size;
}
`
