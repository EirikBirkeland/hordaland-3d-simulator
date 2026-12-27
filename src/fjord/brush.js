import * as T from '../../vendor/three/three.module.js'
import {presenceAt} from './contacts.js'

const {abs,ceil,cos,exp,floor,hypot,max,min,sin,sqrt}=Math
// Keep a moving window onto a fixed lattice. Even as the camera moves,
// a blade samples the same eight neighbours in both the sun and colour pass.
const n=64,ppm=6,half=n/2-1,mask=n-1
const windows=new WeakMap()

export function brushUniforms(){
 const map=new T.Data3DTexture(new Uint8Array(4*n**3).fill(128),n,n,n)
 map.minFilter=map.magFilter=T.LinearFilter
 map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping
 map.needsUpdate=true
 windows.set(map,{cells:new Map(),previous:new T.Vector3(),velocity:new T.Vector3(),last:-Infinity})
 return {brushField:{value:map},brushArea:{value:new T.Vector4(0,0,0,0)}}
}

// Stamp a soft capsule, following the fish's actual heading and pitch.
// Pressure separates leaves on either flank. Drag carries them forward as
// the body passes, including leaves lying directly on the centre line.
function press(cells,area,p,v,ux,uy,uz,span,radius,height,strength){
 const r=.22+1.8*min(radius,1.1),h=.22+1.8*min(height,1.1)
 const rx=r+abs(ux)*span,ry=h+abs(uy)*span,rz=r+abs(uz)*span
 const bound=half/ppm
 if(abs(p.x-area.x)>bound+rx||abs(p.y-area.y)>bound+ry||abs(p.z-area.z)>bound+rz)return
 const x0=ceil(ppm*max(area.x-bound,p.x-rx)),x1=floor(ppm*min(area.x+bound,p.x+rx))
 const y0=ceil(ppm*max(area.y-bound,p.y-ry)),y1=floor(ppm*min(area.y+bound,p.y+ry))
 const z0=ceil(ppm*max(area.z-bound,p.z-rz)),z1=floor(ppm*min(area.z+bound,p.z+rz))
 const vx=v?.x??0,vy=v?.y??0,vz=v?.z??0,drag=.29*r/(.44+hypot(vx,vy,vz))
 const invR=1/(r*r),invH=1/(h*h)
 for(let k=z0;k<=z1;k++)for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
  const dx=i/ppm-p.x,dy=j/ppm-p.y,dz=k/ppm-p.z
  const along=min(span,max(-span,dx*ux+dy*uy+dz*uz))
  const x=dx-along*ux,y=dy-along*uy,z=dz-along*uz
  const w=1-(x*x+z*z)*invR-y*y*invH
  if(w<=0)continue
  const key=(i&mask)+n*((j&mask)+n*(k&mask))
  let c=cells.get(key)
  // A slot on the far edge may still be settling as it wraps into view.
  if(!c||i!==c.i||j!==c.j||k!==c.k){
   c={i,j,k,key,x:0,y:0,z:0,vx:0,vy:0,vz:0,tx:0,ty:0,tz:0}
   cells.set(key,c)
  }
  const gain=w*w*strength
  c.tx+=(x+drag*vx)*gain
  c.ty+=(y+drag*vy)*gain*.62
  c.tz+=(z+drag*vz)*gain
 }
}

// Exact damped spring over one clock interval. Rapid loading followed
// by a slower buoyant recovery, with a small overshoot on release.
function spring(dt,decay,frequency){
 const e=exp(-decay*dt),a=e*cos(frequency*dt),b=e*sin(frequency*dt)/frequency
 return {xx:a+decay*b,xv:b,vx:-(decay*decay+frequency*frequency)*b,vv:a-decay*b}
}

function settle(cells,area,data,dt){
 const load=spring(dt,14,9),release=spring(dt,4.4,5)
 const ax=area.x*ppm,ay=area.y*ppm,az=area.z*ppm
 let changed=false
 for(const c of cells.values()){
  const contact=c.tx||c.ty||c.tz
  const {xx,xv,vx,vv}=contact?load:release
  const dx=c.x-c.tx,dy=c.y-c.ty,dz=c.z-c.tz
  c.x=c.tx+xx*dx+xv*c.vx
  c.y=c.ty+xx*dy+xv*c.vy
  c.z=c.tz+xx*dz+xv*c.vz
  c.vx=vx*dx+vv*c.vx
  c.vy=vx*dy+vv*c.vy
  c.vz=vx*dz+vv*c.vz
  c.tx=c.ty=c.tz=0
  const offset=4*c.key,magnitude=c.x*c.x+c.y*c.y+c.z*c.z
  if(abs(c.i-ax)>half||abs(c.j-ay)>half||abs(c.k-az)>half||
     (!contact&&magnitude<.000001&&c.vx*c.vx+c.vy*c.vy+c.vz*c.vz<.0001)){
   cells.delete(c.key)
   if(data[offset]===128&&data[offset+1]===128&&data[offset+2]===128)continue
   data.fill(128,offset,offset+4)
   changed=true
   continue
  }
  // Smoothly saturate overlapping wakes. One byte step is 5 mm.
  const gain=200/sqrt(1+2.5*magnitude)
  const x=floor(128.5+c.x*gain),y=floor(128.5+c.y*gain),z=floor(128.5+c.z*gain)
  if(x===data[offset]&&y===data[offset+1]&&z===data[offset+2])continue
  data[offset]=x
  data[offset+1]=y
  data[offset+2]=z
  changed=true
 }
 return changed
}

export function updateBrush(uniforms,items,camera,clock,diver=null,radius=.28,vehicle=null){
 const map=uniforms.brushField.value,area=uniforms.brushArea.value
 const state=windows.get(map),{cells,velocity,previous}=state
 const body=vehicle?.pos??diver,eye=body??camera.position
 if(clock===state.last&&state.items===items)return
 let dt=clock-state.last
 const data=map.image.data
 let cleared=false
 if(dt<=0||dt>3){
  cleared=cells.size>0
  cells.clear()
  if(cleared)data.fill(128)
  state.moving=false
  dt=2
 }
 state.last=clock
 state.items=items
 area.set(eye.x,eye.y,eye.z,0)
 // The camera merely bounds work. Only a physical body applies pressure.
 if(body){
  velocity.set(0,0,0)
  if(state.moving&&previous.distanceToSquared(body)<1)velocity.subVectors(body,previous).divideScalar(dt)
  previous.copy(body)
  if(vehicle){
   const {heading,width,length,height}=vehicle
   press(cells,area,body,velocity,sin(heading),0,-cos(heading),max(0,(length-width)*.5),width*.5,height*.5,1.35)
  }else{
   press(cells,area,body,velocity,0,1,0,.6*radius,radius,radius,1.23)
  }
 }
 state.moving=!!body
 for(const a of items){
  if(!(a.awake||a.pilot||a.move)||a.kind==='kelp'||a.kind==='wrack'||
     a.dead||a.absent||a.alive===false||a.visibility===0)continue
  const L=a.length??a.size*(a.scale??1)
  if(!(L>0)||a.pos.distanceToSquared(eye)>(9.2+L)**2)continue
  const presence=presenceAt(a,clock)*(1-(a.sandCover??Number(!!a.buried)))
  if(presence<=0)continue
  const style=a.profile?.style,jelly=a.kind==='jelly'||a.kind==='medusa'
  const broad=style==='ray'||style==='flat'||style==='angler'||style==null
  const r=L*(jelly?.45:broad?.32:.16)
  const span=max(0,.48*L-r),m=a.mat?.elements
  const scale=m?1/(hypot(m[0],m[1],m[2])||1):1
  const strength=presence*(jelly?.43:1.12)*L/(L+.14)
  press(cells,area,a.pos,a.vel,m?m[0]*scale:1,m?m[1]*scale:0,m?m[2]*scale:0,span,r,broad?.64*r:r,strength)
 }
 if((cells.size&&settle(cells,area,data,dt))||cleared)map.needsUpdate=true
 area.w=cells.size?(half-1)/ppm:0
}

export const brushGLSL=`
uniform highp sampler3D brushField;
uniform vec4 brushArea;
vec3 brushAt(vec3 world){
 vec3 edge=abs(world-brushArea.xyz);
 float d=max(max(edge.x,edge.y),edge.z);
 if(d>=brushArea.w)return vec3(0.);
 vec3 uvw=(world*${ppm}.+.5)/${n}.;
 vec3 displacement=(texture(brushField,uvw).rgb*255.-128.)*.005;
 return displacement*(1.-smoothstep(brushArea.w-1.,brushArea.w,d));
}
`
