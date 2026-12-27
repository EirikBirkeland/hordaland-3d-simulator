import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,abs,PI,hypot,atan2,min,max}=Math
const {smoothstep:smooth,damp,clamp,lerp}=T.MathUtils
const tau=2*PI

// Actitis hypoleucos, in millimetres, facing +X. The folded feathers, open
// wings and articulated legs share the same skin and vertex colours.
function plumage(){
 const points=[],colours=[],joints=[],weights=[],indices=[],colour=new T.Color()
 function vertex(bone,x,y,z,tint,shade){
  points.push(x,y,z)
  colour.setHex(tint).multiplyScalar(shade).toArray(colours,colours.length)
  joints.push(bone,0,0,0)
  weights.push(1,0,0,0)
 }
 function surface(rows,n,point,side=1){
  const start=points.length/3
  for(let i=0;i<rows.length;i++)for(let j=0;j<n;j++){
   point(rows[i],i,j)
   if(!i)continue
   const a=start+(i-1)*n+j,b=start+(i-1)*n+(j+1)%n
   if(side>0)indices.push(a,b,a+n,b,b+n,a+n)
   else indices.push(a,a+n,b,b,a+n,b+n)
  }
 }
 function loft(bone,n,sections,paint){
  surface(sections,n,([x,y,h,w,z=0],i,j)=>{
   const a=tau*j/n,c=cos(a)
   vertex(bone,x,y+h*c,z+w*sin(a),typeof paint==='function'?paint(c,i,j):paint,
    .94+.09*c+.032*sin(13*i+17*j))
  })
 }
 const white=0xf6f4e8,back=0x7e7057,bar=0x493e32,throat=0xd4c5a6
 // The white wedge reaches up between the breast band and the folded wing.
 loft(0,24,[[-66,5,.2,.2],[-54,3,10,10],[-35,1,18,19],[-12,-1,24,24],
  [8,-2,25,24],[20,-2,24,22],[27,-1,23,20],[33,1,21,18],[40,5,16,14],[45,10,.3,.3]],
  (c,i)=>c>[.25,.29,.37,.35,.4,.59,.27,-.36,-.78,-1][i]?i>=7?0xa29275:back:white)
 loft(1,18,[[-7,0,14,14],[0,0,18,17],[12,0,15,14],[24,0,13,13],[31,0,9,9]],
  (c,i,j)=>c>.32?back:c<-.45&&i>1?white:(i+j)%4?0xb3a486:0x928164)
 loft(2,28,[[-16,0,.1,.1],[-13,1,10,10],[-9,1,14,13],[-4,1,15,14],
  [2,1,15,14],[7,.5,13.5,12.6],[11,0,10.6,10],[14,-1,7,7],[16,-1,.1,.1]],
  (c,i)=>c>.45?back:c>.20&&i>1?white:c>-.12&&i>0?bar:c<-.43?white:throat)
 // Dark lores through the eye and a narrow orbital ring below the pale brow.
 for(const s of [-1,1]){
  for(const [x,y,z,r,w,tint] of [[4,2,13.25,3.55,1.45,white],[4,2,14,2.94,1.5,0x392a1c],
   [4,2,14.9,2.35,1,0x101113],[5,3,15.75,.55,.25,0xe5edf2]]){
   loft(2,10,[-1,-.72,0,.72,1].map(f=>{
    const k=Math.sqrt(1-f*f)
    return [x+r*f,y,r*k,w*k,s*z]
   }),tint)
  }
 }
 loft(2,10,[[11,-1,3.1,4.2],[16,-1.5,2.4,2.5],[23,-2,1.86,1.7],
  [33,-2.5,1.4,1.25],[39,-3,1.3,1],[41,-3.4,.2,.2]],
  (c,i)=>i<3&&c<-.1?0xa08462:0x292926)
 for(const s of [-1,1]){
  loft(2,6,[[15,-1,.1,.1,s*2.55],[18,-1,.52,.42,s*2.25],[21,-1,.1,.1,s*1.9]],0x151414)
  // Overlapping scapulars with pale fringes, fine dark centres and darker
  // projecting primary tips. These retract under the lifting coverts.
  loft(3,14,[[-77,9,.1,.1,s*10],[-66,8,4,5,s*11],[-41,7,11,10,s*14],
   [-12,6,17,12,s*15],[7,5,16,10,s*16],[20,7,12,7,s*16],[25,9,.1,.1,s*15]],
   (c,i)=>i<2?bar:c<-.8?0xb19f80:back)
  for(let j=0;j<6;j++){
   const h=18-j*4.6,z=27-.024*(h-6)**2
   loft(3,7,[[-72+j*6,h*.4+5,.25,.25,s*(13+j)],[-50+j*4,h*.58+4,3,4,s*(16+j)],
    [-27+j*4,h*.88+1,3.9,3.4,s*(z-2)],[-5+j*3,h,3.5,2,s*z],[15,h*.8+1,.2,.2,s*(z-4)]],
    (c,i)=>c<-.65?0xc5b294:i<2?bar:j%2?0x716149:0x89785e)
  }
  for(let j=0;j<5;j++){
   const z=3.3*j
   loft(14,7,[[-96+.48*j*j,0,.1,.1,s*z],[-92+.48*j*j,0,1.3,3,s*z],
    [-86+.4*j*j,0,1.5,3,s*z],[-82+.4*j*j,0,1.6,3.5,s*z],[-45,0,3,4,s*z*.67]],
    (c,i)=>j===4&&i<2?white:i===2||i===0?bar:c<0?throat:back)
  }

  // Convex leading edge, white bar across the secondaries and a dark,
  // swept hand. All stations beyond the wrist follow the delayed upstroke.
  const stations=[[0,21,-38,6],[27,20,-49,6],[54,17,-51,5],[78,22,-49,4],
   [96,27,-47,4],[112,25,-45,3],[128,18,-46,2.8],[144,7,-49,2.6],
   [158,-6,-52,2],[171,-22,-54,1.6],[182,-39,-54,1],[189,-52,-53,.2]]
  const profile=[[0,0],[.09,.71],[.33,1],[.42,.94],[.48,.89],[.64,.7],[.69,.57],
   [.89,.24],[1,0],[.94,-.09],[.67,-.19],[.39,-.32],[.12,-.31]]
  surface(stations,profile.length,([span,front,rear,h],i,j)=>{
   const [u,v]=profile[j],bone=(s>0?6:4)+(span>96?1:0)
   const tint=span>=158?bar:j>8?u>.9?bar:white:
    span>=27&&j>=4&&j<=5?white:u>.64||span>=128?0x50473c:back
   vertex(bone,lerp(front,rear,u),v*h,s*span,tint,i%2?.93:1)
  },s)
 }
 for(const k of [8,11]){
  loft(k,7,[[0,0,4,4],[13,0,1.65,1.65],[22,0,2.1,2.1],[24,0,1,1]],0x918550)
  loft(k+1,7,[[-1,0,.2,.2],[0,0,1.9,1.9],[18,0,1.15,1.15],[25,0,1.5,1.5]],0xa69b5b)
  for(const toe of [-1,0,1])loft(k+2,6,[[-1,1,1.4,1.4],[6,1,1,1,toe*3],
   [17-abs(toe)*4,.8,.78,.78,toe*8],[20-abs(toe)*4,.2,.1,.1,toe*9]],(_,i)=>i===3?bar:0x998c51)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

// Pick two feeding places on one reach. The map edge only locates the
// search. Follow the actual contour on each triangle for the last metre.
function territory(lake,ring,target){
 const reaches=[]
 for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[a,b]=ring[(i+1)%ring.length]
  const len=hypot(a-x,b-z)
  if(len<14)continue
  const dx=(a-x)/len,dz=(b-z)/len
  const along=clamp((target.x-x)*dx+(target.z-z)*dz,2,len-2)
  const rank=hypot(x+dx*along-target.x,z+dz*along-target.z)
  reaches.push({x,z,dx,dz,len,along,rank})
 }
 reaches.sort((a,b)=>a.rank-b.rank)
 for(const reach of reaches.slice(0,5)){
  const pair=feedingPlaces(lake,reach)
  if(pair)return pair
 }
}

function feedingPlaces(lake,{x,z,dx,dz,len,along}){
 const sign=lake.inside(x+along*dx-3*dz,z+along*dz+3*dx)?1:-1
 const nx=-sign*dz,nz=sign*dx
 function patch(t){
  let pick,cost=Infinity
  for(const shift of [0,-2,2,-4,4,-6,6]){
   const f=t+shift
   if(f<1||f>len-1)continue
   const a=x+dx*f,b=z+dz*f
   let lo=-8,hi=8
   if(lake.bed(a+nx*hi,b+nz*hi)>=lake.level)continue
   for(let i=0;i<13;i++){
    const d=(lo+hi)*.5
    if(lake.bed(a+nx*d,b+nz*d)>lake.level-.009)lo=d
    else hi=d
   }
   const u=a+nx*lo,v=b+nz*lo
   const h=lake.bed(u,v)
   if(h<lake.level-.022||h>lake.level+.22)continue
   const gx=(lake.bed(u+.12,v)-lake.bed(u-.12,v))/.24
   const gz=(lake.bed(u,v+.12)-lake.bed(u,v-.12))/.24
   const slope=hypot(gx,gz),dir=gx*dz-gz*dx<0?-1:1
   const tx=slope>.02?-dir*gz/slope:dx,tz=slope>.02?dir*gx/slope:dz
   let width=.56
   while(width>.07){
    const left=lake.bed(u-tx*width,v-tz*width),right=lake.bed(u+tx*width,v+tz*width)
    if(min(left,right)>=lake.level-.023&&max(abs(left-h),abs(right-h))<.035)break
    width*=.5
   }
   const rank=slope+.06*abs(shift)-width*.5
   if(rank<cost){pick={x:u,z:v,tx,tz,width};cost=rank}
  }
  return pick
 }
 const first=patch(along),second=patch(along<len/2?min(len-2,along+26):max(2,along-26))
 if(!first||!second||hypot(first.x-second.x,first.z-second.z)<6)return
 return {ends:[first,second],nx,nz}
}

function segment(bone,x,y,u,v,z,length){
 bone.position.set(x,y,z)
 bone.rotation.z=atan2(v-y,u-x)
 bone.scale.x=hypot(u-x,v-y)/length
}

function pose(b,lake,fly,beat,flap,bank){
 const {skin,bones,time,walk,stride,alarm}=b
 const {x,y,z}=skin.position,dx=cos(b.heading),dz=sin(b.heading),unit=skin.scale.x
 const floor=(u,v)=>clamp((lake.bed(x+unit*(u*dx-v*dz),z+unit*(u*dz+v*dx))-y)/unit,-18,18)
 const rest=(1-fly)*(1-alarm)*(1-walk)
 const peck=b.flight?0:rest*smooth(sin(time*5.4),.17,.92)*smooth(cos(time*1.7),-.47,.1)
 const bob=(1-fly)*(1-peck)*(.5+.5*cos(time*2.9))*sin(time*13)
 const hip=51-5*peck+2*walk*cos(2*stride)-2*bob+3*fly
 const pitch=-.47*peck+.095*bob+.08*alarm*(1-fly)
 const hx=49+10*peck+14*fly-5*alarm*(1-fly)
 const hy=hip+29+10*alarm*(1-fly)-18*fly-2*bob+(peck?peck*(floor(80,0)-39):0)
 skin.rotation.set(bank,-b.heading,0,'YXZ')
 bones[0].position.set(0,hip,0)
 bones[0].rotation.z=pitch
 segment(bones[1],31*cos(pitch)-7*sin(pitch),hip+31*sin(pitch)+7*cos(pitch),hx,hy,0,26)
 bones[2].position.set(hx,hy,0)
 bones[2].rotation.set(0,(1-fly)*(1-peck)*(.34*sin(2.2*time)+alarm*b.look),-.06-.97*peck+.18*alarm*(1-fly),'YXZ')
 bones[3].position.copy(bones[0].position)
 bones[3].rotation.z=pitch
 bones[3].scale.setScalar(1-.998*fly)
 bones[14].position.set(-10*sin(pitch),hip+10*cos(pitch),0)
 bones[14].rotation.z=pitch-.055+.08*bob
 bones[14].scale.z=1+.58*fly
 for(let i=0;i<2;i++){
  const s=i?1:-1,k=8+i*3,q=stride+i*PI
  const foot=lerp(-2+walk*16*sin(q),-48,fly),v=s*(10-4*fly)
  const h=fly===1?0:floor(foot,v)+10*walk*max(0,cos(q))
  const ankle=lerp(-10+.5*foot,-26,fly),heel=lerp(23+.55*h,hip-20,fly)
  segment(bones[k],0,hip-15,ankle,heel,v,24)
  segment(bones[k+1],ankle,heel,foot,lerp(h,hip-17,fly),v,25)
  bones[k+2].position.set(foot,lerp(h,hip-17,fly),v)
  bones[k+2].rotation.z=lerp(fly===1?0:atan2(floor(foot+17,v)-floor(foot,v),17),PI,fly)
  // During recovery the wrist lags and the hand pulls inward. On the
  // glide both wings droop a little below level.
  const arm=-.07+flap*(.17+.84*sin(beat)),hand=-.19+flap*(.26+1.02*sin(beat-.79))
  const span=max(.001,fly),reach=span*(1-.24*flap*max(0,cos(beat)))
  const a=bones[4+2*i],w=bones[5+2*i]
  a.rotation.x=-s*arm
  a.position.set(0,hip+9,s*13)
  a.scale.set(span,span,span)
  w.rotation.x=-s*hand
  w.scale.set(span,span,reach)
  w.position.set(0,hip+9+96*(span*sin(arm)-reach*sin(hand)),s*(13+96*(span*cos(arm)-reach*cos(hand))))
 }
 // Local bone transforms avoid rounding away the bill and toes at the
 // lake's 16 km world offset.
 for(const bone of bones)bone.updateMatrixWorld()
 if(peck>.85&&!b.probing){
  const u=x+dx*80*unit,v=z+dz*80*unit
  if(lake.depth(u,v)>0)lake.ripple(u,v,.11)
 }
 b.probing=peck>.85
}

function advance(lake,b,dt,visitor){
 const p=b.ends[b.side],pos=b.skin.position
 const distance=visitor?pos.distanceTo(visitor):Infinity
 b.time+=dt
 b.alarm=damp(b.alarm,1-smooth(distance,2.5,6),7,dt)
 b.look=visitor?clamp(sin(b.heading-atan2(visitor.z-pos.z,visitor.x-pos.x))*1.3,-1,1):0
 if(!b.flight){
  b.wait-=dt
  const end=b.ends[1-b.side]
  const clear=!visitor||hypot(end.x-visitor.x,end.z-visitor.z)>4
  if((b.wait<=0&&clear)||(distance<2.85&&b.alarm>.6)){
   const length=hypot(end.x-pos.x,end.z-pos.z)
   const bow=min(15,length*.54)
   b.flight={start:pos.clone(),end,bow,duration:length*.15+.65,t:0}
   if(lake.depth(pos.x,pos.z)>0)lake.ripple(pos.x,pos.z,.36)
  }
 }
 const flight=b.flight
 if(flight){
  const {start,end,bow,duration}=flight
  flight.t+=dt
  const f=min(1,flight.t/duration),u=f-.095*sin(tau*f),rise=sin(PI*u)
  const edge=min(f,1-f)*duration,spread=smooth(edge,0,.19)
  const beat=flight.t*44+.39*sin(9*flight.t)
  const flap=1-smooth(sin(6*flight.t),.1,.76)*smooth(edge,.42,.65)
  const x=lerp(start.x,end.x,u)+b.nx*bow*rise,z=lerp(start.z,end.z,u)+b.nz*bow*rise
  const y=max(lake.bed(x,z),lake.level-.01)
  pos.set(x,y+(.47+.14*sin(5*u*PI)-.012*flap*sin(beat))*smooth(edge,0,.36)+.2*rise,z)
  const bend=PI*bow*cos(PI*u),vx=end.x-start.x+b.nx*bend,vz=end.z-start.z+b.nz*bend
  const desired=atan2(vz,vx),delta=atan2(sin(desired-b.heading),cos(desired-b.heading))
  b.heading+=clamp(delta,-18*dt,18*dt)
  b.walk=0
  pose(b,lake,spread,beat,flap,-.48*rise*Math.sign(vx*b.nz-vz*b.nx))
  if(f===1){
   b.flight=null;b.side=1-b.side;b.wait=21+7*sin(b.time);b.along=0;b.goal=0;b.pause=.67
   b.dir=vx*end.tx+vz*end.tz>0?1:-1
   if(lake.depth(x,z)>0)lake.ripple(x,z,.29)
  }
  return
 }
 b.pause-=dt
 if(b.pause<=0&&abs(b.goal-b.along)<.001){
  b.dir=b.along>=0?-1:1
  b.goal=b.dir*p.width*(.56+.36*sin(4*b.time))
 }
 const heading=atan2(b.dir*p.tz,b.dir*p.tx)
 const delta=atan2(sin(heading-b.heading),cos(heading-b.heading))
 b.heading+=clamp(delta,-6*dt,6*dt)
 let step=0
 if(abs(delta)<.23&&b.pause<=0){
  step=min(abs(b.goal-b.along),dt*.29)
  b.along+=step*b.dir
  if(abs(b.goal-b.along)<.001)b.pause=1.5+.87*sin(b.time*2.5)
 }
 b.stride+=step*PI/.043
 b.walk=damp(b.walk,step>0?1:0,23,dt)
 const x=p.x+b.along*p.tx,z=p.z+b.along*p.tz
 pos.set(x,lake.bed(x,z),z)
 pose(b,lake,0,0,0,0)
}

export function sandpiper(lake){
 const birds=[]
 const island=lake.holes.reduce((a,b)=>b.length>a.length?b:a,[])
 const sites=[[lake.points,lake.entry],[island,lake.island],[lake.points,{x:15950,z:-3640}],
  [lake.points,{x:16620,z:-3150}],[lake.points,{x:16640,z:-4140}]]
 const geometry=plumage(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.83})
 for(const [ring,point] of sites){
  const range=territory(lake,ring,point)
  if(!range)continue
  const p=range.ends[0],i=birds.length
  const skin=new T.SkinnedMesh(geometry,material)
  const bones=Array.from({length:15},()=>new T.Bone())
  skin.bindMode=T.DetachedBindMode
  skin.bind(new T.Skeleton(bones),new T.Matrix4())
  geometry.addEventListener('dispose',()=>skin.skeleton.dispose())
  skin.boundingSphere=new T.Sphere(new T.Vector3(0,54,0),240)
  skin.name='Strandsnipe · Common sandpiper'
  skin.position.set(p.x,lake.bed(p.x,p.z),p.z)
  skin.scale.setScalar(.001+.00004*sin(3.7*i))
  skin.visible=false
  lake.root.add(skin)
  birds.push({...range,skin,bones,side:0,time:i*6.2,dir:1,pause:1.3,along:0,goal:0,
   wait:6+3*i,flight:null,heading:atan2(p.tz,p.tx),walk:0,stride:0,alarm:0})
 }
 let last
 return {update(frame){
  const dt=frame.paused?0:clamp(last==null?frame.dt:frame.clock-last,0,.12)
  last=frame.clock
  const eye=frame.camera.position,range=frame.near==='low'?42:frame.near==='medium'?65:92
  for(const b of birds){
   b.skin.visible=!frame.motorcycle&&!frame.underwater&&eye.distanceToSquared(b.skin.position)<range*range
   if(!b.skin.visible||!dt&&b.ready)continue
   advance(lake,b,dt,frame.diving?eye:null)
   b.ready=true
  }
 }}
}
