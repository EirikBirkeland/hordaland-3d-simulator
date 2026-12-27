import * as T from '../../vendor/three/three.module.js'
import {current} from './current.js'
import {waveGLSL} from './weather/waves.js'
import {random} from '../sites.js'

// A single transparent batch. Once released the bubbles rise in world space,
// so a swimmer can turn around, look up or leave a breath behind.
const vertexShader=`
varying vec2 p;
varying float fade;
uniform float daylight,weatherWind,clock;
${waveGLSL}
void main(){
 vec3 centre=instanceMatrix[3].xyz;
 // The steepest storm trough is 32 cm below mean sea level. Only the
 // last part of a bubble's ascent needs the moving waterline.
 float level=0.;
 if(weatherWind>0.&&centre.y>-.4){
  float lift=1.+.58*smoothstep(.55,1.,weatherWind);
  level=weatherHeight(centre.xz,clock,weatherWind)*min(lift,-3.5*cameraPosition.y);
  if(centre.y>=level){
   gl_Position=vec4(2.,2.,2.,1.);
   return;
  }
 }
 vec4 eye=viewMatrix*vec4(centre,1.);
 float radius=instanceMatrix[0][0];
 p=position.xy;
 eye.xy+=position.xy*vec2(radius,instanceMatrix[1][1]);
 fade=smoothstep(.048,.11,-eye.z)*(1.-smoothstep(1.,1.65,-eye.z))
     *smoothstep(.0,.06,level-centre.y)*(.55+.45*daylight);
 gl_Position=projectionMatrix*eye;
}`
const fragmentShader=`
varying vec2 p;
varying float fade;
void main(){
 float r=length(p);
 if(r>=1.)discard;
 float rim=smoothstep(.54,.89,r);
 float glint=1.-smoothstep(.02,.20,length(p-vec2(-.29,.58)));
 float arc=smoothstep(.40,.9,p.y+.15*p.x);
 float bottom=smoothstep(.48,.95,-p.y);
 float shine=glint*.87+rim*(.17+.80*arc+.31*bottom);
 vec3 c=mix(vec3(.006,.041,.063),vec3(.8,1.,.98),shine);
 float alpha=.06+.38*rim+.50*glint+.12*bottom;
 gl_FragColor=vec4(c,fade*alpha*(1.-smoothstep(.90,1.,r)));
 #include <colorspace_fragment>
}`
export function breath(scene,daylight,{weatherWind={value:0},clock={value:0}}={}){
 const rand=random(6791),pool=Array.from({length:64},()=>({p:new T.Vector3(),born:-10}))
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  vertexShader,fragmentShader,uniforms:{daylight,weatherWind,clock},transparent:true,depthWrite:false
 }),pool.length)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false
 mesh.renderOrder=3
 mesh.name='Regulator bubbles'
 mesh.visible=false
 scene.add(mesh)
 let start=0,next=0,head=0
 const m=new T.Matrix4(),flow={}
 function reset(t){
  mesh.visible=false
  mesh.count=0
  for(const b of pool)b.born=-10
  start=next=t
 }
 function emit(t,camera){
  const b=pool[head++%pool.length],side=rand()<.5?-1:1
  // A pair of exhaust ports just below the mask. The first few large
  // bubbles break into a trail of smaller ones on each exhalation.
  const size=rand()**2
  b.born=t
  b.r=.0018+size*.0065
  b.speed=.22+.12*size+rand()*.035
  b.phase=rand()*6.283
  b.p.set(side*(.061+.046*rand()),-.144+rand()*.025,-.142-.049*rand())
  b.p.applyQuaternion(camera.quaternion).add(camera.position)
  current(b.p.x,b.p.y,b.p.z,t,flow)
  b.vx=flow.x+side*camera.matrixWorld.elements[0]*.028
  b.vz=flow.z+side*camera.matrixWorld.elements[2]*.028
 }
 function update(t,camera){
  if(t<start)reset(t)
  if(t-next>.18)next=t
  while(next<=t){
   emit(next,camera)
   next+=.023+.035*rand()
   if(next-start>1.68)next=start=start+4.55+.72*rand()
  }
  let count=0
  // Keep bubbles under crests until they reach the highest possible wave.
  const ceiling=weatherWind.value>0?.41:0
  for(const b of pool){
   const age=t-b.born
   if(age<0||age>3.5)continue
   const p=b.p,y=p.y+age*b.speed
   if(y>=ceiling)continue
   const wave=b.phase+14*age
   const r=b.r*(1+.05*Math.sin(wave))*T.MathUtils.smoothstep(age,0,.05)*(1-T.MathUtils.smoothstep(age,2.85,3.5))
   m.makeScale(r,r*(.90+.09*Math.sin(wave*.7)),1)
   m.setPosition(p.x+b.vx*age+.007*Math.sin(wave),y,p.z+b.vz*age+.006*Math.cos(wave))
   mesh.setMatrixAt(count++,m)
  }
  mesh.visible=count>0
  mesh.count=count
  if(count)mesh.instanceMatrix.needsUpdate=true
 }
 return {reset,update}
}
