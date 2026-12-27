import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {troutModel} from './trout-model.js'

const {sin,cos,atan2,hypot,abs,exp,min,max,PI}=Math
const clamp=T.MathUtils.clamp,turn=2*PI

// Illustrative residents. The larger fish patrol separate beats. Parr stay
// on the shelves, where they can break away from the path of a passing adult.
const lengths=[.43,.28,.17,.14,.34,.24,.19,.32,.16,.38]

export function trout(lake){
 const {depth,level}=lake,fish=[],rand=random(26113)
 const group=new T.Group(),gaze=new T.Vector3(),last=new T.Vector3()
 group.name='Storevatnet · Salmo trutta'
 group.visible=false
 lake.root.add(group)
 let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
 for(const [x,z] of lake.points){
  west=min(west,x);east=max(east,x);north=min(north,z);south=max(south,z)
 }
 let elapsed=0,nextRise=0,wasUnder=false
 const stations=[]
 // Find a feeding shelf near each landmark, whether its map marker is
 // on dry land or in the water. Keep it in place between visits.
 function station(site){
  let best=Infinity,spot
  for(let r=1;r<=29;r+=2){
   if(r*r>best)break
   for(let i=0;i<20;i++){
    const a=turn*i/20+.34*r,x=site.x+r*sin(a),z=site.z+r*cos(a),d=depth(x,z)
    if(d<1.12||d>5)continue
    let hatch=16
    for(const p of lake.prey??[])hatch=min(hatch,(p.x-x)**2+(p.z-z)**2)
    const score=r*r+2*hatch+6*(d-2.1)**2
    if(score<best){best=score;spot={x,z}}
   }
  }
  if(spot)stations.push(spot)
 }
 function populate(){
  station(lake.entry)
  station(lake.island)
  for(const size of lengths){
   const juvenile=size<.2,{root,animate}=troutModel(juvenile)
   root.scale.setScalar(size)
   root.visible=false
   group.add(root)
   fish.push({pos:root.position,root,animate,size,juvenile,phase:rand()*turn,
    reach:juvenile?1.6+rand():2.9+2.5*rand(),cruise:size*(.55+.48*rand()),
    home:new T.Vector3(),active:false,retry:0})
  }
 }

 function ground(x,z){
  return max(level-depth(x,z),lake.rockTop?.(x,z)??-Infinity)
 }
 // Compare both ends of the tilted body with the actual bed. Dry points
 // exclude banks, islands and peninsulas, including during an escape.
 function bottom(x,z,yaw,pitch,size){
  const half=.55*size,span=half*cos(pitch),rise=half*sin(pitch)
  const dx=span*sin(yaw),dz=span*cos(yaw)
  return max(ground(x,z),ground(x+dx,z+dz)-rise,ground(x-dx,z-dz)+rise)+.22*size+.11
 }

 function place(f,index,eye,bearing,arrival,t){
  const {size,juvenile,pos}=f,first=arrival&&index===0
  const shelf=(index===1||index===2)&&stations.find(a=>(a.x-eye.x)**2+(a.z-eye.z)**2<15**2)
  // On a dive, one crossing fish is close enough to see the spots and
  // fins. Replacements on a continuous swim enter from the edge of view.
  for(let i=0;i<14;i++){
   const pair=arrival&&index===3&&fish[2].active&&fish[2].pos.distanceToSquared(eye)<14**2&&i<4
   const resident=shelf&&i<6
   const origin=pair?fish[2].pos:resident?shelf:eye
   let angle=bearing+(rand()-.5)*(i<5?2.4:turn)
   let r=arrival?3.4+1.22*index+1.6*rand():12+5*rand()
   if(first){
    if(i<5)angle=bearing-.19+.09*i
    r=2.65+.34*i
   }else if(pair){
    angle=turn*rand()
    r=.65+.65*rand()
   }else if(resident){
    angle=turn*rand()
    r=(index===1?.22:1.7)+.25*i
   }else if(arrival&&index<3&&i<4)angle=bearing+(index===1?.44:-.46)+.17*i
   const x=origin.x+r*sin(angle),z=origin.z+r*cos(angle),d=depth(x,z)
   if(d<.65+size||juvenile&&d>5.5)continue
   const hunter=lake.pike?.position
   if(hunter&&(hunter.x-x)**2+(hunter.z-z)**2<1.32**2)continue
   const yaw=first?angle+1.39:pair?fish[2].yaw+.3:turn*rand()
   const bed=bottom(x,z,yaw,0,size)
   if(bed>level-.48)continue
   const y=first?eye.y+r*clamp(gaze.y,-.7,.5)-.06:pair?origin.y+.09:
    juvenile?level-d+.32+rand()*.5:index===1?level-.48:eye.y+4*rand()-2.3
   pos.set(x,clamp(y,bed+.13,level-.33),z)
   const range=pos.distanceToSquared(eye)
   if(range>19**2||range<1.25**2||!arrival&&range<9**2)continue
   if(fish.some(a=>a.active&&a.pos.distanceToSquared(pos)<(pair?.52:first?.92:1.45)**2))continue
   f.home.copy(pos)
   f.yaw=f.course=yaw
   f.pitch=f.bank=f.fear=f.rise=f.dash=f.avoid=0
   f.elapsed=0
   f.speed=f.cruise
   f.feed=t+2+rand()*6
   f.change=t+2+rand()*3
   f.activity='Patrolling'
   f.active=true
   return
  }
  f.retry=t+1.2
 }

 // Prefer a nearby hatch, falling back to an occasional isolated rise.
 // A fish has to reach the film with its snout before it makes a ring.
 function rise(f,t){
  const p=f.pos
  let best=3.2**2,prey
  for(const a of lake.prey??[]){
   const d=(p.x-a.x)**2+(p.z-a.z)**2
   if(d<best){best=d;prey=a}
  }
  if(!prey&&rand()>.47)return false
  f.targetX=prey?.x??p.x+sin(f.yaw)*1.25
  f.targetZ=prey?.z??p.z+cos(f.yaw)*1.25
  if(depth(f.targetX,f.targetZ)<.65)return false
  f.rise=t+8
  nextRise=t+9+rand()*14
  return true
 }

 function swim(f,t,h,visitor,noise){
  const p=f.pos,{size,phase,juvenile,home}=f
  let distance=visitor?p.distanceTo(visitor):Infinity
  let alarm=clamp(1.9-distance/(.95+.85*size+.5*noise),0,1)
  const otter=lake.otterPosition
  if(otter&&otter.y<level+.23){
   const gap=p.distanceTo(otter),threat=clamp(2-gap*.57,0,1)
   if(threat>alarm){visitor=otter;distance=gap;alarm=threat}
  }
  const hunter=lake.pike?.position
  if(hunter){
   const gap=p.distanceTo(hunter),threat=clamp(2-gap*(juvenile?1.4:1.9),0,1)
   if(threat>alarm){visitor=hunter;distance=gap;alarm=threat}
  }
  // Finish the escape on the same heading after the predator passes.
  f.fear*=exp(-h*1.12)
  if(alarm>0&&alarm>=f.fear){
   f.fear=alarm
   f.awayX=(p.x-visitor.x)/max(.15,distance)
   f.awayZ=(p.z-visitor.z)/max(.15,distance)
  }
  const rush=f.fear
  if(rush>.1)f.rise=f.dash=0
  if(t>f.change){
   f.course=f.yaw+(rand()-.5)*2.75
   f.change=t+1.8+4*rand()
  }
  if(t>f.feed&&rush<.05&&t>=f.rise){
   f.feed=t+5+rand()*9
   if(t<nextRise||level-p.y>1.8||juvenile||!rise(f,t))f.dash=t+.4+.66*rand()
  }
  const rising=t<f.rise,dart=t<f.dash
  const hx=home.x-p.x,hz=home.z-p.z,range=hypot(hx,hz)
  const course=f.course+.19*sin(t*.94+phase)
  const back=max(0,range/f.reach-.57)*3/max(.01,range)
  let dx=sin(course)+back*hx,dz=cos(course)+back*hz
  let y=home.y+.19*sin(phase+t*.57)
  const floor=ground(p.x,p.z)
  if(juvenile)y=clamp(y,floor+.38,floor+.94)
  if(dart)y=floor>p.y-1.1?floor+.18:p.y+.28
  if(rising){
   dx=f.targetX-p.x;dz=f.targetZ-p.z
   const approach=hypot(dx,dz)
   y=level-.4*max(0,approach-.38)
   // Commit to the last length of the rise without circling the prey.
   if(approach<size){
    f.targetX+=sin(f.yaw)*f.speed*h
    f.targetZ+=cos(f.yaw)*f.speed*h
   }
  }
  if(rush>.01){
   dx+=7*rush*f.awayX;dz+=7*rush*f.awayZ
   y-=rush*.81
  }
  for(const other of fish){
   if(!other.active||other===f)continue
   const q=other.pos,gap=p.distanceToSquared(q)
   if(gap>4)continue
   const space=juvenile&&!other.juvenile?1.35:1.3*(size+other.size)
   if(gap<space**2){
    const repulse=3*(space**2/max(.001,gap)-1)
    dx+=repulse*(p.x-q.x);dz+=repulse*(p.z-q.z)
   }else if(juvenile&&other.juvenile){
    dx+=.32*(q.x-p.x)+.5*sin(other.yaw)
    dz+=.32*(q.z-p.z)+.5*cos(other.yaw)
   }
  }

  // Look beyond the nose before committing to a turn. Follow an open
  // flank when the shore is too steep to climb or a chase ends in a cove.
  const look=.82*size+.86*f.speed+.28
  const ahead=level-ground(p.x+look*sin(f.yaw),p.z+look*cos(f.yaw))
  if(t>=f.avoid&&ahead<max(.58,level-p.y+.25*size+.13)){
   const left=level-ground(p.x-look*cos(f.yaw),p.z+look*sin(f.yaw))
   const right=level-ground(p.x+look*cos(f.yaw),p.z-look*sin(f.yaw))
   f.escape=f.yaw+(left>right?-1:1)*(max(left,right)>ahead+.2?1.52:2.58)
   f.avoid=t+1.25
  }
  const avoiding=t<f.avoid
  const diff=(avoiding?f.escape:atan2(dx,dz))-f.yaw
  const rate=(avoiding?3.6:juvenile?2.55:1.72)+3.5*rush
  const steer=clamp(3.4*atan2(sin(diff),cos(diff)),-rate,rate)
  const yaw=f.yaw+steer*h
  const glide=.78+.28*sin(phase+1.42*t)+.17*sin(t*.69+phase)
  const pace=rising?size*2.16:dart?size*2.48:f.cruise*glide
  const speed=(pace+size*4.15*rush)*max(.18,cos(diff))
  f.speed+=(speed-f.speed)*(1-exp(-h*(4+8*rush)))
  const lift=max(y,floor+.22+.26*size,level-max(.48,ahead)+.22)
  const slope=clamp(atan2(lift-p.y,rising?.32:.4+f.speed),-.54,rising?.8:.5)
  const pitch=f.pitch+(slope-f.pitch)*(1-exp(-h*5))
  const stride=h*f.speed*cos(pitch),u=sin(yaw),v=cos(yaw)
  const x=p.x+stride*u,z=p.z+stride*v
  const top=level-size*max(.2,.1+.5*abs(sin(pitch)))
  const nextY=min(top,p.y+h*f.speed*sin(pitch)),bed=bottom(x,z,yaw,pitch,size)
  if(bed<=nextY){
   p.set(x,nextY,z)
   f.yaw=yaw;f.pitch=pitch
  }else{
   // Keep the last safe pose while making space to turn.
   f.speed*=.6
   p.y=max(p.y,min(p.y+h*.23,level-.48*size))
   f.escape=f.yaw+2.6;f.avoid=t+1.5
  }
  f.bank+=(clamp(-.093*steer,-.37,.37)-f.bank)*(1-exp(-h*6))
  if(rising&&p.y+.5*size*sin(f.pitch)>=level-.11*size-.008){
   const snout=.5*size*cos(f.pitch)
   lake.ripple(p.x+snout*u,p.z+snout*v,.48+size)
   f.rise=0
   f.course=f.yaw+(rand()<.5?1:-1)*1.36
   f.change=t+2.3
  }
  f.activity=rush>.13?'Evading':rising?'Rising to insects':dart?'Feeding':
   f.speed<.52*f.cruise?'Gliding':range>f.reach?'Returning':'Patrolling'
 }

 function update({camera,clock:t,dt=0,diving,underwater,paused,motorcycle}){
  const p=camera.position
  if(motorcycle||p.y>level+9||p.x<west-13||p.x>east+13||p.z<north-13||p.z>south+13){
   if(group.visible){
    group.visible=false
    for(const f of fish)f.root.visible=f.active=false
   }
   return
  }
  const under=underwater??(p.y<level&&depth(p.x,p.z)>0)
  const arrival=!group.visible||under&&!wasUnder||last.distanceToSquared(p)>18**2
  elapsed+=paused?0:dt
  if(!arrival&&!under&&elapsed<.12)return
  if(!fish.length)populate()
  const h=paused?0:min(.14,elapsed)
  const noise=!arrival&&h?min(2.5,p.distanceTo(last)/h):0
  camera.getWorldDirection(gaze)
  const bearing=atan2(gaze.x,gaze.z)
  for(let i=0;i<fish.length;i++){
   const f=fish[i]
   if(f.active){
    const d=f.pos.distanceToSquared(p)
    const behind=(f.pos.x-p.x)*gaze.x+(f.pos.z-p.z)*gaze.z< -8
    if(d>21**2||d>13**2&&behind&&i!==1&&i!==2)f.active=false
   }
   if(!f.active&&(under||i!==0)&&(arrival||t>f.retry))place(f,i,p,bearing,arrival,t)
   f.root.visible=f.active&&f.pos.distanceToSquared(p)<(f.juvenile?12:18)**2
   if(!f.active)continue
   f.elapsed+=h
   if(h&&(f.root.visible||f.elapsed>=.12)){
    swim(f,t,min(.14,f.elapsed),under&&diving?p:null,noise)
    f.elapsed=0
   }
   if(!f.root.visible)continue
   f.root.rotation.set(-f.pitch,f.yaw,f.bank,'YXZ')
   f.animate(t,f.speed/f.size,f.phase)
  }
  group.visible=true
  wasUnder=under
  elapsed=0
  last.copy(p)
 }
 return {update,fish}
}
