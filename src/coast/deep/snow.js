import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {lampGLSL} from '../../fjord/optics/lamp.js'

// Suspended matter around the feeding animals. Use the dive's particle,
// lamp and clarity controls and wrap in world space as the eye moves.
export function snow({marine,subsea},origin){
 const rand=random(2416),count=9600
 const geometry=new T.BufferGeometry()
 for(const name of ['position','flake']){
  geometry.setAttribute(name,new T.BufferAttribute(Float32Array.from({length:3*count},()=>rand()),3))
 }
 const strength={value:0}
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{...marine.material.uniforms,strength},
  vertexShader:`
   attribute vec3 flake;
   varying vec3 fleck;
   uniform float screenHeight,strength,clock,beam,density;
   uniform vec3 gaze;
   ${lampGLSL}
   void main(){
    float phase=6.283*flake.y+.16*clock;
    vec3 drift=clock*vec3(.013,-.002-.005*flake.z,-.003)
       +.024*vec3(sin(phase),cos(phase),sin(phase*.84));
    vec3 p=(fract(position+(drift-cameraPosition)/4.8+.5)-.5)*4.8;
    float d=max(.001,length(p));
    vec3 dir=p/d;
    float beamLight=lampAt(dot(gaze,dir),d);
    float fade=smoothstep(.09,.34,d)*(1.-smoothstep(1.28,2.29,d));
    float shine=pow(flake.x,5.);
    float defocus=smoothstep(.1,.52,abs(.66-d))*(1.-smoothstep(.5,1.85,d));
    float pixels=1.55+2.85*shine+defocus*(3.+15.*flake.y);
    float glint=pow(.5+.5*sin(phase*2.3),4.);
    float light=(.13+.86*shine+.5*glint)*(.15+beamLight*(1.53-.84*dir.x));
    fleck=vec3(strength*sqrt(density)*fade*light/(1.+3.*defocus),.6*flake.z,defocus);
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
    gl_PointSize=pixels*max(1.,.00092*screenHeight);
   }`,
  fragmentShader:`
   varying vec3 fleck;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    p.x+=fleck.y*p.y*(1.-fleck.z);
    float a=1.-smoothstep(.13,1.,dot(p,p));
    gl_FragColor=vec4(mix(vec3(.36,.64,.86),vec3(.97,.93,.85),fleck.y),min(.78,a*fleck.x));
    #include <colorspace_fragment>
   }`
 })
 const dust=new T.Points(geometry,material)
 dust.name='Masfjorden · Marine snow'
 dust.frustumCulled=false
 dust.renderOrder=-2
 subsea.add(dust)
 return {update({camera}){
  const p=camera.position
  const d=Math.hypot(p.x-origin.x,p.y-origin.y,p.z-origin.z)
  strength.value=1-T.MathUtils.smoothstep(d,6,24)
  dust.visible=strength.value>0&&material.uniforms.density.value>0
 }}
}
