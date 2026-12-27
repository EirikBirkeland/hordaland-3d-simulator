import * as T from '../../vendor/three/three.module.js'
import {random} from '../sites.js'
import {currentGLSL} from './current.js'

const slots=18, particles=56, lifetime=3.8
const vertexShader=currentGLSL+`
uniform float now,day,clarity,beam;
uniform float weatherDirect,weatherDiffuse,weatherBlue,weatherVisibility;
uniform vec3 tint,sun,gaze;
attribute vec4 origin,seed;
attribute vec3 kick;
attribute float amount;
varying vec4 pigment;
varying vec2 corner,offset;
varying float grain,height;
void main(){
 // Fine sediment rolls up in the wake. Heavier grains fall out on short arcs.
 grain=step(20.,mod(float(gl_InstanceID),${particles}.));
 float age=now-origin.w-.09*seed.w*seed.w;
 float life=mix(2.1+1.6*seed.z,.36+.61*seed.z,grain);
 if(age<0. || age>=life){
  gl_Position=vec4(2.,2.,2.,1.);
  return;
 }
 float u=age/life;
 // Fin margins and thrusters impart horizontal momentum. Keep their
 // launch width independent of opacity so a broad wash can be faint.
 float size=kick.z>0.?kick.z:.39+.61*amount;
 float theta=seed.x*6.2831853+origin.w;
 vec2 radial=vec2(cos(theta),sin(theta));
 float roll=4.4*(1.-exp(-age*1.35))+seed.w;
 float spread=(.045+.36*(1.-exp(-age*4.1)))*sqrt(seed.y);
 float lift=mix((.075+.22*seed.z)*(1.-exp(-age*3.))*(1.-u*u),
                (.04+.135*seed.z)*4.*u*(1.-u),grain);
 float curl=.058*(1.-grain)*smoothstep(0.,.45,age);
 vec3 p=origin.xyz;
 p.xz+=size*(radial*(spread+curl*sin(roll))+radial.yx*vec2(-1.,1.)*curl*sin(roll+theta*3.));
 p.xz+=kick.xy*(.62+.73*seed.z)*(1.-exp(-age*9.));
 p.y+=.009+size*(lift-curl*cos(roll));
 // Integrate the oscillating surge over the puff's actual lifetime.
 vec3 drift=currentAt(origin.xyz,origin.w+.211325*age)+currentAt(origin.xyz,origin.w+.788675*age);
 p+=age*mix(.5,.16,grain)*drift;

 vec3 delta=p-cameraPosition;
 float dist=max(.001,length(delta));
 if(dist>=11. || dist<=.14){
  gl_Position=vec4(2.,2.,2.,1.);
  return;
 }
 vec3 dir=delta/dist;
 float fade=smoothstep(0.,.065,age)*(1.-smoothstep(.08+grain*.49,1.,u));
 fade*=smoothstep(.14,.55,dist)*(1.-smoothstep(6.,11.,dist));
 float alpha=mix(.16,.62,grain)*sqrt(amount)*fade*(1.-smoothstep(.94,1.,clarity));
 float shallow=exp(.065*min(0.,p.y));
 float torch=beam*smoothstep(.79,.994,dot(dir,gaze))/(1.+.078*dist*dist);
 vec3 ambient=vec3(1.,1.,weatherBlue)*weatherDiffuse;
 vec3 sky=vec3(.48,.85,1.)*(day*.52)*ambient;
 vec3 key=mix(vec3(.20,.34,.46),vec3(1.25,1.35,1.02),shallow)*max(0.,sun.y)*.58*weatherDirect;
 vec3 sand=mix(vec3(.23,.198,.136),vec3(.58,.51,.36),seed.w);
 vec3 rgb=sand*(sky+key+vec3(.058,.088,.145)+torch*vec3(1.94,1.87,1.75));
 float path=dist*(1.-smoothstep(.95,1.,clarity));
 rgb.r*=exp(-path*(.078-.057*clarity));
 float visibility=exp(-path*(mix(.155,.024,clarity)+.024*(1.-day))/weatherVisibility);
 float h=clamp(.25+dir.y*.95,0.,1.);
 vec3 haze=mix(vec3(.001,.013,.032),tint*ambient,day)*(.40+1.15*h+1.6*h*h);
 pigment=vec4(mix(haze,rgb,visibility),alpha);

 float radius=size*mix((.082+.24*sqrt(u))*(.8+.48*seed.w),.002+.0028*seed.w,grain);
 vec2 xy=position.xy*radius;
 xy.y*=mix(.55+.45*abs(viewMatrix[1].z),1.,grain);
 height=p.y-origin.y+dot(viewMatrix[1].xy,xy);
 corner=position.xy;
 offset=seed.xw+vec2(-.023,.035)*age;
 vec4 v=viewMatrix*vec4(p,1.);
 v.xy+=xy;
 gl_Position=projectionMatrix*v;
}`

const fragmentShader=`
uniform sampler2D field;
varying vec4 pigment;
varying vec2 corner,offset;
varying float grain,height;
void main(){
 float r2=dot(corner,corner);
 float density=1.-smoothstep(.08,.95,r2);
 if(grain<.5){
  float swirl=texture2D(field,offset+.16*corner).r-.5;
  vec3 detail=texture2D(field,offset.yx+.29*corner+.24*swirl).rgb;
  float body=max(0.,1.-r2+swirl*.56);
  density=body*body*clamp(.5+1.25*swirl+.75*detail.r+.32*detail.b,.06,1.6);
  density*=smoothstep(-.025,.045,height)*(1.-smoothstep(.72,1.,r2));
 }
 gl_FragColor=vec4(pigment.rgb,pigment.a*density);
 #include <colorspace_fragment>
}`

export function silt(water){
 const group=new T.Group(),geometry=new T.InstancedBufferGeometry()
 const rng=random(1739),now={value:0}
 // A single quad draw. Each launch occupies one reusable slot shared by 56 sprites.
 const origin=new T.InstancedBufferAttribute(new Float32Array(slots*4),4,false,particles)
 const kick=new T.InstancedBufferAttribute(new Float32Array(slots*3),3,false,particles)
 const amount=new T.InstancedBufferAttribute(new Float32Array(slots),1,false,particles)
 const seed=Float32Array.from({length:slots*particles*4},rng)
 geometry.setIndex([0,1,2,0,2,3])
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 geometry.setAttribute('origin',origin.setUsage(T.DynamicDrawUsage))
 geometry.setAttribute('kick',kick.setUsage(T.DynamicDrawUsage))
 geometry.setAttribute('amount',amount.setUsage(T.DynamicDrawUsage))
 geometry.setAttribute('seed',new T.InstancedBufferAttribute(seed,4))
 geometry.instanceCount=0
 const material=new T.ShaderMaterial({uniforms:{...water.uniforms,now},vertexShader,fragmentShader,
  transparent:true,depthWrite:false})
 const mesh=new T.Mesh(geometry,material)
 mesh.frustumCulled=false
 group.add(mesh)
 group.visible=false
 let next=0,until=0
 function emit(x,y,z,power=1,dx=0,dz=0,width=0){
  if(!(power>0))return
  origin.setXYZW(next,x,y,z,now.value)
  kick.setXYZ(next,dx,dz,width)
  amount.setX(next,Math.min(power,1))
  origin.needsUpdate=amount.needsUpdate=kick.needsUpdate=true
  next=(next+1)%slots
  geometry.instanceCount=Math.min(geometry.instanceCount+particles,slots*particles)
  group.visible=true
  until=now.value+lifetime
 }
 function update(t){
  if(t<now.value || t>=until){
   group.visible=false
   geometry.instanceCount=next=0
  }
  now.value=t
 }
 function dispose(){
  group.removeFromParent()
  group.clear()
  geometry.dispose()
  material.dispose()
 }
 return {group,emit,update,dispose}
}

export function softBottom(site,bed,x,z){
 const h=site.floor(x,z)
 if(bed(x,z)>h+.012||site.normal(x,z).y<.79)return null
 return h
}

// Bottom fish already disturb sediment when they dig. Sample tail and leg
// wakes separately, on a fixed cadence, so fast passes can lift fine sand
// without tying the behaviour of animals to the viewer or the frame rate.
export function wakes(site,ground,animals,dust){
 let next=0,previous=null,finKick=0
 const cooldown=new WeakMap()
 return function stir(t,eye,diver,vehicleRadius=0){
  if(!diver||vehicleRadius>0)previous=null
  if(t<next)return
  next=t+.125
  if(diver&&vehicleRadius<=0){
   if(previous&&finKick<t){
    const dx=diver.x-previous.x,dz=diver.z-previous.z,d=Math.hypot(dx,dz)
    if(d>.10&&d<1.75){
     const x=diver.x-.58*dx/d,z=diver.z-.58*dz/d
     const y=softBottom(site,ground.swimBed??ground.bed,x,z)
     if(y!==null&&diver.y>y&&diver.y-y<.87){
      dust.emit(x,y,z,Math.min(.9,.25+d)*(.98-diver.y+y))
      finKick=t+.41
     }
    }
   }
   if(!previous)previous=diver.clone()
   else previous.copy(diver)
  }
  if(!eye)return
  for(const a of animals){
   if(a.absent||a.dead||a.length<.15||a.length>2.7||a.pos.distanceToSquared(eye)>81||
      (cooldown.get(a)??0)>t)continue
   const speed=Math.hypot(a.vel.x,a.vel.z)
   const threshold=a.profile.style?Math.max(.28,a.profile.cruise*1.1):.088
   if(speed<threshold)continue
   const tail=.36*a.length/speed,x=a.pos.x-tail*a.vel.x,z=a.pos.z-tail*a.vel.z
   const low=.064+.39*a.length,gap=a.pos.y-site.floor(x,z)
   if(gap>low||gap<-.06)continue
   const y=softBottom(site,ground.bed,x,z)
   if(y===null)continue
   const amount=Math.min(.83,.62*(speed-threshold)+.13)*Math.min(1,1-gap/low)
   if(amount<.04)continue
   dust.emit(x,y,z,amount)
   cooldown.set(a,t+.45+.38*(a.seed??.6))
  }
 }
}
