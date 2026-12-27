import {MathUtils} from '../../../vendor/three/three.module.js'

const {sin,cos,sqrt,min,max,abs}=Math
const {clamp,smoothstep}=MathUtils

// Use the closest points on both spines. A small animal can be alongside
// the flukes of a turning whale while their centres are still far apart.
function avoid(a,b,dx,dy,dz,fx,fz,ax,ay,az,out,vehicleRadius=0){
  const L=a.length, B=b?b.length:0, half=.41*L, other=.41*B
  const threat=b&&a.profile.predators.includes(b.id)
  const contact=.11*(L+B)+.12+vehicleRadius
  const margin=b ? .18*(L+B)+.22+(threat?B*.65:0) : a.profile.alert*(.88+.24*a.seed)
  if(margin<=0)return
  const radius=contact+margin
  const vx=b?b.vel.x-a.vel.x:0, vy=b?b.vel.y-a.vel.y:0, vz=b?b.vel.z-a.vel.z:0
  const vv=vx*vx+vy*vy+vz*vz
  const horizon=min(2.4,.56+.21*L+.11*B)
  const reach=radius+half+other+horizon*sqrt(vv)
  if(dx*dx+dy*dy+dz*dz>reach*reach)return
  const cp=b?cos(b.pitch):0
  const bx=b?cp*cos(b.heading):0, by=b?sin(b.pitch):0, bz=b?-cp*sin(b.heading):0
  const dot=ax*bx+ay*by+az*bz
  const future=clamp(-(vx*dx+vy*dy+vz*dz)/max(.001,vv),0,horizon)
  let pressure=0,x=0,y=0,z=0
  // Also check the predicted close pass, with less weight at longer times.
  const samples=future>.02?2:1
  for(let sample=0;sample<samples;sample++){
    const t=sample*future, rx=dx+t*vx, ry=dy+t*vy, rz=dz+t*vz
    const u=ax*rx+ay*ry+az*rz, v=bx*rx+by*ry+bz*rz
    const along=clamp((u-dot*v)/max(1e-6,1-dot*dot),-half,half)
    const sb=clamp(dot*along-v,-other,other)
    const sa=clamp(u+dot*sb,-half,half)
    const px=rx+sb*bx-sa*ax, py=ry+sb*by-sa*ay, pz=rz+sb*bz-sa*az
    const d=sqrt(px*px+py*py+pz*pz)
    const w=(1-smoothstep(d,contact,radius))*(1-.38*t/horizon)
    if(w<=pressure)continue
    const scale=1/max(d,contact*.42)
    pressure=w
    x=px*scale;y=py*scale;z=pz*scale
  }
  if(!pressure)return
  if(!b)out.fear=pressure
  // Turn out of a direct approach instead of reversing. Head-on pairs
  // both veer to starboard. Parallel swimmers yield on opposite sides.
  const side=fx*z-fz*x, cross=fx*dz-fz*dx
  let bias=1
  if(abs(cross)>.02)bias=-Math.sign(cross)
  else if(!b || dot>.5)bias=a.seed<(b?.seed??.5)?-1:1
  const ahead=smoothstep(fx*dx+fz*dz,-half,0)
  const turn=ahead*bias*max(0,1-abs(side)*2)*(.78-.56*abs(y))
  const weight=b?clamp(2*B/(L+B),.22,1.35):1
  const gain=pressure*weight*(b?2.45:2.9)
  out.x-=gain*(x+turn*fz)
  out.z-=gain*(z-turn*fx)
  out.y-=gain*(.6+.09*L)*(y+(b?0:.24))
}

export function pod(a,predators,diver,out,vehicleRadius=0){
  const p=a.pos, fx=cos(a.heading), fz=-sin(a.heading), cp=cos(a.pitch)
  const ax=cp*fx, ay=sin(a.pitch), az=cp*fz
  out.x=out.y=out.z=out.fear=0
  if(diver)avoid(a,null,diver.x-p.x,diver.y-p.y,diver.z-p.z,fx,fz,ax,ay,az,out,vehicleRadius)
  const social=a.schoolId>=0 && (a.profile.style===1 || a.profile.style===2)
  let sx=0,sy=0,sz=0,sum=0
  for(let i=0;i<predators.length;i++){
    const b=predators[i]
    if(b===a || b.absent || b.dead || b.alive===false)continue
    const x=b.pos.x-p.x,y=b.pos.y-p.y,z=b.pos.z-p.z
    avoid(a,b,x,y,z,fx,fz,ax,ay,az,out)
    if(!social || a.schoolId!==b.schoolId || a.id!==b.id)continue
    const span=.5*(a.length+b.length)
    const d=sqrt(x*x+y*y+z*z), range=8+4*span
    // Favour companions ahead. Match their course inside a loose
    // formation and close the gap only beyond personal swimming space.
    const w=(1-smoothstep(d,range,range*1.8))*(.76+.24*(fx*x+fz*z)/max(.01,d))
    const gather=.92*smoothstep(d,span*(.98+.4*a.seed),span*3.6)/max(.01,d)
    const align=.44/max(.1,b.speed)
    sx+=w*(gather*x+align*b.vel.x)
    sz+=w*(gather*z+align*b.vel.z)
    sy+=w*clamp(.23*y+.32*b.vel.y,-1.2,1.2)
    sum+=w
  }
  const k=(1-.85*out.fear)/max(.8,sum)
  out.x+=k*sx;out.y+=k*sy;out.z+=k*sz
  return out
}
