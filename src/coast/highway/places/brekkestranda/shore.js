import {wood,concrete,glass} from '../../../village/finishes.js'

const {PI,sin,cos}=Math
const stone=[0x85837a,0x878173,0x8b867e,0x787875,0x737066,0x79756b].map(color=>({layer:concrete,color}))
const woodwork=0x644833
const off=([x,y,z],h)=>[x,y+h,z]

// Low outcrops with a dark tide mark where the slabs enter the fjord.
function bedrock(g,h,random,x,z,r,w,yaw,rise){
 const base=h(x,z)-.14
 const f=g.local(x,base,z,yaw)
 const n=8
 const ring=Array.from({length:n},(_,i)=>{
  const theta=(i+.19*random())*2*PI/n
  const u=cos(theta)*r*(.82+random()*.3),v=sin(theta)*w*(.78+random()*.39)
  const t=.54+.27*random()
  return [[u,-2.5,v],[u,.14*rise,v],[u*t,rise*(.58+.39*random()),v*t]]
 })
 const color=stone[Math.floor(random()*stone.length)]
 for(let i=0;i<n;i++){
  const [a,b,c]=ring[i],[p,q,d]=ring[(i+1)%n]
  const tide=base<.32 ? .43 : .73
  f.quad(a,p,q,b,color,[.17,.17,tide,tide])
  f.quad(b,q,d,c,color,[tide,tide,.96,.87])
  f.tri(c,d,[.11*r,rise,-.13*w],color,[.87,.96,1])
 }
}

function furniture(f){
 const mid=f.near(210),fine=f.near(85)
 mid.rod([0,.025,0],[0,.736,0],.06,0x383738,8)
 mid.rod([0,.015,0],[0,.072,0],.31,0x494641,10)
 mid.rod([0,.723,0],[0,.774,0],.54,0x61554a,14)
 mid.rod([0,.774,0],[0,.791,0],.506,glass(0x58727a),14)
 for(let i=0;i<3;i++){
  const s=fine.local(0,0,0,2*PI*i/3).local(0,0,.92)
  s.box(0,.443,0,.54,.125,.51,0xa17f57)
  s.box(0,.51,0,.49,.07,.48,0xd1c1a1)
  s.box(0,.718,.239,.57,.36,.09,0x8f6c4a,0,.11)
  for(const side of [-1,1]){
   s.box(side*.245,.568,0,.057,.22,.46,0x9b754e)
   for(const z of [-.19,.19])s.box(.217*side,.205,z,.058,.41,.059,woodwork)
  }
 }
}

function dining(f){
 f.box(0,-.126,0,15.5,.252,6.65,f.finish(wood,[0,0,3.1],[4,0,0])(0x917255))
 f.box(0,-.229,-3.34,15.64,.317,.12,0x513827)
 const mid=f.near(210),fine=f.near(85)
 function rail(g,width,n){
  g.box(0,.989,0,width,.11,.135,woodwork)
  mid.box(0,.27,0,width,.083,.072,woodwork)
  for(let i=0;i<=n;i++){
   const x=width*(i/n-.5)
   mid.box(x,.33,0,.118,1.37,.124,woodwork)
   if(i%2===0)g.box(x,-1.48,.094,.211,3.01,.213,0x503e30)
   if(i<n)for(let j=0;j<7;j++)fine.box(x+(j+.5)*width/(n*7),.614,0,.049,.697,.055,0x785238)
  }
 }
 rail(f.local(0,0,-3.3),15.5,10)
 for(const sign of [-1,1])rail(f.local(sign*7.7,0,-.3,PI/2),6,4)
 for(let i=0;i<5;i++)furniture(f.local(-5.98+i*3,0,-.96+.32*cos(i*3),.5*i))
}

// Smoothly follow the terrain down to the rock shelf. The concrete lookout
// stays level on the sloping bank, independently of the path gradient.
function promenade(g,height,path){
 const pairs=path.map(([x,z,w],i)=>{
  const [a,b]=path[Math.max(0,i-1)],[u,v]=path[Math.min(path.length-1,i+1)]
  const r=Math.atan2(v-b,u-a)
  return [-1,1].map(s=>[x+s*w*sin(r),z-s*w*cos(r)])
 })
 for(let i=1;i<path.length;i++){
  const a=pairs[i-1],b=pairs[i]
  const n=Math.ceil(Math.hypot(path[i-1][0]-path[i][0],path[i-1][1]-path[i][1])/.57)
  const at=(j,k)=>{
   const x=a[k][0]+(b[k][0]-a[k][0])*j/n,z=a[k][1]+(b[k][1]-a[k][1])*j/n
   const y=height(x,z)+.079
   return [x,y,z]
  }
  for(let j=0;j<n;j++){
   const p=at(j,0),q=at(j,1),r=at(j+1,1),s=at(j+1,0)
   g.quad(p,q,r,s,{layer:concrete,color:0xc0b7a1},[.96,.93,.97,1])
   for(const [u,v] of [[p,s],[q,r]]){
    g.quad(u,v,off(v,-.19),off(u,-.19),stone[0])
    g.near(85).rod(u,v,.036,stone[1],5)
   }
  }
 }
}

export function shore(g,height,random){
 for(let x=-74;x<42;x+=1.86+2.25*random()){
  let z=-110
  while(z<0&&height(x,z)<.13)z+=.23
  for(let j=0;j<3;j++){
   const v=z+j*2+1.43*random()-.98
   bedrock(g,height,random,x,v,1.7+random()*2.9,1.55+random()*1.88,.17+.48*random(),.36+random()*.61)
  }
 }
 for(let i=0;i<85;i++){
  const x=-64+105*random(),z=-17-.32*x-random()*8
  if(height(x,z)<.3||Math.hypot(x+10,z+27)<7||x<6&&x>-12&&z<-15)continue
  bedrock(g.near(210),height,random,x,z,.44+.78*random(),.32+.45*random(),.22+.31*random(),.32+.46*random())
 }
 dining(g.local(-2.67,4.57,-19.39,.29))
 promenade(g,height,[[-20,13,.91],[-21,3,.91],[-20,-5,.89],[-18,-11,.91],[-15.1,-16.3,.86],[-13.7,-22.7,.83],
  [-10,-27.8,.84],[-9,-31.35,.97]])
 promenade(g,height,[[-10.6,-27.1,.73],[-3,-26.7,.74],[5,-27.4,.76],[12,-31,.75],[19,-33.1,.77],[31,-36.4,.74],
  [37,-41.9,.79],[41,-53,.73],[54,-60,.71],[64,-63,.73],[69,-61.4,.71]])
 const f=g.local(-9,1.68,-33,.23)
 f.box(0,-1.15,0,6.48,2.24,5.14,stone[3])
 f.box(0,-.067,0,6.68,.134,5.27,{layer:concrete,color:0xb7af9d})
 const mid=f.near(210)
 for(const side of [-1,1]){
  mid.box(2.33*side,.43,-2.53,1.91,.079,.086,woodwork)
  mid.box(3.23*side,.43,-.42,.087,.078,4.32,woodwork)
  for(const z of [-2.54,-.48,1.61])mid.box(3.23*side,.2,z,.101,.49,.101,woodwork)
  mid.box(1.46*side,.22,-2.53,.102,.48,.109,woodwork)
 }
 for(const x of [-1.2,-.87]){
  mid.rod([x,.46,-2.21],[x,.46,-2.92],.03,0xb6b4a9,8)
  mid.rod([x,.46,-2.21],[x,0,-2.21],.03,0xb6b4a9,8)
  mid.rod([x,.46,-2.92],[x,-2.22,-2.92],.03,0xb6b4a9,8)
 }
 for(let i=1;i<8;i++)mid.rod([-1.2,-.301*i,-2.92],[-.87,-.301*i,-2.92],.02,0xb6b4a9,8)
}
