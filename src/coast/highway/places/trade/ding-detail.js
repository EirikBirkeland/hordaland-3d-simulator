import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

const {cos,sin,min,max,PI}=Math
const stone=[0x777267,0x8b8680,0x656562,0x787a75,0x959083,0x636363]
const blades=[0x808743,0x90924b,0xa79e62,0x707d41,0x969453]

// A tilted slab breaking into a rounded shoulder at the waterline.
// Larger blocks have the same bedding direction along this shore.
function slab(g,rnd,x,y,z,r,slate){
 const wide=r>.23
 const angle=wide ? .55+.5*rnd() : PI*rnd()
 const c=cos(angle),s=sin(angle),length=.48+.45*rnd()
 const h=r*(.36+.42*rnd()),n=wide?8:5
 const color=stone[Math.floor(rnd()*stone.length)]
 const cover=wide?slate(color):color
 const rings=[]
 for(let i=0;i<n;i++){
  const a=(i+.45*rnd())*2*PI/n,b=r*(.82+.25*rnd())
  const u=b*cos(a),v=b*sin(a)*length
  const dx=c*u+s*v,dz=c*v-s*u,top=h-.18*u,scale=.42+.39*rnd()
  rings.push([[x+dx,y-.86*r,z+dz],[x+dx*.94,y+top*(.26+.33*rnd()),z+dz*.94],
   [x+dx*scale,y+top+.08*r*rnd(),z+dz*scale]])
 }
 const peak=[x,y+h*1.08,z]
 for(let i=0;i<n;i++){
  const [a,b,d]=rings[i],[A,B,D]=rings[(i+1)%n]
  g.quad(a,b,B,A,cover,[.28,.64,.64,.28])
  g.quad(b,d,D,B,cover,[.64,.93,.93,.64])
  g.tri(d,peak,D,cover,[.93,1.08,.93])
 }
}

function tussock(g,rnd,x,y,z,h){
 const color=blades[Math.floor(rnd()*blades.length)]
 for(let i=0;i<8;i++){
  const a=i*2.4+rnd()*.45,c=cos(a),s=sin(a)
  const spread=h*(.09+.34*rnd()),w=.053*h
  const u=x+c*spread,v=z+s*spread
  const top=y+h*(.56+.44*rnd())
  g.tri([u+s*w,y-.10*h,v-c*w],[u-s*w,y-.10*h,v+c*w],
   [u+spread*c-.13*h,top,v+spread*s],color,[.36,.47,1.27])
 }
}

// This short, concave reach of the Dingja inlet faces west. Survey the
// two contours on each east-west slice to keep the sand on the low shelf.
function strand(g,ground,rnd){
 const near=g.near(80),mid=g.near(180)
 const slate=g.finish(concrete,[3,0,0],[0,0,3])
 const sand=g.finish(concrete,[1.3,0,0],[0,0,1.3])(0xc8b593)
 function contour(z,y){
  let a=-58,b=-9
  for(let i=0;i<11;i++){
   const x=(a+b)/2
   if(ground(x,z)<y)a=x
   else b=x
  }
  return b
 }
 let prev
 for(let j=0;j<=144;j++){
  const z=.5*j-29
  const end=min(1,j/26,(144-j)/32)
  const edge=contour(z,-.16)
  const back=contour(z,.33+.43*end+.1*sin(z*.35)+.054*sin(1.48*z)+.07*rnd())
  const row=[]
  for(let i=0;i<=16;i++){
   const x=edge+(back-edge)*i/16,y=ground(x,z)
   // Roll the bank into the underlying meadow along all three dry edges.
   const fold=min(i,16-i,j,144-j)
   const lift=fold===0?-.097:.044+.018*rnd()+.015*sin(x*3+z*.54)
   const dry=min(1,max(0,(y-.13+.052*sin(z*.69))/.36))
   const tone=(.46+.57*dry)*(.93+.12*rnd())*(i>14 ? .86 : 1)
   const p=[x,y+lift,z]
   row.push({p,tone})
   if(j&&i){
    const a=prev[i-1],b=row[i-1],d=prev[i]
    g.quad(a.p,b.p,p,d.p,sand,[a.tone,b.tone,tone,d.tone])
   }
  }
  prev=row
  // Finer shingle collects at the landward limit of the swash and
  // fills the spaces around the bare rock at both tips of the cove.
  if(rnd()<.68){
   const toe=back-(.35+.3*sin(.43*z))*(back-edge)*rnd()
   for(let k=0;k<3;k++){
    const x=toe+.82*(rnd()-.5),v=z+rnd()-.5
    const r=.065+(.075+.14*(1-end))*rnd()
    slab(near,rnd,x,ground(x,v)+.026,v,r,slate)
   }
  }
  if(rnd()<.52){
   for(let k=0;k<5;k++){
    const x=back+.15+1.5*rnd(),v=z+1.3*rnd()-.65
    tussock(near,rnd,x,ground(x,v),v,.17+.28*rnd())
   }
  }
 }
 for(const [x,z,r] of [[-17,-51,2.15],[-15,-49,1.22],[-19,-33,1.2],
  [-31,-30,1.45],[-31,-28,.8],[-43,38,1.1],[-45,43,1.42],[-46.7,46,1.1]]){
  slab(g,rnd,x,ground(x,z),z,r,slate)
  for(let i=0;i<11;i++){
   const a=i*2.4,d=r*(.66+.84*rnd())
   const u=x+d*cos(a),v=z+d*sin(a),y=ground(u,v)
   if(y>-.18)slab(mid,rnd,u,y,v,r*(.14+.38*rnd()),slate)
  }
 }
}

export function build({g,x,z,height}){
 const base=g.local(x,0,z),ground=(u,v)=>height(x+u,z+v)
 const rnd=random(83691867)
 strand(base,ground,rnd)
 // Follow the western ditch of the straight stretch of Dingevegen.
 // Leave intermittent gaps where the open meadow meets the shoulder.
 const verge=base.near(80)
 for(const [from,to] of [[-75,-48],[-44,-22],[-13,14],[28,59],[66,84]]){
  for(let d=from;d<to;d+=.65+1.6*rnd()){
   const cross=4.46+.79*rnd()+.22*sin(d*.66)
   for(let i=0;i<9;i++){
    const u=cross+rnd()*.94-.54,v=d+1.7*rnd()
    const X=-.918*u-.397*v,Z=-.397*u+.918*v
    tussock(verge,rnd,X,ground(X,Z),Z,.23+.36*rnd())
   }
  }
 }
}
