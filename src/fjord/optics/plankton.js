import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {currentGLSL} from '../current.js'
import {lampGLSL} from './lamp.js'

const vertexShader=`
${currentGLSL}
attribute vec4 grain;
attribute vec2 driftShape;
uniform float clock,density,clarity,day,beam,fjord,screenHeight,causticGain;
uniform float weatherDirect,weatherDiffuse,weatherVisibility;
uniform vec3 gaze,sun;
uniform sampler2D field;
varying vec4 pigment;
varying vec2 axis;
${lampGLSL}

void main(){
 // Move in world metres first. The eye only selects the nearest periodic
 // copy, so the same grains keep settling through a turn or an ascent.
 float radius=grain.x;
 float period=2.*radius;
 float phase=grain.y;
 float scale=grain.z;
 float lift=driftShape.x*clock;
 vec3 anchor=position;
 anchor.y+=lift;
 anchor.y+=period*floor((cameraPosition.y-anchor.y+radius)/period);
 float depth=max(0.,-anchor.y);
 // Integrate the slowly changing tidal component of currentAt at the
 // midpoint of the settling path. A quarter-period lag converts surge
 // speed to excursion.
 float tide=.076*(.21+.79/(1.+.058*max(0.,-anchor.y+.5*lift)));
 float a=.00007*clock;
 float drift=tide*sin(a)*sin(a+1.04)/.00007;
 anchor.xz+=drift;
 anchor.xz+=period*floor((cameraPosition.xz-anchor.xz+radius)/period);
 vec3 p=anchor-cameraPosition;
 p+=currentAt(anchor,clock-1.354)/1.16;
 float eddy=.083*(anchor.x+anchor.z)+.028*anchor.y-.092*clock;
 p.xz+=vec2(1.,-1.)*(.018/.092)*cos(eddy)*(.21+.79/(1.+.058*depth));
 float tilt=phase*.7+clock*(.22+.19*grain.w);
 float wobble=sin(tilt);
 p.y+=(.025+.028*driftShape.y)*sin(.075*clock+phase)+.009*wobble;
 float d=length(p);
 float reach=(radius-.55)*mix(.67,1.,clarity);
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
 if(d>=reach || d<=.24 || cameraPosition.y+p.y>=0. || max(abs(gl_Position.x),abs(gl_Position.y))>1.01*gl_Position.w){
  gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=1.;
  return;
 }

 // Most of the flecks are near the resolution limit. Keep a soft footprint
 // across pixel boundaries, losing contrast instead of flickering on and off.
 float pixels=scale*.5*screenHeight*projectionMatrix[1][1]/gl_Position.w;
 gl_PointSize=clamp(pixels,2.6,8.);
 float coverage=min(1.,pixels/2.6);
 // A turning flake narrows along its projected normal. The same normal
 // produces a short highlight as its face turns towards a light.
 float roll=phase+clock*(.035+.14*grain.w);
 vec3 facet=vec3(cos(roll)*cos(tilt),wobble,sin(roll)*cos(tilt));
 axis=(mat3(viewMatrix)*facet).xy*vec2(1.,-1.)*(.12+1.65*driftShape.y)*coverage;
 vec3 dir=p/d;
 float torch=lampAt(dot(gaze,dir),d)/(1.+.028*d*d);
 float direct=day*weatherDirect;
 float glint=pow(max(0.,dot(sun,dir)),5.);
 float lens=0.;
 if(depth<34. && causticGain>0. && direct>0.){
  vec2 surface=anchor.xz+depth*sun.xz/max(.1,sun.y);
  vec2 waves=mat2(.8,.6,-.6,.8)*surface;
  vec2 uv=waves*vec2(.064,.036)-clock*vec2(.02048,.002);
  float light=textureLod(field,uv,2.6).r;
  lens=smoothstep(.54,.75,light)*(1.-smoothstep(7.,34.,depth))*causticGain;
 }
 float sky=day*.78*weatherDiffuse+direct*(.41*glint+.46*lens);
 float reflected=smoothstep(.84,.998,dot(reflect(sun,facet),dir));
 float backlit=smoothstep(.86,.998,abs(dot(facet,dir)));
 float flash=(1.-smoothstep(1.1,3.5,d))*min(1.,reflected*direct*(.72+.35*lens)+backlit*torch);
 float fade=smoothstep(.24,.85,d)*(1.-smoothstep(.48*reach,reach,d));
 fade*=smoothstep(0.,.19,-cameraPosition.y-p.y)*exp(-d*mix(.18,.046,clarity)/weatherVisibility);
 // Broad, tilted bands of suspended matter in the upper fjord.
 float band=sin(1.7*anchor.y+.32*anchor.x-.21*anchor.z+sin(eddy));
 float layer=1.+.36*fjord*band*exp(-depth*.041);
 float opacity=fade*coverage*layer*sqrt(density)*(.21+.23*grain.w);
 opacity*=min(1.38,.055+sky+.98*torch)*(1.+.56*fjord);
 vec3 hue=mix(vec3(.44,.76,.78),vec3(.83,.80,.49),grain.w*grain.w);
 hue*=mix(vec3(.28,.63,.82),vec3(1.),min(1.,sky+torch));
 pigment=vec4(mix(hue,vec3(1.18,1.16,1.05),flash),min(.42,opacity*(1.+.64*flash)));
}`

const fragmentShader=`
varying vec4 pigment;
varying vec2 axis;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float across=dot(p,axis);
 float r2=dot(p,p)+1.7*across*across;
 float soft=max(0.,1.-r2);
 gl_FragColor=vec4(pigment.rgb,pigment.a*soft*soft);
 #include <colorspace_fragment>
}`

export function plankton(water={}){
 const rand=random(325),motion=random(1837),count=5140
 const centres=new Float32Array(count*3),grains=new Float32Array(count*4)
 const driftShape=new Float32Array(count*2)
 for(let i=0;i<count;i++){
  const near=i<640,radius=near?3.8:7.4
  for(let k=0;k<3;k++)centres[i*3+k]=(2*rand()-1)*radius
  const phase=rand()*Math.PI*2,size=rand()**2
  grains.set([radius,phase,(near?.002:.004)+.006*size,rand()],i*4)
  // A few tenths of a millimetre per second of lift for buoyant motes.
  // The largest dense fragments sink a little over two mm/s.
  driftShape.set([(.00021-.00152*motion()**2)*(.66+size),motion()**2],i*2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(centres,3))
 g.setAttribute('grain',new T.BufferAttribute(grains,4))
 g.setAttribute('driftShape',new T.BufferAttribute(driftShape,2))
 const uniforms={density:{value:.5},screenHeight:{value:1080},field:water.field??{value:null}}
 const defaults={clock:0,clarity:.8,day:1,beam:0,fjord:0,causticGain:1,
  weatherDirect:1,weatherDiffuse:1,weatherVisibility:1,
  gaze:new T.Vector3(0,0,-1),sun:new T.Vector3(.41,.69,-.60).normalize()}
 for(const [key,value] of Object.entries(defaults))uniforms[key]=water[key]??{value}
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,vertexShader,fragmentShader})
 const points=new T.Points(g,m),bufferSize=new T.Vector2()
 points.frustumCulled=false
 points.onBeforeRender=renderer=>{
  const active=uniforms.density.value>0&&uniforms.clarity.value<1
  g.setDrawRange(0,active?count:0)
  uniforms.screenHeight.value=renderer.getDrawingBufferSize(bufferSize).y
 }
 return points
}
