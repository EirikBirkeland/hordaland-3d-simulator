import * as T from '../../../vendor/three/three.module.js'

// Sections in mm. X runs towards the bill. The second and third ordinates
// describe the underside and upper contour, then half-width and lateral offset.
const {cos,sin,PI,abs,max,min}=Math
const clamp=x=>min(1,max(0,x))
function section(rows,t,j){
 const i=Math.floor(t),s=t-i
 const value=k=>rows[min(rows.length-1,max(0,k))][j]||0
 const a=value(i-1),b=value(i),c=value(i+1),d=value(i+2)
 return b+(c-b)*s+.5*s*(1-s)*((2*b-a-c)*(1-s)+(2*c-b-d)*s)
}
function sculpt(distant){
 const vertices=[],colors=[],faces=[]
 const c=new T.Color()
 function skin(rows,hue,slices=18,steps=2,vertical=false,edge=null){
  if(distant){
   slices=max(6,Math.round(slices*.3)*2)
   steps=max(1,Math.round(steps*.35))
  }
  const start=vertices.length/3,count=(rows.length-1)*steps
  for(let i=0;i<=count;i++){
   const t=i/steps,axis=section(rows,t,0),lo=section(rows,t,1),hi=section(rows,t,2)
   const w=max(.05,section(rows,t,3)),mid=section(rows,t,4)
   // Place two rows of vertices either side of the plumage boundary.
   const border=edge?.(axis)
   const seam=edge?Math.acos(max(-.91,min(.91,(2*border-lo-hi)/(hi-lo)))):0
   for(let j=0;j<slices;j++){
    let a=2*PI*j/slices
    if(seam){
     const k=min(j,slices-j),n=slices/2,m=Math.floor(n*.47)
     a=k<=m?(seam-.033)*k/m:seam+.033+(PI-seam-.033)*(k-m-1)/(n-m-1)
     if(j>n)a=-a
    }
    const up=(lo+hi+(hi-lo)*cos(a))*.5,z=mid+w*sin(a)
    const x=vertical?-up:axis,y=vertical?axis:up
    vertices.push(x*.001,y*.001,z*.001)
    if(typeof hue==='function')hue(c,x,y,z,cos(a),sin(a))
    else c.setHex(hue)
    colors.push(c.r,c.g,c.b)
    if(i<count){
     const p=start+i*slices+j,q=start+i*slices+(j+1)%slices
     faces.push(p,q,p+slices,p+slices,q,q+slices)
    }
   }
  }
  for(let j=1;j<slices-1;j++){
   const end=start+count*slices
   faces.push(start,start+j+1,start+j,end,end+j,end+j+1)
  }
 }
 function oval(x,y,z,rx,ry,rz,hue){
  const rows=[]
  for(let i=0;i<=6;i++){
   const a=i*PI/6,s=max(.05,sin(a))
   rows.push([x-rx*cos(a),y-ry*s,y+ry*s,rz*s,z])
  }
  skin(rows,hue,10,1)
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
 }
 return {skin,oval,finish}
}

function body(male,distant){
 const {skin,finish}=sculpt(distant)
 const black=new T.Color(0x191c22),peach=new T.Color(0xe5c4af)
 const bark=new T.Color(0x342419)
 const bib=x=>53-.0072*max(0,x-52)**2
 function barring(c,x,y,z,top){
  // The dark bars follow the rounded flanks, breaking up across feather rows.
  const row=sin(.34*y-.11*abs(z)+.03*x)
  const line=cos(.27*x-.17*y+1.3*row+.54*cos(.37*y+.07*x))
  c.setHex(top<-.32?0x785439:0xa37950).lerp(bark,clamp(.39+.7*line+.19*sin(x*.18-y*.46)))
  c.multiplyScalar(.91+.13*cos(.89*x+.44*y))
 }
 skin([[-220,37,44,6],[-199,18,61,43],[-157,-15,82,68],[-94,-48,104,88],
  [-10,-70,116,100],[68,-76,112,102],[119,-63,121,91],[162,-34,119,71],
  [193,4,100,45],[205,31,77,24],[208,50,55,3]],
 (c,x,y,z,top)=>{
  if(male){
   const white=clamp((x+197)*.07)*clamp((y-bib(x))*.37+.51)
   c.setHex(0xeae9df).lerp(peach,clamp((x-47)*.014))
   c.lerp(black,1-white)
  }else barring(c,x,y,z,top)
  c.multiplyScalar((.90+.09*top+.036*sin(.37*y+x))*(.83+.17*clamp((y+8)/18)))
 },44,male?5:8,false,male?bib:null)
 // Staggered, slightly upswept tail fan.
 for(let k=-4;k<=4;k+=distant?2:1){
  const x=-274+abs(k)*5
  skin([[x,55,58,3,k*13],[x+24,47,57,distant?16:10,k*12],[-205,34,56,14,k*9],
   [-149,32,40,5,k*7]],male?(k%2?0x25272c:0x1b1e24):(k%2?0x49382c:0x372920),8,1)
 }
 for(const s of [-1,1]){
  // Folded primaries and the long recurved scapulars.
  for(let j=0;j<5;j+=distant?2:1){
   const z=(36+8*j)*s
   skin([[-235+j*7,54+3*j,57+3*j,2,z*.68],[-179,54,71+j*3,9,z],
    [-96,53,91,15,z*1.12],[-42,56,75,7,z]],
   male?(j%2?0x21262c:0x2e3237):(j%2?0x59412f:0x493426),8,2)
  }
  skin([[-194,72,74,3,45*s],[-169,65,90,21,54*s],[-117,61,102,28,61*s],
   [-49,57,114,28,71*s],[7,54,112,24,78*s],[58,54,102,21,75*s],[96,68,79,6,70*s]],
   (c,x,y,z,top)=>{
    if(male)c.setHex(0xf0efe7).lerp(black,clamp((65-y-.055*x)*.23))
    else barring(c,x,y,z,top)
    c.multiplyScalar(.87+.14*top+.04*cos(.18*y-.023*x))
   },20,6,false,male?x=>64-.055*x:null)
  if(!distant)for(let j=0;j<4;j++){
   const z=(29+12*j)*s,h=105-1.6*j*j
   skin([[-176+j*7,h-12,h-10,1,z*.64],[-155+j*4,h-22,h-7,10,z*.83],
    [-90,h-14,h+5,15,z],[-21,h-16,h+9,15,z*1.07],[30,71,91,8,z]],
    (c,x,y,z,top)=>{
     if(male)c.setHex(0xebe9e1)
     else barring(c,x,y,z,top)
     c.multiplyScalar(.78+.18*top+.055*sin(.45*z))
    },10,3)
  }
 }
 return finish()
}

function head(male,distant){
 const {skin,oval,finish}=sculpt(distant)
 const cap=new T.Color(0x15191d),mint=new T.Color(0xb4c890),streak=new T.Color(0x3b2c22)
 const blush=new T.Color(0xe6c8b4)
 function plumage(c,x,y,z){
  const stripe=abs(z)
  if(male){
   // A narrow white parting separates the black cap over the nape.
   const nape=clamp((151-x)*.053)*clamp((y-143)*.063)
   const hat=clamp((y-192+.055*(x-166))*.35)*clamp((x-114+(y-194)*.57)*.14)
   c.setHex(0xf1efe4).lerp(blush,clamp((153-y)*.027)).lerp(mint,nape)
   c.lerp(cap,hat*clamp((stripe-4)*.3+clamp((x-155)*.1)))
  }else{
   const bar=clamp(1-abs(y-202+.07*(x-169))*.12)
   c.setHex(0xac8359).lerp(streak,clamp(.22+.18*sin(.65*y+.29*x+.23*z)+.13*cos(.36*x+.42*y)+.52*bar+.037*max(0,y-217)))
  }
  c.multiplyScalar(.96+.046*sin(x+z*3+y*.62))
 }
 // Vertical sections have negative anterior and posterior X for a right-handed basis.
 skin([[42,-133,-126,4],[53,-165,-91,39],[75,-187,-66,56],[96,-195,-58,63],[122,-193,-66,58],
  [150,-189,-89,44],[172,-182,-101,40],[183,-173,-112,31]],plumage,28,4,true)
 skin([[94,181,188,4],[99,161,208,26],[118,146,226,41],[144,142,234,45],
  [167,143,233,44],[188,151,224,37],[210,161,210,27],[229,166,195,19],
  [247,169,181,9],[252,171,175,2]],plumage,32,4,false,male?x=>193-.055*(x-166):null)
 const bill=male?0xa19e72:0x635e57
 // Long, near-straight forehead-to-bill line and flattened nail.
 skin([[184,185,198,16],[203,172,212,26],[221,159,203,23],[248,152,187,19],
  [274,148,171,17],[297,143,157,17],[305,143,151,12],[308,144,147,3]],
  (c,x,y,z,top)=>{
   c.setHex(x>295?(male?0xc3b889:0x90806a):bill)
   if(top<-.29)c.multiplyScalar(.54)
   if(top>-.54&&top<-.32)c.multiplyScalar(.31)
   c.multiplyScalar(.81+.18*top)
  },22,3)
 for(const s of [-1,1]){
  // Feathering reaches forward along the gonys. Nostril slots high on the bill.
  skin([[184,177,192,5,31*s],[202,171,195,6,26*s],[221,169,185,4,21*s],
   [242,171,175,1,19*s]],plumage,10,3)
  if(distant)continue
  skin([[243,186,187,1,9*s],[249,181,185,2,11*s],[257,178,179,1,11*s]],0x3b382b,8,1)
  oval(171,204,s*40.5,6.7,6.4,3.8,0x312920)
  oval(171,204,s*42,5.4,5.1,3.4,0x080808)
  oval(172.3,205.8,s*45,.99,.9,.56,0xe3e6e1)
 }
 return finish().translate(-.126,-.11,0)
}

function foot(distant){
 const {skin,finish}=sculpt(distant)
 skin([[-59,-46,-38,7],[-44,-46,-25,9],[-20,-34,-4,12],[1,-17,6,13]],0x625b46,10,2)
 skin([[-128,-103,-101,4],[-119,-99,-93,26],[-98,-85,-77,32],[-75,-68,-60,24],[-51,-49,-36,8]],
  (c,x,y,z)=>c.setHex(0x776b46).multiplyScalar(.78+.15*cos(z*.24)),16,2)
 for(let j=-1;j<=1;j++){
  const tip=-134+abs(j)*12,z=35*j
  skin([[tip,-106,-103,1,z],[tip+9,-103,-94,3,z*.96],[-89,-80,-69,4,z*.66],
   [-52,-49,-40,5,z*.12]],0x4e4936,7,2)
 }
 return finish()
}

// All members of a raft reuse both sets of plumage and a common pair of feet.
export function eiders(){
 const feet=[foot(false),foot(true)],variants=new Map()
 const mat=new T.MeshPhongMaterial({vertexColors:true,specular:0x101010,shininess:16})
 return function make(male=true,distant=false){
  const key=(male?1:0)+(distant?2:0)
  if(!variants.has(key))variants.set(key,[body(male,distant),head(male,distant)])
  const [torso,skull]=variants.get(key),leg=feet[distant?1:0]
  const group=new T.Group(),neck=new T.Mesh(skull,mat),left=new T.Mesh(leg,mat),right=new T.Mesh(leg,mat)
  group.name=male?'Common eider · drake':'Common eider · hen'
  group.add(new T.Mesh(torso,mat),neck,left,right)
  left.position.set(-.087,-.017,-.047)
  right.position.set(-.087,-.017,.047)
  function pose(yaw=0,pitch=0,reach=0,stroke=0){
   const down=clamp(-pitch)
   neck.position.set(.128+.033*down+.017*reach,.093+.026*reach,0)
   neck.rotation.set(0,-yaw,pitch,'YXZ')
   left.rotation.set(0,-.13,-.255+.39*sin(stroke))
   right.rotation.set(0,.13,-.255-.39*sin(stroke))
  }
  // Nail of the bill relative to the neck pivot, after posing the bird.
  function billTip(out){
   return out.set(.182,.036,0).applyMatrix4(neck.matrixWorld)
  }
  pose()
  return {group,pose,billTip}
 }
}
