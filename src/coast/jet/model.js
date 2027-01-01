import * as T from '../../../vendor/three/three.module.js'
import {coastalShadowReceiver} from '../sky/shadows.js'
import {builder} from '../bike/parts/kit.js'

// The same indexed material batches as the motorcycle. Design coordinates
// below are [starboard, up, forward] in metres. The kit maps forward to -Z.
const {sin,cos,PI,sqrt}=Math
const haze=0x9baab7,light=0xbac4c9,slate=0x6c7d8f,dark=0x394a60,navy=0x132948
const red=0xc62a38,white=0xf1f2ed,seal=0x202736,carbon=0x111622,steel=0x64707f
const both=[-1,1]
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/n))
const mix=(a,b,t)=>a+(b-a)*t

function line(m,points,r,color){
 for(let i=1;i<points.length;i++)m.rod(points[i-1],points[i],r,color,r,6)
}
function ellipse([z,y,w,h],segments=32){
 return range(segments,t=>[w*cos(t*2*PI),y+h*sin(t*2*PI),z])
}
function loft(m,rows,color){
 m.surface(rows.map(r=>ellipse(r)),color,true)
}
function hoop(m,row,color,r=.011){
 const loop=ellipse(row)
 line(m,[...loop,loop[0]],r,color)
}

function fuselage({batch}){
 const m=batch('matte'),trim=batch('metal')
 const body=[
  [-5.1,.02,.69,.68],[-4.65,.02,.78,.76],[-4.25,.02,.815,.78],
  [-3.18,.02,.84,.81],[-1.95,.02,.87,.83],[-.8,.02,.92,.85],
  [.72,.01,.94,.86],[1.8,.02,.914,.825],[2.8,.05,.855,.78],
  [3.6,.045,.78,.71],[4.65,.025,.706,.66],[5.8,-.008,.647,.612],
  [6.03,-.02,.625,.594]
 ]
 loft(m,body,haze)
 loft(m,[body.at(-1),[6.65,-.03,.545,.52],[7.39,-.06,.384,.365],
  [8.04,-.087,.184,.18],[8.47,-.11,.032,.032],[8.5,-.11,0,0]],slate)
 trim.rod([0,-.11,8.42],[0,-.115,8.92],.029,steel,.009)
 for(const i of [1,3,4,6,10,12])hoop(m,body[i],i===12?seal:slate)
 // Chin intake, with a shallow splitter above the lip and a recessed throat.
 const lip=[3.33,-.756,.657,.397]
 loft(m,[[-2.6,-.35,.41,.285],[-.71,-.5,.69,.46],[1.65,-.64,.741,.535],
  [2.76,-.71,.724,.478],lip],light)
 hoop(trim,lip,light,.035)
 loft(m,[lip,[3.2,-.762,.598,.343],[2.7,-.733,.54,.315]],seal)
 m.oval([0,-.74,2.7],.56,.32,.08,carbon)
 m.box([0,-.45,3.43],1.18,.054,.42,slate)
 m.rod([0,-1.14,3.29],[0,-.49,3.29],.027,haze)
 // Blended wing roots, equipment shoulders and ventral strakes.
 for(const s of both){
  const chines=[[-5.7,.72,.37,-.04],[-4.77,.84,.48,.035],[-3.6,.87,.53,.075],
   [-2.09,.91,.59,.115],[.1,1.01,.64,.16],[2.25,.951,.55,.177],
   [3.1,.86,.412,.134],[4.1,.745,.217,.078],[5.3,.631,.056,.014]]
  m.surface(chines.map(([f,x,w,h])=>range(20,t=>[s*(x+w*cos(2*PI*t)),h+.56*w*sin(2*PI*t),f])),haze,true)
  line(m,chines.map(([f,x,w,h])=>[s*(x+w),h,f]),.022,slate)
  for(let i=0;i<8;i++)m.box([s*1.045,.29,-3.26+.072*i],.25,.024,.034,dark)
  m.quad([s*.7,-.44,-2.21],[s*1.06,-1.28,-4.12],[s*1.09,-1.29,-4.67],[s*.7,-.45,-4.03],slate)
  m.rod([s*.7,-.44,-2.21],[s*1.06,-1.28,-4.12],.025,light)
  m.oval([s*1.12,.12,-4.42],.137,.097,1.05,slate)
  m.box([s*.86,.225,3.95],.091,.098,.62,slate)
  m.box([s*.91,.24,3.95],.012,.043,.39,white)
  // Formation stripes along the rear fuselage.
  line(m,body.slice(0,9).map(([f,y,w,h])=>[s*w*.65,y+h*.76,f]),.038,slate)
 }
 // Dorsal fairing running from cockpit into the tail.
 loft(m,[[-3.52,.66,.26,.2],[-1.6,.706,.395,.26],[.1,.746,.45,.307],
  [.98,.82,.477,.34],[1.86,.828,.533,.389],[2.6,.71,.46,.24]],slate)
 m.oval([0,1.035,.4],.233,.047,.45,seal)
 m.oval([0,1.061,.4],.208,.033,.411,haze)
 m.box([0,1.092,.42],.03,.013,.47,white)
 for(const s of both)m.box([s*.084,1.09,.344],.135,.015,.028,white)
}

function cockpit({batch}){
 const m=batch('matte'),glass=batch('smoke'),shine=batch('glass')
 const sill=[[1.37,.9,.374,.264],[1.83,.883,.497,.468],[2.52,.88,.56,.603],
  [3.19,.843,.589,.709],[3.82,.806,.573,.668],[4.43,.771,.511,.516],
  [5.08,.661,.366,.279],[5.59,.548,.18,.078],[5.77,.51,.02,.01]]
 const arc=([f,y,w,h])=>Array.from({length:25},(_,i)=>[w*cos(i*PI/24),y+h*sin(i*PI/24),f])
 glass.surface(sill.map(arc),0x405974)
 for(const i of [0,1,5,7])line(m,arc(sill[i]),.031,seal)
 for(const s of both){
  const edge=sill.map(([f,y,w])=>[s*w,y,f])
  line(m,edge,.047,seal)
  m.surface([edge,edge.map(([x,y,f])=>[x*1.12,y-.22,f])],dark)
  line(m,edge.map(([x,y,f])=>[x*1.12,y-.193,f]),.019,white)
  m.box([s*.573,.793,3.1],.02,.071,.33,0xffb92f)
 }
 m.oval([0,.868,3.26],.56,.14,1.58,carbon)
 m.box([0,1.146,2.66],.47,.57,.29,seal,-.2)
 m.box([0,1.35,2.61],.336,.177,.228,dark)
 m.oval([0,1.038,3.115],.322,.224,.177,0x515743)
 m.oval([0,1.291,3.214],.171,.189,.195,white)
 shine.oval([0,1.304,3.311],.159,.115,.146,0x171921)
 m.oval([0,1.228,3.4],.074,.076,.072,0x3a443f)
 for(const s of both){
  m.rod([s*.13,1.2,3.18],[s*.2,.97,3.27],.031,0x93876f)
  m.oval([s*.174,1.282,3.18],.028,.071,.067,dark)
 }
 m.oval([0,.91,4.31],.434,.188,.461,seal)
 glass.box([0,1.109,4.04],.226,.181,.012,0x77ceb7,-.26)
}

// Map chord and span fractions onto each wing's curved skin. Decals share
// that surface instead of floating on flat cards over the leading edges.
function foil(m,s,root,tip,tail=false){
 const [x0,f0,b0,y0,h0]=root,[x1,f1,b1,y1,h1]=tip
 function point(t,u,lift=0,side=1){
  const chord=mix(mix(f0,f1,t),mix(b0,b1,t),u)
  const thick=mix(h0,h1,t)*(.125+sqrt(Math.max(0,4*u*(1-u)))*(1.25-.58*u))
  return [s*mix(x0,x1,t),mix(y0,y1,t)+side*(thick+lift),chord]
 }
 const chords=[0,.015,.045,.1,.16,.26,.38,.52,.65,.74,.82,.91,1]
 const spans=[0,.19,.32,.53,.72,.86,1]
 for(const side of both){
  m.surface(spans.map(t=>chords.map(u=>point(t,u,0,side))),side>0?haze:light)
 }
 for(const t of [0,1])m.surface(both.map(side=>chords.map(u=>point(t,u,0,side))),slate)
 for(const u of [0,1])m.surface(both.map(side=>spans.map(t=>point(t,u,0,side))),slate)
 const across=(a,b,u,v,c,h=.006)=>m.surface([a,b].map(t=>[u,...chords.filter(x=>x>u&&x<v),v].map(q=>point(t,q,h))),c)
 for(const [u,v,c] of [[0,.044,light],[.044,.049,slate],[.16,.166,slate],[.74,.75,dark],[.751,1,slate],[.957,1,light]])across(0,1,u,v,c)
 for(const t of (tail?[.15,.7]:[.17,.32,.53,.72,.86]))across(t,t+.004,.055,.957,dark,.009)
 across(.78,1,0,1,navy,.012)
 across(.8,.95,0,1,white,.016)
 across(.818,.933,0,1,red,.02)
 if(tail)return
 // Norwegian tricolour roundels on both upper wings.
 const t=.592,u=.437,r=.43
 function circle(radius,h){
  return range(48,a=>{
   const dx=radius*cos(a*PI*2)/(x1-x0)
   const df=radius*sin(a*PI*2)
   const f=mix(mix(f0,f1,t),mix(b0,b1,t),u)+df
   const w=t+dx,front=mix(f0,f1,w)
   return point(w,(front-f)/(front-mix(b0,b1,w)),h)
  })
 }
 for(const [outer,inner,c] of [[1,.93,white],[.93,.697,navy],[.697,.474,white],[.474,0,red]]){
  m.surface([circle(outer*r,.018),circle(inner*r,.018)],c,true)
 }
 for(let i=0;i<7;i++){
  const t=.186+.044*i
  m.rod(point(t,.722,.011),point(t+.017,.722,.011),.009,light,.009,5)
 }
}

function planes({batch}){
 const m=batch('matte'),lamp=batch('lit')
 for(const s of both){
  foil(m,s,[.86,2.7,-2.39,.151,.179],[4.925,-.954,-2.17,.071,.044])
  m.rod([s*4.967,.074,-2.66],[s*4.967,.074,-.343],.084,slate,.084)
  m.rod([s*4.967,.074,-.343],[s*4.967,.074,-.068],.084,light,.015)
  m.box([s*4.998,.089,-1.6],.12,.166,1.71,light)
  lamp.oval([s*5.04,.114,-.79],.043,.063,.167,s>0?0x00ff96:0xff2541)
  m.rod([s*4.967,.074,-2.66],[s*4.967,.074,-2.92],.013,dark,.006)
  m.quad([s*.51,.29,-1.4],[s*.49,.24,-5.8],[s*.118,.945,-5.88],[s*.119,1.02,-2.34],slate)
 }
 const y0=.62,y1=3.47
 function fin(s,t,u,offset=0){
  return [s*(mix(.17,.05,t)+offset),mix(y0,y1,t),mix(mix(-2,-4.51,t),mix(-5.85,-6.08,t),u)]
 }
 for(const s of both){
  function paint(a,b,u,v,c,h=.008){
   m.quad(fin(s,a,u,h),fin(s,a,v,h),fin(s,b,v,h),fin(s,b,u,h),c)
  }
  paint(0,1,0,1,dark,0)
  paint(0,1,0,.05,light)
  paint(.18,.93,.696,.705,seal)
  paint(.18,.93,.706,.997,slate)
  paint(.855,.95,.003,1,white,.012)
  paint(.877,.931,.001,1,red,.017)
  // Flag on the stabilizer.
  paint(.52,.7,.17,.553,red,.014)
  paint(.52,.7,.26,.33,white,.019)
  paint(.58,.635,.17,.553,white,.019)
  paint(.52,.7,.278,.313,navy,.024)
  paint(.594,.621,.17,.553,navy,.024)
 }
 for(const u of [0,1])m.quad(fin(-1,0,u),fin(1,0,u),fin(1,1,u),fin(-1,1,u),slate)
 m.quad(fin(-1,1,0),fin(1,1,0),fin(1,1,1),fin(-1,1,1),navy)
 m.rod([0,y1,-6.15],[0,y1,-4.4],.063,navy)
 lamp.oval([0,y1,-6.13],.049,.046,.075,0xfff9ed)
}

function turbine({batch}){
 const m=batch('metal'),lining=batch('matte'),lit=batch('lit')
 const at=(a,r,f)=>[r*sin(a),.02+r*cos(a),f]
 loft(m,[[-4.86,.02,.744,.723],[-5.05,.02,.712,.698],[-5.26,.02,.677,.675],
  [-5.75,.02,.602,.6],[-6,.02,.563,.56]],seal)
 for(const [f,r,color] of [[-4.97,.734,steel],[-5.14,.719,dark],[-5.21,.69,light],[-5.98,.557,steel]]){
  hoop(m,[f,.02,r,r],color,.025)
 }
 const inc=2*PI/18
 for(let i=0;i<18;i++){
  const a=i*inc,b=a+inc*.91
  m.quad(at(a,.708,-5.22),at(b,.708,-5.22),at(b,.563,-6.043),at(a,.563,-6.043),i%2?0x827d80:steel)
  m.quad(at(a,.71,-5.226),at(b,.71,-5.226),at(b,.689,-5.372),at(a,.689,-5.372),light)
  m.quad(at(a,.563,-6.043),at(b,.563,-6.043),at(b,.505,-6.013),at(a,.505,-6.013),slate)
  lining.quad(at(a,.505,-6.013),at(b,.505,-6.013),at(b,.524,-5.266),at(a,.524,-5.266),carbon)
  lit.rod(at(a,.487,-5.919),at(b,.487,-5.919),.012,0xf47734,.012,5)
 }
 lining.rod([0,.02,-5.25],[0,.02,-5.35],.55,carbon,.55,36)
}

function exhaust(root){
 // Hollow translucent plume with a thin series of shock cells. The centre
 // is capped by a separate radial gradient inside the nozzle for chase view.
 const power={value:.38},time={value:0},boost={value:0}
 const vertexShader=`
 varying vec2 coord;
 void main(){
  coord=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
 function glow(geometry,source){
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
   uniforms:{power,time,boost},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   side:T.DoubleSide,forceSinglePass:true,vertexShader,fragmentShader:`
   uniform float power,time,boost;
   varying vec2 coord;
   void main(){
    ${source}
    #include <colorspace_fragment>
   }`
  }))
  mesh.position.set(0,.02,5.86)
  root.add(mesh)
  return mesh
 }
 glow(new T.CircleGeometry(.525,48),`
  float r=2.*length(coord-.5);
  float ring=pow(abs(sin(r*16.)),6.);
  vec3 c=mix(vec3(1.,.09,.012),vec3(1.,.9,.56),power*power);
  float intensity=(.26+.72*power+.18*ring)*(1.-smoothstep(.8,1.,r));
  gl_FragColor=vec4(c,intensity);
 `)
 const tube=new T.CylinderGeometry(.07,.45,1,36,1,true).translate(0,.5,0).rotateX(PI/2)
 const plume=glow(tube,`
  float t=coord.y;
  float cells=pow(abs(sin(t*(12.+8.*boost)-time*1.5)),4.);
  float noise=sin(time*65.+coord.x*94.2478+t*24.);
  float fade=(1.-t)*(1.-t)*smoothstep(.0,.06,t);
  vec3 c=mix(vec3(.33,.51,1.),vec3(1.,.36,.104),cells);
  c=mix(c,mix(vec3(.18,.46,1.),vec3(1.,.86,.64),cells),boost);
  gl_FragColor=vec4(c,fade*power*(.32+.24*cells+.065*noise+.42*boost));
 `)
 return (throttle,clock,afterburner)=>{
  boost.value=afterburner?1:0
  power.value=.16+.84*throttle
  time.value=clock
  plume.scale.z=.35+(3.95+4.5*boost.value+.09*sin(clock*51))*throttle**3
 }
}

export function jetModel(){
 const root=new T.Group(),build=builder()
 root.name='Fjord · single-engine jet'
 build(root,'Airframe',kit=>{
  fuselage(kit)
  cockpit(kit)
  planes(kit)
  turbine(kit)
 })
 const tails=both.map(s=>{
  const hinge=new T.Group()
  hinge.position.set(0,-.06,4.78)
  root.add(hinge)
  build(hinge,'Stabilator',({batch})=>foil(batch('matte'),s,
   [.906,1.82,-1.47,0,.102],[2.95,-.332,-1.586,-.184,.041],true))
  return hinge
 })
 // Mirrored skins and markings have opposite winding. The lighting normal
 // flips per fragment, but shadow bias is applied earlier, per vertex.
 // Keep the sample on the sunlit side on both wings and stabilators.
 const receivers=new Set()
 root.traverse(mesh=>{
  if(mesh.receiveShadow)receivers.add(mesh.material)
 })
 for(const mat of receivers){
  const prepare=mat.onBeforeCompile,key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-jet-shadow'
  mat.onBeforeCompile=function(shader,renderer){
   prepare.call(this,shader,renderer)
   coastalShadowReceiver(shader)
  }
 }
 const burn=exhaust(root)
 function update(throttle,bank,pitch,clock,afterburner){
  burn(throttle,clock,afterburner)
  tails[0].rotation.x=-.36*pitch+.092*bank
  tails[1].rotation.x=-.36*pitch-.092*bank
 }
 function dispose(){
  root.removeFromParent()
  const materials=new Set()
  root.traverse(o=>{
   if(o.isMesh){o.geometry.dispose();materials.add(o.material)}
  })
  for(const m of materials)m.dispose()
 }
 return {root,update,dispose}
}
