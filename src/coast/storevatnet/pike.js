import * as T from '../../../vendor/three/three.module.js'
import {pikeModel} from './pike-model.js'

const {sin,cos,atan2,exp,min,max,abs,PI}=Math
const {clamp}=T.MathUtils
const angle=a=>atan2(sin(a),cos(a))

// One fictional resident, tied to the island's south shelf. Find a patch
// that has water on both sides of the fish even when it turns broadside.
function territory(lake){
 let best=Infinity,home
 for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
  const x=16413+i,z=-3493+j,d=lake.depth(x,z)
  if(d<1.5||d>6)continue
  let shallow=d
  for(let k=0;k<8;k++){
   const a=k*PI/4
   shallow=min(shallow,lake.depth(x+2*sin(a),z+2*cos(a)))
  }
  const score=.018*(i*i+j*j)+abs(d-2.45)+6*max(0,1.65-shallow)
  if(score<best){
   home=new T.Vector3(x,lake.level-d+.77,z)
   best=score
  }
 }
 return home
}

export function pike(lake,shoal){
 const home=territory(lake)
 if(!home)return
 const {root,animate}=pikeModel(),p=root.position
 const level=lake.level,size=.94
 root.scale.setScalar(size)
 root.visible=false
 lake.root.add(root)
 p.copy(home)
 const goal=new T.Vector3(),strike=new T.Vector3()
 let t=0,yaw=1.19,pitch=.035,speed=0,burst=0,cooldown=5,watch=4,turn=yaw
 function bed(x,z){
  return max(level-lake.depth(x,z),lake.rockTop?.(x,z)??-Infinity)
 }
 function floor(x,z,a){
  const u=.51*sin(a),v=.51*cos(a)
  return max(bed(x,z),bed(x+u,z+v),bed(x-u,z-v))+.23
 }
 // Move the viewpoint to the fish, never the fish to the viewer. Choose
 // the clearer side and leave an unobstructed sight line over the bottom.
 function lookout(spot){
  let best=-Infinity,view=spot
  for(const offset of [1.23,-1.23,1.62,-1.62,.85,-.85,2.1,-2.1]){
   const dx=1.56*sin(yaw+offset),dz=1.56*cos(yaw+offset)
   const x=p.x+dx,z=p.z+dz
   const y=min(level-.22,max(p.y+.11,bed(x,z)+.28))
   let gap=y-bed(x,z)
   for(let k=.25;k<1;k+=.25)gap=min(gap,p.y+(y-p.y)*k-bed(p.x+dx*k,p.z+dz*k))
   const score=min(gap,.32)-.055*abs(abs(offset)-1.23)
   if(score<=best)continue
   best=score
   view={...spot,x,y,z,heading:atan2(-dx,dz)*180/PI,tilt:atan2(p.y-y,1.56)*180/PI}
  }
  return view
 }
 function swim(dt,visitor){
  t+=dt
  const range=p.distanceTo(home)
  const startle=visitor&&p.distanceToSquared(visitor)<.88**2
  // Hold almost still, align on a passing parr, then commit to a short
  // straight burst. A missed strike overshoots rather than tracking prey.
  let target,nearest=3.1**2
  if(t>=burst&&range<3.5)for(const f of shoal){
   if(!f.active||!f.juvenile)continue
   const d=p.distanceToSquared(f.pos)
   if(d<nearest&&abs(f.pos.y-p.y)<.89){nearest=d;target=f.pos}
  }
  if(startle&&t>=burst){
   strike.subVectors(p,visitor)
   strike.y=-.09
   strike.normalize().multiplyScalar(2.4).add(p)
   burst=t+.82;cooldown=t+7
  }
  if(t<burst)goal.copy(strike)
  else if(target){
   goal.copy(target)
   const delta=angle(atan2(goal.x-p.x,goal.z-p.z)-yaw)
   if(t>cooldown&&abs(delta)<.17&&nearest<2.25**2){
    strike.subVectors(goal,p).normalize().multiplyScalar(2.75).add(p)
    burst=t+.64;cooldown=t+10
   }
  }else if(range>1.7)goal.copy(home)
  else{
   if(t>watch){
    turn=yaw+1.12*sin(.82*t)
    watch=t+4+2*cos(.53*t)
   }
   goal.set(p.x+sin(turn),home.y+.08*sin(t*.53),p.z+cos(turn))
  }
  const dash=t<burst
  let course=atan2(goal.x-p.x,goal.z-p.z)
  let pace=dash?3.65:range>1.7?.42:target?.13:.021+.018*sin(t*.82)
  const look=.78+.46*speed
  const ahead=a=>bed(p.x+look*sin(a),p.z+look*cos(a))
  if(ahead(yaw)>p.y-.18){
   const left=ahead(yaw-1.3),right=ahead(yaw+1.3)
   course=yaw+(left<right?-1.72:1.72)
   turn=course;burst=0;pace=.085
  }
  const diff=angle(course-yaw),limit=dash?4.5:range>1.7?1.46:.64
  const steer=clamp(diff*3,-limit,limit)
  const a=yaw+steer*dt
  speed+=(pace*max(0,cos(diff))-speed)*(1-exp(-dt*(dash?10:4)))
  const move=dt*speed,x=p.x+move*sin(a),z=p.z+move*cos(a)
  const low=floor(x,z,a),high=level-.28
  const rise=clamp(goal.y-p.y,-.42,.42)
  pitch+=(rise*.54+.03-pitch)*(1-exp(-dt*3))
  if(low<high&&low<p.y+.09){
   p.set(x,clamp(p.y+rise*dt*(dash?2.5:.48),low,high),z)
   yaw=a
  }else{
   speed=0;burst=0;turn=yaw+PI*.7
   p.y=min(high,p.y+dt*.48)
  }
  root.rotation.set(-pitch,yaw,-steer*.044,'YXZ')
  animate(t,speed/size)
 }
 function update({camera,dt=0,paused,diving,motorcycle}){
  root.visible=!motorcycle&&p.distanceToSquared(camera.position)<26**2
  if(!root.visible)return
  swim(paused?0:min(.08,dt),diving?camera.position:null)
 }
 return {update,lookout,home,position:p}
}
