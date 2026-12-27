// Leave the central cable tray and lamps clear. The lining in highway/tunnels.js
// starts its elliptical arch at 2.15 m and rises another 3.35 m at the crown.
export function fans({p,half,grade=0}){
 const arch=half+.58
 const offset=Math.min(1,.21*arch)
 if(offset<.7)return
 const roof=2.15+3.35*Math.sqrt(1-(offset/arch)**2)
 const body=p.near(180),detail=p.near(90)
 const c=1/Math.hypot(1,grade)
 for(const x of [-offset,offset]){
  // Rotate the impeller plane with the duct, including on steep approaches.
  const point=(z,u=0,v=0)=>[x+u,4.94+grade*z+c*v,z-grade*c*v]
  body.rod(point(-1.52),point(1.52),.34,0x727779,12)
  for(const s of [-1,1]){
   const z=s*.9
   body.box(x,(5.22+roof)/2+grade*z,z,.135,roof-5.18,.12,0x45494a)
   detail.rod(point(z-.05),point(z+.05),.354,0x3e4447,12)
   body.rod(point(s*1.47),point(s*1.59),.36,0x999b97,12)
   body.rod(point(s*1.58),point(s*1.604),.314,0x15191a,12)
   const blade=(r,a)=>point(s*1.617,r*Math.cos(a),r*Math.sin(a))
   for(let j=0;j<7;j++){
    const t=j*2*Math.PI/7
    detail.quad(blade(.06,t),blade(.292,t+.28),blade(.292,t+.66),blade(.06,t+.65),0x505659)
   }
   detail.rod(point(s*1.6),point(s*1.65),.083,0x858984,8)
  }
 }
}
