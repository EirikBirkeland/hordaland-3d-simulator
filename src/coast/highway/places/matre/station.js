import {concrete} from '../../../village/finishes.js'
import {random} from '../../../../sites.js'

// Exterior portals only. The machine halls are in the mountain. Facade proportions
// estimated from the 2019 Matre kraftverk gammel portal and Matre Haugsdal
// kraftverk photos on Commons. Mouths follow OSM ways 728195701/2.
const cast=color=>({color,layer:concrete})
const cement=cast(0xb0afa9),damp=cast(0x77776e),shadow=0x282c30,metal=0x838884
const signs=[-1,1]

function lintel(f){
 const g=f.near(180)
 g.box(0,6.36,.045,4.24,1.08,.12,damp)
 g.box(0,6.36,.106,4.05,.92,.045,cement)
 // Cast relief lettering, with the angled water motif to the left.
 function stroke(x0,y0,x1,y1,w=.126){
  g.box((x0+x1)/2,6.36+(y0+y1)/2,.165,Math.hypot(x1-x0,y1-y0)+.038,w,.103,cast(0x999992),0,0,Math.atan2(y1-y0,x1-x0))
 }
 function line(points,w){
  for(let i=1;i<points.length;i++)stroke(...points[i-1],...points[i],w)
 }
 line([[-1.83,.29],[-1.47,-.18],[-1.32,-.25],[-1.17,-.24],[-.71,.015]],.172)
 stroke(-1.39,.29,-1.14,.022,.162)
 stroke(-1.083,.29,-.845,.085,.15)
 for(const y of [-.27,0])line([[-.428,y],[-.428,y+.27],[.052,y+.27],[.117,y+.203],[.117,y+.072],[.03,y],[-.421,y]])
 for(const x of [.39,1.205]){
  stroke(x,-.272,x,.28)
  stroke(x,-.056,x+.52,.28)
  stroke(x+.196,.05,x+.544,-.278)
 }
 // Symmetric shuttered concrete frieze and the graduated central rib.
 const n=g.near(80)
 for(let i=-42;i<=42;i++)n.box(i*.12,7.864,.33,.033,.72,.038,cast(0x95968f))
 for(let i=-2;i<=2;i++)g.box(0,7.86+.124*i,.345,.59+.16*Math.abs(i),.05,.11,cement)
 for(const s of signs){
  for(let i=0;i<2;i++)for(const dy of [-.052,.052])
   g.box(s*(1.9+1.62*i),7.85+.09*(1-i*2)+dy,.351,.8,.05,.098,cement)
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)
   g.box(s*(.76+1.61*i+j*.165),7.73+.084*((j+i*2)%4),.35,.093,.048,.095,cement)
 }
}

function haugsdal(f){
 const g=f.near(180),n=g.near(80)
 const r=random(1701)
 for(const s of signs){
  f.box(4.51*s,2.5,-1.66,.98,6.62,3.32,cement)
  f.box(4.024*s,2.87,-1.625,.04,5.77,3.16,damp)
  for(let i=0;i<9;i++)for(const off of [-.26,.26])
   n.rod([4.51*s+off,i*.627+.43,0],[4.51*s+off,i*.627+.43,.014],.022,0x777770,9)
 }
 f.box(0,6.4,-1.66,10,1.23,3.32,cast(0x97958e))
 f.box(0,7.63,-1.54,10.44,1.27,3.72,cement)
 f.box(0,7.17,-1.55,10.5,.36,3.78,cast(0xa19e96))
 g.box(0,8.29,-1.55,10.57,.095,3.85,0x656967)
 g.box(0,6.955,.045,2.06,.095,.18,metal)
 g.box(0,6.9,.077,1.9,.035,.105,0xe2decc)
 lintel(f)
 // Recessed roller door. Broken streaks of oxidised steel near the base.
 f.box(0,2.55,-2.32,8.16,6.55,1.91,damp)
 f.box(.677,2.476,-1.325,5.98,4.95,.135,shadow)
 f.box(.677,2.49,-1.259,5.84,4.8,.08,0xa3a4a2)
 for(let i=1;i<47;i++)
  g.box(.677,.08+i*.102,-1.21,5.833,i%5?.011:.022,.017,i%5?0x797e80:0x616563)
 for(let i=0;i<32;i++){
  const x=-2.175+r()*5.68,h=.043+.31*r()**4
  n.tri([x-.041,.091,-1.192],[x+.055,.091,-1.192],[x,.091+h,-1.192],0x815842,[1,1,2.4])
 }
 g.box(-3.115,1.14,-1.3,1.035,2.28,.175,shadow)
 g.box(-3.115,1.117,-1.23,.951,2.19,.067,0x989b9f)
 n.box(-3.115,1.7,-1.189,.233,.135,.028,0xdba62a)
 n.box(-2.767,1.012,-1.15,.136,.03,.105,metal)
 g.box(-3.02,4.2,-1.254,1.04,.985,.24,shadow)
 for(let i=0;i<16;i++)n.box(-3.02,3.767+i*.058,-1.108,.98,.024,.091,metal,0,-.31)
 g.rod([-3.085,4.19,-1.089],[-3.085,4.19,.19],.136,0x5e6467,12)
 n.rod([-3.085,4.19,.189],[-3.085,4.19,.201],.12,shadow,12)
 g.rod([-4.61,.05,.086],[-4.61,4.37,.086],.041,0x5c6663)
 // The E39 verge limits the western wing to the concrete jamb.
 for(let row=0;row<5;row++)for(let i=0;i<3;i++)
  f.box(-(5.55+i*1.21+row*.037),.43*row+.08,-.89-.155*row,1.203,.417,1.67,cast([0x86847e,0x918e85,0x787a76,0x999891][(row+3*i)%4]),r()*.063-.03,0,r()*.04-.02)
}

function oldMatre(f){
 const n=f.near(80)
 const arc=(t,r,z)=>[r*Math.cos(t),2.65+r*Math.sin(t),z]
 for(let i=0;i<28;i++){
  const a=i*Math.PI/28,b=(i+1)*Math.PI/28
  const shade=cast([0x797871,0x878782,0x858783,0x84827a][i%4])
  f.quad(arc(a,2.25,0),arc(a,2.95,0),arc(b,2.95,0),arc(b,2.25,0),shade)
  f.quad(arc(a,2.95,0),arc(a,2.95,-4),arc(b,2.95,-4),arc(b,2.95,0),damp)
  f.quad(arc(a,2.25,-1.25),arc(a,2.25,0),arc(b,2.25,0),arc(b,2.25,-1.25),0x3c4141)
  f.tri([0,2.65,-1.245],arc(a,2.25,-1.245),arc(b,2.25,-1.245),0x212935)
 }
 for(const s of signs){
  f.box(s*2.6,.87,-2,.7,3.56,4,damp)
  for(let j=0;j<5;j++)for(let k=0;k<4;k++)
   f.box(s*(2.64+k*.139),.44*j+.043,.46+.924*k,.72,.432,.918,cast([0x595b58,0x656765,0x6d6c63][(k+j)%3]))
 }
 f.box(0,1.31,-1.62,4.55,2.69,.75,0x212935)
 for(let i=1;i<33;i++){
  const y=.15*i
  const length=2*Math.sqrt(2.25**2-Math.max(0,y-2.65)**2)
  n.box(0,y,-1.229,length,.014,.019,0x101722)
 }
 f.box(0,2.176,-1.197,4.51,.045,.055,metal)
 for(const x of [.154,1.11])f.box(x,1.098,-1.194,.047,2.167,.049,metal)
 n.box(.633,1.735,-1.184,.169,.24,.041,0xcccbba)
 n.box(.633,1.75,-1.159,.111,.121,.029,0x235881)
 n.rod([.341,.99,-1.15],[.23,.99,-1.15],.017,metal,8)
 f.box(0,5.235,.034,.28,.239,.073,0x3c4040)
 f.box(0,5.232,.09,.225,.177,.067,0xf2efe5)
 f.box(0,2.1,-3.651,4.54,4.41,.36,damp)
}

const approach=[[15713.9,-7165.1],[15714.3,-7172.7],[15715.6,-7178.2],[15717.2,-7182.4],
 [15721.6,-7189.6],[15726.2,-7194.2],[15732.3,-7198.6],[15738.3,-7200.8],
 [15744.5,-7201.9],[15751,-7201.6],[15756.9,-7199.8],[15763,-7197.2]]

function drive(g,height){
 let prev
 for(let j=1;j<approach.length;j++){
  const [a,b]=approach[j-1],[u,v]=approach[j]
  for(let k=(j===1?0:1);k<=9;k++){
   const t=k/9,x=a+(u-a)*t,z=b+(v-b)*t
   const [from,to]=[approach[Math.max(j-2,0)],approach[Math.min(j+1,approach.length-1)]]
   const dx=(1-t)*(u-from[0])+t*(to[0]-a),dz=(1-t)*(v-from[1])+t*(to[1]-b)
   const d=Math.hypot(dx,dz),w=2.55+Math.max(0,2.51-.99*(j-1+t))
   const p=(s,y=0)=>{
    const xx=x+dz*s/d,zz=z-dx*s/d
    return [xx,height(xx,zz)+.07+y,zz]
   }
   const row=[-w,-.719,0,.719,w].map(s=>p(s))
   if(prev){
    for(let i=0;i<4;i++)g.quad(prev[i],row[i],row[i+1],prev[i+1],cast(j<9?0x727370:0xa6a59c))
    if(j>=9)for(const i of [1,3]){
     const lift=([x,y,z])=>[x,y+.012,z]
     g.near(180).rod(lift(prev[i]),lift(row[i]),.039,0x534941)
    }
   }
   prev=row
  }
 }
}

export function build({g,height}){
 drive(g,height)
 for(const old of [true,false]){
  const [x,z]=old?approach.at(-1):approach[0], yaw=old?Math.atan2(-.90,-.435):Math.atan2(.052,-.999)
  const f=g.local(x,height(x,z)+.086,z,yaw)
  f.box(0,-.44,-1.417,old?5.92:10,.88,3.97,cement)
  if(old)oldMatre(f)
  else haugsdal(f)
 }
}
