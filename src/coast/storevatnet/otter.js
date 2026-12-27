import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {sin,cos,abs,PI,min,max,hypot,atan2,exp}=Math
const {smoothstep,clamp,lerp}=T.MathUtils
const tau=2*PI

// A small tile of wet guard hairs. The long axis of the grain follows the
// spine. Reserve one corner for the slicker nose and eyes.
function coat(){
 const w=512,h=256,data=new Uint8Array(w*h*4),rand=random(731)
 for(let y=0;y<h;y++){
  let lock=rand(),hair=rand()
  for(let x=0;x<w;x++){
   const j=(y*w+x)*4
   if(rand()<.043)lock=rand()
   if(rand()<.22)hair=rand()
   const v=202+45*lock+32*(hair-.5)+10*(rand()-.5)
   data[j]=data[j+1]=data[j+2]=min(255,v)
   data[j+3]=255
   if(x<12&&y<12)data.set([95,95,95,255],j)
  }
 }
 const map=new T.DataTexture(data,w,h)
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true
 map.needsUpdate=true
 return map
}

// Distance along the body (+Z towards nose), dorsal and ventral outlines,
// half-width. The neck, muscled tail root and flattened tip share one skin.
const profile=[
 [.371,.092,.092,0],
 [.368,.101,.072,.018],[.358,.11,.054,.034],[.34,.116,.043,.047],
 [.316,.135,.035,.055],[.293,.146,.028,.064],[.265,.151,.021,.072],
 [.24,.145,.011,.071],[.216,.131,-.01,.067],[.194,.113,-.039,.064],
 [.165,.093,-.068,.066],[.125,.08,-.093,.073],[.082,.08,-.109,.082],
 [.03,.085,-.117,.088],[-.034,.09,-.119,.09],[-.094,.092,-.115,.089],
 [-.158,.088,-.108,.084],[-.206,.085,-.099,.082],[-.25,.084,-.091,.085],
 [-.295,.077,-.083,.082],[-.34,.059,-.074,.067],[-.375,.04,-.063,.053],
 [-.401,.025,-.057,.046],[-.45,.012,-.056,.041],[-.51,-.001,-.056,.035],
 [-.57,-.014,-.058,.029],[-.64,-.027,-.058,.023],[-.71,-.038,-.059,.016],
 [-.763,-.046,-.058,.009],[-.784,-.051,-.055,.003],[-.79,-.053,-.053,0]
]
function model(){
 const xyz=[],colors=[],indices=[],uv=[],joints=[],weights=[],bones=[]
 const tint=new T.Color(),rand=random(987)
 function bone(x,y,z,parent){
  const b=new T.Bone()
  b.position.set(x,y,z)
  if(parent!==undefined)bones[parent].add(b)
  return bones.push(b)-1
 }
 const spine=[.21,.094,-.06,-.218,-.334,-.46,-.58,-.69,-.777]
 for(const z of spine)bone(0,0,z)
 function vertex(x,y,z,color,joint,u=.5,v=.5){
  xyz.push(x,y,z)
  tint.set(color).toArray(colors,colors.length)
  uv.push(u,v)
  if(joint!==undefined){
   joints.push(joint,0,0,0)
   weights.push(1,0,0,0)
   return
  }
  let i=0
  while(i<spine.length-2&&z<spine[i+1])i++
  const t=clamp((spine[i]-z)/(spine[i]-spine[i+1]),0,1)
  joints.push(i,i+1,0,0)
  weights.push(1-t,t,0,0)
 }
 function strip(start,n){
  for(let j=0;j<n;j++){
   const a=start+j,b=start+(j+1)%n
   indices.push(a,a+n,b,b,a+n,b+n)
  }
 }
 const umber=new T.Color(0x483126),sable=new T.Color(0x2a211d)
 const cream=new T.Color(0xd6b892),fur=new T.Color()
 for(const [i,[z,top,bottom,r]] of profile.entries()){
  const start=xyz.length/3
  for(let j=0;j<32;j++){
   const a=tau*j/32-PI/2,h=sin(a),x=r*cos(a)
   const y=lerp(bottom,top,(1+h)*.5)
   const throat=smoothstep(z,.085,.292)*(1-smoothstep(h+.055*sin(z*72+4*a),-.61,.03))
   const belly=.13*(1-smoothstep(h,-.92,-.3))*smoothstep(z,-.46,-.14)
   const dorsal=.28+.65*smoothstep(h,-.42,1)
   fur.copy(umber).lerp(sable,dorsal).lerp(cream,throat*.85+belly)
   fur.multiplyScalar(.9+.25*rand())
   vertex(x,y,z,fur,undefined,.045+(.37-z)*.81,.06+.92*j/32+.008*sin(z*24+a))
  }
  if(i)strip(start-32,32)
 }
 // Round pads and features share the skin's skeleton and draw call.
 function oval(joint,x,y,z,rx,ry,rz,color,slick=false,tilt=0,n=12){
  const ct=cos(tilt),st=sin(tilt)
  for(let k=0;k<=8;k++){
   const a=k*PI/8,start=xyz.length/3
   for(let j=0;j<n;j++){
    const t=j*tau/n,dx=rx*sin(a)*cos(t),dy=ry*sin(a)*sin(t)
    vertex(x+ct*dx-st*dy,y+ct*dy+st*dx,z+rz*cos(a),color,joint,
     slick?.011:.12+.75*k/8,slick?.022:.24+.32*j/n)
   }
   if(k)strip(start-n,n)
  }
 }
 // Tapered curved whiskers, lip line and toes. Construct a stable frame
 // normal to the curve at each section.
 function thread(joint,path,color,n=5){
  const axis=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3()
  for(let i=0;i<path.length;i++){
   const a=path[max(0,i-1)],b=path[min(i+1,path.length-1)]
   const [x,y,z,r]=path[i],start=xyz.length/3
   axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
   u.set(-axis.z,0,axis.x).normalize()
   v.crossVectors(u,axis)
   for(let j=0;j<n;j++){
    const c=r*cos(tau*j/n),s=r*sin(tau*j/n)
    vertex(x+c*u.x+s*v.x,y+c*u.y+s*v.y,z+c*u.z+s*v.z,color,joint)
   }
   if(i)strip(start-n,n)
  }
 }
 oval(0,0,.065,.341,.038,.02,.022,0xb49a77)
 oval(0,0,.099,.366,.024,.012,.012,0x171416,true)
 oval(0,0,.093,.37,.015,.009,.008,0x171416,true)
 const paws=[]
 for(const side of [-1,1]){
  const s=side
  oval(0,s*.021,.082,.35,.027,.021,.021,0xb89c7a,false,s*.12)
  oval(0,s*.013,.1,.376,.005,.003,.0025,0x030203,false,s*.36)
  thread(0,[[0,.085,.373,.001],[s*.003,.07,.369,.0016],[s*.02,.064,.363,.0016],
   [s*.035,.064,.354,.0013],[s*.046,.07,.337,0]],0x2e201c)
  // Dark lids, iris, cornea, pinpoint reflection and small folded pinna.
  oval(0,s*.043,.114,.311,.014,.011,.013,0x38251c)
  oval(0,s*.045,.115,.315,.009,.008,.009,0x26170e,true)
  oval(0,s*.048,.116,.318,.0068,.0068,.007,0x09090b,true)
  oval(0,s*.05,.119,.3235,.0016,.0016,.0015,0xe9e8dd)
  oval(0,s*.063,.119,.235,.011,.019,.014,0x674c36,false,-s*.34)
  oval(0,s*.07,.119,.24,.006,.012,.009,0x251712,false,-s*.34)
  oval(0,s*.073,.116,.244,.004,.007,.007,0x805c43)
  for(let i=0;i<13;i++){
   const t=i/12,x=.02+.018*rand(),z=.368-.014*t,y=.076+.016*rand()
   const reach=.069+.044*rand(),dy=.038*(t-.58)
   thread(0,[[s*x,y,z,.00065],[s*.056,y+dy*.46,z+.008,.00046],
    [s*reach,y+dy,z-.013-.05*t,.00009]],i%3?0xceba9e:0x856d53,3)
  }
  for(const rear of [false,true]){
   const z=rear?-.269:.107,y=rear?-.034:-.052,x=s*(rear?.057:.051)
   const parent=rear?3:1,joint=bone(x,y,z-spine[parent],parent),f=rear?1:.73
   paws.push({joint,side,rear})
   oval(joint,x,y-.023,z-.026,.034*f,.045*f,.066*f,0x423027,false,s*.29)
   oval(joint,x+s*.013,y-.054*f,z-.077*f,.024*f,.027*f,.047*f,0x38271e)
   oval(joint,x+s*.017,y-.066*f,z-.126*f,.035*f,.014*f,.05*f,0x291f19)
   for(let i=-2;i<=2;i++){
    const q=x+s*.017+.011*i*f,end=z-(.195-.007*abs(i))*f
    thread(joint,[[q,y-.065*f,z-.11*f,.008*f],[q+.002*i,y-.068*f,z-.16*f,.008*f],
     [q+.004*i,y-.07*f,end,.005*f],[q+.004*i,y-.072*f,end-.005,0]],0x332720,6)
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setIndex(indices)
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 geometry.computeVertexNormals()
 const map=coat(),mat=new T.MeshStandardMaterial({vertexColors:true,map,roughnessMap:map,
  roughness:.49,bumpMap:map,bumpScale:.0008})
 const mesh=new T.SkinnedMesh(geometry,mat)
 for(let i=0;i<spine.length;i++)mesh.add(bones[i])
 mesh.bind(new T.Skeleton(bones))
 geometry.addEventListener('dispose',()=>mesh.skeleton.dispose())
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,0,-.19),.82)
 mesh.name='Storevatnet · Lutra lutra'
 mesh.receiveShadow=true
 function pose(t,phase,wet,breath,turn){
  // Dorsoventral travelling wave. The tapered tail follows the hips,
  // with lateral flex reserved primarily for steering around the point.
  const amp=.3+.7*wet
  for(let i=1;i<spine.length;i++){
   const d=.21-spine[i],a=phase-6.7*d
   const flex=d*d*amp
   bones[i].position.y=flex*.077*sin(a)
   bones[i].position.x=d*d*(.046*cos(a*.7)+turn*.38)
   bones[i].rotation.x=amp*(.154*d*sin(a)-.516*d*d*cos(a))
   bones[i].rotation.y=-d*(turn*.72+.09*cos(a*.7))
  }
  bones[0].position.y=.01*breath-.051*wet
  bones[0].rotation.set(.22*wet-.18*breath-.022*sin(3.6*t),
   .19*sin(1.67*t)*breath+.073*sin(t*.91),.042*cos(t*1.4))
  for(const {joint,side,rear} of paws){
   const stroke=phase+(rear?0:PI)+(side<0?PI*(1-wet):0)
   bones[joint].rotation.set((rear?.34:.19)*sin(stroke)-.16,
    -side*(.16+.22*cos(stroke)),side*.34*sin(stroke+.5))
  }
 }
 return {mesh,pose}
}

// Local offsets from the south point of the large island. Two passes out
// from the point, then a longer loop along the west bank. Move shallow
// control points offshore before computing distances along the curve.
function patrol(lake,x,z){
 const track=[[-2.7,6.3],[5,6],[14,5],[21,7],[18,12],[6,14],[-9,10],
  [-25,-1],[-37,-17],[-38,-37],[-29,-61],[-22,-65],[-23,-52],[-30,-33],
  [-28,-19],[-17,-5],[-9,3]]
 const points=track.map(([u,v])=>{
  let a=x+u,b=z+v
  for(let i=0;i<12&&lake.depth(a,b)<1.55;i++){
   if(v<-8)a-=1
   else b+=1
  }
  return new T.Vector3(a,0,b)
 })
 const curve=new T.CatmullRomCurve3(points,true)
 curve.arcLengthDivisions=600
 return curve
}

export function otter(lake){
 const [x,z]=lake.holes[2].reduce((a,b)=>a[1]>b[1]?a:b)
 const rand=random(6106),p=new T.Vector3(),ahead=new T.Vector3(),behind=new T.Vector3()
 let animal,route,length,travel=0,time=0,phase=0,vertical=0,speed=.61
 let sink=.065,air=true,change=9.6,dive=1.2,alarm=0,nextWake=0,wet=false
 function update({camera,dt,paused,underwater}){
  lake.otterPosition=null
  const eye=camera.position,dx=eye.x-x,dz=eye.z-z
  if(dx< -99||dx>81||dz< -126||dz>73||abs(eye.y-lake.level)>42){
   if(animal)animal.mesh.visible=false
   return
  }
  if(!animal){
   if(hypot(dx,dz)>40&&hypot(dx+32,dz+40)>31)return
   route=patrol(lake,x,z)
   length=route.getLength()
   animal=model()
   lake.root.add(animal.mesh)
   if(dz< -25)travel=length*.61
  }
  const {mesh,pose}=animal,h=paused?0:min(.1,dt)
  time+=h
  if(h&&mesh.visible&&eye.distanceToSquared(mesh.position)<(underwater?1.7:2.4)**2){
   alarm=2.7
   if(air)change=time
  }
  alarm=max(0,alarm-h)
  if(time>=change){
   air=!air
   change=time+(air?4.2+rand()*5.8:9+rand()*10)
   if(!air)dive=.98+rand()*1.65
  }
  const breath=air?(1-smoothstep(sink,.09,.23))*(.5+.5*sin(time*2.7+.8))**3:0
  const pace=(air?.68-.34*breath:1.17)+.14*sin(time*1.46)+.08*cos(time*.71)+.56*alarm
  speed+=(pace-speed)*(1-exp(-h*2.8))
  phase+=h*(3.4+speed*4.2)
  travel=(travel+speed*h)%length
  // When the loop returns to the point, come up early enough for the
  // muzzle to clear the water on the eastbound crossing.
  if(!air&&travel>length-5&&alarm===0){
   air=true
   change=time+12
  }
  route.getPointAt(travel/length,p)
  route.getPointAt(((travel+1.35)%length)/length,ahead)
  route.getPointAt(((travel+length-.88)%length)/length,behind)
  const heading=atan2(ahead.x-behind.x,ahead.z-behind.z)
  const turn=atan2(ahead.x-p.x,ahead.z-p.z)-atan2(p.x-behind.x,p.z-behind.z)
  const bend=clamp(atan2(sin(turn),cos(turn)),-.6,.6)
  const floor=min(lake.depth(p.x,p.z),lake.depth(behind.x,behind.z),lake.depth(ahead.x,ahead.z))
  const clearance=max(.07,floor-.58)
  const target=air?.062+.005*cos(time*2.7):min(clearance,dive+.27*sin(.95*time))
  const rate=clamp((target-sink)*2.8,-1.04,1.19)
  vertical+=(rate-vertical)*(1-exp(-h*8))
  sink=clamp(sink+h*vertical,.055,clearance)
  p.y=lake.level-sink
  mesh.position.copy(p)
  mesh.visible=floor>.32&&eye.distanceToSquared(p)<(underwater?25:57)**2
  const submerged=smoothstep(sink,.078,.33)
  if(mesh.visible){
   lake.otterPosition=mesh.position
   mesh.rotation.set(atan2(vertical,speed+.21)*smoothstep(sink,.079,.29),
    heading,-.37*bend+.045*sin(phase)*submerged,'YXZ')
   pose(time,phase,submerged,breath,bend)
  }
  // The first breath makes a wider ring. Small alternating disturbances
  // at the shoulders then trail off behind the swimming animal.
  const below=sink>.156
  if(h&&mesh.visible){
   if(wet!==below){
    lake.ripple(p.x,p.z,below?.68:.86)
    nextWake=time+.42
   }else if(!below&&time>=nextWake){
    const side=sin(phase)>0?.085:-.085
    lake.ripple(p.x+side*cos(heading),p.z-side*sin(heading),.17+.28*speed)
    nextWake=time+.28+.14*rand()
   }
  }
  wet=below
 }
 return {update}
}
