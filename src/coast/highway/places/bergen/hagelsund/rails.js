// South-side footway, as in the E39 Flatøy–Eikefet cycle route plan.
// Kerb profiles, lamp spacing and the short tower bypasses are estimates.
const edge=0xb6b4aa, cast=0x92958f, steel=0x808989, cap=0xb7bfbb

function lamp(f){
 const p=f.near(650).local(-3.99,0,0)
 p.rod([0,.14,0],[0,8.2,0],.079,steel,6)
 p.rod([0,8.15,0],[1.17,8.59,0],.054,steel,5)
 p.box(1.46,8.59,0,.83,.15,.32,0x566263)
 p.near(210).box(1.53,8.50,0,.61,.05,.26,0xe5e0ca)
 p.near(90).box(0,.53,0,.21,.76,.21,0x606869)
}

export function build({g,span}){
 const {a,b,length,frame,rows}=span
 const mid=g.near(450),near=g.near(210)
 const stations=new Set(rows.map(row=>row.s))
 for(const tower of [a,b])for(const ds of [-8,-2,2,8])stations.add(tower+ds)
 const width=s=>5.2+2.45*Math.max(0,Math.min(1,(8-Math.min(Math.abs(s-a),Math.abs(s-b)))/6))
 let prev
 for(const s of [...stations].sort((u,v)=>u-v)){
  const f=frame(s), w=width(s)
  const point=(x,y)=>[f.x+x*f.c,f.y+y,f.z-x*f.s]
  if(prev){
   const strip=(mesh,x,y,u,h,color,walk=false)=>{
    const p=walk?prev.w:0,q=walk?w:0
    mesh.quad(prev.point(p+x,y),point(q+x,y),point(q+u,h),prev.point(p+u,h),color)
   }
   for(const side of [-1,1]){
    strip(g,side*3.59,-.067,side*3.65,-.067,0x484e4c)
    strip(g,side*3.65,-.07,side*3.65,.14,cast)
    strip(g,side*3.65,.14,side*3.69,.18,edge)
    strip(g,side*3.69,.18,side*(side<0?4.1:3.91),.18,cast)
    // Folded traffic barrier with a separate top rail.
    for(const y of [.49,.65]){
     strip(mid,side*3.78,y,side*3.72,y+.08,steel)
     strip(mid,side*3.72,y+.08,side*3.78,y+.16,cap)
    }
    strip(mid,side*3.82,1.02,side*3.82,1.12,steel)
    strip(mid,side*3.82,1.12,side*3.94,1.12,cap)
   }
   strip(g,-4.1,.18,-4.1,-.07,cast)
   g.quad(prev.point(3.91,.18),point(3.91,.18),point(w-.21,.18),prev.point(prev.w-.21,.18),0x717571)
   strip(g,-.21,.18,0,.18,edge,true)
   strip(g,0,.18,0,-.07,cast,true)
   if(prev.w>5.2||w>5.2)g.quad(prev.point(prev.w,-.07),point(w,-.07),point(5.2,-.07),prev.point(5.2,-.07),cast)
   strip(mid,-.16,1.28,-.16,1.37,steel,true)
   strip(mid,-.16,1.37,-.06,1.37,cap,true)
   for(const y of [.39,.66,.93])strip(near,-.11,y,-.11,y+.045,steel,true)
  }
  prev={w,point}
 }
 const bays=Math.ceil(length/2.25)
 for(let i=0;i<=bays;i++){
  const s=i*length/bays,f=frame(s).near(210)
  for(const x of [-3.87,3.87,width(s)-.11]){
   const top=x>4?1.33:1.08
   f.quad([x,.18,-.05],[x,top,-.05],[x,top,.05],[x,.18,.05],steel)
   f.quad([x-.05,.18,0],[x-.05,top,0],[x+.05,top,0],[x+.05,.18,0],0x626e70)
  }
 }
 const lights=Math.round(length/36)
 for(let i=0;i<lights;i++){
  const s=length*(i+.5)/lights
  if(Math.abs(s-a)>3&&Math.abs(s-b)>3)lamp(frame(s))
 }
}
