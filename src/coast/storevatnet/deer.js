import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {sin,cos,PI,atan2,hypot,sqrt,max,min,abs}=Math
const {clamp,damp,lerp,smoothstep:smooth}=T.MathUtils
const tau=2*PI
const angle=a=>atan2(sin(a),cos(a))
const meadow=[16384,-3346]

// Short overlapping hairs. The first texture axis follows the long axis
// of each limb or the spine, including around the bends in the neck.
function hair(){
 const n=256,data=new Uint8Array(n*n*4),rand=random(35197)
 for(let y=0;y<n;y++){
  let strand=rand()
  for(let x=0;x<n;x++){
   if(rand()<.093)strand=rand()
   const v=181+61*strand+13*rand()
   data.set([v,v,v,255],4*(x+n*y))
  }
 }
 const map=new T.DataTexture(data,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=map.needsUpdate=true
 return map
}

// Cervus elaphus, metres, facing +X. Skin all parts into a single draw.
// Station coordinates belong to their joint's local frame at zero pose.
function hide(stag){
 const xyz=[],rgb=[],uv=[],joint=[],weight=[],index=[],color=new T.Color()
 const coat=stag?0x975437:0xb96b3d,ridge=stag?0x633e2b:0x854628
 const mane=stag?0x543627:0x965639,buff=0xdeb478,sock=0x6d4431,hoof=0x342923
 // Horizontal sections have a vertical radius and a half breadth.
 // Descending sections are perpendicular to the long axis of the leg.
 function loft(bone,n,rows,paint,down=false){
  const base=xyz.length/3
  for(let i=0;i<rows.length;i++){
   const [x,y,h,w,z=0,b=bone]=rows[i]
   for(let j=0;j<n;j++){
    const c=cos(tau*j/n),s=sin(tau*j/n)
    xyz.push(x+(down?h*c:0),y+(down?0:h*c),z+w*s)
    uv.push(3*(down?y:x)+b*.21,3*((down?x:y)+h*c+.46*(z+w*s)))
    const tint=typeof paint==='function'?paint(c,i,s):paint
    color.setHex(tint).multiplyScalar(.98+.066*c+.037*sin(43*i+19*j+b)).toArray(rgb,rgb.length)
    joint.push(b,0,0,0)
    weight.push(1,0,0,0)
    if(!i)continue
    const a=base+(i-1)*n+j,d=base+(i-1)*n+(j+1)%n
    index.push(a,d,a+n,d,d+n,a+n)
   }
  }
 }
 function oval(b,x,y,z,l,h,w,tint){
  loft(b,12,[-1,-.81,-.45,0,.45,.81,1].map(u=>{
   const f=sqrt(1-u*u)
   return [x+l*u,y,h*f,w*f,z]
  }),tint)
 }
 // Narrow loin and deeper ribs. The pale caudal disc wraps around both
 // haunches, with a darker margin meeting the dorsal stripe.
 loft(0,32,[[-.708,.012,.002,.002],[-.682,.013,.12,.104],[-.641,.018,.185,.163],
  [-.589,.019,.23,.191],[-.51,.022,.262,.217],[-.423,.033,.262,.219],
  [-.337,.034,.242,.193],[-.237,.025,.226,.184],[-.096,.004,.251,.204],
  [.065,-.019,.283,.219],[.21,-.034,.31,.228],[.325,-.024,.331,.218],
  [.419,-.014,.324,.208],[.507,-.034,.269,.188],[.581,-.046,.202,.158],
  [.632,-.051,.147,.119],[.668,-.052,.067,.074],[.675,-.04,.001,.001]],
  (c,i)=>i<=2||i===3&&c>-.51&&c<.72?buff:i===3||i===4&&c>-.65||c>.92?ridge:
   c<-.8&&i>5&&i<11?0xcda272:i>13?mane:coat)
 const bulk=stag?1:.81
 loft(1,24,[[-.159,0,.08,.075],[-.047,0,.235,.171],[.085,.009,.246,.169],
  [.179,.018,.214,.157],[.271,.021,.191,.136],[.408,.014,.161,.118],
  [.521,.004,.128,.09],[.628,0,.098,.082],[.675,0,.043,.036]]
  .map(([x,y,h,w])=>[x,y,h*bulk,w*bulk]),(c,i)=>c<-.75&&i>=5?0xc4986b:
   c>.79?ridge:i<3&&c>-.22?coat:mane)
 loft(2,24,[[-.132,.007,.001,.001],[-.095,-.001,.092,.078],[-.051,0,.128,.097],
  [.018,.003,.139,.105],[.08,.004,.124,.098],[.127,.006,.093,.081],
  [.188,-.002,.071,.065],[.249,-.016,.057,.056],[.294,-.026,.059,.058],
  [.328,-.023,.048,.053],[.35,-.027,.03,.037],[.355,-.03,.001,.001]],
  (c,i)=>i>=9?0x261d19:c<-.62&&i>=6?buff:c>.49||i===5&&abs(c)<.24?ridge:
   i<=4?mane:0x885334)
 loft(5,14,[[-.035,0,.031,.036],[.036,-.018,.055,.078],[.116,-.024,.044,.056],
  [.206,-.023,.032,.048],[.281,-.03,.027,.042],[.302,-.027,.013,.031],
  [.308,-.026,.001,.001]],(c,i)=>c>.51?0x3b251f:i>=3?0xe2c198:0x966341)
 for(const s of [-1,1]){
  // Mask, pale eye surround, tear duct, dark iris and reflected sky.
  oval(2,.093,.023,.094*s,.046,.034,.011,0xd1a870)
  oval(2,.105,.017,.096*s,.046,.02,.011,0x462a1a)
  oval(2,.087,.022,.102*s,.024,.018,.012,0x1d1411)
  oval(2,.09,.021,.107*s,.017,.012,.009,0x110e0e)
  oval(2,.084,.026,.115*s,.004,.0035,.0018,0xe2dfcc)
  oval(2,.328,-.012,.048*s,.017,.009,.005,0x110d0d)
  // Long cupped pinnae. The pale interior faces forward.
  loft(s<0?3:4,16,[[0,.204,.001,.001],[-.004,.184,.009,.019],
   [-.006,.139,.018,.042],[-.004,.099,.024,.051],[.004,.062,.024,.045],
   [.004,.026,.018,.029],[0,-.008,.013,.018]],(c,i)=>i<2?ridge:
    c>.68?0xac7960:c>.18?0xe4cfaf:ridge,true)
  if(stag){
   // Burr, main beam, brow tine, trez and divided crown. Each beam
   // sweeps back relative to the lowered facial axis.
   function tine(rows){
    loft(2,9,rows.map(([x,y,z,r])=>[x,y,r,r,s*z]).reverse(),
     (c,i)=>i===0?0xead5af:i===1?0xc7a378:c>.1?0x926a47:0x71523a,true)
   }
   tine([[-.018,.085,.058,.031],[-.044,.144,.074,.032],[-.045,.151,.078,.043],
    [-.052,.162,.082,.031],[-.14,.277,.149,.024],[-.244,.355,.232,.021],
    [-.343,.438,.304,.02],[-.462,.525,.322,.015],[-.555,.585,.31,.003]])
   tine([[-.057,.16,.083,.021],[-.02,.229,.096,.016],[.067,.332,.128,.002]])
   tine([[-.136,.273,.151,.017],[-.117,.339,.176,.011],[-.065,.39,.188,.002]])
   tine([[-.244,.352,.232,.019],[-.244,.444,.27,.013],[-.206,.54,.281,.002]])
   tine([[-.344,.435,.303,.018],[-.365,.527,.316,.012],[-.333,.638,.313,.002]])
   tine([[-.411,.488,.314,.016],[-.454,.577,.38,.011],[-.462,.624,.421,.002]])
  }
 }
 loft(6,12,[[0,.018,.025,.027],[-.02,-.032,.042,.052],[-.02,-.093,.032,.044],
  [-.014,-.141,.014,.022],[-.01,-.153,.001,.001]],(c,i)=>i>=3?buff:ridge,true)
 for(let leg=0;leg<4;leg++){
  const b=7+leg*4,fore=leg<2
  // Segments share a ring at each joint. The long cannon finishes in
  // a raised fetlock over a short pastern and two separately shaped toes.
  loft(b,14,[[0,.117,.008,.008],[0,.047,fore?.123:.151,.081],
   [0,-.087,fore?.135:.157,.093],[0,-.198,fore?.103:.128,.082],
   [0,0,fore?.071:.084,.063,0,b+1],[0,-.096,fore?.052:.064,.048,0,b+1],
   [0,-.183,fore?.035:.044,.031,0,b+1],[0,0,fore?.038:.046,.033,0,b+2],
   [0,-.074,.025,.024,0,b+2],[0,-.187,.02,.018,0,b+2],
   [0,0,.03,.028,0,b+3],[.011,-.035,.024,.022,0,b+3],
   [.023,-.057,.028,.026,0,b+3]],(c,i)=>i<=3?coat:i<6?0x955637:
    i>=10?sock:c>0?0x7d5038:0xb08a62,true)
  for(const side of [-1,1]){
   loft(b+3,9,[[.023,-.044,.026,.013,side*.012],[.035,-.063,.042,.017,side*.015],
    [.043,-.092,.051,.017,side*.018],[.041,-.095,.045,.012,side*.018]],hoof,true)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
 g.setIndex(index)
 g.computeVertexNormals()
 return g
}

function animal(group,material,geometry,name,scale,x,z,yaw,phase){
 const bones=Array.from({length:23},()=>new T.Bone())
 const rig=new T.Group()
 for(let i=0;i<bones.length;i++){
  const parent=[-1,0,1,2,2,2,0][i]??-1
  ;(bones[parent]??rig).add(bones[i])
 }
 const mesh=new T.SkinnedMesh(geometry,material)
 mesh.name='Storevatnet · '+name
 mesh.bindMode=T.DetachedBindMode
 mesh.bind(new T.Skeleton(bones),new T.Matrix4())
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.9)
 mesh.castShadow=mesh.receiveShadow=true
 mesh.scale.setScalar(scale)
 group.add(mesh)
 bones[1].position.set(.435,.014,0)
 bones[2].position.set(.626,0,0)
 bones[3].position.set(-.068,.073,-.066)
 bones[4].position.set(-.068,.073,.066)
 bones[5].position.set(.016,-.056,0)
 bones[6].position.set(-.652,.166,0)
 return {mesh,rig,bones,scale,x,z,yaw,phase,homeX:x,homeZ:z,homeYaw:yaw,
  stride:phase/tau,speed:0,head:smooth(cos(phase),.18,.74),watch:0,alarm:0}
}

function pose(f,height,t,h,p){
 const {x,z,yaw,phase,bones:b,mesh,scale}=f
 const y=height(x,z),u=cos(yaw),v=sin(yaw)
 const ground=(a,d)=>(height(x+scale*(u*a-v*d),z+scale*(v*a+u*d))-y)/scale
 mesh.position.set(x,y,z)
 mesh.rotation.y=-yaw
 const run=smooth(f.speed,.84,3.55),move=smooth(f.speed,0,.37)
 const cycle=f.stride*tau,breath=sin(2*t+phase),chew=sin(9.4*t+phase)
 const slope=clamp(Math.atan(ground(.5,0)-ground(-.5,0)),-.5,.5)
 const pitch=slope+.055*run*sin(cycle)
 const rise=.924+.007*breath+move*lerp(.012*sin(2*cycle),.04-.067*cos(cycle),run)
 b[0].position.y=rise
 b[0].rotation.z=pitch
 const range=hypot(p.x-x,p.y-y,p.z-z)
 const alert=max(1-smooth(range,9,13.5),f.alarm>0?1:0)
 const scan=smooth(cos(.49*t+phase),.18,.74)
 const head=max(alert,scan,.66*move)
 f.head=damp(f.head,head,alert>.6?6:2.9,h)
 const look=angle(atan2(p.z-z,p.x-x)-yaw)
 const target=lerp(.42*sin(.84*t+phase),clamp(look,-1.31,1.31),alert)*(1-run)
 f.watch=damp(f.watch,target,4.5,h)
 const neck=lerp(-1.006+.033*chew,.846+.171*alert-.46*run,f.head)+.019*breath
 const face=lerp(-1.045,-.54+.19*alert,f.head)+.043*sin(2.7*t+phase)-pitch*.63*f.head
 b[1].rotation.set(0,-f.watch*.51,neck,'YXZ')
 b[2].rotation.set(.047*sin(1.7*t+phase),-.49*f.watch,face-neck,'ZYX')
 b[5].rotation.z=-(.028+.027*chew)*(1-alert)
 for(const s of [-1,1]){
  const flick=smooth(sin(1.85*t+s*phase),.91,1)
  b[s<0?3:4].rotation.set(s*(.81-.37*alert+.14*flick),s*(.21-.57*flick),.5,'ZXY')
 }
 b[6].rotation.set(.49*sin(15*t)*smooth(sin(1.26*t+phase),.88,1),0,-.31*run)

 // A walking hoof stays planted through 63% of the stride. On retreat
 // the diagonal timing closes into two pairs and the swing clears higher.
 const length=lerp(.85,2.34,run),duty=lerp(.63,.34,run)
 for(let i=0;i<4;i++){
  const front=i<2,side=i%2?1:-1
  const lateral=side*(front?.136:.142)
  const phaseOffset=(front?0:lerp(.22,.51,run))+(side<0?0:lerp(.5,.087,run))
  const step=(f.stride+phaseOffset)%1
  const swing=max(0,(step-duty)/(1-duty)),lift=sin(PI*swing)*move
  const advance=(step<=duty?.5-step/duty:smooth(swing,0,1)-.5)*length*duty*move
  const dx=(front?.41:-.432)*cos(pitch)
  const dy=rise+dx*Math.tan(pitch)+.04
  const footX=(front?.424:-.501)+advance+side*.046*(1-move)
  const footY=.092+ground(footX+.042,lateral)+lift*lerp(.117,.322,run)
  const elbowX=dx+(front?-.084:.149)+advance*.43+lift*(front?.06:.135)
  const elbowY=dy-.302+.072*lift
  const bend=(front?.065:-.13)*(1+.68*lift)
  const kneeX=lerp(elbowX,footX,.54)+bend
  const kneeY=lerp(elbowY,footY,.54)+lift*.046
  const k=7+4*i
  function segment(bone,a,c,d,e,len){
   bone.position.set(a,c,lateral)
   bone.rotation.z=atan2(d-a,c-e)
   bone.scale.y=hypot(d-a,c-e)/len
  }
  segment(b[k],dx,dy,elbowX,elbowY,.302)
  segment(b[k+1],elbowX,elbowY,kneeX,kneeY,.298)
  segment(b[k+2],kneeX,kneeY,footX,footY,.267)
  b[k+3].position.set(footX,footY,lateral)
  b[k+3].rotation.z=slope-.46*lift
 }
 f.rig.updateMatrixWorld(true)
}

export function deer(lake){
 const group=new T.Group(),herd=[]
 group.name='Storevatnet · Red deer'
 group.visible=false
 lake.root.add(group)
 function arrive(){
  const mat=new T.MeshStandardMaterial({map:hair(),vertexColors:true,roughness:.94})
  const hind=hide(false)
  herd.push(animal(group,mat,hide(true),'Stag',1.066,16381.1,-3345.6,.35,.27),
   animal(group,mat,hind,'Hind',.909,16386.1,-3347.4,2.79,2.4),
   animal(group,mat,hind,'Yearling',.765,16388.6,-3345.1,3.46,4.14))
 }
 let elapsed=0,alarm=0,side=1
 function update({camera,dt,paused,underwater}){
  const p=camera.position,d=hypot(p.x-meadow[0],p.z-meadow[1],p.y-lake.level)
  if(d>225||underwater){
   group.visible=false
   return
  }
  if(!herd.length)arrive()
  if(!paused)elapsed+=dt
  if(group.visible&&elapsed<(d>88?.12:d>44?.056:.001))return
  const h=min(.134,elapsed)
  elapsed=0
  const near=herd.some(f=>hypot(f.x-p.x,f.z-p.z,lake.height(f.x,f.z)+1-p.y)<6.4)
  if(h&&near&&alarm<=0){
   side=p.x>meadow[0]?-1:1
   alarm=5.2
   for(const f of herd)f.alarm=alarm+.117*f.phase
  }
  alarm-=h
  for(const f of herd){
   f.time=(f.time??0)+h
   const t=f.time
   f.alarm-=h
   const escape=f.alarm>0&&f.alarm<4.81
   const home=hypot(f.x-f.homeX,f.z-f.homeZ)
   const returning=f.returning=!escape&&home>(f.returning?.44:2.45)
   const aim=escape?atan2(.44+.08*f.phase,side):
    returning?atan2(f.homeZ-f.z,f.homeX-f.x):f.homeYaw+.69*sin(.42*t+f.phase)
   const delta=angle(aim-f.yaw)
   const rate=escape?4.1:1.27
   const walk=returning?.74:.41*smooth(sin(.49*t+f.phase),.43,.86)
   const speed=escape?4.5:walk
   f.yaw+=clamp(delta,-rate*h,rate*h)*smooth(speed,.01,.19)
   f.speed=damp(f.speed,speed*max(.12,cos(delta)),escape?7:4,h)
   const step=f.speed*h*f.scale
   const x=f.x+cos(f.yaw)*step,z=f.z+sin(f.yaw)*step
   const clear=herd.every(o=>o===f||hypot(o.x-x,o.z-z)>1.55||
    hypot(o.x-x,o.z-z)>hypot(o.x-f.x,o.z-f.z))
   if(clear&&lake.height(x,z)>lake.level+.25&&!lake.inside(x,z)){
    f.x=x;f.z=z
   }else if(!clear){
    f.speed=0
    f.returning=true
   }
   f.stride+=h*f.speed/lerp(.85,2.34,smooth(f.speed,.84,3.55))
   pose(f,lake.height,t,h,p)
  }
  group.visible=true
 }
 return {update}
}
