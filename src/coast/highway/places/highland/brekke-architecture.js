import {concrete} from '../../../village/finishes.js'

const {sin,cos,hypot,atan2,max,min}=Math
const faces=[0x69767a,0x9ba6a9,0xc1cbcd]
const section=[[0,.465],[-.062,.506],[-.062,.58],[0,.621],[-.062,.662],[-.062,.736],[0,.777]]
const rock=[0x78786c,0x69695f,0x80796b,0x717776,0x595d5b,0x888479]

// Match the seven bends and the end mitre of the W-beam in bridges.js.
// The last two bays splay away from the lane and dip into the embankment.
function approach(g,ground,side,half,skew,grade,length){
 const fine=g.near(80),offset=half+.21,extent=side*(offset+.68)
 const end=ground(extent,length)-grade*length-.86
 function at(s,u,h){
  const t=s/length,r=max(0,(t-.28)/.72),w=offset+u
  return [side*(w+.68*t*t),grade*s+h+end*r*r,s+side*w*skew*(1-t)]
 }
 let prev
 for(let j=0;j<=12;j++){
  const row=section.map(([u,h])=>at(j*length/12,u,h))
  if(prev)for(let i=0;i<6;i++)
   g.quad(prev[i],row[i],row[i+1],prev[i+1],faces[i%3])
  prev=row
 }
 // Galvanised channel sections, spacer blocks, and the dark hex nuts in
 // the valley of the corrugation. Set each foot into the actual bank.
 for(const t of [.21,.5,.76]){
  const s=t*length,[x,y,z]=at(s,.136,.705)
  const bottom=ground(x,z)-.25
  const post=g.local(x,y,z,atan2(1.36*side*t,length))
  post.box(0,(bottom-y)*.5,0,.098,y-bottom,.104,0x829094)
  post.box(-side*.091,-.084,0,.088,.153,.103,0x526064)
  const detail=post.near(80)
  detail.box(0,.005,0,.112,.013,.116,0xabb5b5)
  detail.rod([-side*.13,-.084,0],[-side*.154,-.084,0],.031,0x657174,10)
  detail.rod([-side*.15,-.084,0],[-side*.173,-.084,0],.019,0xd0d4cc)
 }
 // Round off the exposed tubular handrail and tuck the end behind the
 // beam. A sleeve joins each return to its already modelled deck rail.
 fine.rod(at(-.066,.12,1.11),at(.082,.12,1.11),.067,0x78878a,10)
 let last
 for(let i=-1;i<=9;i++){
  const a=min(8,max(0,i))*Math.PI/16
  const ring=[]
  for(let j=0;j<10;j++){
   const b=j*Math.PI/5,r=.235+.057*cos(b)
   ring.push(at(i<0?0:.34+r*sin(a),.12+.057*sin(b),i>8?.596:.875+r*cos(a)))
  }
  if(last)for(let k=0;k<10;k++){
   const n=(k+1)%10
   g.quad(last[k],ring[k],ring[n],last[n],0xa4afb3)
  }
  last=ring
 }
 g.box(...at(.575,.095,.624),.196,.121,.14,0x56646c)
}

// A short tapered return from the outer corner of each existing abutment.
// The backing below the verge closes the gap left by the narrow bridge
// shoulder as the road crosses from the deck onto solid ground.
function returnWall(g,ground,side,half){
 const cast=g.finish(concrete,[1.6,0,1.1],[0,1.6,0])
 const wall=cast(0x86857e),cap=cast(0xa8a79e),base=cast(0x696b65)
 const start=half+.47,run=1.47,spread=1.26
 const h=max(-.45,min(-.09,ground(side*(start+spread),run)+.16))
 const at=(t,u,y)=>[side*(start+spread*t+u),.131+(h-.131)*t+y,run*t]
 let prev
 for(let j=0;j<=3;j++){
  const t=j/3
  const row=[at(t,-.19,0),at(t,.155,0),at(t,.19,-.042),
   at(t,.19,-.178),at(t,.157,-.187),at(t,.157,-1.48)]
  if(prev)for(let k=0;k<5;k++){
   const paint=[cap,cap,wall,base,wall][k]
   g.quad(prev[k],row[k],row[k+1],prev[k+1],paint,k===4?[.96,.87,.43,.48]:undefined)
  }
  prev=row
 }
 g.quad(at(1,-.19,0),at(1,.16,0),at(1,.16,-1.48),at(1,-.19,-1.48),wall)
 const edge=(s,y)=>[side*(half+.089+.078*s),y,s]
 g.quad(edge(0,-.072),at(0,-.19,0),at(1,-.19,0),edge(run,-.088),wall)
 g.quad(at(1,-.19,0),edge(run,-.088),edge(run,-1.24),at(1,-.19,-1.48),base)
 g.quad(edge(0,-.072),edge(run,-.088),edge(run,-1.24),edge(0,-1.24),base)
}

// Angular pitching alongside the two outlets. Keep the grassy, nearly
// level side of Bastemyra intact where the terrain reaches the deck.
function bank(g,ground,side,half,random){
 const stone=g.finish(concrete,[1.3,0,0],[0,1.3,0])
 for(let j=0;j<4;j++)for(let k=0;k<15;k++){
  const u=1.12+.375*k+.27*random()
  const x=side*(half+u),z=.15*min(u,4)-1.12+.36*j+.3*random()
  const y=ground(x,z)
  if(y>-.35||y<-g.y-.25)continue
  const r=(.214+.19*random())*(j===3?.64:1)
  const color=stone(rock[Math.floor(random()*rock.length)])
  const phase=random(),peak=[x+r*(.55*random()-.24),y+r*(.45+.3*random()),z-r*.13]
  const ring=[]
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3+phase,b=r*(.73+.43*random())
   const dx=b*sin(a),dz=b*cos(a)*.82
   const foot=min(y-.68*r,ground(x+dx,z+dz)-.09)
   ring.push([[x+dx,foot,z+dz],[x+dx*.78,y+random()*.49*r,z+dz*.82]])
  }
  for(let i=0;i<6;i++){
   const [a,b]=ring[i],[c,d]=ring[(i+1)%6]
   g.quad(a,c,d,b,color,[.45,.46,.98,.88])
   g.tri(b,d,peak,color,[.88,.98,1.1])
  }
 }
}

export function addBrekkeArchitecture(site){
 // OSM 435540586 Brekkeelva Flomløp and 435548131 Bastemyra bru.
 // Fit the returns to the actual meshed spans. Stone and steel treatments
 // are reconstructions, not surveys of individual bridge components.
 for(const [id,dx,dz,length] of [[624,42,5,7],[625,-42,24,6.3]]){
  const road=site.roads.find(r=>r.id===id)
  if(!road?.flags)continue
  const {points,ys,w,flags}=road
  const first=points.findIndex(([x,z],i)=>flags[i]===2&&hypot(x-site.x-dx,z-site.z-dz)<8)
  if(first<1)continue
  let last=first+1
  while(flags[last]===2)last++
  if(last>=points.length-1)continue
  let seed=id
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  for(const [i,dir] of [[first,-1],[last,1]]){
   const [x,z]=points[i],[u,v]=points[i+dir],[a,b]=points[i-dir]
   const yaw=atan2(u-x,v-z),skew=Math.tan((yaw-atan2(x-a,z-b))*.5)
   const grade=(ys[i+dir]-ys[i])/hypot(u-x,v-z)
   const g=site.g.near(180).local(x,ys[i],z,yaw)
   const ground=(p,q)=>site.height(x+p*g.c+q*g.s,z-p*g.s+q*g.c)-g.y
   for(const side of [-1,1]){
    approach(g,ground,side,w/2,skew,grade,length)
    returnWall(g,ground,side,w/2)
    bank(g,ground,side,w/2,random)
   }
  }
 }
}
