import * as T from '../../../vendor/three/three.module.js'

import {strata} from '../terrain/strata.js'

const {PI,sin,cos,abs,min,max}=Math
const {lerp,smoothstep}=T.MathUtils
const tau=2*PI

// Work in millimetres around the bird's centre. World coordinates this
// far up the valley would lose the detail in the claws and the eye.
function sculpt(){
 const positions=[],colors=[],indices=[],color=new T.Color()
 // Section centre along +X, height, vertical radius, beam, lateral offset.
 function loft(rows,n,paint){
  const start=positions.length/3
  for(let i=0;i<rows.length;i++){
   const [x,y,h,w,z=0]=rows[i]
   for(let j=0;j<n;j++){
    const a=tau*j/n,u=cos(a),v=sin(a),Y=y+h*u,Z=z+w*v
    positions.push(x,Y,Z)
    if(typeof paint==='function')paint(color,x,Y,Z,u,v)
    else color.setHex(paint)
    colors.push(color.r,color.g,color.b)
    if(!i)continue
    const k=start+(i-1)*n,p=k+j,q=k+(j+1)%n
    indices.push(p,q,p+n,p+n,q,q+n)
   }
  }
  const end=start+n*(rows.length-1)
  for(let j=1;j<n-1;j++)indices.push(start,start+j+1,start+j,end,end+j,end+j+1)
 }
 function eye(x,y,z,r,w,tint){
  const rows=[]
  for(let i=0;i<=6;i++){
   const a=PI*i/6,k=max(.03,sin(a))
   rows.push([x-r*cos(a),y,r*k,w*k,z])
  }
  loft(rows,10,tint)
 }
 function finish(transform){
  if(transform)for(let i=0;i<positions.length;i+=3){
   const [x,y,z]=transform(positions[i],positions[i+1],positions[i+2])
   positions[i]=x;positions[i+1]=y;positions[i+2]=z
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
 }
 return {loft,eye,finish}
}

function plumage(){
 const {loft,finish}=sculpt()
 const white=new T.Color(0xfffdf4),brown=new T.Color(0x633e2e)
 loft([[-69,9,1,2],[-62,8,9,13],[-47,6,18,22],[-32,4,25,28],[-14,2,31,32],
  [2,1,34,34],[10,1,34,34],[16,2,34,33],[20,3,33,32],[24,4,32,31],
  [27,5,31,30],[30,6,30,29],[33,7,29,28],[36,8,28,27],[39,9,26,25],
  [43,10,23,22],[47,11,19,18],[50,12,14,14],[52,13,9,9],[53,14,2,2]],
  32,(c,x,y,z,u)=>{
   // The lower edge of the bib rounds across the breast, leaving only a
   // narrow warm band above the dark belly on a Scandinavian dipper.
   const bib=x+.35*y-.012*z*z
   c.setHex(u>.16?0x3d4045:0x302c2c)
   c.lerp(brown,smoothstep(x,5,20)*(1-smoothstep(y,-10,5)))
   c.lerp(white,smoothstep(bib,23,26))
   c.multiplyScalar(.9+.12*u+.055*cos(.6*x+sin(.93*z)))
  })
 for(let i=-4;i<=4;i++){
  const end=-95+abs(i)*2
  loft([[end,19,.65,1.8,i*3.6],[end+5,17,1.4,3.3,i*3.4],
   [-67,10,2.4,4,i*2.8],[-44,6,2,3,i*2]],8,i%2?0x2c3036:0x393d43)
 }
 return finish()
}

function face(){
 const {loft,eye,finish}=sculpt()
 const chin=new T.Color(0xfffcf2)
 loft([[-31,3,1,2],[-27,4,13,15],[-20,4,20,21],[-9,5,24,25],[2,6,24,25],
  [11,6,22,23],[18,5,19,20],[23,4,15,16],[26,3,10,11],[27,2,3,4]],
  26,(c,x,y,z,u)=>{
   c.setHex(0x412f29).multiplyScalar(.92+.21*u+.06*cos(x*.95+.4*z))
   c.lerp(chin,smoothstep(.28*x-y-.01*z*z,11,14))
  })
 loft([[19,3,4,6],[26,3,4,5],[36,2.5,2.7,3],[46,1,1.3,1.4],[50,.1,.25,.2]],
  12,(c,x,y,z,u)=>c.setHex(u>.25?0x303137:u<-.4?0x24252a:0x101116))
 for(const s of [-1,1]){
  eye(12,8,22*s,4.6,1.65,0x775d49)
  eye(12,8,22.5*s,3.9,2,0x09090b)
  eye(13.1,9.6,24.18*s,.69,.36,0xe0ebed)
  eye(29,4,4.1*s,.8,.4,0x0c0c0e)
 }
 return finish()
}

function feet(){
 const {loft,finish}=sculpt()
 for(const s of [-1,1]){
  const z=13*s
  loft([[-18,21,2,2,z],[-16,22,5,2.4,z],[-5,46,4,3,z],[1,50,1,1,z]],8,0x433c3a)
  loft([[-18,22,1.7,1.6,z],[-15,20,4,1.9,z],[-3,4,3,1.6,z],[0,2,1,1,z]],8,0x514945)
  loft([[-16,0,.4,.5,z],[-13,2,1,1,z],[-3,2,1.8,1.8,z]],6,0x383234)
  for(let j=-1;j<=1;j++){
   const x=19-4*abs(j)
   loft([[-4,2,1.5,1.6,z],[x-4,1.6,1.25,1.2,z+j*7],[x,1,.9,.85,z+j*9],
    [x+2,-.5,.25,.2,z+j*10]],6,0x373235)
  }
 }
 return finish()
}

function wing(){
 const {loft,finish}=sculpt()
 // Build spanwise from the shoulder. The coverts overlap the bases of
 // individual flight feathers. Preserve the same edges as the wing folds.
 loft([[0,1,5,19,13],[17,4,7,26,17],[39,6,6,28,16],[61,5,5,21,14],
  [77,2,3,18,14],[91,0,1,8,17]],16,(c,x,y,z,u)=>{
   const scallop=cos(.76*z+1.5*cos(.72*x))
   c.setHex(0x414650).multiplyScalar(.9+.13*u+.17*scallop)
  })
 for(let i=0;i<12;i++){
  const end=28+8*i,back=56-36*(i/11)**3
  loft([[end*.43,2,1,4,13],[end*.69,1,2,9,back*.54],
   [end*.94,-2,1.5,7,back-2],[end,-3,.6,2,back]],8,
   (c,x,y,z,u)=>c.setHex(i%2?0x343842:0x393d46).multiplyScalar(.72+.39*abs(u)))
 }
 const open=finish((span,y,chord)=>[-chord,y,span])
 const folded=finish((x,y,z)=>[-.65*z+.16*x,.01*z-.54*x-14,14-.0037*(z-35)**2+.77*y])
 open.morphAttributes.position=[folded.attributes.position]
 open.morphAttributes.normal=[folded.attributes.normal]
 return open
}

// The western bank of the narrow outlet arm. Fit the run to the local
// depth field once and leave room above the bed for each swimming stroke.
function territory(lake){
 const z=-3166,run=5.4
 let x=15570,score=Infinity
 for(let u=15568.5;u<15574;u+=.5){
  const a=lake.depth(u,z),b=lake.depth(u,z-run),m=lake.depth(u+1,z-run/2)
  const cost=abs(a-.37)+abs(b-.3)+2*abs(m-.85)+10*max(0,.21-min(a,b))
  if(cost<score){x=u;score=cost}
 }
 const depth=[]
 for(let i=0;i<=40;i++){
  const p=i/40
  depth.push(lake.depth(x+sin(PI*p),z-run*p))
 }
 const bottom=-min(1.12,depth[20]-.14)
 const {loft,finish}=sculpt()
 function rock(dx,dz,top,r){
  const base=lake.bed(x+dx,z+dz)-lake.level-.24
  const wet=min(top-.06,.032),h=max(.03,(wet-base)*.3)
  loft([[base,-dx+.22*r,.92*r,r,dz-.15*r],[base+h,-dx,r,1.22*r,dz],
   [wet-.02,-dx,.87*r,1.03*r,dz],[wet,-dx,.85*r,r,dz],
   [top-.037,-dx+.07*r,.65*r,.77*r,dz-.1*r],[top,-dx,.35*r,.45*r,dz]],23,
   (c,y,u,v)=>{
    c.setHex(y<=wet-.015?0x434c48:y<.05?0x626661:0x89887b)
    c.multiplyScalar(.92+.14*sin(45*u+25*v+17*y)+.07*cos(70*v))
   })
 }
 rock(0,0,.165,.41)
 rock(-.38,.24,.068,.23)
 rock(0,-run,.115,.35)
 rock(1,-run/2,bottom,.24)
 const geometry=finish((y,u,v)=>{
  const k=.025*(sin(15*u-19*v)+.52*cos(41*v)+.38*sin(32*u+7*v))
  const wear=smoothstep(u*u+v*v,.003,.031)
  return [-u+k,y+wear*(.51*k+.023*sin(5*v+2*u+9*y)),v-.6*k]
 })
 const p=geometry.attributes.position,uv=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  uv.push(.8*x+.2*z,.65*z+.4*y)
 }
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const texture=strata()
 const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,bumpMap:texture,bumpScale:.024})
 surface.customProgramCacheKey=()=>'water-worn cobble'
 surface.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float grain=texture2D(bumpMap,vBumpMapUv).r;
   diffuseColor.rgb*=.52+grain*.93;
  `)
 }
 const stones=new T.Mesh(geometry,surface)
 stones.receiveShadow=true
 return {stones,x,z,run,bottom,depth}
}

export function dipper(lake){
 const {stones,x,z,run,bottom,depth}=territory(lake)
 const root=new T.Group(),bird=new T.Group()
 root.name='Fossekall · Cinclus cinclus'
 root.position.set(x,lake.level,z)
 root.add(stones,bird)
 root.visible=false
 lake.root.add(root)
 bird.scale.setScalar(.001)
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.8})
 const body=new T.Mesh(plumage(),material),head=new T.Mesh(face(),material)
 const legs=new T.Mesh(feet(),material),fan=wing()
 const wings=[-1,1].map(side=>{
  const w=new T.Mesh(fan,material)
  w.position.set(19,9,side*19)
  w.scale.z=side
  body.add(w)
  return w
 })
 body.add(head)
 bird.add(legs,body)
 let last,wet=false
 const pulse=(t,at,width)=>1-smoothstep(abs(t-at),0,width)
 function update({camera,clock,paused}){
  const d2=root.position.distanceToSquared(camera.position)
  root.visible=d2<105*105
  bird.visible=d2<46*46
  if(!bird.visible){last=undefined;return}
  if(last===clock||paused&&last!==undefined)return
  const cycle=Math.floor(clock/22),t=clock-cycle*22
  const dive=t-5,fly=(t-20.8)/1.2
  let p=0,y=.165,yaw=1.05,pitch=0,open=0,peck=0
  let beat=0,bank=0,swim=0,dx=0,forage=0
  const sit=t<5?t:t-14
  if(dive>=0&&dive<9){
   // Push off, scull down, pause over a cobble, rise, then scramble out.
   const s=dive
   // Carry the initial push out beyond the lip of the launch rock.
   p=.5*(1-max(0,1-s/3.4)**1.7)+.5*smoothstep(s,5.5,9)
   dx=sin(PI*p)
   yaw=PI/2-Math.atan2(PI*cos(PI*p),run)
   const k=40*p,i=min(39,Math.floor(k))
   const floor=-lerp(depth[i],depth[i+1],k-i)+.124
   forage=smoothstep(s,2.4,3.48)*(1-smoothstep(s,5.45,6.5))
   const sink=smoothstep(s,.45,2.8)*(1-smoothstep(s,5.8,7.8))
   const lift=smoothstep(s,8,8.88)
   swim=smoothstep(s,.32,1.4)*(1-smoothstep(s,7.58,8.22))
   peck=pulse(s,3.81,.22)+pulse(s,4.24,.19)+pulse(s,5.06,.23)
   beat=sin(tau*(3.4*s+4*max(0,s-7.76)))
   open=(.66*swim+.85*pulse(s,8.33,.64))*(1-.94*forage)
   pitch=-.62*pulse(s,1.08,.93)+.53*pulse(s,6.89,1.05)+.42*pulse(s,8.23,.54)-.8*peck
   const down=lerp(-.048,max(floor,bottom+.06),sink)
   y=lerp(.165,down,smoothstep(s,.21,.86))+.056*pulse(s,.23,.24)
   y=lerp(y,bottom,forage)
   y=lerp(y,.115,lift)+.081*pulse(s,8.48,.48)
   y+=.008*beat*open
  }else if(t>=14){
   p=1
   y=.115
   yaw=PI-1.05-PI*smoothstep(sit,.6,1.08)
   if(fly>=0){
    // Low, direct return flight. Brake with the wings spread and feet out.
    p=1-smoothstep(fly,0,1)
    const arc=sin(PI*fly)
    dx=.51*arc*arc
    beat=sin(tau*fly*11)
    open=smoothstep(fly,0,.095)*(1-smoothstep(fly,.91,1))
    y=lerp(.165,.115,p)+.68*arc+.013*beat*open
    bank=.24*arc
    pitch=(.28*cos(PI*fly)+.65*smoothstep(fly,.78,.96))*open
    yaw=-PI/2+.52*cos(PI*fly)
   }
  }else yaw-=PI*(1-smoothstep(t,.31,.69))
  const rest=1-max(swim,open)
  const bob=rest*(pulse(sit,.92,.22)+pulse(sit,1.34,.19)+pulse(sit,3.32+.41*sin(cycle),.26)
   +pulse(t,4.88,.16)+pulse(t,20.73,.16))
  const crouch=1-.28*bob
  bird.position.set(dx,y,-run*p)
  bird.rotation.y=yaw
  // The toes stay planted through a bob, then sweep aft under the rump.
  const trail=1.1*max(swim,open)*(1-forage)
  legs.position.set(-52*sin(trail),52*crouch*(1-cos(trail)),0)
  legs.rotation.z=-trail
  legs.scale.y=crouch
  body.position.y=57*crouch+rest*sin(clock*7)*.85
  body.rotation.set(bank,0,pitch-.19*bob)
  head.position.set(32+6*open,29-10*open,0)
  head.rotation.set(0,.49*rest*Math.tanh(3*sin(3*clock+sin(2.7*clock))),-.14-.19*bob-.69*peck-.16*swim)
  for(const w of wings){
   w.rotation.x=-w.scale.z*open*(.17+beat)
   w.morphTargetInfluences[0]=1-open
  }
  const under=y+body.position.y*.001<0
  if(last!==undefined&&clock-last<.3&&!paused&&under!==wet){
   lake.ripple(x+dx,z-run*p,under?.44:.33)
  }
  wet=under
  last=clock
 }
 return {update,perch:{x,y:lake.level+.165,z}}
}
