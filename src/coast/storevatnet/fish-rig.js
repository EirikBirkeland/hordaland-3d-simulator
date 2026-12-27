import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,PI,abs,min,max,sqrt,floor}=Math
const tau=PI*2
// Bend all surfaces together. Each section yaws with the local tangent.
// Shorten the longitudinal projection as the caudal fin sweeps to either side.
const poses=6
export function geometry(points,index){
 function form(phase){
  const xyz=[]
  for(const [s,x,y,fan=0] of points){
   if(phase==null){xyz.push(x,y,.5-s);continue}
   const u=max(0,s-.25),amp=.18*u*u,angle=phase-7.8*u
   const wave=amp*sin(angle)+(.25-s)*.026*sin(phase+.55)
   const slope=.36*u*sin(angle)-7.8*amp*cos(angle)-.026*sin(phase+.55)
   const c=1/sqrt(1+slope*slope)
   const tuck=.016*fan*cos(phase-1)
   xyz.push(wave+x*c+tuck,y-.33*abs(fan)*.016*sin(phase-1),.5-s+x*slope*c+.077*u**4)
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.computeVertexNormals()
  return g
 }
 const g=form(),targets=Array.from({length:poses},(_,i)=>form(i*tau/poses))
 for(const k of ['position','normal'])g.morphAttributes[k]=targets.map(t=>t.attributes[k])
 g.boundingSphere=new T.Sphere(new T.Vector3(),.53)
 return g
}

export function swimmer(name,parts){
 const root=new T.Group()
 root.name=name
 const meshes=parts.map(([g,m])=>new T.Mesh(g,m))
 root.add(...meshes)
 let last,beat=0
 function animate(time,speed=0,phase=0){
  const pace=min(5,max(0,speed))
  // Integrate cadence so a sudden sprint never jumps the tail between poses.
  if(last!=null)beat=(beat+max(0,time-last)*(.52+1.08*pace))%1
  last=time
  const amp=.14+.86*(1-Math.exp(-.84*pace))
  const step=(beat+phase/tau)*poses,i=floor(step),t=step-i,q=t*t,r=t*q
  const k=(i%poses+poses)%poses
  for(const mesh of meshes){
   const w=mesh.morphTargetInfluences
   w.fill(0)
   w[(k+poses-1)%poses]=.5*amp*(-t+2*q-r)
   w[k]=.5*amp*(2-5*q+3*r)
   w[(k+1)%poses]=.5*amp*(t+4*q-3*r)
   w[(k+2)%poses]=.5*amp*(-q+r)
  }
 }
 return {root,animate}
}
