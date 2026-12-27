import * as T from '../../../vendor/three/three.module.js'
import {current} from '../../fjord/current.js'

const {sin,cos,sqrt,min,max,PI,exp}=Math
const {smoothstep,clamp}=T.MathUtils
// Pulse rates and train lengths follow fjord/marine/jelly.js. The water
// shader uses fractional cycles for the bell and local X/Z shear for the arms.
const moon={id:'moon-jelly',size:.26,rate:.43,train:.70,depth:1.3}
const blue={id:'blue-jelly',size:.18,rate:.48,train:4.12,depth:1.8}
const lion={id:'lions-mane',size:.56,rate:.29,train:4.29,depth:5.6}
const tau=2*PI

// A local disturbance quickens the existing stroke. Integrate the response
// in bell cycles so a long pause out of sight lets it settle in one step.
function pulse(m,wake,h){
  if(!wake&&!m.boost&&!m.rise)return
  const beats=h*m.rate,k=wake>m.boost?16:2
  const fade=exp(-k*beats),sink=exp(-beats),delta=m.boost-wake
  m.boost=wake+delta*fade
  // The extra beats lift the bell, then the gain in height decays over
  // one normal cycle. Both integrals use the same exponential response.
  m.phase=(m.phase+.6*(beats*wake+delta*(1-fade)/k))%1
  m.rise=m.rise*sink+.6*(wake*(1-sink)+delta*(sink-fade)/(k-1))
  if(!wake&&m.rise<.00001&&m.boost<.00001)m.rise=m.boost=0
}

export function drift({sites,add,valid,near,rand}){
  const groups=[]
  const up=new T.Vector3(0,1,0),axis=new T.Vector3(),scale=new T.Vector3()
  const tilt=new T.Quaternion(),spin=new T.Quaternion()
  const crown=new T.Vector3(),tip=new T.Vector3()

  // Check a volume around the entire eddy, from bell to the ends of the
  // tentacles. Keep space for the swell, pulse and the wake of a passing diver.
  function clear(x,y,z,range,drop){
    const mid=y-drop*.5,pad=.58+drop*.5
    const n=Math.ceil(1.5*range/pad)
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
      if(!valid(x+i*range/n,mid,z+j*range/n,pad))return false
    }
    return true
  }

  function seed(pool,p,count,spacing){
    if(!pool.length)return
    for(let i=0;i<48;i++){
      const point=pool[Math.floor(rand()*pool.length)]
      const {x,z}=point
      const water=-point.y
      if(water<p.depth+1+p.train*p.size)continue
      if(groups.some(g=>(g.x-x)**2+(g.z-z)**2<spacing**2))continue
      const members=[],radius=water<9?.77:1.4
      const depth=p.depth+rand()*min(water-p.depth-1-p.size*p.train,p===lion?12:4)
      for(let j=0;j<4*count&&members.length<count;j++){
        const angle=tau*rand(),r=j?(p===lion?4:2.9)*sqrt(rand()):0
        const u=x+r*cos(angle),v=z+r*sin(angle)
        if(members.some(m=>(m.x-u)**2+(m.z-v)**2<(1.9*p.size+.53)**2))continue
        const y=-max(p.depth,depth+(rand()-.5)*1.8)
        const size=.66+rand()*.43,D=size*p.size,drop=p.train*D
        if(!clear(u,y,v,radius+.32+D,drop))continue
        const a=add(p.id,u,y,v,size)
        a.awake=true
        a.length=D
        a.pose[2]=-1
        members.push({a,x:u,y,z:v,drop,phase:rand(),angle,
          rate:p.rate*(.91+.18*rand())/sqrt(size),wx:0,wz:0,boost:0,rise:0})
      }
      if(members.length){
        groups.push({x,z,members,radius,phase:tau*rand(),rate:.039+.027*rand(),last:0})
        return
      }
    }
  }
  // Summer medusae. Moon jellies collect in the shallows and around
  // sheltered berths. The larger Cyanea hang in the cooler layer below.
  for(const [pool,n,space] of [[sites.wreck,3,16],[sites.pier,5,16],
    [sites.shore,10,30],[sites.reef,14,36],[sites.open,13,45]]){
    for(let i=0;i<n;i++){
      const p=(pool===sites.reef||pool===sites.open)&&i%3===0?lion:i%4===1?blue:moon
      const count=p===lion?(rand()<.45?2:1):3+Math.floor(3*rand())
      seed(pool,p,count,space)
    }
  }

  function update(group,t,h,body,speed,hull=0){
    // A common closed streamline keeps neighbours moving together across
    // long sessions. The faster depth-dependent surge follows fjord/current.
    const w=t*group.rate+group.phase
    const along=group.radius*sin(w),across=.42*group.radius*cos(w)
    const dx=.707*(along-across),dz=.707*(along+across)
    const gap=max(0,t-group.last-h),decay=exp(-2.6*(gap+h)),blend=1-exp(-2.6*h)
    group.last=t
    for(const m of group.members){
      const {a,angle,drop}=m
      if(a.dead||a.absent||a.alive===false)continue
      const wave=.132*m.x-.099*m.z-1.16*t
      const swell=exp(.165*m.y)/1.16,surge=swell*cos(wave)
      const gain=.21+.79/(1-.058*m.y)
      const cross=.018/.092*gain*cos(.083*(m.x+m.z)+.028*m.y-.092*t)
      const x=m.x+dx+.075*surge+cross
      const z=m.z+dz+.080*surge-cross
      const level=m.y+.23*sin(angle+.052*t)+.012*swell*sin(wave)
      // A wake can brush a long train well below the crown. Attenuate
      // along the train and keep a wider hull's sideways push bounded.
      m.wx*=decay
      m.wz*=decay
      let wake=0
      if(speed){
        const reach=clamp(level-body.y,0,drop)
        const distance=sqrt((x-body.x)**2+(level-reach-body.y)**2+(z-body.z)**2)
        wake=speed*(1-smoothstep(distance,hull+.15,hull+1.55))/(1+reach)
        const push=blend*wake/(1+hull)
        m.wx+=push*(x-body.x)
        m.wz+=push*(z-body.z)
      }
      if(gap>1e-6)pulse(m,0,gap)
      pulse(m,wake,h)
      const phase=(1+m.phase+t*m.rate+.08*sin(angle+.22*t))%1
      const lift=.81*smoothstep(phase,.025,.325)+.19*smoothstep(phase,.70,.97)-phase
      const y=level+.23*a.length*(lift+m.rise)
      const u=x+.18*m.wx,v=z+.18*m.wz
      if(valid(u,y-.5*drop,v,.5*drop+.22))a.pos.set(u,y,v)
      current(u,y,v,t,crown)
      current(u,y-drop,v,t,tip).sub(crown)
      const yaw=angle+.55*sin(w+angle)+.11*sin(.21*t+angle)
      axis.set(.083*sin(.3*t+angle)+.26*m.wx,1,.068*cos(.26*t+angle)+.26*m.wz).normalize()
      tilt.setFromUnitVectors(up,axis).multiply(spin.setFromAxisAngle(up,yaw))
      a.mat.compose(a.pos,tilt,scale.setScalar(a.scale))
      // The tips hang downwards as the crown tilts. Project their slip
      // relative to the bell into its rotating coordinate system.
      tip.multiplyScalar(3.8).addScaledVector(up,-.82).applyQuaternion(tilt.conjugate())
      a.pose[0]=phase
      a.pose[1]=clamp(tip.x,-.21,.21)
      a.pose[3]=clamp(tip.z,-.21,.21)
      a.activity=m.boost>.2?'Pulsing faster':phase<.33?'Pulsing':phase<.76?'Refilling the bell':'Drifting with the current'
    }
  }
  for(const group of groups)update(group,0,0)
  return frame=>{
    if(frame.paused||!(frame.dt>0))return
    const body=frame.sub?.pos??(frame.diving&&!frame.air?frame.camera.position:null)
    const speed=body?.y<0?smoothstep(frame.diverSpeed??0,.08,1.35):0
    for(const group of groups)if(near(group.x,group.z,66))update(group,frame.clock,frame.dt,body,speed,frame.sub?.radius)
  }
}
