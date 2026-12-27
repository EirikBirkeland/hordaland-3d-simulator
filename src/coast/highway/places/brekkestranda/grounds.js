import {cars} from '../../../village/cars.js'
import {concrete} from '../../../village/finishes.js'

const mineral=color=>({layer:concrete,color})
const {PI,cos,sin}=Math
const stone=[0x989186,0x79786f,0x655f5c,0x7d7873,0x888177].map(mineral)
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)

// Brekkestranda in cut lettering, using the same lit mesh as the lintel.
const glyphs={
 B:['00063645443303','3342413000'],
 R:['00063645443303','2340'],
 E:['46060040','0333'],K:['0600','460340'],S:['46160504133342413000'],
 T:['0646','2620'],A:['002640','1333'],N:['00064046'],D:['00063645413000']
}
function letters(f,size,c){
 const name='BREKKESTRANDA'
 for(let i=0;i<name.length;i++){
  const glyph=f.local((i-name.length/2)*6*size+size,0,0)
  for(const stroke of glyphs[name[i]]){
   for(let k=0;k<stroke.length-2;k+=2){
    const u=+stroke[k],v=+stroke[k+1],x=+stroke[k+2],y=+stroke[k+3]
    const w=Math.hypot(x-u,y-v),a=(y-v)*.43/w,b=(x-u)*.43/w
    const p=(i,j)=>[size*(i?x+b*.42:u-b*.42)+j*a*size,size*(i?y+a*.42:v-a*.42)-j*b*size,0]
    glyph.quad(p(0,-1),p(1,-1),p(1,1),p(0,1),c)
   }
  }
 }
}
function portal(g,random){
 const f=g.local(11.1,4.68,-.21,.435)
 const mid=f.near(210)
 // A shallow threshold and coursed stone beneath the entrance trellis.
 f.box(0,-.104,-.22,8.03,.23,4.59,stone[2])
 const slabs=f.near(85)
 for(let row=0;row<9;row++){
  const n=row%2?12:11
  for(let i=0;i<n;i++){
   const a=-4.01+8.02*i/n,b=a+8.02/n
   slabs.quad([a,.028,row*.505-2.5],[a,.028,row*.505-2.006],[b-.014,.028,row*.505-2.006],
    [b-.014,.028,row*.505-2.5],stone[(row*3+i*2)%5])
  }
 }
 f.box(0,-.106,2.284,8.05,.142,.43,stone[0])
 f.box(0,2.96,.81,8.41,.8,.54,mineral(0xb9ad96))
 f.box(0,3.41,.8,8.6,.106,.68,0x484339)
 letters(mid.local(0,2.69,1.104),.091,0x251d17)
 f.box(0,2.68,-1.83,8,.35,.31,0x62432b)
 for(let i=-4;i<=4;i++)f.box(i*.907,2.87,-.58,.17,.21,2.84,0x593c27)
 for(const s of [-1,1]){
  const base=f.local(3.48*s,0,0),detail=base.near(210)
  base.box(0,1,.26,.81,3.22,1.43,stone[2])
  for(let i=0;i<9;i++)for(const j of [-1,1]){
   detail.box(.2*j, .15+i*.288,.23+.03*random(),.37+.06*random(),.272,1.67+.15*random(),stone[Math.floor(5*random())],(random()-.5)*.17)
  }
  base.box(0,1.14,-1.48,.27,2.86,.31,0x543724)
  base.rod([0,-.12,1.57],[0,.4,1.57],.34,0x86472c,11)
  base.rod([0,.37,1.57],[0,.5,1.57],.38,0xa16546,11)
  for(let i=0;i<30;i++){
   const x=random()*.6-.3,z=random()*.59+1.21,y=random()*.25+.67
   detail.rod([0,.47,1.56],[x,y,z],.07,0x627039,4)
   detail.rod([x,y,z],[x,y+.09,z],.066,i%3?0xcc4559:0xf3cbb3,5)
  }
 }
}

function mast(f,h,flag){
 const white=0xf8f2df,red=0xb61c2e,blue=0x0d2750
 f.rod([0,-.32,0],[0,h,0],.062,white,8)
 f.rod([0,-.25,0],[0,.52,0],.12,mineral(0x726b60),9)
 f.rod([0,h-.022,0],[0,h+.093,0],.094,0xd3a856,8)
 const fine=f.near(85)
 fine.rod([-.08,.82,0],[0,h,0],.009,white,4)
 if(!flag)return
 const at=(i,j)=>[.05+.122*i,h-.14-.121*j-.009*i-.05*sin(i*.37),.14*sin(i*.47)+.07*sin(i*.84+j*.083)]
 for(let i=0;i<22;i++)for(const [a,b] of [[0,6],[6,7],[7,9],[9,10],[10,16]]){
  const c=i===7||i===8||a===7?blue:i===6||i===9||a===6||a===9?white:red
  f.quad(at(i,a),at(i+1,a),at(i+1,b),at(i,b),c)
 }
}

// Terrain-following strips take corresponding points on opposite edges.
// Subdivide across and along the apron so the entrance stays on the slope.
function pave(g,h,strips,color){
 for(let i=1;i<strips.length;i++){
  const [a,b]=strips[i-1],[c,d]=strips[i]
  const n=Math.ceil(Math.max(Math.hypot(c[0]-a[0],c[1]-a[1]),Math.hypot(d[0]-b[0],d[1]-b[1]))/.8)
  const at=(t,u)=>{
   const [x,z]=mix(mix(a,c,t),mix(b,d,t),u)
   return [x,h(x,z),z]
  }
  for(let j=0;j<n;j++){
   for(let k=0;k<8;k++){
    const p=at(j/n,k/8),q=at((j+1)/n,k/8),r=at((j+1)/n,(k+1)/8),s=at(j/n,(k+1)/8)
    g.quad(p,q,r,s,color,[k ? .99 : .82,k ? .98 : .82,k===7 ? .82 : .99,k===7 ? .82 : .99])
   }
   for(const u of [0,1]){
    const p=at(j/n,u),q=at((j+1)/n,u)
    g.quad(p,q,[q[0],q[1]-.28,q[2]],[p[0],p[1]-.28,p[2]],stone[2])
   }
  }
 }
}

function bush(f,r,tall,colors,random){
 const mid=f.near(210)
 for(let m=0;m<10;m++){
  const t=m*2.4,rad=Math.sqrt(m/10)*r*.84
  const c=colors[m%colors.length],x=cos(t)*rad,z=sin(t)*rad,y=tall*(.81-.33*rad/r+random()*.1)
  const outer=(i,h,scale)=>[x+.49*r*scale*cos(i*PI/3+t),h,z+.47*r*scale*sin(i*PI/3+t)]
  for(let j=0;j<6;j++){
   const a=outer(j,y*.38,1),b=outer(j+1,y*.38,1),p=outer(j,y*.87,.79),q=outer(j+1,y*.87,.79)
   mid.quad(a,b,q,p,c,[.38,.38,.93,.89])
   mid.tri(p,q,[x,y*1.14,z],c,[.89,.93,1.17])
   mid.tri(a,b,[x,-.14,z],c,[.45,.45,.27])
  }
 }
}
function bench(f){
 const mid=f.near(210)
 for(let i=0;i<4;i++)mid.box(0,.49,-.21+.139*i,1.9,.068,.123,0x91613e)
 for(let i=0;i<3;i++)mid.box(0,.68+.139*i,-.24-.017*i,1.9,.111,.064,0x87563a)
 for(const x of [-.64,.64]){
  mid.box(x,.19,0,.12,.55,.47,0x3e392e)
  mid.box(x,.68,-.26,.064,.67,.072,0x3e392e,0,-.13)
 }
}

export function grounds(g,height,random){
 const h=(x,z)=>height(x,z)+.068
 const approach=(x,z)=>h(x,z)+.031+Math.max(0,(z-36)/12)*.119
 const center=[-2,17]
 const ring=Array.from({length:49},(_,i)=>{
  const t=i*PI/24
  return [[center[0]+3.16*cos(t),center[1]+3.16*sin(t)],[center[0]+8.3*cos(t),center[1]+8.4*sin(t)]]
 })
 pave(g,h,ring,mineral(0x83817c))
 for(let i=1;i<ring.length;i++){
  const point=([x,z])=>[x,h(x,z),z]
  g.near(210).rod(point(ring[i-1][0]),point(ring[i][0]),.087,stone[i%5],4)
 }
 pave(g,approach,[
  [[4.2,48.86],[15.7,47.61]],[[5.84,47.6],[14,46.45]],[[6.68,46.3],[13.31,45.2]],
  [[7,45],[13,44]],[[7.04,40],[12.91,39]],[[6.6,36],[12.4,35]],
  [[5.66,33],[11.77,31]],[[4.1,30],[10.8,27]],[[2.3,27],[9,23]],[[-.2,24],[5.5,19]]
 ],mineral(0x88857d))
 const lot=(x,z)=>h(x,z)+.032
 pave(g,lot,[[[12,-4],[12,8.5]],[[22,-3],[22,6.5]],[[28,-4],[28,6]],[[31,-5],[31,8]],[[36,-6],[38,7]]],mineral(0x82817b))
 pave(g,(x,z)=>h(x,z)+.059,[[[-.5,9],[4,19]],[[2.5,4],[9.5,14]],[[8,-3],[11,11]],[[12,-5],[13,8]],[[17,-6.5],[16,6.4]]],mineral(0xada79a))
 // Keep the local parked cars out of the ferry village collision list.
 cars({g,ctx:{blocks:[]},parking:[[19,1.4],[22.2,1.2],[29.5,.7],[32.5,.4]].map(([x,z],i)=>({x,z,y:lot(x,z),height:lot,yaw:(i%2?0:PI)+.14+.04*random()}))})
 portal(g,random)
 for(const [x,z] of [[-4.17,17.2],[-2,17.71],[.17,17.2]])mast(g.local(x,height(x,z),z,-.28),x===-2?10.9:9.82,x===-2)
 for(const [x,z,rot] of [[13,13,-.53],[23,10,.48],[30,-9,.45],[-19,-4,3.4]])bench(g.local(x,height(x,z),z,rot))
 const green=[0x607336,0x748543,0x4b612e,0x52692e]
 for(const [x,z,r,t] of [[11.8,12,1.3,.81],[22,13,1.8,.89],[14,16,1,.58],[16,17.7,1.1,.54],[14.6,17.4,.86,.5],
  [19,-6,1.2,.87],[13.1,18,1.6,1.2],[25,-8,1.7,1.01],[44.1,4,1.13,1.9],[45.4,19,1.43,1.7],[-2,15.4,1.03,.58],
  [-18,8,1.2,1.33],[-17,19,2.2,1.64],[27,25,2.1,1.57],[32,26,1.38,1.25],[55,25,1.7,1.58],[58,22,1.39,1.03],
  [-21,-8,2.3,1.2],[-15,-15,2.18,1.25],[13,-15,1.87,1.36],[36,-32,1.55,1.26],[42,-34,2.4,1.28],[47,-54,2.18,1.43]])
  bush(g.local(x,height(x,z)-.13,z),r,t,green,random)
 const maple=g.local(25,height(25,15.1),15.1)
 maple.rod([0,-.2,0],[.19,2.36,.09],.122,0x43372c)
 for(let i=0;i<4;i++)maple.rod([.11,1.22,0],[1.11*cos(i*1.6),2.34,1.1*sin(i*1.6)],.068,0x51392d,5)
 bush(maple.local(0,1.6,0),1.76,2.26,[0x823634,0x8e3b35,0x772426,0x873026],random)
 for(const [x,z,h] of [[32,17,3.14],[36,14,2.28],[19,27,2.38],[40,22,2.11],[29,31,2.74],[22,10,1.79]]){
  const f=g.local(x,height(x,z),z)
  f.rod([0,-.25,0],[.13,h*.75,.09],.094,0x554437)
  bush(f.local(0,h*.36,0),h*.49,h*.8,green,random)
 }
 const sign=g.local(17,height(17,42),42,.108)
 for(const x of [-1.52,1.52])sign.box(x,.92,0,.16,2.65,.16,0x593f2a)
 sign.box(0,1.54,0,4.17,.86,.2,0x402d22)
 sign.box(0,2,0,4.43,.13,.4,0x6e543e)
 letters(sign.near(210).local(0,1.38,.114),.049,0xf3e3c4)
}
