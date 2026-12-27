import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

const {abs,max,min,hypot,sin,cos}=Math
// The lane below Masfjordvegen turns back on itself towards the farm.
// Approximate its alignment between the entrance and the lower bend,
// keeping the two wheel tracks in the gaps between the existing trunks.
const curves=[
 [[67.4,-68.1],[70.8,-64.7],[69.4,-59.5],[68.25,-54.5],38],
 [[68.25,-54.5],[65.4,-42.1],[67.6,-36.3],[58.4,-30.1],58],
 [[58.4,-30.1],[51.35,-25.3],[59.4,-20.6],[54.3,-15.8],38],
 [[54.3,-15.8],[49.2,-11],[45.8,-9.2],[47.2,-4.2],36],
 [[47.2,-4.2],[49.3,3.3],[57.4,1.5],[64,1.25],42]
]

function alignment(){
 const rows=[]
 let s=0
 for(const [a,b,c,d,n] of curves){
  for(let j=rows.length?1:0;j<=n;j++){
   const t=j/n,r=1-t
   const at=i=>r**3*a[i]+3*r*r*t*b[i]+3*r*t*t*c[i]+t**3*d[i]
   const dx=i=>r*r*(b[i]-a[i])+2*r*t*(c[i]-b[i])+t*t*(d[i]-c[i])
   const u=at(0),v=at(1),len=hypot(dx(0),dx(1))
   if(rows.length)s+=hypot(u-rows.at(-1).u,v-rows.at(-1).v)
   rows.push({u,v,s,nx:dx(1)/len,nz:-dx(0)/len})
  }
 }
 return rows
}

const chips=[0x99917f,0x756e62,0x706b5f,0xaba295,0x888477]
const blades=[0x6f7945,0x887d4f,0x777749,0x898855]
function verge(g,r,p){
 const [x,y,z]=p,root=[x,y-.04,z]
 for(let i=0;i<7;i++){
  const a=i*2.4+r(),c=cos(a),s=sin(a),h=.075+.18*r()
  const tip=[x+c*h*.74,y+h,z+s*h*.74]
  g.tri(root,[x-.023*s,y,z+.023*c],tip,blades[i%4],[.48,.66,1.19])
 }
}

export function build({x,z,g,height}){
 const r=random(176570555),rows=alignment(),lane=g.local(x,0,z),close=lane.near(80)
 const grit=lane.finish(concrete,[1.35,0,0],[0,0,1.35])
 const bank=grit(0x756c56),edge=grit(0x948872),wear=grit(0x857c69),gravel=grit(0x9e937f)
 const moss=grit(0x827b57)
 let prev
 for(const {u,v,s,nx,nz} of rows){
  const ground=a=>height(x+u+nx*a,z+v+nz*a)
  const p=(a,h)=>[u+nx*a,h,v+nz*a]
  // Flare the top of the lane to meet the highway shoulder. Limit
  // crossfall by building up the downhill edge with a gravel batter.
  const flare=max(0,1-s/5)**2,end=max(0,1-(rows.at(-1).s-s)/8)
  const width=1.31+1.36*flare+.05*sin(s*1.31)+.035*r()
  const left=ground(-width),right=ground(width)
  const slope=max(-.075,min(.075,(right-left)/(2*width)))
  const top=max(left+slope*width,right-slope*width,ground(0),
   ground(-.65)+.65*slope,ground(.65)-.65*slope)+.067+.016*flare
  const level=a=>top+a*slope-.23*end**2
  const row=[p(0,level(0)+.032)],drift=.043*sin(s*.69)+.021*sin(s*1.5)
  for(const side of [-1,1]){
   const rim=width*side,wheel=side*(.76+.32*flare)+drift
   const toe=rim+side*(.31+.09*r()+.14*flare)
   const half=.19+.028*sin(s*1.4+side)+.22*flare
   const add=point=>side===1?row.push(point):row.unshift(point)
   const inside=wheel-side*(half+.16),outside=wheel+side*half
   add(p(inside,level(inside)+.011))
   add(p(wheel-side*half,level(wheel-side*half)-.009))
   add(p(outside,level(outside)-.012))
   add(p(rim,level(rim)))
   add(p(toe,ground(toe)-.062))
   if(s>2&&s<rows.at(-1).s-5&&r()<.55){
    const t=.24+r()*.24,a=rim+(toe-rim)*t
    const y=level(rim)*(1-t)+(ground(toe)-.062)*t
    if(y>ground(a)-.01)verge(close,r,p(a,y))
   }
   if(s>.75&&s<36){
    for(let j=0;j<3;j++){
     // Nest loose chips in the centre crown and outer shoulders.
     const t=r(),a=j?outside+(rim-outside)*t:inside*t
     const dy=j?-.012*(1-t):.032-.021*t
     const size=.017+.048*r()
     close.box(...p(a,level(a)+dy-.002),size,.03,size*.71,chips[Math.floor(r()*5)],r()*3,.36*r(),.41*r())
    }
   }
  }
  if(prev){
   const crown=s>9&&sin(s*.46)+.23*r()>.24?moss:gravel
   const colors=[bank,edge,wear,gravel,crown,crown,gravel,wear,edge,bank]
   for(let j=0;j<10;j++){
    const shade=j===0?[.55,.55,.93,.93]:j===9?[.93,.93,.55,.55]:undefined
    lane.quad(prev[j],row[j],row[j+1],prev[j+1],colors[j],shade)
   }
  }
  prev=row
 }
}
