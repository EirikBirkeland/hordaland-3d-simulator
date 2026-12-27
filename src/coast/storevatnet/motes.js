import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const vertexShader=`
uniform vec3 eye;
uniform float clock,screenHeight,surface,gain;
attribute vec4 fleck;
varying vec4 pigment;
varying vec2 axis;
varying float kind,resolved;
void main(){
 float span=fleck.x,phase=fleck.y,size=fleck.z;
 kind=fleck.w;
 float turn=phase+clock*(.16+.22*size);
 float rise=-.00025-.0015*size;
 vec3 drift=vec3(.009*clock+.032*sin(turn),.023*cos(.7*turn),-.004*clock+.036*sin(.8*turn));
 if(kind>1.5){
  rise=.11+.13*size;
  drift.xz+=.009*vec2(sin(clock*6.+phase),cos(clock*4.+phase));
 }else if(kind>.5){
  // A water flea takes a short stroke and slowly settles again.
  float hop=.5+.5*sin(phase+clock*(3.+size));
  drift.y+=.018*hop*hop*hop;
  drift.x+=.012*hop;
 }
 drift.y+=rise*clock;
 // Choose the closest copy of a drifting grain. It is fully faded
 // before the next copy takes its place on the opposite side.
 vec3 p=mod(position+drift-eye+.5*span,span)-.5*span;
 float d=length(p),depth=surface-p.y;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
 if(d>=.49*span||d<.16||depth<.01||gl_Position.w<=0.){
  gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=1.;
  return;
 }
 float fade=smoothstep(.16,.54,d)*(1.-smoothstep(.25*span,.49*span,d));
 fade*=smoothstep(.01,.12,depth);
 float diameter=kind>1.5?.003+.006*size:kind>.5?.005+.003*size:.002+.004*size;
 float px=diameter*.5*screenHeight*projectionMatrix[1][1]/gl_Position.w;
 // Preserve a soft footprint for subpixel flecks without brightening them.
 gl_PointSize=clamp(px,2.6,clamp(screenHeight*.012,9.,24.));
 float coverage=min(1.,px/2.6);
 resolved=smoothstep(2.,6.,px);
 axis=vec2(cos(turn),sin(turn));
 vec3 hue=mix(vec3(.31,.43,.29),vec3(.74,.64,.36),.5+.5*sin(phase*3.));
 float opacity=.18+.13*size+.05*cos(2.1*turn);
 if(kind>.5)opacity=.45;
 pigment=vec4(hue,fade*gain*opacity*coverage);
}`

const fragmentShader=`
varying vec4 pigment;
varying vec2 axis;
varying float kind,resolved;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 vec3 c=pigment.rgb;
 float a=pigment.a,r=length(p);
 if(kind>1.5){
  // A nearly clear centre, a thin lower rim and a reflection of the sky.
  float glint=1.-smoothstep(.08,.39,length(p+vec2(.34,.48)));
  float rim=1.-smoothstep(.035,.23,abs(r-.73));
  c=vec3(.67,.88,.84)+glint*.29;
  a*=mix(1.-smoothstep(.08,1.,r),.51*rim+glint,resolved);
 }else{
  vec2 q=vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x)));
  if(kind>.5){
   float eyeSpot=1.-smoothstep(.06,.23,length(q-vec2(.26,-.08)));
   c=mix(vec3(.72,.69,.37),vec3(.09,.04,.018),eyeSpot*resolved);
   q.x-=.12*resolved;
   q.y*=1.+.72*resolved;
   a*=1.-smoothstep(.23,.80,length(q));
  }else{
   q.y*=1.+resolved*(.7+.55*axis.x);
   float soft=max(0.,1.-dot(q,q));
   a*=soft*soft;
  }
 }
 gl_FragColor=vec4(c,min(a,.74));
 #include <colorspace_fragment>
}`

export function motes(lake){
 const rand=random(32574),count=1536
 const positions=new Float32Array(count*3),flecks=new Float32Array(count*4)
 for(let i=0;i<count;i++){
  const span=i%3?10:5,roll=rand()
  for(let j=0;j<3;j++)positions[i*3+j]=span*rand()
  flecks.set([span,rand()*Math.PI*2,rand()**2,roll<.016?2:roll<.082?1:0],i*4)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(positions,3))
 g.setAttribute('fleck',new T.BufferAttribute(flecks,4))
 const eye=new T.Vector3(),size=new T.Vector2()
 const uniforms={eye:{value:eye},clock:{value:0},surface:{value:0},gain:{value:1},screenHeight:{value:1080}}
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false})
 const points=new T.Points(g,material)
 points.name='Storevatnet · Suspended matter'
 points.frustumCulled=false
 points.visible=false
 points.raycast=()=>{}
 points.onBeforeRender=renderer=>{
  uniforms.screenHeight.value=renderer.getRenderTarget()?.height??renderer.getDrawingBufferSize(size).y
 }
 lake.root.add(points)
 function update({camera,clock,underwater,motorcycle,particles=1}){
  points.visible=!!underwater&&!motorcycle&&particles>0
  if(!points.visible)return
  const {x,y,z}=camera.position
  // Reduce kilometres to the common period before converting to float32.
  eye.set(x%10,y%10,z%10)
  uniforms.surface.value=lake.level-y
  uniforms.clock.value=clock
  uniforms.gain.value=particles
 }
 return {update}
}
