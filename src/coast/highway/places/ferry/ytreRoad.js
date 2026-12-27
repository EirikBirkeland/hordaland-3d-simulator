import {concrete} from '../../../village/finishes.js'

const cast=color=>({layer:concrete,color})
const walk=cast(0x747976),granite=cast(0xb7b7ac),apron=cast(0x727675)
const base=cast(0x86867f),iron=0x445056,steel=0x98a5a9,paint=0xe5e3d6

// A short length of pipe railing protects the walkway above the foreshore.
function handrail(g,at){
 const mid=g.near(180),near=g.near(80)
 const x=6.36,step=1.83
 // Return around the end of the footway, leaving a gap to the moving
 // linkspan. Heights at the two corners follow the dropped kerb.
 const posts=[[12.74,4.39,.034],[12.74,x,.061]]
 for(let i=0;i<=10;i++)posts.push([14.75+i*step,x,.16])
 for(let i=0;i<posts.length;i++){
  const [s,offset,top]=posts[i],[u,y,z]=at(s,offset,top)
  mid.box(u,y+.019,z,.205,.05,.195,iron)
  g.rod([u,y,z],[u,y+1.06,z],.043,steel,8)
  for(const a of [-1,1])for(const b of [-1,1])
   near.rod([u+a*.074,y+.042,z+b*.069],[u+a*.074,y+.066,z+b*.069],.015,steel)
  if(!i)continue
  const [d,v,k]=posts[i-1]
  for(const h of [.32,.68,1.06])
   g.rod(at(d,v,k+h),at(s,offset,top+h),h===1.06?.043:.025,h===1.06?0xbac4c4:steel,8)
 }
}

function drain(g,at,s){
 const n=g.near(80)
 const strip=(a,b,u,v,h,c)=>n.quad(at(a,u,h),at(b,u,h),at(b,v,h),at(a,v,h),c)
 strip(s,s+.79,4.01,4.185,-.017,iron)
 for(let i=0;i<13;i++){
  const a=s+.031+i*.059
  strip(a,a+.021,4.027,4.166,-.011,steel)
 }
}

function light(g){
 g.box(0,.06,0,.42,.14,.42,base)
 g.rod([0,.13,0],[0,1.47,0],.112,iron,10)
 g.rod([0,1.46,0],[0,7.42,0],.077,steel,10)
 g.rod([0,7.31,0],[-.65,7.61,0],.056,steel,8)
 g.rod([-.65,7.61,0],[-1.21,7.61,0],.053,steel,8)
 g.box(-1.38,7.59,0,.64,.143,.337,iron)
 g.near(180).box(-1.43,7.509,0,.48,.038,.293,0xede7d5)
 const n=g.near(80)
 n.box(0,.73,.108,.131,.426,.035,steel)
 n.box(0,.91,.128,.026,.03,.012,iron)
 for(const x of [-.119,.119])for(const z of [-.119,.119])
  n.rod([x,.12,z],[x,.18,z],.028,steel)
}

export function build({g,x,z,roads}){
 const road=roads.find(r=>r.id===600)
 if(!road)return
 const [endX,endZ]=road.points.at(-1)
 const deck=g.local(x,0,z,Math.atan2(endX-x,endZ-z))
 // +Z inland, +X towards the water. Follow the actual asphalt grade.
 const rows=road.points.map(([u,v],i)=>({
  s:(u-x)*deck.s+(v-z)*deck.c,u:(u-x)*deck.c-(v-z)*deck.s,y:road.ys[i]
 }))
 function at(s,offset,h){
  let i=1
  while(i<rows.length-1&&rows[i].s<s)i++
  const a=rows[i-1],b=rows[i],t=(s-a.s)/(b.s-a.s)
  return [offset+a.u+t*(b.u-a.u),h+a.y+t*(b.y-a.y),s]
 }
 // The simulator's shorter linkspan ends at 12 m. Drop the kerb again
 // before the split so the painted shoulder stays clear of both branches.
 const drop=s=>.11*(1-Math.min(1,(s-12.5)/2,(72.5-s)/3))
 // The link to road 602 narrows the through carriageway over the
 // final 14 metres. Join the gutter to the tapered gravel shoulder.
 const lip=s=>3.99-.75*Math.max(0,1-(rows.at(-1).s-s)/14)
 for(let i=0;i<48;i++){
  const a=12.5+1.25*i,b=a+1.25
  const band=(x1,y1,x2,y2,color,raised=false)=>{
   const pt=(s,u,h)=>at(s,Math.abs(u)===3.99?Math.sign(u)*lip(s):u,h-(raised?drop(s):0))
   deck.quad(pt(a,x1,y1),pt(b,x1,y1),pt(b,x2,y2),pt(a,x2,y2),color)
  }
  // Gutter, chamfered kerbstones, asphalt footpath and coping.
  band(3.99,-.024,4.19,-.031,base)
  band(4.19,-.16,4.19,.097,base,true)
  band(4.19,.097,4.225,.133,granite,true)
  band(4.225,.133,4.398,.133,i%5?granite:cast(0xadafa6),true)
  band(4.398,.133,6.22,.16,walk,true)
  band(6.22,.16,6.51,.16,granite,true)
  band(6.51,.16,6.51,-1.13,base,true)
  const n=deck.near(80)
  n.quad(at(a,4.225,.137-drop(a)),at(a+.015,4.225,.137-drop(a)),
   at(a+.015,4.398,.137-drop(a)),at(a,4.398,.137-drop(a)),iron)
  // The uphill apron rises slightly to meet the bank.
  band(-6.39,.11,-3.99,-.024,apron)
  band(-6.56,.13,-6.39,.13,granite)
  band(-6.39,.13,-6.39,.106,base)
  band(-6.56,-.57,-6.56,.13,base)
 }
 for(const s of [12.5,72.5]){
  const end=(u,h,v,k)=>deck.quad(at(s,u,h),at(s,v,k),at(s,v,-.98),at(s,u,-.98),base)
  end(-6.56,.13,-6.39,.13)
  end(-6.39,.11,-lip(s),-.024)
  end(lip(s),-.024,4.19,-.031)
  end(4.19,.023,4.398,.023)
  end(4.398,.023,6.51,.05)
 }
 const mark=(s,u)=>at(s,-u,-.016+(u-3.99)*.134/2.4)
 for(const start of [15,55]){
  for(let i=0;i<6;i++){
   const s=start+i*1.61
   deck.near(180).quad(mark(s,4.21),mark(s+.21,4.21),mark(s+1.43,6.14),mark(s+1.22,6.14),paint)
  }
 }
 for(const s of [19.7,42.1,59.4])drain(deck,at,s)
 handrail(deck,at)
 for(const s of [34.4,63.8])light(deck.local(...at(s,6.29,.16)))
}
