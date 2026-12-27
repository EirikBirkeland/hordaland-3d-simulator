import * as T from '../../vendor/three/three.module.js'
import {batch,crew} from './fleet.js'
import {shared,opticsGLSL} from '../fjord/optics.js'

const vert=`
attribute vec3 color,finish;
varying vec3 N,P,C,F;
varying float showAnimal;
void main(){
 showAnimal=1.;
 C=color;F=finish;
 N=mat3(modelMatrix)*normal;
 P=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const frag=shared+`
varying vec3 N,P,C,F;
${opticsGLSL}
void main(){
 vec3 diff=P-cameraPosition;
 float dist=length(diff);
 vec3 d=normalize(diff),n=normalize(N)*(gl_FrontFacing?1.:-1.);
 float rim=pow(1.-abs(dot(n,d)),3.);
 vec3 r=reflect(d,n);
 float shine=pow(max(0.,dot(r,sun)),mix(125.,9.,F.x));
 float sky=smoothstep(-.3,1.,r.y);
 float bounce=textureLod(field,r.xz*.43+P.xz*.007,2.5).r;
 float lit=sunlight(P,n)*weatherIncident(P)*day;
 float flake=textureLod(field,P.xz*.16+P.y*.11,0.).b-.5;
 float net=clamp(.82+caustics(dist)*.76,.13,2.2);
 float lamp=beam/(1.+.045*dist*dist);
 vec3 fill=vec3(.18,.31,.36)*day*(.98+.54*n.y)*weatherAmbient();
 vec3 light=fill+.094+lamp*.51+vec3(1.52,1.54,1.43)*max(0.,dot(n,sun))*lit*net;
 vec3 c=C*light*(1.+.08*flake);
 c+=C*(F.z*1.25);
 c+=vec3(.67,.89,.97)*(mix(.08,.36,F.y)*rim*(day+.12)+shine*lit*.52);
 c+=mix(vec3(.2,.46,.61),vec3(.77,.97,1.),sky)*day*(.04+.39*F.y)*(.45+bounce)*(1.-F.x)*sky;
 float alpha=1.;
 #ifdef WINDOW
  c=vec3(.14,.40,.46)*(.37+.68*sky)*(.25+day)+vec3(1.)*shine*lit;
  alpha=.085+.55*rim+.075*bounce*sky;
 #endif
 c.r*=exp(-dist*(.065-.050*clarity)*(1.-smoothstep(.95,1.,clarity)));
 c=mix(water(d),c,transmit(dist));
 if(fullPass<.5)c+=vec3(.32,.64,.61)*shafts(d,dist);
 gl_FragColor=vec4(c,alpha);
 #include <colorspace_fragment>
}`

const {cos,sin,min,max,abs,exp,atan2}=Math,{clamp}=T.MathUtils
const V=T.Vector3
export function vehicle(spec,uniforms){
 const {group:design,operator,width,length,height,seat,bounds}=crew(spec)
 const group=new T.Group(),pos=group.position
 const human=new Set()
 operator.traverse(m=>human.add(m))
 for(const {geometry,label} of batch(design,obj=>human.has(obj)?'pilot':obj.material.transparent?'window':'shell')){
  const glass=label==='window'
  const material=new T.ShaderMaterial({uniforms:{...uniforms,mode:{value:40}},
   fragmentShader:frag,vertexShader:vert,defines:glass?{WINDOW:1}:{},transparent:glass,
   side:glass?T.FrontSide:T.DoubleSide,depthWrite:!glass})
  const mesh=new T.Mesh(geometry,material)
  mesh.name=label;group.add(mesh)
 }
 const radius=max(-bounds.min.y,bounds.max.y)+.03
 const span=max(width*.5,bounds.max.z,-bounds.min.z)
 const eyes=new V().fromArray(seat).add(new V(0,.68,-.16))
 const velocity=new V(),aim=new V(),pivot=new V(),old=new V(),wish=new V(),v=new V(),test=new V(),dir=new V()
 const state={group,pos,spec,width,length,height,radius,heading:0,cockpit:false,zoom:1,orbit:0,
  velocity,place,step,dispose(){
   group.removeFromParent()
   for(const m of group.children){m.geometry.dispose();m.material.dispose()}
  }}
 // Probe the nose, tail, skids and wing tips. The vertical margin also
 // covers the small trim and heel corrections on the moving vehicle.
 function clearance(ground,p,angle){
  let y=ground.swimBed(p.x,p.z)+radius
  const c=cos(angle),s=sin(angle)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   if(!i&&!j)continue
   const x=i*width*(j ? .31 : .46),z=j*(j>0?bounds.max.z:-bounds.min.z)*(i ? .62 : .87)
   y=max(y,ground.swimBed(p.x+x*c-z*s,p.z+x*s+z*c)+radius*.71)
  }
  return y+.115
 }
 function place(location,angle,ground){
  pos.copy(location)
  velocity.set(0,0,0)
  state.heading=angle
  // For a tidepool or a steep ledge, launch from the nearest clear water.
  const [x0,z0,x1,z1]=ground.bounds??[-50,-50,50,50]
  const margin=span+.05
  let best=Infinity
  for(let ring=0;ring<=(ground.bounds?340:15);ring++){
   const n=ring?(ring>15?36:12):1
   for(let k=0;k<n;k++){
    const a=angle+k*2*Math.PI/n
    test.set(clamp(location.x+ring*sin(a),x0+margin,x1-margin),location.y,clamp(location.z-ring*cos(a),z0+margin,z1-margin))
    const bed=clearance(ground,test,angle)
    if(bed>-.14-radius)continue
    test.y=clamp(test.y,bed,-.14-radius)
    ground.caverns?.constrain(test,test,radius,ground.swimBed)
    const cost=test.distanceToSquared(location)
    if(test.y>-.1-radius||test.y<bed-.04||cost>=best)continue
    pos.copy(test);best=cost
   }
   if(best<(ring+1)**2)break
  }
  // A launch from the far inland limits may have no nearby open water.
  if(!Number.isFinite(best)&&ground.bounds)pos.set(0,-5,0)
  group.rotation.set(0,-angle,0,'YXZ')
 }
 function step(camera,angle,tilt,keys,dt,ground,speed=1){
  const axis=(a,b)=>+keys.has(a)-keys.has(b)
  const power=keys.has('ShiftLeft')||keys.has('ShiftRight')?1.67:1
  const yaw=atan2(sin(angle-state.heading),cos(angle-state.heading))
  const change=clamp(yaw,-dt*spec.turn,dt*spec.turn)
  const h=state.heading+change,c=cos(h),s=sin(h)
  const f=axis('KeyW','KeyS')*spec.speed*power,l=axis('KeyD','KeyA')*spec.speed*.6
  wish.set(s*f*cos(tilt)+c*l,axis('Space','KeyC')*spec.rise*power+sin(tilt)*f,-c*f*cos(tilt)+s*l)
  velocity.lerp(wish.multiplyScalar(speed),1-exp(-3.4*dt))
  old.copy(pos)
  pos.addScaledVector(velocity,dt)
  const [x0,z0,x1,z1]=ground.bounds??[-50,-50,50,50]
  const margin=span+.05
  pos.x=clamp(pos.x,x0+margin,x1-margin);pos.z=clamp(pos.z,z0+margin,z1-margin)
  const limit=clearance(ground,pos,h)
  if(limit>-.12-radius||limit>old.y+dt*1.6+.01){
   pos.x=old.x;pos.z=old.z
   velocity.x=velocity.z=0
   pos.y=max(old.y+dt*.9,pos.y)
  }
  state.heading=h
  pos.y=clamp(pos.y,min(-.12-radius,clearance(ground,pos,h)),-.12-radius)
  ground.caverns?.constrain(pos,old,radius,ground.swimBed)
  group.rotation.set(clamp(velocity.y*.036,-.1,.1),-h,-clamp(yaw*.2,-.085,.085),'YXZ')
  group.updateMatrixWorld(true)
  const inside=state.cockpit
  group.getObjectByName('pilot').visible=!inside
  if(inside){
   camera.position.copy(eyes).applyMatrix4(group.matrixWorld)
   camera.rotation.set(clamp(tilt,-1.1,1.1),-h,0,'YXZ')
  }else{
   const az=angle+state.orbit,elevation=clamp(.29-tilt*.78,-.65,1.24)
   const distance=max(4.25,length*1.36,width*1.42)*max(1,.96/camera.aspect)/state.zoom
   dir.set(-sin(az)*cos(elevation),sin(elevation),cos(az)*cos(elevation))
   pivot.copy(pos);pivot.y+=height*.12
   // Keep an unobstructed line to the vehicle on the inside of a turn.
   let lift=0
   for(let i=1;i<=14;i++){
    const a=distance*i/14
    v.copy(pivot).addScaledVector(dir,a)
    lift=max(lift,(ground.swimBed(v.x,v.z)+.13-v.y)*14/i)
   }
   const dest=camera.position.copy(pivot).addScaledVector(dir,distance)
   dest.y+=lift
   dest.x=clamp(dest.x,x0+.1,x1-.1);dest.z=clamp(dest.z,z0+.1,z1-.1)
   dest.y=clamp(dest.y,ground.swimBed(dest.x,dest.z)+.18,-.15)
   ground.caverns?.constrain(dest,pivot,.16,ground.swimBed)
   aim.copy(pos).addScaledVector(dir,-.38)
   aim.y+=height*.18+tilt*.55
   camera.lookAt(aim)
  }
  camera.updateMatrixWorld()
 }
 return state
}
