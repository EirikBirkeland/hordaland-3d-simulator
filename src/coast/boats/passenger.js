import * as T from '../../../vendor/three/three.module.js'
import {Builder} from './build.js'

const {sin,cos,PI,sqrt,atan2,acos}=Math
const smooth=T.MathUtils.smoothstep
const kits=[
 // Height scale, shell, panels, trousers, boots, skin, hair, bag
 [1.024,0xd99a32,0x9e592b,0x334352,0x5c3a2b,0xd69b76,0x6d4431,0x284c55],
 [.94,0x2a7376,0x224e58,0x242b39,0x382c2b,0x9e6247,0x281d1d,0xd2b58d],
 [1.04,0x374d69,0x27364c,0x817766,0x332e2d,0xdfaa8b,0xaca598,0x723d26],
 [.976,0xb94a3d,0x893837,0x383a42,0x393b3b,0xefbb97,0x965133,0x524844]
]

// Rounded sections in ascending height order. The longitudinal offset lets
// each profile follow the outline of a calf, the toe of a shoe or a chin.
function shape(b,colour,sections,sides=8){
 const xyz=[],ids=[]
 for(const [y,w,d,z=0] of sections){
  const k=xyz.length/3
  for(let i=0;i<sides;i++){
   const angle=i*2*PI/sides,a=k+i,c=k+(i+1)%sides
   xyz.push(w*sin(angle),y,z-d*cos(angle))
   if(k)ids.push(a-sides,a,c,c,c-sides,a-sides)
  }
 }
 const top=xyz.length/3-sides
 for(let j=1;j<sides-1;j++)ids.push(0,j,j+1,top,top+j+1,top+j)
 b.mesh(xyz,ids,colour)
}

function jacket(b,index,kit){
 const [,coat,trim,pants,,,,bag]=kit
 b.ball([0,0,.005],[.15,.105,.107],pants)
 const hem=-.009
 shape(b,coat,[[hem,.198,.156],[hem+.03,.196,.151],[.14,.17,.126],
  [.33,.188,.145,-.006],[.485,.222,.125],[.532,.218,.108],[.58,.11,.089]],12)
 shape(b,trim,[[hem-.01,.194,.152],[hem+.013,.199,.157]],12)
 // Folded hood, storm collar and zip.
 b.ball([0,.516,.105],[.175,.095,.098],trim)
 const scarf=index===1?0xca824a:index===3?0xd4c9b1:trim
 shape(b,scarf,[[.53,.104,.111],[.589,.127,.129],[.624,.109,.101]],10)
 if(scarf!==trim){
  b.ball([0,.591,-.017],[.131,.051,.122],scarf,10,6,[0,0,.19])
  b.box([-.052,.456,-.139],[.074,.222,.021],scarf,[.165,0,-.18])
 }
 if(index===2){
  b.box([-.082,.377,-.127],[.078,.018,.012],trim,[.07,.38,0])
  b.box([-.063,.359,-.138],[.021,.01,.006],0xc7c9c5,[.07,.38,0])
 }
 b.line([[0,hem,-.157],[0,.14,-.127],[0,.33,-.152],[0,.49,-.126],[0,.59,-.13]],.006,0x29313a)
 b.box([0,.554,-.135],[.012,.043,.009],0xbcb6a9,[.15,0,0])
 for(const s of [-1,1]){
  b.line([[s*.087,.041,-.127],[s*.111,.106,-.098],[s*.127,.18,-.083]],.005,trim)
 }
 if(index!==0&&index!==3)return
 // Day sack with padded shoulder webbing and an outer pocket.
 shape(b,bag,[[.114,.121,.077,.183],[.142,.158,.106,.191],
  [.41,.154,.108,.179],[.503,.128,.088,.157],[.542,.08,.065,.155]])
 b.ball([0,.254,.282],[.126,.128,.041],trim,8,5)
 b.box([0,.304,.322],[.101,.017,.007],0xced0bf)
 for(const s of [-1,1]){
  b.line([[.102*s,.45,.211],[.118*s,.58,.06],[.132*s,.58,-.055],
   [.119*s,.487,-.108],[.129*s,.346,-.121],[.17*s,.22,-.046],[.142*s,.173,.17]],.024,bag,6)
  b.box([.136*s,.313,-.117],[.046,.036,.017],0x23292b,[0,-s*.43,s*.24])
 }
}

function head(b,index,kit){
 const [,,,,,skin,hair]=kit,lip=[0x965e4c,0x773e35,0xab6954,0xc87565][index]
 b.rod([0,-.161,.012],[0,-.042,0],.054,skin,8)
 shape(b,skin,[[-.117,.033,.035,-.045],[-.106,.052,.055,-.033],
  [-.069,.068,.074,-.018],[-.026,.079,.092,-.004],[.008,.076,.091],
  [.031,.078,.096],[.076,.076,.084],[.103,.056,.059]],12)
 for(const s of [-1,1]){
  b.ball([s*.076,-.014,.001],[.014,.027,.018],skin,6,4)
  b.ball([s*.033,.001,-.084],[.012,.005,.004],0x382a26,6,3,[0,-s*.32,0])
  b.rod([s*.019,.018,-.095],[s*.05,.016,-.077],.0045,hair,5,.002)
 }
 shape(b,skin,[[-.043,.013,.01,-.094],[-.036,.016,.018,-.101],[.018,.008,.008,-.09]],6)
 b.ball([0,-.064,-.093],[.021,.004,.003],lip,6,3)
 // Higher at the forehead, swept down over the nape.
 b.ball([0,.044,.015],[.087,.087,.094],hair,12,7,[-.32,0,0])
 b.ball([0,-.005,.063],[.075,.082,.047],hair,9,5)
 if(index===1||index===3){
  b.ball([0,.081,-.014],[.089,.06,.098],hair,12,6)
  b.ball([0,.059,-.011],[.086,.058,.081],hair,10,6)
 }
 if(index===0){
  shape(b,0x283944,[[.043,.093,.108],[.082,.093,.106],[.129,.077,.088,.009],
   [.157,.033,.047,.019]],12)
  shape(b,0x415566,[[.041,.097,.112],[.081,.097,.11]],12)
  shape(b,0x9daca8,[[.05,.098,.113],[.056,.098,.113]],12)
  shape(b,hair,[[-.129,.046,.041,-.042],[-.105,.066,.065,-.032],
   [-.081,.073,.076,-.019]],10)
 }else if(index===1){
  b.ball([0,.06,.114],.062,hair,9,6)
  b.ball([-.031,.063,-.062],[.059,.034,.042],hair,9,5,[0,0,-.38])
 }else if(index===2){
  shape(b,0x5a615b,[[.049,.093,.112,.003],[.078,.094,.113,.003],
   [.125,.075,.088,.008],[.143,.035,.048,.01]],12)
  b.ball([0,.053,-.097],[.084,.01,.079],0x4c514d,10,4,[.105,0,0])
  for(const s of [-1,1]){
   b.ball([s*.035,.001,-.095],[.028,.018,.005],0x36424a,8,4,[0,-s*.24,0])
   b.rod([s*.062,.005,-.09],[s*.083,.003,0],.003,0x252728,4)
  }
  b.rod([-.012,.002,-.101],[.012,.002,-.101],.003,0x252728,4)
 }else{
  b.ball([0,-.054,.104],[.088,.116,.06],hair)
  b.ball([.024,.056,-.066],[.065,.038,.041],hair,9,5,[0,0,.33])
  for(const s of [-1,1])b.ball([s*.076,-.038,.018],[.023,.118,.063],hair,8,5,[-.24,0,0])
 }
}

function shoe(b,colour){
 shape(b,0x222527,[[-.092,.052,.132,-.055],[-.078,.058,.141,-.057],
  [-.063,.058,.14,-.057]],12)
 shape(b,colour,[[-.064,.057,.139,-.056],[-.037,.055,.133,-.056],
  [-.02,.049,.098,-.028],[.041,.055,.063]],12)
 for(let i=0;i<3;i++)b.rod([-.027,-.02+i*.011,-.13+i*.016],[.027,-.02+i*.011,-.13+i*.016],.0035,0xb3ada0,4)
}

function tote(b,colour){
 for(const s of [-1,1]){
  b.line([[s*.05,-.159,-.088],[0,0,-.017],[0,0,.017],[s*.05,-.159,.088]],.008,colour)
 }
 shape(b,colour,[[-.476,.063,.141],[-.434,.079,.162],[-.155,.065,.165]],10)
 shape(b,0x8a5c3e,[[-.478,.067,.146],[-.435,.081,.164],[-.422,.081,.164]],10)
 shape(b,0x685141,[[-.158,.061,.151],[-.153,.059,.146]],10)
 for(const s of [-1,1])
  b.line([[.051,-.159,s*.088],[.069,-.413,s*.08]],.007,0x8a5c3e)
}

// Each rigid part occupies one span in the same vertex buffer. Store its
// rest geometry about its joint, then compose joints in parent order.
export function passenger(material,index){
 const kit=kits[index], [scale,coat,trim,pants,boots,skin,,bag]=kit
 const b=new Builder(),pieces=[]
 function joint(build){
  const start=b.xyz.length
  build()
  const frame=new T.Matrix4()
  pieces.push({start,end:b.xyz.length,frame})
  return frame
 }
 const body=joint(()=>jacket(b,index,kit))
 const face=joint(()=>head(b,index,kit))
 const sides=[-1,1].map(s=>({
  s,
  thigh:joint(()=>shape(b,pants,[[-.466,.052,.052],[-.421,.07,.073],[-.284,.074,.086],
   [-.123,.085,.1],[-.041,.075,.079],[.018,.06,.069]])),
  shin:joint(()=>shape(b,pants,[[-.402,.057,.064],[-.373,.062,.069],[-.304,.054,.059],
   [-.15,.072,.087,.009],[-.055,.065,.07],[.032,.067,.065]])),
  foot:joint(()=>shoe(b,boots)),
  arm:joint(()=>{
   shape(b,coat,[[-.336,.055,.058],[-.274,.067,.07],[-.136,.07,.079],
    [-.04,.075,.086],[.034,.064,.068],[.059,.021,.036]])
   shape(b,trim,[[-.151,.072,.08],[-.104,.073,.083]])
   if(index===0)shape(b,0xd7dbd6,[[-.128,.074,.083],[-.111,.074,.085]])
  }),
  wrist:joint(()=>{
   shape(b,coat,[[-.261,.045,.049],[-.223,.051,.052],[-.077,.067,.071],[.012,.062,.067],[.051,.042,.046]])
   shape(b,trim,[[-.274,.04,.043],[-.244,.05,.053]])
   b.ball([0,-.317,0],[.032,.074,.043],skin,7,5)
   b.ball([-.02*s,-.303,-.034],[.015,.035,.017],skin,6,4,[.38,0,0])
  }),
  carrier:s===1&&(index===1||index===2)?joint(()=>tote(b,bag)):null
 }))
 const geometry=b.geometry(),mesh=new T.Mesh(geometry,material)
 mesh.name='Ferry passenger'
 mesh.scale.set(scale*[1.03,.95,1,.93][index],scale,scale)
 mesh.castShadow=mesh.receiveShadow=true
 geometry.boundingSphere.set(new T.Vector3(0,.9,0),1.17)
 const {position,normal}=geometry.attributes
 position.setUsage(T.DynamicDrawUsage)
 normal.setUsage(T.DynamicDrawUsage)
 const points=position.array.slice(),norms=normal.array.slice()
 const euler=new T.Euler(),hand=new T.Vector3()
 function place(frame,parent,x,y,z,pitch,yaw=0,roll=0){
  frame.makeRotationFromEuler(euler.set(pitch,yaw,roll,'ZYX')).setPosition(x,y,z)
  if(parent)frame.premultiply(parent)
 }
 function upload(){
  const p=position.array,n=normal.array
  for(const {start,end,frame} of pieces){
   const m=frame.elements
   for(let i=start;i<end;i+=3){
    const x=points[i],y=points[i+1],z=points[i+2],u=norms[i],v=norms[i+1],w=norms[i+2]
    for(let k=0;k<3;k++){
     p[i+k]=x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12]
     n[i+k]=u*m[k]+v*m[k+4]+w*m[k+8]
    }
   }
  }
  position.needsUpdate=normal.needsUpdate=true
 }

 let lastFrame,lastMetres,lastSpeed
 function pose(clock,metres,walking,range){
  const far=range>80,frame=far?Infinity:range>32?Math.floor(clock*15)/15:clock
  if(frame===lastFrame&&(range>32||metres===lastMetres&&walking===lastSpeed))return
  lastFrame=frame
  lastMetres=metres
  lastSpeed=walking
  const t=clock+3.71*index,stride=1.34
  const step=metres/(stride*scale)+index*.273
  const walk=far?0:smooth(walking,0,.8),rest=1-walk
  const cycle=2*PI*step,swing=cos(cycle)*walk
  const weight=rest*.033*sin(.71*t)+.024*walk*sin(cycle)
  const hip=.941-walk*(.022+.023*cos(2*cycle))+.003*cos(1.63*t)*rest
  const glance=sin(.74*t)*cos((.356+.011*index)*t)**6
  const turn=.082*swing+.13*rest*glance
  place(body,null,weight,hip,0,-.018-.063*walk,-turn,-weight*.71)
  place(face,body,0,.732,-.036,.022*sin(t)-.064*walk,turn+(.63-.4*walk)*glance,.025*sin(.83*t))
  for(const {s,thigh,shin,foot,arm,wrist,carrier} of sides){
   // During stance the ground moves one stride per cycle in body space.
   // Rotate about the heel on landing and the toe on push-off.
   const phase=step+(s<0?.5:0),q=phase-Math.floor(phase)
   const flight=smooth(q,.56,1)
   const pitch=walk*(.19*(1-smooth(q,0,.085))-.64*smooth(q,.415,.627)+.83*smooth(q,.64,.96))
   const pivot=pitch>0?.077:-.198
   const z=rest*s*.046+walk*stride*(q-.245-flight)+pivot*(1-cos(pitch))+.092*sin(pitch)
   const y=.092*cos(pitch)+pivot*sin(pitch)+.078*walk*sin(PI*flight)
   // Two equal 43 cm leg segments, bending the knee towards local -Z.
   const dx=s*(.015-.029*walk)-weight,h=hip-y,d=sqrt(h*h+dx*dx)
   const bend=acos(Math.min(1,sqrt(d*d+z*z)/.86))
   place(thigh,null,weight+s*.091,hip,0,atan2(-z,d)+bend,0,atan2(dx,h))
   place(shin,thigh,0,-.43,0,-2*bend)
   place(foot,null,s*(.106-.029*walk),y,z,pitch,-s*.083)
   const reach=-s*swing*(carrier ? .098 : .328)+rest*.026*sin(t+s)
   place(arm,body,s*.202,.481,0,reach-.15,0,s*(carrier ? .148 : .093))
   place(wrist,arm,0,-.301,0,(carrier ? .18 : .35)+Math.max(reach,0)*.4,0,-s*.096)
   if(carrier){
    hand.set(0,-.328,0).applyMatrix4(wrist)
    place(carrier,null,hand.x,hand.y,hand.z,.074*walk*sin(cycle-.74),-turn,.027*sin(t))
   }
  }
  upload()
 }
 pose(0,0,0,0)
 return {mesh,pose}
}
