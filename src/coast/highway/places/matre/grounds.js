// Matre idrettsanlegg. OSM 1266553176 gives the four turf corners.
// The lane widths and markings are estimates from the oblique aerial.
const x=15354.65,z=-7124.1,yaw=Math.atan2(34.2,90.9),level=6.18
const {sin,cos,hypot,PI,abs,max,min}=Math
const c=cos(yaw),s=sin(yaw),white=0xf4f0dc
export function pitchDistance(X,Z){
 const u=(X-x)*c-(Z-z)*s,v=(X-x)*s+(Z-z)*c
 return hypot(max(0,abs(u)-38.8),v)-34.6
}

export function athletics({g,height}){
 const a=g.local(x,level,z,yaw),f=a.near(630),close=a.near(210)
 const line=(x,z,w,d)=>f.box(x,.048,z,w,.027,d,white)
 function arc(x,z,r,start,end,w=.13){
  const n=Math.ceil(12*(end-start))
  const at=(i,r)=>[x+r*cos(start+i*(end-start)/n),.063,z+r*sin(start+i*(end-start)/n)]
  for(let i=0;i<n;i++)f.quad(at(i,r),at(i+1,r),at(i+1,r+w),at(i,r+w),white)
 }
 // Continuous oval, with a skirt down to the surveyed tidal bank.
 function rim(i,r){
  const side=i<33?1:-1,phi=PI*((i%33)/32-.5)
  const u=side*(38.8+r*cos(phi)),v=side*r*sin(phi)
  return [u,0,v]
 }
 for(let i=0;i<66;i++){
  const j=(i+1)%66
  const strip=(r,R,h,color)=>{
   const p=(k,t)=>{const q=rim(k,t);q[1]=h;return q}
   a.quad(p(i,r),p(j,r),p(j,R),p(i,R),color)
  }
  strip(30.2,34.6,.015,0xb55041)
  for(const r of [30.2,31.29,32.38,33.47,34.56])strip(r,r+.068,.04,white)
  const toe=([u,,v])=>[u,min(-.16,height(x+c*u+s*v,z-s*u+c*v)-level-.2),v]
  const p=rim(i,34.64),q=rim(j,34.64)
  p[1]=q[1]=.04
  a.quad(p,q,toe(q),toe(p),0x77776d)
  const b=rim(i,30.2),d=rim(j,30.2)
  a.tri([0,0,0],d,b,0x518437)
  a.quad(b,d,[d[0],.02,d[2]],[b[0],.02,b[2]],0xa84e3d)
 }
 for(let k=0;k<16;k++)a.box((k-7.5)*6.06,.012,0,6.06,.028,57,k%2?0x53893c:0x578e41)
 line(0,0,.14,54)
 arc(0,0,8.13,0,2*PI)
 for(const side of [-1,1]){
  line(0,side*27,92,.14)
  line(side*46,0,.14,54)
  line(side*32,0,.14,33)
  line(side*41.2,0,.14,16)
  for(const h of [-1,1]){
   line(side*39,h*16.5,14,.14)
   line(side*43.6,h*8,4.8,.14)
   const post=side*46,u=3.66*h
   f.rod([post,0,u],[post,2.44,u],.068,white)
   f.rod([post,2.44,u],[side*47.8,.05,u],.041,white)
   f.rod([post,.05,u],[side*47.8,.05,u],.042,white)
  }
  f.rod([side*46,2.44,-3.66],[side*46,2.44,3.66],.069,white)
  for(let i=-15;i<=15;i++)close.rod([side*46,2.4,.232*i],[side*47.8,.05,.232*i],.008,white,3)
  f.box(side*36,.047,0,.28,.05,.28,white)
  arc(side*36,0,7.3,side>0?PI-1:-1,side>0?PI+1:1)
  // Straight sections of the ball fence, open at the school gate.
  for(let i=-10;i<=10;i++){
   const u=i*3.8,v=side*34.52
   f.box(u,1.34,v,.069,2.7,.066,0x4b5958)
   if(i===-10)continue
   for(const h of [.23,2.67])f.box(u-1.9,h,v,3.8,.049,.048,0x62706c)
   for(let j=1;j<=10;j++)close.box(u-j*.346,1.458,v,.01,2.43,.011,0x707670)
  }
 }
}
