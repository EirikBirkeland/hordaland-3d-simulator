import * as T from '../../../vendor/three/three.module.js'

const {PI,sin,cos,abs}=Math
const {smoothstep,lerp}=T.MathUtils
const tau=2*PI
const black=0x171b22,white=0xf6f4e7,cream=0xeadfc6,red=0xd11d27

// Millimetres, with +X pointing into the bark and the feet at the origin.
// Each articulated part shares one indexed surface across all its colours.
function sculpt(){
 const points=[],colours=[],indices=[],colour=new T.Color()
 function loft(rows,n,paint,horizontal=false){
  const start=points.length/3
  for(let i=0;i<rows.length;i++){
   const [station,centre,depth,width,z=0]=rows[i]
   for(let j=0;j<n;j++){
    const a=tau*j/n,u=cos(a),v=sin(a)
    const x=horizontal?station:centre+depth*v
    const y=horizontal?centre+depth*u:station
    const side=z+width*(horizontal?v:u)
    points.push(x,y,side)
    const tint=typeof paint==='function'?paint(x,y,side,u,v,i):paint
    colour.setHex(tint).multiplyScalar(.96+.045*sin(17*i+5*j))
    colour.toArray(colours,colours.length)
    if(i){
     const row=start+(i-1)*n,p=row+j,q=row+(j+1)%n
     indices.push(p,q,p+n,p+n,q,q+n)
    }
   }
  }
  const end=start+(rows.length-1)*n
  for(let j=1;j<n-1;j++)indices.push(start,start+j+1,start+j,end,end+j,end+j+1)
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
 }
 return {loft,finish}
}

function head(){
 const {loft,finish}=sculpt()
 // Adult male. The black moustache turns back below the cheek and joins
 // the mantle. Only the rear of the cap bears the scarlet nape patch.
 loft([[-30,-3,2,3],[-28,-2,11,11],[-24,-1,17,16],[-20,0,21,19],
  [-17,0,22,21],[-14,1,23,22],[-10,1,24,23],[-7,1,24,23],[-4,1,24,23],
  [0,1,23,22],[4,1,22,21],[7,1,21,20],[10,1,19,18],[13,1,17,16],
  [16,1,14,14],[19,0,11,11],[22,0,7,8],[23,0,4,5]],40,(x,y,z,u)=>{
   if(x<-17&&y>3&&y<18&&abs(z)<16)return red
   if(x<-21||u>.47&&x<8)return black
   if(x>4&&y>0&&y<7)return black
   const stripe=x< -8?-12-.78*(x+8):.38*x-9
   if(abs(y-stripe)<3.4||x< -8&&y<stripe)return black
   return u<-.4?cream:white
  },true)
 // Flat-sided chisel bill, with a dark line between the mandibles.
 loft([[16,-1,7,9],[22,-1,6.4,7],[26,-1,5.8,6.3],[36,-1,4,4.8],
  [48,-1,2.2,2.9],[56,-1,1.1,1.2],[58,-1,.8,.4]],12,
  (x,y,z,u)=>abs(u)<.1?0x121318:u<0?0x696a68:x<30?0x46474a:0x32343a,true)
 for(const s of [-1,1]){
  function spot(x,y,z,r,w,tint){
   loft([-1,-.75,-.36,0,.36,.75,1].map(k=>{
    const f=Math.sqrt(1-k*k)
    return [x+r*k,y,r*f,w*f,s*z]
   }),12,tint,true)
  }
  spot(5,4,20.3,4.2,1.9,0x785236)
  spot(5,4,21,3.4,1.9,0x0a0c10)
  spot(6,5.3,22.65,.65,.34,0xf6fcfe)
  spot(26,1,5.85,1,.48,black)
 }
 return finish()
}

function torso(){
 const {loft,finish}=sculpt()
 loft([[-66,-36,3,4],[-58,-40,11,14],[-46,-44,18,20],[-37,-46,22,25],
  [-33,-47,24,26],[-28,-48,26,27],[-18,-51,29,30],[-6,-53,31,32],
  [11,-55,33,34],[24,-57,32,33],[34,-59,30,31],[44,-61,27,27],
  [53,-62,23,23],[63,-63,19,19],[73,-64,13,14],[77,-64,3,3]],
  32,(x,y,z,u,v)=>{
   if(v<-.17||y>36&&v<.52)return black
   if(y< -30+9*v)return red
   return v<.38?0xd5c6ac:cream
  })
 // A wedge of stiff rectrices bears against the bark below the hind toes.
 for(let k=-4;k<=4;k++){
  const j=abs(k),end=-137+1.65*j*j
  loft([[end,-1-2*j*j,.7,1.7,k*4.6],[end+6,-5-2*j*j,1.8,4,k*4.6],
   [lerp(end,-30,.31),-18-1.34*j*j,2.3,5,k*4.8],[-67,-39-.65*j*j,3,5,k*4.2],
   [-50,-48,3,5,k*3.6],[-34,-53,2,4,k*2.6]],8,
   (x,y,z,u,v,i)=>j>=3&&i!==2&&i<4?white:k%2?0x23262c:black)
 }
 // Short tarsi and two opposing pairs of toes on each foot.
 for(const s of [-1,1]){
  const z=15*s
  loft([[-44,-7,8,7,z],[-35,-16,7,6,z],[-29,-19,4.2,3.5,z],
   [-25,-18,3,3,z],[-12,-5,2.5,2.4,z],[-5,0,3,3,z]],9,
   (x,y,z,u,v,i)=>i<2?0xc3b499:0x606067,true)
  for(const dir of [-1,1])for(const spread of [-1,1]){
   // Inset the claw tips to follow the two adjacent faces of the snag.
   const h=dir*(spread===1?21:16),w=spread*s*6.2
   const tip=abs(z+w)*Math.tan(PI/20)+.85
   const rows=[[0,-6,2,2,z],[h*.4,-5,1.8,1.65,z+w*.52],
    [h*.78,-5,1.35,1.35,z+w],[h*.91,-2,1.05,1,z+w],[h,tip,.2,.2,z+w]]
   if(dir<0)rows.reverse()
   loft(rows,7,(x,y)=>abs(y/h)>.76?0x34333a:0x77757a)
  }
 }
 return finish()
}

// A single wing reflected across the back. The flight feathers overlap in
// the folded pose, exposing staggered rows of oval white spots on the vanes.
function wing(){
 const {loft,finish}=sculpt()
 for(let j=0;j<8;j++){
  const offset=(j-3.5)*6.5,end=-125+2.4*j+1.07*(j-2)**2
  const rows=[]
  for(let i=0;i<=22;i++){
   const f=i/22,d=lerp(.41,1,f)
   rows.push([lerp(end,-26,f),offset*d+24*(1-f),
    i===0?1.1:4.7+.7*sin(f*PI),i===0?.5:2.2,
    lerp(-7,14,f)+3.8*sin(PI*f)-.013*offset*offset])
  }
  loft(rows,8,(x,y,z,u,v,i)=>{
   const band=(i+Math.floor(j/2))%5
   if(i>1&&i<18&&(band===0||band===1)&&abs(v)<.84)return white
   return abs(v)>.85?0x34383e:black
  })
 }
 loft([[-74,10,1,2,6],[-65,8,13,5,8],[-56,6,20,8,9],[-50,5,23,9,10],
  [-43,3,25,10,10],[-34,1,27,11,10],[-22,0,28,12,9],[-12,0,27,11,7],
  [-4,0,24,9,5],[2,0,20,8,3],[7,-2,14,7,1],[11,-4,3,3,0]],
  24,(x,y,z,u,v)=>y>-55+.022*(x+3)**2&&y<3-.012*x*x&&v<.24?white:black)
 return finish()
}

export function woodpecker(lake){
 const snag=lake.snags?.[0]??lake.trees?.find(tree=>tree.r>.1)
 if(!snag)return {update(){}}
 const {x,y,z,r}=snag,angle=2*tau/20
 const bird=new T.Group()
 bird.name='Great spotted woodpecker · Storevatnet'
 bird.rotation.y=PI-angle
 bird.scale.setScalar(.001)
 bird.position.set(x+r*cos(angle),y+1.52,z+r*sin(angle))
 bird.visible=false
 lake.root.add(bird)
 const plumage=new T.MeshStandardMaterial({vertexColors:true,roughness:.79})
 function part(geometry,name){
  const m=new T.Mesh(geometry,plumage)
  m.name=name
  m.castShadow=m.receiveShadow=true
  bird.add(m)
  return m
 }
 const body=part(torso(),'Body and braced tail'),face=part(head(),'Nape and bill')
 const feathers=wing(),left=part(feathers,'Left wing'),right=part(feathers,'Right wing')
 const wings=[left,right]
 left.scale.z=-1

 // Haul up the trunk in short bounds, stop to inspect the bark, drum,
 // then drop to the lower feeding station with a few braking wingbeats.
 const hops=[[3.4,86],[4.07,72],[9.32,105],[13.73,95],[14.32,84],[18.53,90]]
 const bouts=[[.8,5,7.8],[5.3,9,13.8],[7.67,4,6.7],[11.1,6,8.4],[16.4,8,12],[20.41,4,6]]
 const looks=[[1.98,2.96,.98],[4.5,5.12,-.53],[6.31,7.21,-1.25],[9.88,10.66,.8],
  [12.3,13.24,-1.06],[14.9,15.98,.72],[17.38,18.27,-.88],[19.18,20.19,1.28],[21.44,22.35,-.83]]
 function update({clock,camera,underwater}){
  bird.visible=!underwater&&camera.position.distanceToSquared(bird.position)<75*75
  if(!bird.visible)return
  const t=clock%24
  let height=0,bound=0,turn=0,strike=0,focus=0
  for(const [start,h] of hops){
   const u=smoothstep(t,start,start+.17)
   height+=h*u
   bound+=4*u*(1-u)
  }
  for(const [start,end,a] of looks){
   turn+=a*(smoothstep(t,start,start+.12)-smoothstep(t,end-.12,end))
  }
  for(const [start,count,rate] of bouts){
   const phase=(t-start)*rate
   if(phase< -1||phase>count+1)continue
   focus=smoothstep(phase,-1,0)-smoothstep(phase,count,count+1)
   if(phase>=0&&phase<count)strike=smoothstep(abs(sin(PI*phase)),.46,.975)
  }
  const drop=smoothstep(t,22.62,23.56),lift=4*drop*(1-drop)
  const flap=lift*(1.33+.68*sin(6*tau*drop))
  bird.position.y=y+1.52+.001*height*(1-drop)
  const recoil=focus-1.5*strike
  body.rotation.z=.021*recoil+.008*sin(5*clock)+.13*lift
  const pitch=(.24+.08*sin(3.1*clock)+.13*abs(turn))*(1-focus)+.07*recoil-.61*lift
  face.rotation.set(.13*turn,turn,pitch,'YZX')
  face.position.set(-67-8*focus+17*strike-4*bound-12*lift,
   74+1.1*sin(5*clock)-3*focus+2*strike+3*bound,0)
  for(const wing of wings){
   const side=wing.scale.z
   wing.position.set(-62-42*body.rotation.z,41,side*19)
   wing.rotation.set(-side*(flap+.12*bound),0,body.rotation.z-.28*lift,'ZXY')
   wing.scale.y=1+.48*lift
  }
  const offset=.001*(13*bound+172*lift)
  bird.position.x=x+(r+offset)*cos(angle)
  bird.position.z=z+(r+offset)*sin(angle)
 }
 return {update}
}
