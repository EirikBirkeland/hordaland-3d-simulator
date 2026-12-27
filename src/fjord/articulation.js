import {Vector4} from '../../vendor/three/three.module.js'
import {landmarks} from './articulation/landmarks.js'
import {motionWeights} from './articulation/weights.js'

// The same shader and vertex weights serve every school and its shadow.
// The far LOD keeps the inexpensive travelling wave from the water shader.
export function bindMotion(material,id,part,size,level){
 const rig=landmarks(id,level)
 if(!rig||level==='low')return
 const g=part.geometry
 if(!g.hasAttribute('fishWeights'))g.setAttribute('fishWeights',motionWeights(id,part,size,level))
 const [rate,angle,flare]=rig.movement
 const [,,hinge,height]=rig.mouth
 material.defines.FISH_MOTION=1
 material.uniforms.ventilation={value:new Vector4(2*Math.PI*rate,angle*.001,flare*.001,rig.eye[2]*.001)}
 material.uniforms.kinetics={value:new Vector4(.5-hinge*.001,height*.001,rig.gill[0]*.001,(rig.curve||0)*.001)}
}

export const motionGLSL=`
#ifdef FISH_MOTION
 attribute vec4 fishWeights;
 attribute float gulp;
 uniform vec4 ventilation,kinetics;
 mat3 swimBasis=mat3(1.);
#endif
vec3 articulate(vec3 p,vec3 rest,vec3 n,vec3 color,vec4 pose,float size,float mode,float clock){
 #ifdef FISH_MOTION
  float side=sign(rest.z);
  // Tint follows the individual even when culling reorders the instances.
  float seed=.5;
  #ifdef USE_INSTANCING_COLOR
   seed=fract(dot(instanceColor,vec3(8.7,11.9,-3.2)));
  #endif
  if(fishWeights.x>0.){
   // A short saccade between sustained fixations. Each eye follows its
   // own sequence. Slide the pupil and inner iris over the corneal dome.
   float t=clock*(.51+.095*side+.18*seed)+seed*4.3+.37*side;
   float stop=floor(t)+smoothstep(.89,1.,fract(t));
   vec2 gaze=sin(vec2(2.21,1.63)*stop+vec2(5.1,-2.3)*seed+side);
   vec2 shift=gaze*vec2(.154,.098)*fishWeights.x*size*ventilation.w;
   p.xy+=shift;
   p.z-=clamp(dot(n.xy,shift)*n.z,-.35*length(shift),.35*length(shift));
  }
  if(fishWeights.y+fishWeights.z>0.){
   float phase=clock*ventilation.x*(.93+.14*seed)+6.283185*seed;
   float effort=.87+min(.35,pose.y*1.62);
   // Relax the mandible first. The pressure wave opens each gill cover
   // after the intake. Keep the mouth corner fixed during rotation.
   if(fishWeights.y>0.){
    float intake=smoothstep(-.82,.95,sin(phase));
    // Seconds since capture travel with the hunter across draw batches.
    // A fast opening is followed by a slower return to quiet breathing.
    float grab=smoothstep(0.,.055,gulp)*(1.-smoothstep(.13,.60,gulp));
    float a=mix(ventilation.y*effort*intake,min(.21,3.2*ventilation.y),grab)*fishWeights.y;
    vec2 arm=rest.xy-size*kinetics.xy;
    p.xy+=a*(vec2(arm.y,-arm.x)-.5*a*arm);
    float c=1.-.5*a*a;
    swimBasis=mat3(c,-a,0., a,c,0., 0.,0.,1.);
   }
   if(fishWeights.z>0.){
    float exhaust=smoothstep(-.72,.94,sin(phase-1.68));
    float flush=smoothstep(.09,.27,gulp)*(1.-smoothstep(.31,.69,gulp));
    exhaust=mix(exhaust,1.3,flush);
    p+=vec3(.17,-.08,side)*(size*ventilation.z*effort*exhaust*fishWeights.z);
   }
  }
  float u=clamp(.5-rest.x/size,0.,1.);
  if(u>kinetics.z&&pose.z>0.){
   // Cross sections follow the slope of the existing centreline. The
   // two eels have a second, shallow S curve baked into the rest mesh.
   float width=rest.z;
   if(mode==8.)width-=size*kinetics.w*sin(3.14159*u)*sin(8.48230*u-.58);
   float k=6.283/max(.22,pose.z),wave=pose.x-u*k;
   float power=mode==8.?1.16:2.;
   float envelope=mode==8.?pow(u,1.16):u*u;
   float slope=pose.y*envelope*(k*cos(wave)-power*sin(wave)/u);
   float tilt=.69*clamp(slope,-.88,.88)*smoothstep(kinetics.z,kinetics.z+.16,u);
   float c=inversesqrt(1.+tilt*tilt),s=tilt*c;
   swimBasis=mat3(c,0.,s, 0.,1.,0., -s,0.,c);
   p.x-=width*s;
   p.z+=width*(c-1.);
   // Thicken the shortening flank and slim the opposite side.
   p.z-=.031*fishWeights.w*abs(width)*sin(wave)*min(1.3,pose.y*10.);
  }
 #endif
 return p;
}`
