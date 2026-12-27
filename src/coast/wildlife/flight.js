import * as T from '../../../vendor/three/three.module.js'
import {gulls} from './gull.js'

const {sin,cos,atan2,hypot,PI,max}=Math
const tau=2*PI
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const approachLength=50,diversionLength=34

// Keep low approaches on the seaward side of the ferry, the moorings,
// and the two bridge spans. Arc length gives the wings a steady airspeed
// through the turns. Individual birds take different heights and lines.
const routes=[
 // From the dive ledges, across the mouth of the sound and back.
 [[33,3.5,-20],[70,1.75,-23],[108,5,6],[68,14,34],[-17,12,38],[-46,9,15],[-21,4,-8]],
 [[-60,19,-110],[3,13,-92],[49,16,-85],[49,25,-44],[-17,32,-36],[-100,18,-44],[-112,12,-83]],
 [[-42,10,-122],[-30,8,-191],[11,11,-243],[59,17,-286],[104,22,-280],[95,20,-236],[54,20,-232],[-3,12,-218],[-18,5,-143],[-29,9,-108]],
 // The narrow channel, Nesjane pier and Fv570 crossings.
 [[78,9,-412],[93,13,-449],[122,19,-444],[123,14,-368],[86,10,-339],[50,5,-364]],
 [[35,4,-302],[4,9,-278],[20,17,-254],[105,23,-267],[157,20,-316],[137,12,-341],[75,7,-332]],
 [[140,27,-466],[214,31,-491],[267,34,-475],[310,31,-493],[348,22,-497],[371,19,-465],[325,27,-452],[248,36,-451],[183,29,-422]],
 [[212,28,-313],[245,23,-353],[277,14,-397],[296,25,-417],[239,30,-411],[187,29,-379],[164,28,-334]],
 // The terminal, outer harbour, and the small eastern inlets.
 [[308,16,180],[278,11,149],[230,7,112],[208,6,138],[236,4,162],[273,9,208],[315,18,226],[354,23,198],[347,27,162]],
 [[273,3.8,176],[235,1.75,195],[246,7,231],[322,11,251],[378,7,240],[357,8,210],[303,6,203]],
 [[421,18,187],[466,10,152],[485,8,104],[508,13,77],[543,17,114],[486,21,164],[448,28,195]],
 [[449,9,-443],[489,6,-465],[547,9,-448],[517,15,-426],[463,23,-418],[413,22,-419],[406,17,-457]],
 [[146,5,71],[202,8,95],[200,12,144],[128,8,146],[68,4,101],[49,11,63],[93,14,60]]
]
function course(points,round=true){
 let controls=points.map(v=>new T.Vector3(...v))
 // Round hairpins before interpolating to avoid sliding a wingtip
 // backwards through a tight turn.
 if(round)for(let i=0;i<2;i++){
  controls=controls.flatMap((a,j)=>{
   const b=controls[(j+1)%controls.length]
   return [a.clone().lerp(b,.25),a.clone().lerp(b,.75)]
  })
 }
 const curve=new T.CatmullRomCurve3(controls,true)
 curve.arcLengthDivisions=360
 return {curve,length:curve.getLength()}
}

// Sampling either side also gives the lateral acceleration for a coordinated
// turn. Positive yaw here means turning from east toward the south (+Z).
function point(track,d,out,r){
 // After a late abort, rejoin a little further back on the circuit so
 // there is no sudden acceleration to catch up.
 const divert=r?.returning?T.MathUtils.smootherstep(d-r.abort,0,diversionLength):0
 const f=(divert?d-divert*r.hold:d)/track.length
 const p=track.curve.getPointAt(f-Math.floor(f),out)
 if(!r?.returning)return p
 // Leave over open water. Both bollards are about 40 m from this point.
 // Brake over the last 10 m to arrive at rest.
 const s=d-r.next
 const progress=s<30?s/40:1-(max(0,approachLength-s)/40)**2
 const weight=smooth(s,0,18)*(1-divert)
 return p.lerp(r.target.lerpVectors(r.entry,r.home,progress),weight)
}

// Each lap has one safe approach. Wait for quiet or wave off mid-glide.
function approach(r,travel,length){
 if(!r.returning){
  if(r.quiet<=8+r.wary*14){
   r.next+=length
   return
  }
  r.returning=true
 }
 if(!r.quiet&&r.abort===Infinity){
  r.abort=travel
  r.hold=diversionLength*(travel-r.next)/approachLength
  r.wary=Math.min(1,r.wary+.4)
 }
 if(travel>=r.abort+diversionLength){
  r.delay+=r.hold
  r.next+=length
  r.returning=false
  r.abort=Infinity
 }else if(r.abort===Infinity&&travel>=r.next+approachLength){
  r.returning=false
  r.start=null
 }
}

// A recent scare widens the bird's personal space until it settles.
function watch(b,eye,visitor,margin,range,t,dt){
 const {bird,seed,roost}=b,{home,yaw}=roost
 const d=eye.distanceToSquared(home)
 const dist=visitor?home.distanceToSquared(visitor):Infinity
 if(dt>0){
  roost.wary*=Math.exp(-dt/82)
  const flush=4.8+margin+3*roost.wary
  if(dist<(flush+3)**2)roost.quiet=0
  else roost.quiet+=dt
  if(roost.start==null&&dist<flush**2){
   roost.start=t
   roost.delay=0
   roost.wary=Math.min(1,roost.wary+.65)
   roost.next=b.track.length-approachLength
  }
  const attention=1-smooth(dist,flush**2,(flush+7)**2)
  if(attention>0){
   const dx=visitor.x-home.x,dz=visitor.z-home.z
   const look=atan2(dz*cos(yaw)-dx*sin(yaw),dx*cos(yaw)+dz*sin(yaw))
   roost.look=T.MathUtils.damp(roost.look,T.MathUtils.clamp(look,-1.15,1.15),5,dt)
  }
  roost.attention=T.MathUtils.damp(roost.attention,attention,4,dt)
 }
 let age=roost.start==null?-1:t-roost.start
 const a=max(age-.12,0),run=b.speed*(a-.52*(1-Math.exp(-a/.52)))
 if(run>=30){
  const travel=run-30-roost.delay
  roost.shadow.visible=false
  if(dt>0&&travel>=roost.next)approach(roost,travel,b.track.length)
  if(roost.start!=null)return run-30-roost.delay
  age=-1
 }
 roost.shadow.visible=age<.18&&d<25**2
 bird.visible=range===Infinity||d<range*range&&d<180**2
 bird.position.copy(home)
 if(bird.visible){
  bird.lod(d>40**2)
  const rise=age<0?0:run/30,spread=smooth(age,-.02,.24)
  bird.position.x+=cos(yaw)*30*rise
  bird.position.z+=sin(yaw)*30*rise
  bird.position.y+=9*(2-rise)*rise
  const scan=.88*Math.tanh(1.9*sin(.96*t+seed)+.8*sin(2.12*t+seed))
  const look=T.MathUtils.lerp(scan,roost.look,roost.attention)
  bird.rotation.set(0,-yaw,.4*(1-rise)*spread,'YZX')
  bird.pose(4*tau*age,spread,spread,0,look*(1-spread))
 }
 return -1
}

// Remember where a close pass was disturbed. Begin climbing before
// reaching that stretch on the next lap, then relax on quiet passes.
function climb(b,d,target,dt){
 if(!b.roost&&target>.75)b.scare=d
 if(b.scare!=null){
  const lap=(d-b.scare)/b.track.length
  if(lap>2.5)b.scare=null
  else if(lap>.5){
   const gap=Math.abs(lap-Math.round(lap))*b.track.length
   target=max(target,.74*(1-smooth(gap,6,38))*(1-smooth(lap,1,2.5)))
  }
 }
 const prev=b.alarm
 b.alarm=T.MathUtils.damp(prev,target,target>prev?1.35:.38,dt)
 b.climb=T.MathUtils.damp(b.climb,(b.alarm-prev)/max(.001,dt),9,dt)
}

export function flight({ctx}){
 const make=gulls(), birds=[]
 const before=new T.Vector3(),after=new T.Vector3()
 function add(track,offset,speed,lift=0){
  const bird=make(), seed=birds.length*4.97+.81
  bird.scale.setScalar(1+.065*sin(seed))
  ctx.coast.add(bird)
  const b={bird,seed,track,offset,speed,lift,alarm:0,climb:0,scare:null}
  birds.push(b)
  return b
 }
 routes.forEach((points,i)=>{
  const track=course(points)
  add(track,0,9.9+1.4*sin(i*3.42))
  if(i===0||i===3||i===7||i===4)add(track,i===4?.54:.105,10.1+cos(i*2.37),4.6)
 })
 function perch(x,y,z,yaw,points){
  const b=add(course(points,false),0,9)
  b.bird.scale.setScalar(1)
  const shadow=new T.Mesh(new T.CircleGeometry(.097,16),
   new T.MeshBasicMaterial({color:0x130f0d,transparent:true,opacity:.27,depthWrite:false}))
  shadow.rotation.x=-PI/2
  shadow.position.set(x,y+.002,z)
  ctx.coast.add(shadow)
  b.roost={home:new T.Vector3(x,y+.185,z),yaw,shadow,start:null,look:0,attention:0,
   entry:point(b.track,-approachLength,new T.Vector3()),target:new T.Vector3(),
   wary:0,quiet:0,returning:false,abort:Infinity}
 }
 // Western pontoon and southwest corner of the quay at Nesjane.
 perch(-27.28,.87,-268.68,0,[[2.72,10.055,-268.68],[38,10,-267],[62,14,-288],[45,13,-312],[3,11,-310],[-17,10,-285]])
 const qx=60-(2.17*32+32*6)/hypot(32,6),qz=-461+(32*32-2.17*6)/hypot(32,6)
 perch(qx,1.56,qz,PI/2,[[qx,10.745,qz+30],[52,11,-370],[84,15,-348],[109,11,-387],[92,8,-417],[60,11,-417]])
 return function update({camera,clock:t,dt=0,paused,near,weather,diving,sub,diverSpeed=0}){
  if(paused)dt=0
  const rough=weather?.roughness??0
  const eye=camera.position,range=camera.userData?.fullRange?Infinity:near==='high'?295:near==='medium'?230:165
  const body=sub?.pos??(diving?eye:null),hull=sub?.radius??0
  const visitor=body&&body.y+hull>-.8?body:null
  const margin=hull+1.6*smooth(diverSpeed,.7,4.5)
  for(const b of birds){
   const {bird,seed,track,lift,roost}=b,p=bird.position
   const d=roost?watch(b,eye,visitor,margin,range,t,dt):
    b.offset*track.length+t*b.speed+2.8*sin(.38*t+seed)+1.6*sin(.69*t+2*seed)
   if(roost&&d<0)continue
   let airborne=roost?smooth(d,0,18):1,heading=airborne,weave=airborne,spread=1
   point(track,d,p,roost)
   p.y+=lift
   if(roost?.returning){
    const left=roost.next+approachLength-d
    const abort=smooth(d-roost.abort,0,21)
    // Steady the descent before flaring so a low beat clears the quay.
    weave=max(smooth(left,0,31),T.MathUtils.smootherstep(d-roost.abort,0,diversionLength))
    airborne=max(abort,smooth(left,0,19))
    heading=max(abort,smooth(left,0,11))
    spread=max(abort,smooth(left,0,3.2))
    roost.shadow.visible=left<2&&roost.abort===Infinity&&eye.distanceToSquared(p)<25**2
   }
   const distance2=eye.distanceToSquared(p)
   bird.visible=distance2<range*range
   if(!bird.visible){
    // Moving the Observer away must not erase the bird's experience.
    if(dt>0&&(b.scare!=null||b.alarm>0))climb(b,d,0,dt)
    continue
   }
   bird.lod(distance2>40**2)
   point(track,d-2,before,roost)
   point(track,d+2,after,roost)
   const dx=after.x-before.x,dz=after.z-before.z
   const len=max(.001,hypot(dx,dz)),yaw=atan2(dz,dx)
   const lateral=((before.z+after.z-2*p.z)*dx-(before.x+after.x-2*p.x)*dz)/len
   const wind=rough*(.8*cos(yaw)-.6*sin(yaw))
   const bank=Math.atan(T.MathUtils.clamp(lateral*b.speed*b.speed/39.24,-.85,.85))
   const pitch=atan2(after.y-before.y,len)
   // Slowly weaving tracks, and a startled climb if a swimmer comes up
   // under a low pass. Alarm uses the undisturbed route as its reference.
   const sway=weave*(1.8*sin(t*.28+seed)+.65*sin(t*.93+seed*3))
   p.x-=sway*dz/len
   p.z+=sway*dx/len
   if(dt>0)climb(b,d,visitor?1-smooth(p.distanceToSquared(visitor),20,(14.5+hull)**2):0,dt)
   p.y+=airborne*3.2*b.alarm+weave*(.76*sin(.64*t+seed)+.39*sin(.33*t+2*seed))
   const gust=sin(2.6*t+seed)+.4*sin(4.2*t+3*seed)
   const angle=bank+.035*gust*(.4+rough)
   const rise=pitch+.05*cos(.64*t+seed)+.27*b.climb
   const facing=roost?roost.yaw+atan2(sin(yaw-roost.yaw),cos(yaw-roost.yaw))*heading:yaw
   const flare=roost?.returning ? .23*(1-airborne)*spread : 0
   bird.rotation.set(angle*airborne,-facing,(rise+.025*gust*rough)*airborne+flare,'YZX')
   // Leave sustained glides between short bouts of powered flight.
   const beat=roost?4*tau*(t-roost.start):t*(3.4+.23*sin(seed))*tau+seed+.47*sin(1.2*t+seed)
   const work=sin(1.16*t+seed)+.48*sin(2.6*t+3*seed)+2.5*rise-.26*wind
   const flap=max(1-airborne,.9*b.alarm,smooth(work,.22,1.18))
   bird.pose(beat,flap,spread,angle*airborne,.32*angle+.11*sin(2.2*t+seed))
  }
 }
}
