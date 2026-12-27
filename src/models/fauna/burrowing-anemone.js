// Synarachnactis lloydii (Cerianthus in the Seawater.no photo series).
// The two ranks share a pleated disc. Only the upper lip of the tube
// stands above the sediment. Nominal size is spread across the crown.
import * as T from '../../../vendor/three/three.module.js'
const {sin,cos,PI,pow}=Math,tau=2*PI,L=.108
const chestnut=new T.Color(0x945534),cream=new T.Color(0xf8ebc8)
const moss=new T.Color(0xa28a4f),russet=new T.Color(0x613827)

export function build(id,level='high'){
 const lod=['low','medium','high','master'].indexOf(level)
 const choose=(...table)=>table[lod]
 const xyz=[],rgb=[],indices=[],c=new T.Color()
 function vertex(x,y,z,colour){
  xyz.push(L*x,L*y,L*z)
  rgb.push(colour.r,colour.g,colour.b)
 }
 // Stitch successive circular stations, or use a silhouette strip
 // on the far mesh where the diameter of a filament is subpixel.
 function stitch(offset,n,wrap,reverse){
  for(let k=0;k<(wrap?n:n-1);k++){
   const a=offset+k,b=offset+(k+1)%n
   if(reverse)indices.push(a,a+n,b,b,a+n,b+n)
   else indices.push(a,b,a+n,b,b+n,a+n)
  }
 }
 // Rotate from the skirt to a narrow oval mouth. Vary the phase and
 // elevation of folds across the disc, like radial grooves in flesh.
 const rim=[
  [.088,0,0x654331],[.084,.026,0x93714e],[.075,.04,0xb18861],
  [.066,.031,0x714a33],[.066,.058,0xe8c386],[.074,.094,0xf3dcad],
  [.091,.115,0x935938],[.083,.122,0xd8b282],[.061,.119,0xcca571],
  [.037,.119,0xe7d392],[.022,.128,0x906739],[.016,.124,0x633924],
  [.009,.112,0x43251a],[.001,.106,0x2f1811]
 ]
 const n=choose(9,22,60,180),steps=choose(4,13,13,39)
 for(let j=0;j<=steps;j++){
  const pf=j*(rim.length-1)/steps,i=Math.min(rim.length-2,Math.floor(pf)),t=pf-i
  const [r0,y0,d0]=rim[i],[r1,y1,d1]=rim[i+1],r=r0+(r1-r0)*t,y=y0+(y1-y0)*t
  const base=new T.Color(d0).lerp(new T.Color(d1),t)
  for(let k=0;k<n;k++){
   const a=tau*k/n,f=sin(a*30+pf*.14),wave=sin(3*a-.57)+.51*cos(7*a)
   const rr=r*(1+.035*wave+.023*f)
   const oval=T.MathUtils.smoothstep(pf,8,11)
   c.copy(base).multiplyScalar(.93+.08*f+.06*wave+.04*sin(23*a+pf*5))
   vertex(rr*cos(a),y*(1+.019*wave+.012*f),rr*sin(a)*(1-.67*oval),c)
  }
  if(j)stitch((j-1)*n,n,true,true)
 }

 // Use each tentacle's resting tangent to orient its taper. A shared
 // lean biases the longest filaments in the same direction downstream.
 const tangent=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),p=new T.Vector3()
 function crown(inner,count,segments,sides){
  for(let j=0;j<count;j++){
   const q=j*2.39996+(inner?.43:0),odd=j%2
   const a=tau*(j+.14*sin(q))/count+(inner?.19:0)
   const ca=cos(a),sa=sin(a),base=inner?.035+odd*.012:.085-odd*.006
   const length=inner?.033+.009*sin(q):.346+.037*sin(q)+.014*cos(3*a)
   const rise=inner?.081+.023*cos(3*q):.074+.065*odd+.038*cos(q)
   const width=(inner?.0046:.0082)*(1+.13*cos(q))*choose(2.4,1.54,1.13,1)
   function centre(t,out){
    const r=base+length*t*(inner?1.5-1.3*t:.83+.17*t)
    const y=inner?.117+rise*t:.111+rise*sin(t*2.47)+(.063*sin(q*2)+.017)*t*t+.013*sin(q+t*9)*t
    const bend=t*t*(inner?.013*sin(q):.028*sin(q+t*4)+.017*sin(3*q+t*8))
    return out.set(ca*r-sa*bend+(inner?.008:.035)*t*t,y,sa*r+ca*bend)
   }
   const tint=inner?cream.clone().lerp(moss,.28+.14*sin(a)):chestnut.clone().lerp(moss,.35+.31*sin(q))
   for(let k=0;k<=segments;k++){
    const t=k/segments,rad=width*pow(1-.993*t,.69)
    centre(t+.0001,tangent).sub(centre(t-.0001,p)).normalize()
    v.crossVectors(tangent,u.set(-sa,0,ca)).normalize()
    u.crossVectors(v,tangent)
    centre(t,p)
    const band=lod<2?0:pow(.5+.5*cos(tau*(t*5.2+.16*sin(q))),5)
    for(let h=0;h<sides;h++){
     const angle=tau*h/sides,s=sin(angle),b=cos(angle)
     c.copy(tint).lerp(cream,(inner?.15:.09)+.47*t*t+.061*s)
      .lerp(russet,band*(inner?.09:.48))
      .multiplyScalar(.87+.09*s+.09*sin(a*9+t))
     vertex(p.x+rad*(u.x*b+v.x*s),p.y+rad*(u.y*b+v.y*s),p.z+rad*(u.z*b+v.z*s),c)
    }
    if(k)stitch(xyz.length/3-2*sides,sides,sides>2,false)
   }
  }
 }
 crown(false,choose(30,44,60,60),choose(4,6,14,40),choose(2,3,4,8))
 crown(true,choose(12,24,48,58),choose(2,4,6,18),choose(2,3,4,7))
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.44}))
 mesh.name='Marginal and labial tentacles'
 const root=new T.Group()
 root.name='North Sea tube anemone'
 root.userData.size=L
 root.add(mesh)
 return root
}
