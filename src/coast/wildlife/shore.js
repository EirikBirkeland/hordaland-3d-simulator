import * as T from '../../../vendor/three/three.module.js'

const {PI,sin,cos,min,max,atan2,hypot,abs}=Math
const {smoothstep:smooth,clamp,damp}=T.MathUtils

// Summer plumage of Haematopus ostralegus. Each loft runs tail to bill
// in millimetres. One skin holds the folded primaries, legs and both jaws.
function plumage(){
 const positions=[],colors=[],joints=[],weights=[],indices=[],tint=new T.Color()
 function loft(joint,n,rows,paint,bib){
  const start=positions.length/3
  for(let i=0;i<rows.length;i++){
   const [x,y,ry,rz,z=0]=rows[i]
   for(let j=0;j<n;j++){
    let a=2*PI*j/n
    // Closely spaced rows follow the edge between white and black feathers.
    if(bib){
     const cut=bib[i],k=n/4
     a=j<=k?j*cut/k:j>=3*k?2*PI-(n-j)*cut/k:
      cut+.018+(2*PI-2*cut-.036)*(j-k-1)/(2*k-2)
    }
    const c=cos(a),s=sin(a)
    const k=positions.length/3,next=start+i*n+(j+1)%n
    positions.push(x,y+c*ry,z+s*rz)
    joints.push(joint,0,0,0)
    weights.push(1,0,0,0)
    tint.setHex(bib?(j>n/4&&j<3*n/4?0xf1f1ec:0x1b2127):
     typeof paint==='function'?paint(c,i):paint)
    tint.multiplyScalar(.92+.09*c+.025*sin(13*i+16*j))
    colors.push(tint.r,tint.g,tint.b)
    if(i)indices.push(k-n,next-n,k,k,next-n,next)
   }
  }
 }
 // Black chest, high white flank and white rump below the dark tail band.
 loft(0,40,[[-133,18,.1,.1],[-111,12,21,20],[-76,3,43,42],[-35,-3,58,54],
  [8,-4,63,58],[35,-2,62,55],[49,0,59,50],[60,3,55,46],[68,6,51,44],
  [72,8,49,42],[80,12,44,39],[98,25,26,23],[104,31,.1,.1]],null,
  [.33,.5,.9,1.1,1.21,1.43,1.71,2.05,2.57,3.09,3.1,3.1,3.1])
 loft(0,12,[[-185,28,.2,.2],[-181,27,4,37],[-148,22,7,42],[-144,21,8,41],
  [-95,16,16,34],[-63,12,.1,.1]],(_,i)=>i<3?0x1c2024:0xe5e6e4)
 for(const side of [-1,1]){
  loft(0,14,[[-171,28,.2,.2,side*18],[-118,24,16,15,side*29],[-66,19,29,23,side*36],
   [-14,14,40,24,side*38],[31,15,35,18,side*37],[59,20,.1,.1,side*33]],(c,i)=>c<-.55&&i>0&&i<4?0xe8eae8:0x21262b)
  for(let q=0;q<6;q++){
   const y=18-q*5
   loft(0,6,[[-177+q*14,y+11,.1,.1,side*(23+q*4)],[-141+q*12,y+8,3,6,side*(34+q*4)],
    [-86+q*8,y+4,5,8,side*(45+q*2)],[-24,y,.2,.2,side*47]],q===5?0xeaeae7:q%2?0x25292c:0x1a1f25)
  }
  for(let q=0;q<6;q++){
   const y=34-q*7,z=side*(62-.006*(y-14)**2)
   loft(0,6,[[-103+q*6,y+4,.2,.2,z*.73],[-64+q*4,y,6,2,z*.95],
    [-27+q*3,y,5,2,z],[19,y+4,.2,.2,z*.9]],q%2?0x252c31:0x23292d)
  }
 }
 // Stretchable neck bridges the shoulder and the head during the probe.
 loft(1,16,[[-18,0,18,21],[0,0,40,36],[30,2,34,32],[56,1,29,27],[75,0,25,23],[87,0,.1,.1]],0x191f23)
 loft(2,20,[[-38,-3,.1,.1],[-34,0,20,21],[-22,1,30,30],[-8,1,34,33],
  [10,0,32,31],[25,-3,25,25],[35,-5,15,16],[39,-5,.1,.1]],0x191d20)
 for(const side of [-1,1]){
  // Scarlet orbital ring, orange iris, recessed black pupil and catchlight.
  for(const [r,z,colour] of [[6.6,31,0xd84024],[4.8,32.8,0xe5682e],[3.1,34.4,0x130f0d],[.8,35.8,0xf2e9dc]]){
   const x=r<1?7:9,y=r<1?6:4
   loft(2,10,[-1,-.7,0,.7,1].map(a=>[x+a*r,y,r*Math.sqrt(1-a*a),1.7*Math.sqrt(1-a*a),side*z]),colour)
  }
 }
 for(let jaw=0;jaw<2;jaw++){
  const s=jaw?-1:1
  loft(2+jaw,10,[[23,-5+s*6,8,11],[37,-5+s*5,5.2,9],[72,-5+s*3.8,3.7,6],
   [101,-5+s*3.1,3,3.6],[115-jaw,-5+s*2.6,2.5,2],[117-jaw,-5+s*2.4,.1,.1]],
   (_,i)=>i<2?0xd74623:i<4?0xf16b27:0xf59c4e)
 }
 for(const k of [4,7]){
  loft(k,8,[[0,0,8,7],[38,0,3.7,3.7],[56,0,4.5,4.4],[62,0,2,2]],0xbd635d)
  loft(k+1,8,[[-3,0,.1,.1],[0,0,4,4],[42,0,2.7,2.7],[57,0,3.4,3.5],[62,0,2,2]],0xd87b70)
  for(const s of [-1,0,1])loft(k+2,6,[[-2,2,3,3],[10,2,2,2,s*5],[27-abs(s)*6,1,1.6,1.6,s*13],
   [37-abs(s)*8,.5,.1,.1,s*19]],0xcd6e60)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return geometry
}

// Pick walkable strips parallel to a local waterline. Both birds have room
// to turn, with a gap between their foraging territories.
function shelf(ctx,height,cx,cz){
 let best,score=Infinity
 const field=ctx.terrain
 for(let u=-36;u<=36;u+=1.5)for(let v=-36;v<=36;v+=1.5){
  const x=cx+u,z=cz+v,y=height(x,z)
  if(y<.09||y>.59||max(abs(x),abs(z))<59||field.isClear?.(x,z,2.4)===false)continue
  const dx=height(x+.3,z)-height(x-.3,z),dz=height(x,z+.3)-height(x,z-.3)
  const slope=hypot(dx,dz)
  if(slope<.015||slope>.25||height(x-5*dx/slope,z-5*dz/slope)>0)continue
  const tx=-dz/slope,tz=dx/slope
  let rank=hypot(u,v)*.012+abs(y-.22)+slope
  if(rank>score)continue
  for(let d=-2.25;d<=2.25;d+=.25){
   const a=x+d*tx,b=z+d*tz,h=height(a,b)
   if(h<.066||h>.7||abs(height(a+tx*.15,b+tz*.15)-h)>.047||
    field.isClear?.(a,b,.33)===false){rank=Infinity;break}
   rank+=.13*abs(h-y)
  }
  if(rank>=score)continue
  if([...(ctx.blocks||[]),...(ctx.decks||[])].some(b=>hypot(x-b.x,z-b.z)<2.5+.5*hypot(b.w,b.d)))continue
  best={x,y,z,tx,tz}
  score=rank
 }
 return best
}

function contact(){
 const positions=[0,0,0],colors=[.02,.018,.013,.36],indices=[]
 for(let j=0;j<16;j++){
  const a=j*PI/8
  positions.push(cos(a)*.17,0,sin(a)*.09)
  colors.push(.03,.021,.018,0)
  indices.push(0,1+(j+1)%16,j+1)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 geometry.setIndex(indices)
 return geometry
}

function bird(ctx,strip,side,phase,geometry,material,shadowMat){
 const skin=new T.SkinnedMesh(geometry,material)
 const bones=Array.from({length:10},()=>new T.Bone())
 skin.add(...bones)
 skin.bind(new T.Skeleton(bones))
 geometry.addEventListener('dispose',()=>skin.skeleton.dispose())
 skin.frustumCulled=false
 skin.scale.setScalar(side>0?.00102:.00098)
 skin.name='Tjeld · Eurasian oystercatcher'
 const shade=new T.Mesh(contact(),shadowMat)
 shade.name='Tjeld · contact'
 skin.visible=shade.visible=false
 ctx.coast.add(skin,shade)
 const along=.43+1.23*smooth(sin(phase),-.72,.72)
 const turn=cos(phase)>0?0:PI
 skin.position.set(strip.x+side*strip.tx*along,strip.y,strip.z+side*strip.tz*along)
 return {strip,side,phase,skin,bones,shade,along,turn,goal:turn?.43:1.66,probe:2+sin(phase),
  alarm:0,retreat:0,wary:0,stride:0,walk:0,look:0}
}

function reach(bone,x0,y0,x1,y1,z,length){
 bone.position.set(x0,y0,z)
 bone.rotation.z=atan2(y1-y0,x1-x0)
 bone.scale.x=hypot(x1-x0,y1-y0)/length
}

function advance(b,t,dt,visitor){
 const {strip:p,side,phase,skin}=b
 const {x,y,z}=skin.position
 const distance=visitor?hypot(visitor.x-x,visitor.y-y-.21,visitor.z-z):Infinity
 // Count a close pass once, even when the visitor lingers. Subsequent
 // approaches interrupt feeding sooner until the bird has had some peace.
 b.wary=max(0,b.wary-max(dt,t-(b.last??t))/48)
 const radius=3.2+1.6*b.wary
 if(distance>radius+2.1)b.retreat=0
 if(!b.retreat&&distance<radius){
  b.goal=b.along
  b.probe=max(1.5,b.probe)
  b.wary=min(1,b.wary+.56)
  b.retreat=b.along<1.15?1.95:.4
 }
 // Keep to this half of the shelf. If someone passes the bird, it can
 // double back instead of running straight towards them.
 if(b.retreat){
  const ahead=side*((visitor.x-x)*p.tx+(visitor.z-z)*p.tz)
  if(abs(ahead)>.12)b.retreat=ahead>0?.4:1.95
 }
 const alert=max(b.retreat?.72:0,1-smooth(distance,radius,6.5+1.4*b.wary))
 b.alarm=damp(b.alarm,alert,alert>b.alarm?8:1.6,dt)
 // Resume at the interrupted spot before choosing the next patch.
 if(!b.retreat&&b.along===b.goal&&b.alarm<.35){
  b.probe-=dt
  if(b.probe<=0){
   b.goal=(b.along<1.05?1.58:.59)+.15*sin(.58*t+phase)
   b.probe=2.6+sin(.73*t+phase)
  }
 }
 const target=b.retreat||b.goal,delta=target-b.along
 const face=delta===0?b.turn:delta>0?0:PI
 const rate=dt*(b.retreat?7:3.7),turn=clamp(face-b.turn,-rate,rate)
 b.turn+=turn
 const step=abs(face-b.turn)<.3?dt*(b.retreat?.88:.38):0
 const travel=min(abs(delta),step)
 b.along=travel===abs(delta)?target:b.along+Math.sign(delta)*travel
 const stride=travel+.027*abs(turn)
 b.stride+=stride*PI/.092
 b.walk=damp(b.walk,smooth(stride/dt,.015,.24),25,dt)
}

function forage(b,t,dt,visitor,height){
 const {strip:p,side,phase,skin,bones,shade,alarm,along}=b
 const x=p.x+side*p.tx*along,z=p.z+side*p.tz*along
 const heading=atan2(side*p.tz,side*p.tx)+b.turn
 const dx=cos(heading),dz=sin(heading),unit=skin.scale.x,y=height(x,z)
 skin.position.set(x,y,z)
 skin.rotation.y=-heading
 const floor=(u,v)=>(height(x+(u*dx-v*dz)*unit,z+(u*dz+v*dx)*unit)-y)/unit
 const {stride,walk}=b
 const peck=(1-alarm)*(1-walk)*smooth(sin(t*5.7+phase*3),-.27,.82)
 const hip=147-16*peck+4*walk*cos(2*stride)+2*sin(t*2.3+phase)
 const tilt=-.49*peck+.08*alarm+.021*sin(2*stride)*walk
 bones[0].position.set(0,hip,0)
 bones[0].rotation.z=tilt
 const hx=116+27*peck-12*alarm+walk*6*sin(2*stride)
 const hy=hip+73+26*alarm+(floor(200,0)-108)*peck
 reach(bones[1],69*cos(tilt)-22*sin(tilt),hip+69*sin(tilt)+22*cos(tilt),hx,hy,0,75)
 const look=visitor?atan2((visitor.z-z)*dx-(visitor.x-x)*dz,(visitor.x-x)*dx+(visitor.z-z)*dz):0
 b.look=damp(b.look,clamp(look,-1.1,1.1),5,dt)
 const yaw=-(1-peck)*(.32*sin(t*1.74+phase)+alarm*b.look)
 const pitch=-.085-.99*peck+.28*alarm+.04*sin(t*3.7)
 const gape=.16*alarm*smooth(sin(16*t+phase),.1,.95)
 for(let i=0;i<2;i++){
  bones[2+i].position.set(hx,hy+24*i*gape,0)
  bones[2+i].rotation.set(0,yaw,pitch-i*gape,'YXZ')
 }
 for(let i=0;i<2;i++){
  const q=stride+i*PI,k=4+3*i,v=(i?1:-1)*21
  const foot=walk*38*sin(q)-6
  const h=floor(foot,v)+walk*24*max(0,cos(q))
  const ankle=foot*.53-23
  reach(bones[k],6,hip-38,ankle,55+h*.6,v,58)
  reach(bones[k+1],ankle,55+h*.6,foot,h,v,60)
  bones[k+2].position.set(foot,h,v)
  bones[k+2].rotation.z=atan2(floor(foot+30,v)-floor(foot,v),30)
 }
 shade.position.set(x,y+.003,z)
 shade.rotation.y=-heading
 const pos=shade.geometry.attributes.position
 for(let i=1;i<pos.count;i++)pos.setY(i,floor(pos.getX(i)/unit,pos.getZ(i)/unit)*unit)
 pos.needsUpdate=true
}

export function shore({ctx,height,rand}){
 const birds=[]
 const geometry=plumage(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.77})
 const shadowMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 for(const [x,z] of [[98,-32],[268,78],[387,176],[128,-210],[46,-395],[252,-496]]){
  const strip=shelf(ctx,height,x,z)
  if(!strip)continue
  for(const side of [-1,1])birds.push(bird(ctx,strip,side,rand()*PI*2,geometry,material,shadowMat))
  // Approach the northern pair by wading in the shallows.
  if(z===-496){
   const u=strip.x-6.7*strip.tz,v=strip.z+6.7*strip.tx
   const y=max(.54,height(u,v)+1.65)
   if(height(u,v)<0&&ctx.terrain.isClear?.(u,v,.4)!==false)
    ctx.spots.push({id:'oystercatchers',name:'Oystercatcher shore',x:u,y,z:v,
     heading:(atan2(strip.tz,strip.tx)*180/PI+360)%360,
     tilt:atan2(height(strip.x,strip.z)+.17-y,6.7)*180/PI})
  }
 }
 return frame=>{
  const eye=frame.camera.position,d=frame.fullRange?Infinity:frame.near==='low'?45:frame.near==='medium'?70:102
  const visitor=frame.sub?.pos??(frame.diving?eye:null)
  const dt=frame.paused?0:max(0,frame.dt??0)
  for(const b of birds){
   const r=(eye.x-b.strip.x)**2+eye.y**2+(eye.z-b.strip.z)**2
   b.skin.visible=frame.air&&r<d*d
   b.shade.visible=b.skin.visible&&(frame.fullRange||r<35*35)
   if(!b.skin.visible||(!dt&&b.last!=null))continue
   if(dt>0)advance(b,frame.clock,dt,visitor)
   forage(b,frame.clock,dt,visitor,height)
   b.last=frame.clock
  }
 }
}
