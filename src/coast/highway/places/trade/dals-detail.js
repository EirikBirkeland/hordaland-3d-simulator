import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

const {sin,cos,PI,max,min,floor,hypot,atan2}=Math
const mix=(a,b,t)=>a+(b-a)*t
const lerp=(p,q,t)=>p.map((v,i)=>mix(v,q[i],t))

// Return point beside Fv57 and tangent, with s=0 on the pin. Offset
// positive to the rising bank, negative to the shop. Samples are ~5.2m.
function along(road,pin){
 const {points,ys}=road
 return (s,u)=>{
  const n=pin+floor(s),t=s-floor(s)
  const [x,z]=points[n],[a,b]=points[n+1]
  const yaw=atan2(a-x,b-z)
  return [mix(x,a,t)+u*cos(yaw),mix(ys[n],ys[n+1],t),mix(z,b,t)-u*sin(yaw),yaw]
 }
}

// Glass collection point on a low pad just off the shop apron. The
// container design and position within the lot are scenic estimates.
function collection(g,r){
 const shell=r?0x46635b:0x79847b,collar=0x394541
 const fine=g.near(80)
 g.shadow(0,.011,0,1.66,1.67,.46)
 g.rod([0,.016,0],[0,.15,0],.72,collar,16)
 const point=(angle,y,w)=>[sin(angle)*w,y,cos(angle)*w]
 const rings=[[.13,.735],[.23,.77],[.94,.74],[1.23,.66],[1.42,.53],[1.54,.32],[1.56,.095]]
 for(let k=0;k<16;k++){
  const a=k*PI/8,b=a+PI/8
  for(let j=1;j<rings.length;j++){
   const [y,w]=rings[j-1],[Y,W]=rings[j]
   g.quad(point(a,y,w),point(b,y,w),point(b,Y,W),point(a,Y,W),shell,
    j===2?[.67,.68,.98,.98]:undefined)
  }
  if(k%2===0)fine.rod(point(a,.24,.766),point(a,.92,.739),.019,shell)
 }
 g.rod([0,1.53,0],[0,1.589,0],.113,collar,10)
 const hoop=[[-.068,1.57,0],[-.068,1.68,0],[0,1.733,0],[.068,1.68,0],[.068,1.57,0]]
 for(let j=1;j<hoop.length;j++)fine.rod(hoop[j-1],hoop[j],.016,0x8a9088)
 for(const dir of [-1,1]){
  const f=g.local(0,0,0,dir*.39)
  f.rod([0,1.15,.58],[0,1.21,.732],.166,0xb9bba6,16)
  f.rod([0,1.19,.692],[0,1.218,.748],.13,0x242c2c,16)
  f.rod([0,.7,.73],[0,.7,.764],.101,0xe0e0cf,12)
  const ink=0x3a6657
  const label=f.near(80)
  label.box(0,.685,.771,.046,.082,.012,ink)
  label.box(0,.74,.771,.025,.03,.012,ink)
 }
}

function approach({g,height},shop,road,at){
 const f=g.local(shop.x,0,shop.z,shop.yaw).local(0,0,shop.d/2)
 const asphalt=f.finish(concrete,[2.7,0,0],[0,0,2.7])(0x696a68)
 const aggregate=f.finish(concrete,[1.25,0,0],[0,0,1.7])(0x918c7d)
 const mid=g.near(180)
 // Follow houses.js exactly along the 13-panel seam. Across the
 // entrance, take up the height change towards the bridge abutment.
 function apron(u,v){
  const {x,z}=f.local(u,0,v)
  return [x,max(height(x,z)+.065,shop.y-.12-.15*v),z]
 }
 function side(a,b){
  const toe=([x,y,z])=>[x,min(height(x,z),y)-.24,z]
  g.quad(a,b,toe(b),toe(a),aggregate,[.96,1,.41,.45])
 }
 let prev
 for(let i=0;i<=13;i++){
  const t=i/13
  const a=apron(shop.w*(t-.5),10)
  const [x,y,z]=at(6-3.63*t,-road.w/2-.45)
  const b=[x,y-.082,z]
  const row=[]
  for(let k=0;k<=16;k++){
   const q=lerp(a,b,k/16)
   if(k&&k<16)q[1]=max(q[1],height(q[0],q[2])+.067)
   row.push(q)
   if(!k)continue
   const p=row[k-1]
   if(i===0||i===13)side(p,q)
   if(i)g.quad(prev[k-1],prev[k],q,p,k===16?aggregate:asphalt)
  }
  // Reinforced edge above the drop to the little channel beside the
  // bridge. Keep the cast kerbs on the uphill side of the drop.
  if(!i)for(let k=1;k<=14;k++){
   const p=row[k-1],q=row[k],length=hypot(q[0]-p[0],q[2]-p[2])
   const yaw=atan2(q[0]-p[0],q[2]-p[2]),pitch=-atan2(q[1]-p[1],length)
   const slab=mid.local(...lerp(p,q,.5),yaw)
   slab.box(.09,.027,0,.18,.178,length/cos(pitch)-.012,aggregate,0,pitch)
  }
  prev=row
 }
 // The north end is a separate, nearly level strip against the next
 // building. Align its return and foundation with the existing paving.
 const w=shop.w/2
 const pad=f.local(w+1.89,0,5.73)
 const level=height(pad.x,pad.z)+.23
 pad.box(0,level-.34,0,3.78,.68,4.36,aggregate)
 for(let j=0;j<2;j++)collection(pad.near(180).local(.35,level,(j-.5)*1.94,-PI/2+.12*j),j)
 function rim(a){const p=apron(a,7.91);p[1]=level;return p}
 for(let k=0;k<6;k++){
  const u=w+k*.63
  const p=rim(u),q=rim(u+.63),a=apron(u,10),b=apron(u+.63,10)
  g.quad(p,a,b,q,asphalt)
  side(a,b)
  if(k===5)side(q,b)
 }
}

// On the inside of the north bend the hillside climbs 7–9 m in its
// first 12 m from the centreline. Pick out the bedding on the steepest
// parts only. Each ledge has a buried back and broken, tapering ends.
function cutting({g,height},at){
 const rand=random(570620),fine=g.near(80),mid=g.near(180)
 const stone=g.finish(concrete,[0,0,2.5],[0,2.2,0])
 const tones=[0x73736f,0x848077,0x747477,0x6d706e,0x787974,0x797770]
 const shadow=stone(0x555652),vein=stone(0xaba696)
 const mat=()=>stone(tones[floor(rand()*tones.length)])

 // Between ledges the wet, darker parent rock shows through. Bury
 // the rim in the bank and lose the outcrop under turf at each end.
 const weather=[0x5a5b54,0x67665a,0x606159,0x646559].map(stone)
 const grain=random(6238)
 let last
 for(let i=0;i<=65;i++){
  const row=[],s=-11.9+i*.204
  for(let j=0;j<=8;j++){
   const u=5.41+.626*j+.33*sin(s*2.3+.62*j)+.25*grain()
   const [x,,z]=at(s+.13*grain(),u)
   const margin=!i||!j||i===65||j===8
   const relief=margin?-.68:.14+.31*grain()+.19*sin(.46*i+.66*j)
   const q=[x,height(x,z)+relief,z]
   if(i&&j){
    const rock=weather[floor(4*grain())]
    const light=.73+.18*grain()
    g.quad(last[j-1],row[j-1],q,last[j],rock,[light,.84,1.04,.96])
   }
   row.push(q)
  }
  last=row
 }
 function ledge(s,depth,length,h){
  const [x,,z,yaw]=at(s,depth)
  const dx=cos(yaw),dz=-sin(yaw)
  const slope=(height(x+dx,z+dz)-height(x-dx,z-dz))/2
  if(slope<.62)return
  const n=4+floor(rand()*4),color=mat(),flank=mat()
  const edge=h*(.58+.43*rand()),rise=(rand()-.63)*.32
  let prev
  for(let i=0;i<=n;i++){
   const t=(i+(i&&i<n?.49*(rand()-.5):0))/n
   const reach=length*(t-.5),end=i===0||i===n
   const a=x+reach*sin(yaw),b=z+reach*cos(yaw)
   const grade=height(a,b)
   const top=grade+rise*reach+edge*(end?-.42:.56+rand()*.37)
   const lip=h*(end?.17:-.15-.28*rand())
   const p=(u,Y)=>[a+u*dx,Y,b+u*dz]
   const row=[
    p(h*.23,min(top-.34,grade-.58*h)),
    p(lip-.19*h,top-h*(.83+.35*rand())),
    p(lip,top-.16*h),
    p(lip+.26*h,top),
    p(1.5*h,grade-.24)
   ]
   if(prev){
    const [A,B,C,D,E]=prev,[a,b,c,d,e]=row
    g.quad(A,a,b,B,shadow,[.36,.43,.73,.63])
    g.tri(B,b,c,color,[.68,.61,.95])
    g.tri(B,c,C,color,[.72,1,.96])
    g.quad(C,c,d,D,flank,[.81,.9,1.06,1.17])
    g.quad(D,d,e,E,flank,[1.04,1.12,.69,.77])
    if(rand()<.39){
     // A short quartz lens lies on one triangular face. Keep the
     // points barycentric so pale seams do not float off the rock.
     const point=(u,v)=>lerp(lerp(B,b,u),c,v).map((a,j)=>a-.012*[dx,0,dz][j])
     fine.tri(point(.08,.19),point(.65,.55),point(.42,.48),vein)
    }
   }
   if(end){
    mid.quad(row[0],row[1],row[2],row[4],shadow)
    mid.tri(row[2],row[3],row[4],flank)
   }
   prev=row
  }
 }
 for(let j=0;j<4;j++){
  for(let s=-12.6+rand();s<1.72;){
   const length=1.45+rand()*4.35
   const depth=6.55+1.16*j+.49*sin(.92*s+j*.38)+rand()*.3
   ledge(s,depth,length,.77+1.23*rand())
   s+=length*(.83+.57*rand())/5.2
  }
 }
 // Small, splintered chips in the shallow ditch at the foot of the cut.
 for(let i=0;i<128;i++){
  const s=-12+rand()*13.18,u=4.55+1.58*rand()
  const [x,,z,yaw]=at(s,u),y=height(x,z)
  const r=.05+.26*rand()**2,c=mat()
  const chip=mid.local(x,y,z,yaw+rand()*.64)
  const a=[-r,-.3*r,-r],b=[r,-.83*r,-1.4*r],d=[.68*r,-.4*r,r],e=[-.64*r,-.58*r,1.52*r]
  const p=[-.32*r,.51*r,.37*r],q=[.21*r,.76*r,-.5*r]
  chip.tri(a,e,p,c)
  chip.tri(a,p,q,c)
  chip.tri(a,q,b,c)
  chip.tri(b,q,d,c)
  chip.tri(d,q,p,c)
  chip.tri(d,p,e,c)
 }
}

export function build(site){
 const road=site.roads.find(r=>r.id===620)
 const shop=site.buildings.find(b=>b.id===920046044)
 if(!road)return
 const pin=road.points.findIndex(([x,z])=>hypot(x-site.x,z-site.z)<.5)
 if(pin<14||pin+7>=road.points.length)return
 const at=along(road,pin)
 if(shop)approach(site,shop,road,at)
 cutting(site,at)
}
