import * as T from '../../../vendor/three/three.module.js'
import {deck,rail,width,random} from './common.js'

const V=T.Vector3,{PI,sin,cos}=Math
const iron=0x4b4740,rust=0x805038,scale=0x9a704e,shadow=0x332f29
const tar=0x403731,hemp=0x84705a,bronze=0x778067

function strand(w,points,r=.015,c=tar,fine=false){
 const path=new T.CatmullRomCurve3(points)
 w.add(new T.TubeGeometry(path,points.length*3,r,5),c,fine)
}

// Local distance along a spar, then two perpendicular offsets. On the
// fallen pieces the first offset points toward the top of the timber.
function spar(a,b){
 const axis=b.clone().sub(a),length=axis.length()
 axis.normalize()
 const ref=Math.abs(axis.y)>.9?new V(1,0,0):new V(0,1,0)
 const side=axis.clone().cross(ref).normalize(),up=side.clone().cross(axis)
 function point(t,u=0,v=0){
  return a.clone().addScaledVector(axis,t).addScaledVector(up,u).addScaledVector(side,v)
 }
 return {point,length}
}

export function mast(w){
 const rand=random(47281)
 const link=(a,b,r,c,detail=false,n=12,r2=r)=>w.tube(a.toArray(),b.toArray(),r,c,detail,n,r2)

 // Axial fissures and the splintered rims are part of the surface. The
 // exposed end grain recedes to a dark centre on the fractured ends.
 function timber({point,length},r0,r1,break0,break1,sides){
  const xyz=[],rgb=[],indices=[],color=new T.Color()
  function vertex(p,hex,value){
   color.setHex(hex).multiplyScalar(value)
   xyz.push(p.x,p.y,p.z)
   return rgb.push(color.r,color.g,color.b)/3-1
  }
  const grain=Array.from({length:sides},(_,i)=>{
   const a=(i+.35*rand())*2*PI/sides
   const split=rand()<.14
   return {a,r:split?.86:.975+rand()*.041,shade:split?.42:.72+rand()*.46,
    left:break0*(rand()**2+.45*cos(a)),right:break1*(rand()**2+.58*sin(a))}
  })
  function ring(s,shrink,tint,light){
   return grain.map(({a,r,shade,left,right})=>{
    const t=s*length+right*s**6-left*(1-s)**6
    const rho=r*(r0+(r1-r0)*s)*shrink*(.982+.031*rand())
    const angle=a+.09*sin(PI*s)
    return vertex(point(t,rho*cos(angle),rho*sin(angle)),tint,shade*light*(.86+.23*rand()))
   })
  }
  function join(lo,hi,fracture=0){
   for(let i=0;i<sides;i++){
    const j=(i+1)%sides
    const a=lo[i],b=lo[j],c=hi[i]
    if(fracture&&i%3===0&&rand()>.31){
     // A few strands of wood tear past the rim. Each shares its base
     // with the end grain, so the fracture closes even from underneath.
     const u=new V().fromArray(xyz,a*3).lerp(new V().fromArray(xyz,b*3),.35)
     u.lerp(new V().fromArray(xyz,c*3),.27)
     const tip=vertex(u.add(point(fracture*(.21+rand()*.44)).sub(point(0))),0xa68860,.96)
     indices.push(a,b,tip,b,c,tip,c,a,tip)
    }else indices.push(a,b,c)
    indices.push(b,hi[j],c)
   }
  }
  let low=ring(0,1,0x72624c,.88),high=low
  for(const s of [.09,.33,.62,.9,1]){
   const next=ring(s,1,0x78664e,s===1?1.17:1)
   join(high,next)
   high=next
  }
  for(const end of [0,1]){
   const depth=end?break1:break0
   let outer=end?high:low
   if(depth){
    const inner=ring(end?.962:.038,.58,0x977855,.94)
    if(end)join(outer,inner,depth)
    else join(inner,outer,-depth)
    outer=inner
   }
   const centre=vertex(point(end?length-depth*.72:depth*.72),shadow,.7)
   for(let i=0;i<sides;i++){
    const j=(i+1)%sides
    if(end)indices.push(outer[i],outer[j],centre)
    else indices.push(outer[j],outer[i],centre)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  w.add(g,null)
 }

 const y=deck(7.6),post=spar(new V(7.6,y,0),new V(7.56,4.99,.14))
 const at=post.point
 timber(post,.147,.126,0,.31,32)
 // Tapered socket, shoes and corroded nuts.
 link(at(-.029),at(.067),.245,rust,false,24)
 link(at(.052),at(.23),.186,iron,false,20,.161)
 link(at(.217),at(.245),.169,scale,false,20)
 for(let i=0;i<8;i++){
  const a=PI*i/4,u=.21*cos(a),v=.21*sin(a)
  link(at(.062,u,v),at(.077,u,v),.023,shadow,true,10)
  link(at(.074,u,v),at(.098,u,v),.018,i%3?scale:rust,true,6)
 }

 // The original derrick pivot is still in the gooseneck cheeks.
 const h=4.47-y
 link(at(h-.1),at(h+.11),.154,rust,false,20)
 link(at(h-.13),at(h-.097),.164,iron,false,20)
 link(at(h+.1),at(h+.129),.16,scale,false,20)
 for(const s of [-1,1]){
  w.box(at(h,.186,.071*s).toArray(),[.165,.116,.032],iron)
  link(at(h,.248,.087*s),at(h,.248,.103*s),.049,scale,true)
 }
 link(at(h,.248,-.123),at(h,.248,.12),.031,rust)
 // Pair of belaying cleats below the pivot and a few trapped turns.
 for(const s of [-1,1]){
  const v=.141*s
  link(at(.61,0,v),at(.92,0,v),.038,rust,false,7)
  link(at(.765,0,v),at(.765,0,.206*s),.047,iron,false,7)
  link(at(.658,0,.216*s),at(.872,0,.216*s),.025,bronze,false,8)
  for(const d of [-1,1]){
   link(at(.765+.107*d,0,.216*s),at(.765+.177*d,0,.229*s),.025,bronze,true,7,.015)
  }
 }
 const turns=[]
 for(let k=0;k<=27;k++){
  const a=k*PI/6
  turns.push(at(.736+.0023*k+.049*cos(a),.055*sin(a),.189))
 }
 turns.push(at(.61,.066,.2),at(.39,.012,.227),at(.09,.015,.294),new V(7.54,y+.026,-.416))
 strand(w,turns,.011,hemp,true)
 // A severed wire drops onto the cambered planking, clear of the winch.
 const wire=[at(h,0,-.15),at(h-.38,.025,-.23),at(.39,-.024,-.27),at(.1,-.078,-.31)]
 for(const [x,z] of [[7.44,.49],[7.13,.81],[7.02,1.17],[7.23,1.43],[7.6,1.51],[7.95,1.37]]){
  wire.push(new V(x,deck(x)+.029-.026*(z/3)**2,z))
 }
 w.add(new T.TubeGeometry(new T.CatmullRomCurve3(wire),44,.014,6),iron,true)
 shrouds(w,post)

 // The fallen upper mast and the two halves of the cargo boom are
 // individually rigid. Bed contact at both ends permits partial burial.
 function bed(x,z,r){
  return new V(x,w.floor(x,z)+r*.58,z)
 }
 const trunk=spar(bed(4.85,6.44,.123),bed(10.02,6.21,.077))
 timber(trunk,.123,.077,.16,.14,20)
 const top=trunk.length-.49
 link(trunk.point(top-.074),trunk.point(top+.067),.102,rust,false,16)
 link(trunk.point(top-.087),trunk.point(top-.063),.106,scale,true,16)
 const crossbar=bed(9.6,7.44,.043)
 link(trunk.point(top,.026,-.05),crossbar,.048,0x70614e,false,10,.036)
 const heel=spar(bed(6.17,4.72,.104),bed(9.47,5.29,.091))
 const head=spar(bed(9.65,5.32,.09),bed(13.53,5.8,.075))
 timber(heel,.104,.091,0,.144,20)
 timber(head,.09,.075,.137,0,20)
 link(heel.point(-.015),heel.point(.31),.116,iron,false,16)
 link(heel.point(.293),heel.point(.338),.123,rust,false,16)
 link(heel.point(-.093,0,-.075),heel.point(-.093,0,.075),.108,rust,false,16)
 link(heel.point(-.093,0,-.095),heel.point(-.093,0,.095),.046,scale,true)
 // The sheave is jammed between the rusted straps at the outer end.
 const out=(dx,v=0)=>head.point(head.length+dx,0,v)
 link(out(-.22),out(.025),.093,rust,false,16)
 link(out(-.24),out(-.192),.099,scale,false,16)
 for(const s of [-1,1]){
  link(out(-.13,s*.077),out(.161,s*.077),.039,iron)
  link(out(.154,s*.062),out(.154,s*.097),.071,rust)
 }
 link(out(.154,-.047),out(.154,.047),.092,shadow)
 link(out(.154,-.119),out(.154,.119),.027,scale,true)
 tackle(w,trunk,top,head,heel)

 // Only the heel of the after mast remains. The shoe has rolled to
 // starboard against the end of the pump bed as the aft house gave way.
 const shoe=spar(new V(29.19,3.827,-.278),new V(29.26,4.25,-.334))
 timber(shoe,.134,.123,0,.093,20)
 link(shoe.point(-.038),shoe.point(.042),.19,rust,false,16)
 link(shoe.point(.03),shoe.point(.151),.164,iron,false,16,.148)
 link(shoe.point(.125),shoe.point(.163),.159,scale,false,16)
 for(let j=1;j<7;j++){
  const u=.166*cos(j*PI/4),v=.166*sin(j*PI/4)
  link(shoe.point(.032,u,v),shoe.point(.068,u,v),.018,rust,true,6)
 }
}

// The fore shrouds converge beside the mast in UBB-KK-N-306-109. A
// slack wire caught on the split timber and others pulled over the rail
// survive here by interpretation. Each screw has two cheeks and a jaw.
function shrouds(w,post){
 function tensioner(x,s,lead){
  const y=rail(x),z=width(x)
  const pivot=new V(x,y+.076,s*(z-.006))
  const slope=(width(x+.08)-width(x-.08))/.16
  w.box([x,y-.126,s*(z+.019)],[.113,.43,.048],rust,false,[0,-s*Math.atan(slope),0])
  for(const h of [-.286,-.106,.076]){
   w.tube([x,y+h,s*(z-.047)],[x,y+h,s*(z+.062)],h>0?.037:.022,scale,h<0,6)
  }
  const {point:p}=spar(pivot,lead)
  const rod=(a,b,r,c,detail=false)=>w.tube(a.toArray(),b.toArray(),r,c,detail,7)
  rod(p(0),p(.142),.024,iron)
  for(const h of [.128,.33]){
   rod(p(h-.027),p(h+.027),.047,scale)
   rod(p(h-.015),p(h+.006),.05,rust,true)
  }
  for(const side of [-1,1])rod(p(.146,.034*side),p(.316,.034*side),.015,iron)
  rod(p(.336),p(.491),.021,iron)
  rod(p(.447),p(.522),.033,bronze,true)
  return p(.472)
 }
 const snag=post.length-.205
 // A bent staple keeps the bight lodged just above the pivot.
 const staple=(d,u)=>post.point(snag+d,u,0)
 strand(w,[staple(-.037,-.1),staple(-.025,-.197),staple(.073,-.2),staple(.082,-.1)],.018,scale)
 const plank=(x,z)=>new V(x,deck(x)+.031-.026*(z/3)**2,z)
 for(const s of [-1,1]){
  const foot=tensioner(7.13,s,new V(7.23,3.49,s*1.78))
  const bight=post.point(snag,-.109,-s*.101)
  strand(w,[foot,new V(7.23,3.58,s*1.46),new V(7.34,4.11,s*.63),bight],.019)
 }
 strand(w,[post.point(snag,-.109,.101),post.point(snag+.041,-.154,.03),
  post.point(snag+.022,-.162,-.059),post.point(snag,-.109,-.101)],.019)
 const port=tensioner(8.07,1,new V(7.96,2.92,1.76))
 strand(w,[port,plank(7.94,1.91),plank(7.79,1.35),plank(7.47,1.22),
  plank(7.19,1.34),plank(7.12,1.74),plank(7.36,1.89),plank(7.92,1.72),
  plank(8.38,1.55),plank(8.61,1.68)],.016,0x6a5242)
 const loose=tensioner(8.07,-1,new V(8.09,2.33,-3.33)),end=new V(8.69,.61,-3.43)
 strand(w,[loose,new V(8.27,2.12,-3.21),new V(8.52,1.12,-3.38),end],.017)
 const tails=spar(end,new V(8.76,.41,-3.46))
 for(let i=0;i<5;i++){
  const a=2*PI*i/5,t=.089+.023*i
  strand(w,[tails.point(-.026),tails.point(.03,.013*cos(a),.013*sin(a)),
   tails.point(t,.044*cos(a+.51),.044*sin(a+.51))],.005,i%2?rust:iron,true)
 }
 // Fallen wire and the remaining pin of an after chainplate.
 const pad=new V(29.32,3.76,-2.77)
 w.box(pad.toArray(),[.128,.21,.059],rust)
 w.tube([29.32,3.823,-2.84],[29.32,3.823,-2.69],.039,scale,false,7)
 const aft=(x,z)=>new V(x,3.763-.026*(z/3)**2,z)
 strand(w,[new V(29.32,3.823,-2.72),aft(29.52,-2.29),aft(29.69,-1.24),
  aft(29.28,-.68),aft(28.67,-.62),aft(28.53,-.84),aft(28.73,-1.09),
  aft(29.51,-1.17),aft(29.87,-.94),aft(29.95,-.53)],.017,iron)
}

// The topping lift and double line at the boom tip are clearest in
// UBB-KK-N-306-109. Keep those runs distinct even where the wood has split.
function tackle(w,trunk,top,head,heel){
 const rod=(a,b,r,c,fine=false,n=8)=>w.tube(a.toArray(),b.toArray(),r,c,fine,n)
 const bed=(x,z,h=.015)=>new V(x,w.floor(x,z)+h,z)
 const mast=trunk.point
 // Heel of the slender side fitting above the crossbar. The broken
 // frame retains part of a lamp cage at the masthead light station.
 rod(mast(top,.018,.031),mast(top,.081,.23),.033,iron)
 rod(mast(top+.33,.048,.018),mast(top+.33,.074,.224),.028,rust)
 const lamp=(d,u=0,v=0)=>mast(top+d,.075+u,.204+v)
 rod(lamp(-.079),lamp(.19),.033,iron)
 rod(lamp(.16),lamp(.218),.116,scale,false,12)
 rod(lamp(.202),lamp(.241),.13,bronze,false,12)
 rod(lamp(.238),lamp(.367),.081,0x303732,false,12)
 rod(lamp(.364),lamp(.401),.108,rust,false,12)
 rod(lamp(.393),lamp(.446),.088,bronze,false,10)
 for(let k=0;k<6;k++){
  if(k===1)continue
  const u=.103*cos(PI*k/3),v=.103*sin(PI*k/3)
  rod(lamp(.232,u,v),lamp(.377,u,v),.01,scale,true,5)
 }
 rod(mast(top-.61),mast(top-.499),.108,iron,false,12)
 rod(mast(top-.545,.078),mast(top-.545,.14,-.06),.051,rust)
 const tip=(d,u=0,v=0)=>head.point(head.length+d,u,v)
 // Lead over the half-yard before settling onto the sediment.
 strand(w,[mast(top-.545,.14,-.061),bed(9.23,6.45,.072),bed(9.54,6.52,.137),
  bed(9.84,6.55),bed(10.57,6.49),
  bed(10.82,6.7),bed(10.75,7.06),bed(10.34,7.27),bed(10.03,6.96),
  bed(10.43,6.63),bed(11.58,6.21),bed(12.68,6.18),bed(13.15,6),tip(-.17,.049,.055)],.019,iron)
 // Two cheeks and their axle enclose a bronze sheave. The closed eye
 // lies nearly flat in the silt beyond the broken end of the purchase.
 const block=spar(bed(13.89,6.29,.07),bed(14.02,6.74,.06))
 const p=block.point
 rod(p(.112,-.037),p(.112,.037),.119,bronze,false,14)
 for(const s of [-1,1]){
  rod(p(.112,.037*s),p(.112,.067*s),.132,rust,false,14)
  rod(p(.105,.052*s),p(.279,.041*s),.033,iron)
 }
 rod(p(.112,-.078),p(.112,.083),.04,scale,false,8)
 rod(p(.272,-.043),p(.272,.051),.047,scale)
 const normal=p(.356,1).sub(p(.356))
 const q=new T.Quaternion().setFromUnitVectors(new V(0,0,1),normal)
 const eye=new T.TorusGeometry(.083,.021,6,14).applyQuaternion(q)
 w.add(eye.translate(...p(.351).toArray()),rust)
 strand(w,[heel.point(.31,.06,.083),bed(6.75,5.01),bed(7.69,5.23),
  bed(8.59,5.34),bed(9.01,5.23,.172),bed(9.36,5.11),bed(9.73,5.13),bed(10.54,5.26),
  bed(11.86,5.44),bed(12.84,5.59),tip(.07,.093,-.014),tip(.184,.092),
  tip(.272,.042),bed(13.94,6.03),p(.066,0,-.123),p(.194,0,-.096),p(.236),p(.194,0,.096),
  p(.069,0,.123),bed(13.68,6.12),tip(.069,.053,.074)],.016,hemp)
}
