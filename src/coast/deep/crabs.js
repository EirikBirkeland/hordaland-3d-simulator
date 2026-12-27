import {MathUtils,Vector3} from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {spider} from '../../fjord/crust/spider.js'

const {abs,atan2,cos,exp,min,PI,sin,sqrt}=Math
const {clamp,smoothstep}=MathUtils
const active=a=>!a.dead&&!a.absent&&a.alive!==false
const activity={walk:'Foraging',pick:'Feeding',rest:'Resting'}

// Small independent searches around a pocket of broken shells. Use the
// coastal renderer for selection, contact shading and articulated claws.
export function crabs(env,field){
 const {center,bounds,height,clear}=field
 const [west,north,east,south]=bounds
 const group=[],front=new Vector3(),right=new Vector3()
 const inBounds=(x,z,r)=>x>=west+r&&x<=east-r&&z>=north+r&&z<=south-r

 function open(x,z,r){
  if(!inBounds(x,z,r))return false
  // The central two metres are reserved for this scene before placing
  // boulders or sea pens. The outer animals also test those reservations.
  if((x-center.x)**2+(z-center.z)**2>(2-r)**2&&!clear(x,z,r))return false
  const y=height(x,z)
  return y< -80&&y> -500&&env.valid(x,y+r+.01,z,r)
 }

 function place(c){
  const {a,x,z,n,yaw}=c
  if(!n.y||a.pos.x!==x||a.pos.z!==z){
   // The legs span four carapace widths. Fit the stance across that
   // footprint so a toe can meet the adjoining triangle before the body.
   const r=1.8*c.L
   const w=height(x-r,z),e=height(x+r,z),s=height(x,z+r),b=height(x,z-r)
   n.set(w-e,2*r,b-s).normalize()
   a.pos.set(x,height(x,z)+.003*c.L,z)
  }
  const dx=cos(yaw),dz=-sin(yaw)
  front.set(dx,-(dx*n.x+dz*n.z)/n.y,dz).normalize()
  right.crossVectors(front,n)
  a.mat.makeBasis(front,n,right).scale(c.scale).setPosition(a.pos)
 }

 function start(dx,dz,scale,yaw,reach,task,wait){
  const x=center.x+dx,z=center.z+dz
  if(!open(x,z,.26*scale)||field.normal(x,z).y<.88)return
  const a=env.add('troll-crab',x,height(x,z),z,scale)
  const rand=random(80917+3811*group.length),seed=2*PI*rand()
  const c={id:a.id,mode:15,a,x,z,yaw,reach,homeX:x,homeZ:z,L:a.length,
   safeX:x,safeZ:z,hasCover:false,
   scale:new Vector3().setScalar(scale),n:new Vector3(0,0,0),v:0,
   rand,seed,blocked:false,threat:0,peak:0,
   state:{task,wait,course:yaw,hide:0,shy:rand()}}
  a.radius=2.35*c.L
  a.tint=(rand()-.5)*.09
  a.shade=(rand()-.5)*.16
  a.pose[0]=a.pose[2]=seed
  a.pose[3]=task==='pick'?.65:0
  a.activity=activity[task]
  place(c)
  group.push(c)
  env.crustaceans?.push(a)
 }

 // The first adult faces the shell shard in traces.js.
 start(0,0,1.13,atan2(-.14,.04),.25,'pick',7.3)
 start(-1.22,-1.13,.73,2.75,.48,'walk',4.1)
 start(1.54,.64,.96,-.55,.43,'rest',2.7)
 start(.22,-3.64,.76,.33,.88,'pick',1.6)
 start(-3.91,-2.78,.91,-1.02,.93,'walk',3.4)

 function sense(c,h,diver,hull){
  const p=c.a.pos
  let danger=diver,risk=diver?1-smoothstep(p.distanceTo(diver)-hull,.22,.77):0
  for(const b of group){
   if(b===c||!active(b.a))continue
   const gap=p.distanceTo(b.a.pos)-c.a.radius-b.a.radius
   const alarm=(b.L>c.L?.8:.38)*(1-smoothstep(gap,0,.15))
   if(alarm>risk){risk=alarm;danger=b.a.pos}
  }
  // A close pass can interrupt feeding without assuming these fish
  // routinely eat adult Lithodes.
  if(env.deepPredators)for(const fish of env.deepPredators){
   if(fish.length<3*c.L||!active(fish)||abs(fish.pos.y-p.y)>1)continue
   const alarm=.48*(1-smoothstep(p.distanceTo(fish.pos)-.45*fish.length,.14,.54))
   if(alarm>risk){risk=alarm;danger=fish.pos}
  }
  // A stationary visitor prompts one response. Only a closer approach
  // renews the alarm, so the animal can resume searching in view.
  c.threat*=exp(-.85*h)
  if(risk<.04)c.peak=0
  else if(risk>c.peak){
   c.peak=c.threat=risk
   c.dangerYaw=atan2(danger.z-c.z,c.x-danger.x)
  }
 }

 function tick(c,t,h,diver,hull){
  const {a,L,n,state}=c,p=a.pose
  sense(c,h,diver,hull)
  const dx=c.homeX-c.x,dz=c.homeZ-c.z
  spider(c,t,h)
  if(state.task==='walk'&&dx*dx+dz*dz>(.64*c.reach)**2){
   state.course=atan2(-dz,dx)
  }
  const d=c.goal-c.yaw
  const turn=clamp(atan2(sin(d),cos(d)),-h*c.turn,h*c.turn)
  c.yaw+=turn
  c.v+=(c.speed-c.v)*(1-exp(-h*c.response))
  if(abs(c.v)<.001*L)c.v=0
  c.blocked=false
  if(c.v){
   const u=cos(c.yaw),v=-sin(c.yaw),slope=(u*n.x+v*n.z)/n.y
   const dist=h*c.v/sqrt(1+slope*slope)
   const x=c.x+u*dist,z=c.z+v*dist
   c.blocked=(x-c.homeX)**2+(z-c.homeZ)**2>c.reach**2||
    !open(x,z,a.radius)||abs(height(x,z)-a.pos.y)>abs(dist)*.78+.01*L
   for(const b of group){
    if(b!==c&&active(b.a)&&(x-b.x)**2+(z-b.z)**2<(a.radius+b.a.radius)**2)c.blocked=true
   }
   if(c.blocked)c.v=0
   else{c.x=x;c.z=z}
  }
  // Match the 0.32-width stride in crustSpindles, including pivots.
  const rate=abs(c.v)/L
  p[0]+=2*PI*(c.v*h/L+.18*turn*(1-smoothstep(rate,.02,.1)))/.32
  p[1]+=(min(1,10*(rate+.18*abs(turn)/h))-p[1])*(1-exp(-13*h))
  p[2]=t+c.seed
  p[3]+=(c.action-p[3])*(1-exp(-10*h))
  a.activity=state.task==='hide'?(c.v<0?'Backing away':'On guard'):activity[state.task]
  place(c)
 }

 return frame=>{
  if(frame.paused||frame.air||!(frame.dt>0)||!env.near(center.x,center.z,56))return
  const eye=frame.camera.position,diver=frame.sub?.pos??(frame.diving?eye:null)
  const dt=min(frame.dt,.2),steps=Math.ceil(dt*30),h=dt/steps
  for(let i=1;i<=steps;i++)for(const c of group){
   if(active(c.a)&&eye.distanceToSquared(c.a.pos)<50**2)
    tick(c,frame.clock-(steps-i)*h,h,diver,frame.sub?.radius??0)
  }
 }
}
