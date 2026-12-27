import {profiles} from '../../species/index.js'

const {abs,atan,atan2,cos,exp,hypot,max,min,PI,sin}=Math
const tau=PI*2
const clamp=(v,lo,hi)=>max(lo,min(v,hi))
const angle=a=>atan2(sin(a),cos(a))
const approach=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))
const present=a=>!a.dead&&!a.absent&&a.alive!==false
const exits=[0,.62,-.62,1.13,-1.13,1.52,-1.52,1.96,-1.96]
const defaults={speed:1,yaw:0,pitch:0,roll:0,lift:0,beat:1,bend:1,fin:1}
const belly={plaice:.033,dab:.029,flounder:.032,halibut:.04,anglerfish:.06,'thornback-ray':.002}
const footprint=[[.47,0],[-.46,0],[0,.23],[0,-.23],[.15,.2],[.15,-.2]]
const disc=[[.47,0],[-.46,0],[.225,.335],[.225,-.335],[.34,.19],[.34,-.19]]
// Bare ground alongside the forward cargo hatch and outboard of the
// fallen funnel. Both still pass the terrain and hull checks below.
const wreckEdges=[[-85.78,-86.40,1.90],[-72.64,-69.21,-1.24]]

// A patch contains one resting fish, sometimes with a searching cod or
// party of whiting. The patch bounds the active work and the neighbours
// that need to sense each other, without constraining animals to a track.
export function bottom(env){
 const {sites,height,near,valid,add,swim,rand}=env
 const patches=[],predators=env.bottomPredators=[]
 const o={}
 function spawn(g,id,x,z,yaw,scale,alt,slot=0){
  const y=height(x,z)+alt
  const a=add(id,x,y,z,scale),p=profiles[id],L=a.length=a.size*scale
  const seed=rand(),phase=rand()*tau
  const b={a,p,L,yaw,slot,beat:phase,seed,phase,blocked:0,cooldown:0,
   stroke:0,panic:0,caution:0,recover:0,run:0,rest:seed*15,cover:0,age:scale,alt,
   speed:0,pitch:0,roll:0,fear:0,hunt:0,size:L,flow:.06}
  g.fish.push(b)
  a.shade=(rand()-.5)*.16
  a.tint=(rand()-.5)*.034
  if(id==='cod'||id==='anglerfish'||id==='halibut'||id==='thornback-ray')predators.push(a)
  if(belly[id]){
   g.bottom=b
   b.cover=p.style==='flat'?.7:0
   ground(b,0,0)
  }else{
   if(!slot)g.leader=b
   a.activity='Patrolling'
   swim(a,x,y,z,yaw,0,0,phase,.5)
  }
 }

 function escorts(g,cod,count){
  const {x,z,phase:yaw,side}=g,y=height(x,z)
  for(let j=0;j<count;j++){
   const bearing=yaw+side*(j*.48-.9)
   const radius=1.6+.18*j
   const u=x+radius*cos(bearing),v=z+radius*sin(bearing),h=height(u,v)
   if(h> -1.9||abs(h-y)>1.3||!valid(u,h+.78,v,.6))continue
   spawn(g,cod?'cod':'whiting',u,v,bearing-side*PI/2,
    cod?.65+.38*rand():.61+.39*rand(),.78,g.fish.length-1)
  }
 }

 function populate(zone,count){
  const pool=sites[zone]
  if(!pool?.length)return
  const first=Math.floor(rand()*pool.length)
  let n=0
  for(let i=0;i<count*8&&n<count;i++){
   const p=pool[(first+i)%pool.length],r=rand()*3
   const edge=zone==='wreck'&&wreckEdges[i],yaw=edge?edge[2]:rand()*tau
   const x=edge?edge[0]:p.x+r*cos(yaw),z=edge?edge[1]:p.z+r*sin(yaw),y=height(x,z)
   if(y>-1.8||y< -105||!valid(x,y+.79,z,.72))continue
   if(patches.some(g=>(x-g.x)**2+(z-g.z)**2<20))continue
   const slope=hypot(height(x+.4,z)-height(x-.4,z),height(x,z+.4)-height(x,z-.4))
   if(slope>.57)continue
   const g={x,z,fish:[],phase:yaw,side:rand()<.5?-1:1}
   patches.push(g)
   const angler=y< -15&&(zone==='wreck'?n<2:rand()<.13)
   const id=angler?'anglerfish':y>-9&&rand()<.58?'flounder':rand()<.54?'plaice':'dab'
   spawn(g,id,x,z,yaw,.78+.33*rand(),0)
   const cod=!angler&&(zone==='shore'||zone==='pier'&&n%3!==1||rand()<.43)
   escorts(g,cod,cod?1:3)
   n++
  }
 }
 populate('wreck',11)
 populate('pier',15)
 populate('reef',20)
 populate('shore',13)
 populate('open',12)

 // The chart gives slope but no sediment type. Use gentle shelves away
 // from piers and the wreck, including the basin below the open site pool.
 // Keep broad gaps between banks. Within a bank, fish settle individually
 // along the contour and retain independent resting and escape cycles.
 const {bounds,isClear}=env.ctx.terrain
 const [west,north,east,south]=bounds
 function shelf(x,z,y,r){
  if(!isClear(x,z,r)||!valid(x,y+1,z,.94))return null
  const dx=height(x+.5,z)-height(x-.5,z),dz=height(x,z+.5)-height(x,z-.5)
  if(hypot(dx,dz)>.29)return null
  // Avoid a fold in the mesh propping up a ray's wing or a halibut's tail.
  for(const u of [-.48,.48])for(const v of [-.48,.48]){
   if(abs(height(x+u,z+v)-y-dx*u-dz*v)>.016)return null
  }
  return atan2(-dx,dz)
 }
 const remaining=[16,14,10,7]
 for(let i=0;i<6000&&remaining.some(Boolean);i++){
  const x=west+(east-west)*rand(),z=north+(south-north)*rand(),d=-height(x,z)
  const band=d<15?0:d<52?1:d<100?2:3
  if(!remaining[band]||d<3)continue
  const contour=shelf(x,z,-d,6)
  if(contour===null||patches.some(g=>(g.x-x)**2+(g.z-z)**2<19**2))continue
  const yaw=contour+(rand()<.5?PI:0),c=cos(yaw),s=sin(yaw)
  const r=rand(),main=d<11&&rand()<.61?'flounder':d<42&&rand()<.49?'dab':'plaice'
  const id=d>65&&r<.15?'halibut':d>22&&r>.75?'thornback-ray':
   d>32&&r>.51?'anglerfish':main
  const count=id==='halibut'||id==='anglerfish'?1:2+Math.floor(rand()*3)
  const size=d<12?.55+.22*rand():.79+.18*rand()
  for(let j=0,n=0;j<count*6&&n<count;j++){
   const along=j?(rand()<.5?-1:1)*(3+rand()*6):0,across=j?(rand()-.5)*7:0
   const u=x+along*c-across*s,v=z+along*s+across*c,h=height(u,v)
   if(j){
    if(h> -2.5||abs(h+d)>1.8||shelf(u,v,h,3)===null)continue
    if(patches.some(g=>(g.x-u)**2+(g.z-v)**2<4.5**2))continue
   }
   const phase=yaw+(rand()-.5)*1.9+(rand()<.3?PI:0)
   const g={x:u,z:v,fish:[],phase,side:rand()<.5?-1:1}
   patches.push(g)
   spawn(g,n?main:id,u,v,phase,size+.17*rand(),0)
   if(id==='anglerfish')escorts(g,false,2)
   n++
  }
  remaining[band]--
 }

 // Take the tangent at a body-sized footprint. The near bank and chin
 // remain supported when the fish spans a diagonal in the terrain mesh.
 function ground(b,dt,flight){
  const {a,L,p,yaw}=b,{x,z}=a.pos,flat=p.style==='flat',ray=p.style==='ray'
  const u=cos(yaw),v=sin(yaw),d=.46*L,w=.23*L
  const head=height(x+d*u,z+d*v),tail=height(x-d*u,z-d*v)
  const right=height(x-w*v,z+w*u),left=height(x+w*v,z-w*u)
  const h=height(x,z),snap=sin(PI*b.stroke)**2
  const pitch=atan((head-tail)/(2*d))+.27*snap+(dt?o.pitch:0)
  const roll=-atan((right-left)*cos(pitch)/(2*w))
  // Reproject the actual tilted body, particularly the high fin margin
  // where a flatfish straddles two triangles of different pitch.
  const cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll)
  let bed=h
  for(const [i,j] of ray?disc:footprint){
   const along=L*(i*cp+j*sr*sp),across=L*j*cr
   const surface=height(x+u*along-v*across,z+v*along+u*across)
   bed=max(bed,surface-L*(i*sp-j*sr*cp))
  }
  const cover=b.cover=approach(b.cover,flat&&b.rest>.48?1:0,flight?14:2.7,dt)
  const bury=flat&&b.rest>.24&&b.rest<1.2
  const punt=ray&&!b.fear&&b.punt
  const y=bed+(belly[a.id]-.012*cover)*L/max(.45,cp*cr)+
    flight*(punt?.012*L:.14+.22*L)+.095*L*snap
  b.alt=y-h
  b.beat+=tau*dt*(bury?4.8:flight?p.beat*(1+.7*b.fear):max(.23,p.beat*(dt?o.beat:1)*.45))
  swim(a,x,y,z,yaw,pitch,roll,b.beat,flight*(1+.45*b.fear))
  a.speed=b.speed
  if(flat){
   // Same packed cover/wavelength and fin-shuffle channels as floorfish.
   a.sandCover=cover
   a.buried=cover>.74
   a.pose[1]-=.009*cover
   a.pose[2]=2*Math.round(100*p.wavelength)+cover
   a.pose[3]=bury?1.84:dt?o.fin*(flight?.91:.36):.18
   a.activity=flight?(b.fear?'Escaping':'Gliding'):bury?'Burying':cover>.6?'Concealed':'Settling'
  }else if(ray){
   // Let the pelvic fins propel short pushes without lifting the disc.
   a.pose[1]*=punt?.06:1
   a.pose[3]=flight?(punt?.15:o.fin):0
   a.activity=!flight?'Resting':b.fear?'Escaping':punt?'Punting':'Gliding'
  }else{
   a.ambushing=!flight&&!snap
   a.pose[3]=snap>0?-snap:dt?o.fin:.1
   a.activity=flight?'Escaping':snap?'Striking':'Luring'
  }
 }

 function clearStep(g,x,z,y,pad,previous,step){
  return y< -1.4&&(x-g.x)**2+(z-g.z)**2<24&&
   abs(y-previous)<=step*.83+.0001&&valid(x,y+pad+.02,z,pad)
 }

 // Only probe on takeoff. A clear sideways exit beats bolting straight
 // into a pile, a steep bank or the edge of the feeding ground.
 function escape(g,b,danger){
  const c=b.a.pos,dx=c.x-danger.x,dz=c.z-danger.z
  const away=dx*dx+dz*dz<.001?b.yaw:atan2(dz,dx)
  // Reserve room between the six samples, including the first turn.
  const step=b.p.burst*(b.duration-.35)/6,pad=.56*b.L+.4*step
  let best=-Infinity,goal=away
  for(const offset of exits){
   const yaw=away+g.side*offset,u=cos(yaw)*step,v=sin(yaw)*step
   let previous=height(c.x,c.z),clear=0
   for(let i=1;i<=6;i++){
    const x=c.x+i*u,z=c.z+i*v,y=height(x,z)
    if(!clearStep(g,x,z,y,pad,previous,step))break
    previous=y
    clear++
   }
   const score=clear*(1+.52*cos(offset))+.3*cos(yaw-b.yaw)
   if(score>best){best=score;goal=yaw}
  }
  return goal
 }

 function visible(c,q){
  const steps=Math.max(2,Math.ceil(c.distanceTo(q)/.3))
  for(let i=1;i<steps;i++){
   const r=i/steps
   if(!valid(c.x+r*(q.x-c.x),c.y+r*(q.y-c.y),c.z+r*(q.z-c.z),.01))return false
  }
  return true
 }

 // An angler can edge round to face an approaching fish, but the snap
 // still needs a live target inside the jaw's actual reach.
 function ambush(g,b,h){
  const {L}=b,c=b.a.pos,u=cos(b.yaw),v=sin(b.yaw)
  let aim=0,best=(1.6*L)**2
  for(const prey of g.fish){
   if(prey===b||!present(prey.a))continue
   const q=prey.a.pos,dx=q.x-c.x,dz=q.z-c.z,f=dx*u+dz*v,side=dz*u-dx*v
   const d=dx*dx+dz*dz
   if(d>(1.6*L)**2||f<=.18*L||abs(q.y-c.y)>.9*L||abs(side)>1.6*f||!visible(c,q))continue
   if(f<.84*L&&abs(side)<.31*L&&abs(q.y-c.y)<.57*L){
    b.stroke=1;b.cooldown=9
    // Only whiting close enough to see the strike learn the site.
    // Copy its position so they cannot track a relocated hunter.
    for(const fish of g.fish){
     if(fish===b||!present(fish.a))continue
     if(fish!==prey&&(q.distanceToSquared(fish.a.pos)>1.3**2||!visible(q,fish.a.pos)))continue
     fish.alarmX=c.x;fish.alarmZ=c.z
     fish.panic=fish===prey?1.9:.85
     fish.caution=max(fish.caution,(fish===prey?23:12)+6*fish.seed)
    }
    return
   }
   if(d<best){best=d;aim=atan2(side,f)}
  }
  b.yaw+=clamp(aim,-.21*h,.21*h)
 }

 function rest(g,b,t,h,eye,hull){
  const {a,p,L}=b,c=a.pos,flat=p.style==='flat',ray=p.style==='ray'
  let danger=eye&&c.distanceToSquared(eye)<(p.alert+hull)**2?eye:null
  const lead=g.leader?.a
  if(flat&&!danger&&lead?.id==='cod'&&present(lead)&&c.distanceToSquared(lead.pos)<.78**2)danger=lead.pos
  b.recover-=h
  b.cooldown-=h
  b.stroke=max(0,b.stroke-h/.57)
  if(danger&&(!b.fear||b.run<.28)&&b.recover<0){
   b.run=b.duration=1.9+b.seed*.5
   b.goal=escape(g,b,danger)
   b.fear=1;b.recover=3;b.stroke=0
  }else if(!b.run&&(flat||ray)&&b.rest>(ray?3+b.seed*7:17+b.seed*16)){
   b.goal=hypot(c.x-g.x,c.z-g.z)>1.4?atan2(g.z-c.z,g.x-c.x):b.yaw+sin(t*.71+b.phase)
   b.punt=ray&&sin(t+b.phase)<.52
   b.run=b.duration=3.6
   b.fear=0
  }
  if(p.style==='angler'&&!danger&&!b.run&&b.cooldown<=0&&b.recover<=0)ambush(g,b,h)
  b.t=t
  p.act(b,Object.assign(o,defaults))
  let flight=0
  if(b.run>0){
   b.rest=0
   b.run=max(0,b.run-h)
   flight=min(1,b.run*2.1,(b.duration-b.run)*4)
   const diff=angle(b.goal-b.yaw),turn=p.turn*h*(b.fear?2.4:1)
   b.yaw+=clamp(diff,-turn,turn)
   b.speed=(b.fear?p.burst:p.cruise*o.speed)*flight*max(0,cos(diff))
   const x=c.x+h*b.speed*cos(b.yaw),z=c.z+h*b.speed*sin(b.yaw),y=height(x,z)
   const pad=.56*L
   if(clearStep(g,x,z,y,pad,height(c.x,c.z),h*b.speed)){
    c.x=x;c.z=z
   }else b.goal=atan2(g.z-c.z,g.x-c.x)
  }else{b.rest+=h;b.fear=0;b.speed=0}
  ground(b,h,flight)
 }

 function patrol(g,b,t,h,eye,hull){
  const {a,p,L}=b,c=a.pos,cod=a.id==='cod',m=g.bottom
  b.panic=max(0,b.panic-h)
  b.caution=max(0,b.caution-h)
  b.cooldown-=h
  b.blocked-=h
  const visitor=eye&&c.distanceToSquared(eye)<(p.alert+hull)**2
  const danger=visitor||b.panic>0
  const course=g.phase+g.side*t*.17
  let x=g.x+2.34*cos(course),z=g.z+1.73*sin(course),hunt=false,follow=false,detour=false
  if(danger){
   x=c.x+2*(c.x-(visitor?eye.x:b.alarmX));z=c.z+2*(c.z-(visitor?eye.z:b.alarmZ))
  }else if(cod&&env.crustaceans&&b.cooldown<=0){
   // Shore crabs stay within 1.2 m of their shelter. Restrict the
   // search to neighbours of this cod's five-metre feeding ground.
   if(g.stock!==env.crustaceans){
    g.stock=env.crustaceans
    g.prey=g.stock.filter(({id,pos})=>id==='shore-crab'&&(g.x-pos.x)**2+(g.z-pos.z)**2<7.5**2)
   }
   let best=4.4**2
   for(const crab of g.prey){
    if(!present(crab))continue
    const q=crab.pos,d=c.distanceToSquared(q)
    if(d<best&&(g.x-q.x)**2+(g.z-q.z)**2<25){
     best=d;hunt=true;x=q.x;z=q.z
    }
   }
   if(hunt&&best<.55**2)b.cooldown=6
  }else if(m.a.ambushing&&present(m.a)&&m.cooldown<=0&&m.recover<=0&&
    sin(t*.34+g.phase+.32*b.phase)>.3&&
    (!b.caution||(m.a.pos.x-b.alarmX)**2+(m.a.pos.z-b.alarmZ)**2>1.6**2)&&
    c.distanceToSquared(m.a.pos)<3.5**2&&visible(c,m.a.pos)){
   x=m.a.pos.x+.53*m.L*cos(m.yaw)
   z=m.a.pos.z+.53*m.L*sin(m.yaw)
   hunt=true
  }else if(b.slot&&present(g.leader.a)){
   const lead=g.leader,q=lead.a.pos
   const side=b.slot%2?.38:-.38,u=cos(lead.yaw),v=sin(lead.yaw)
   x=q.x-.57*u-side*v;z=q.z-.57*v+side*u
   follow=true
  }
  if(b.blocked>0||(c.x-g.x)**2+(c.z-g.z)**2>34){
   hunt=follow=false;x=g.x;z=g.z
  }
  // If a patrol or leader would take this fish back over the ambush,
  // peel off around its flank until the route is clear again.
  if(b.caution&&!danger&&b.blocked<=0){
   const u=c.x-b.alarmX,v=c.z-b.alarmZ,r=hypot(u,v)
   const margin=1.5*min(1,b.caution/5)
   // Leave extra room once committed so the fish doesn't switch back
   // and forth between following and skirting the edge every few ticks.
   if(r<margin+(b.detour?.42:0)&&u*(x-c.x)+v*(z-c.z)<0){
    const out=max(0,margin-r)*2,side=b.slot%2?-g.side:g.side
    x=c.x+u*out-v*side;z=c.z+v*out+u*side
    detour=true
    hunt=follow=false
   }
  }
  b.detour=detour
  a.memoryNote=detour?'Avoiding the site of a recent strike.':null
  b.t=t;b.fear=danger?1:0;b.hunt=hunt?1:0
  p.act(b,Object.assign(o,defaults))
  let dx=x-c.x,dz=z-c.z
  for(const peer of g.fish){
   if(peer===b||peer===g.bottom||!present(peer.a))continue
   const q=peer.a.pos,r=c.distanceToSquared(q)
   if(r<.24){
    const k=min(6,.24/max(.005,r)-1)
    dx+=(c.x-q.x)*k;dz+=(c.z-q.z)*k
   }
  }
  const diff=angle(atan2(dz,dx)+o.yaw-b.yaw)
  const turn=clamp(diff*3,-p.turn,p.turn)*(danger?2.4:1)
  b.yaw+=h*turn
  const pace=danger?p.burst:hunt?p.cruise*1.65:p.cruise*o.speed
  b.speed=approach(b.speed,pace*max(.04,cos(diff)),danger?9:4,h)
  x=c.x+h*b.speed*cos(b.yaw);z=c.z+h*b.speed*sin(b.yaw)
  const ground=height(x,z),d=.52*L,u=d*cos(b.yaw),v=d*sin(b.yaw)
  const ahead=height(x+u,z+v),behind=height(x-u,z-v)
  const targetPitch=clamp((ahead-behind)*.54+o.pitch-(hunt?.24:0),-.47,.44)
  const pitch=approach(b.pitch,targetPitch,6,h),rise=d*sin(pitch)
  const lift=(danger?.97:hunt?.28:cod?.66:.58)+o.lift+.08*sin(t+b.phase)
  const support=max(ground,ahead-rise,behind+rise)+.18*L
  // Bound voluntary ascent before testing the required bed clearance.
  // Otherwise the climb away from a snap can look like a blocked route.
  let y=max(support,clamp(approach(c.y,min(-.6,ground+lift),3.4,h),c.y-h*p.burst,c.y+h*1.7))
  // Keep a turning circle beside piles and wreckage. A fish can pivot
  // here even with a halted tail stroke after an obstructed approach.
  const room=.59*L
  if(y-c.y>h*1.75||!valid(x,max(y,ground+room+.01),z,room)||
    !valid(x,y,z,.17*L)||!valid(x+u,y+rise,z+v,.15*L)||!valid(x-u,y-rise,z-v,.15*L)){
   b.blocked=1.4;b.speed=0
   x=c.x;z=c.z;y=c.y
   if(support>y&&valid(x,y+.48*h,z,.22*L))y+=.48*h
  }else b.pitch=pitch
  b.roll=approach(b.roll,turn*.12,5,h)
  b.beat+=tau*h*p.beat*o.beat*(.43+.57*b.speed/p.cruise)
  b.alt=y-height(x,z)
  a.speed=b.speed
  swim(a,x,y,z,b.yaw,b.pitch,b.roll,b.beat,
   clamp(o.bend*(.27+.67*b.speed/p.cruise),.16,1.45))
  a.activity=danger?'Escaping':hunt?(cod?'Hunting':'Investigating'):
   detour?'Circling wide':follow?'Following':'Patrolling'
 }

 return frame=>{
  if(frame.paused||!(frame.dt>0))return
  const {camera,clock,diving,sub}=frame,eye=sub?.pos??(diving?camera.position:null),hull=sub?.radius??0
  const dt=min(frame.dt,.18),steps=Math.ceil(dt*24),h=dt/steps
  for(const g of patches){
   if(!near(g.x,g.z,62)||abs(camera.position.y-g.bottom.a.pos.y)>62)continue
   for(let i=0;i<steps;i++){
    const t=clock-(steps-1-i)*h
    for(const b of g.fish){
     if(!present(b.a))continue
     if(b===g.bottom)rest(g,b,t,h,eye,hull)
     else patrol(g,b,t,h,eye,hull)
    }
   }
  }
 }
}
