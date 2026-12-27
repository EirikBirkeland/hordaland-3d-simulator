import {Euler,Quaternion,Vector3,MathUtils} from '../../../vendor/three/three.module.js'
import {helmetLift} from '../../fjord/marine/jelly.js'

const {sin,cos,PI,sqrt}=Math
const {smoothstep}=MathUtils

export function crownSpot({center}){
 return {id:'kronemanet',name:'Kronemanet · 250 m',deep:true,
  x:center.x+28,z:center.z+25,y:-250,heading:0,tilt:0}
}

// Loose patches of Periphylla in the water column. Distances from the
// entry are in metres. These are illustrative placements, not sightings.
export function kronemanet({add,rand,valid},field){
 const origin=crownSpot(field),members=[]
 const angles=new Euler(),rotation=new Quaternion(),stretch=new Vector3(),axis=new Vector3()
 const twist=new Quaternion(),up=new Vector3(0,1,0)
 function spawn(dx,depth,dz,size,seed,range){
  const x=origin.x+dx,z=origin.z+dz
  if(!valid(x,-depth,z,range+1))return
  const a=add('helmet-jelly',x,-depth,z,size)
  a.radius=3.65*a.length
  members.push({a,x,y:-depth,z,seed,range,rate:(.19+.05*rand())/sqrt(size)})
 }
 // One slow station keeper, with a second animal crossing farther back.
 spawn(0,250.03,-.62,1,0,.037)
 spawn(-1.06,249.63,-2.1,.9,1.66,.18)
 for(const [dx,depth,dz] of [[4,251,-9],[-27,204,-24],[-28,227,-25],
   [-65,217,-26],[-64,256,-23],[22,236,34],[-32,268,-18],[-26,285,-27],
   [-4,294,-37],[41,274,-61],[56,215,-88],[-97,241,37]]){
  for(let i=0;i<6;i++){
   const angle=2*PI*rand(),r=i?2+rand()*6:0
   spawn(dx+r*cos(angle),depth+5*(rand()-.5),dz+r*sin(angle),.54+.49*rand(),2*PI*rand(),.62+.84*rand())
  }
 }

 // The stroke supplies a short jet, followed by a refill and passive sink.
 // Evaluate excursions in absolute time so re-entering the chart after a
 // long absence doesn't require running the missed simulation steps.
 function update(t){
  for(const {a,x,y,z,seed,range,rate} of members){
   const phase=(seed+.035+t*rate+.042*sin(.23*t+seed))%1
   const cycle=.056*t+seed,eddy=.048*t+3*seed
   const stream=smoothstep(sin(cycle),.43,.94)
   const roll=-.30-.095*sin(.24*t+seed)-1.04*stream
   const yaw=.13+.18*sin(eddy)+.43*sin(2*seed)-.56*stream
   const spin=.34*sin(.095*t+seed)
   rotation.setFromEuler(angles.set(-.08+.13*sin(.14*t+seed),yaw,roll,'YXZ'))
   rotation.multiply(twist.setFromAxisAngle(up,spin))
   axis.set(0,1,0).applyQuaternion(rotation)
   const lift=helmetLift(phase,a.length)
   a.pos.set(x+range*sin(eddy),y+.48*range*sin(cycle),z+.53*range*sin(1.3*eddy))
   a.pos.addScaledVector(axis,lift)
   a.pos.x+=stream*.126
   a.pos.y+=stream*.041
   a.pos.z-=1.32*stream*(1-stream)
   a.mat.compose(a.pos,rotation,stretch.setScalar(a.scale))
   a.pose[0]=phase
   a.pose[1]=.11*sin(.37*t+seed)
   a.pose[2]=-2-stream
   a.pose[3]=.08*cos(.21*t+seed)
   a.activity=stream>.75?'Swimming bell first':phase<.26?'Pulsing':phase<.67?'Refilling the bell':'Drifting with tentacles raised'
  }
 }
 update(0)
 return frame=>{if(!frame.paused)update(frame.clock)}
}
