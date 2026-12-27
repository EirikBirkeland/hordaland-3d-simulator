import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

const {sin,cos,abs}=Math
const stones=[0x767771,0x797670,0x838077,0x707270,0x73746a]

// Lengthwise joints across a low shelf. The closely spaced rows in the
// lip carry a thin pale vein interrupted by a darker cross fracture.
const joints=[-1,-.94,-.79,-.57,-.38,-.19,-.052,-.017,.016,.086,.28,.53,.75,.9,1]
const profile=[
 [-1,0],[-.79,.39],[-.58,.7],[-.31,.85],[-.06,.93],[.22,1],
 [.45,.97],[.61,.88],[.69,.77],[.725,.73],[.78,.59],[.82,.45],[.915,.23],[1,0]
]

function surface(f,height,u,v){
 return height(f.x+f.c*u+f.s*v,f.z-f.s*u+f.c*v)
}

// Small colonies are inlaid into the larger facets. Preserve all three
// boundary edges so there is neither an overlapping decal nor a crack.
function lichen(f,r,A,B,C,tint){
 const vertices=[A,B,C],size=.1+.23*r()
 const middle=A.p.map((x,i)=>(x+B.p[i]+C.p[i])/3)
 const tone=(A.tone+B.tone+C.tone)/3
 const crust=r()<.23?0xa5986c:0x9a9b83
 const ring=vertices.map(v=>v.p.map((x,i)=>middle[i]+size*(x-middle[i])))
 for(let i=0;i<3;i++){
  const j=(i+1)%3,a=vertices[i],b=vertices[j],u=ring[i],v=ring[j]
  const lobe=size*(.89+.78*r())
  const w=a.p.map((x,k)=>middle[k]+lobe*((x+b.p[k])*.5-middle[k]))
  f.tri(a.p,b.p,w,tint,[a.tone,b.tone,tone])
  f.tri(a.p,w,u,tint,[a.tone,tone,tone])
  f.tri(b.p,v,w,tint,[b.tone,tone,tone])
  f.tri(middle,u,w,crust,[tone*.81,tone,tone*1.14])
  f.tri(middle,w,v,crust,[tone*.81,tone*1.14,tone])
 }
}

function shelf(f,height,r,a,b,h,vein){
 const phase=r()*6.28,drift=.43*r()-.21,split=.68*r()-.34
 const colony=random(Math.floor(1e5*phase))
 const dip=.67*cos(phase),slip=.27*sin(phase+2.5)
 const grain=f.finish(concrete,[2.35,0,0],[0,-1.1,1.1])
 const face=grain(stones[Math.floor(r()*stones.length)])
 const shadow=grain(0x61645e),crust=grain(0x7f806d),quartz=grain(0xaca999)
 const rows=joints.map(t=>profile.map(([v,y])=>{
  const u=t+(1-t*t)*(split+.062*v)
  const fold=sin(6*u+phase),dipFace=v+(1-v*v)*slip
  const X=a*(u*(1-.065*v*v)+.032*sin(5*v+phase))
  const Z=b*(dipFace*(1-.19*u*u)+.12*fold+drift*u+.085*cos(8*u+phase)*(1-v*v))
  const shape=y*(1-.61*t**4+dip*u)+.104*fold+.073*sin(9*v-4*u+phase)
  const cut=abs(t)<.02?.116+.088*sin(phase+v):0
  const rim=abs(t)===1||abs(v)===1
  const relief=rim?-.12:h*(shape-cut+.079*(r()-.5))
  const p=[X,surface(f,height,X,Z)+relief,Z]
  return {p,tone:.65+.42*shape-cut+.08*(r()-.5)}
 }))
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<profile.length-1;j++){
  const A=rows[i][j],B=rows[i][j+1],C=rows[i+1][j+1],D=rows[i+1][j]
  const moss=j<7&&cos(11*joints[i]+phase)*sin(4*profile[j][0]+phase)>.51
  const band=sin(5*joints[i]+phase)
  const dark=(i===7&&j>3)||(j===10&&band>-.34)
  const tint=dark?shadow:j===8&&vein&&band>-.75?quartz:moss?crust:face
  if(j>1&&j<8&&(moss||tint===face)&&i!==6&&colony()<.31)lichen(f,colony,A,B,C,tint)
  else f.tri(A.p,B.p,C.p,tint,[A.tone,B.tone,C.tone])
  f.tri(A.p,C.p,D.p,tint,[A.tone,C.tone,D.tone])
 }
}

// Angular flakes at the foot of the broken faces, partly buried in the
// individual terrain triangles. The dark lower edge fades into the turf.
function flake(f,height,r,size){
 const color=stones[Math.floor(r()*stones.length)]
 const h=size*(.28+.55*r()),depth=size*(.45+.51*r())
 const center=[0,surface(f,height,0,0)+h,0]
 const rim=[],foot=[]
 const n=5+Math.floor(3*r())
 for(let i=0;i<n;i++){
  const a=-6.283185*(i+.44*r())/n
  const u=size*cos(a),v=depth*sin(a),s=.6+.33*r()
  rim.push([s*u,surface(f,height,s*u,s*v)+h*(.43+.55*r()),s*v])
  foot.push([u,surface(f,height,u,v)-.055,v])
 }
 for(let i=0;i<n;i++){
  const k=(i+1)%n
  f.tri(center,rim[i],rim[k],color,[1.08,.95,.93])
  f.quad(rim[i],foot[i],foot[k],rim[k],color,[.96,.48,.48,.91])
 }
}

export function brGround({x,z,g,height}){
 // +X follows Brandangervegen southeast from its mapped end. The bank
 // on its NE side starts rising at 55 m. Opposite it the shoulder has
 // a short crest before the slope falls away to the southwest.
 const lane=g.local(x,0,z,-.5565)
 const cuts=[
  // metres along and across, skew, half spans, relief, pale vein
  [59.6,-7.4,.22,1.68,1.04,.35,false],
  [62.3,-8.25,.09,2.15,1.48,.65,true],
  [63.9,-7.32,-.14,1.28,.88,.29,false],
  [71.3,-8.33,-.11,2.11,1.5,.54,false],
  [74.7,-8.57,.17,2.67,1.83,.83,true],
  [76.5,-7.16,.2,1.54,.83,.38,true],
  [79.7,-9.25,.21,2.36,1.14,.44,false],
  [91.1,-7.95,-.13,1.55,1.04,.37,false],
  [93.85,-8.03,.14,2.44,1.39,.59,true],
  [51.8,7.58,.23,1.83,1.17,.31,false],
  [55.3,7.16,.05,2.32,1.13,.39,true],
  [57.7,6.88,-.16,1.23,.9,.24,false]
 ]
 const r=random(185605632)
 for(const [u,v,skew,a,b,h,vein] of cuts){
  const f=lane.local(u,0,v,skew+(v>0?Math.PI:0))
  shelf(f.near(180),height,r,a,b,h,vein)
  const toe=f.near(80)
  for(let i=0;i<11;i++){
   const along=(2*r()-1)*a,across=b*(.91+.55*r())
   flake(toe.local(along,0,across,r()*2.4),height,r,.046+h*.52*r()**2)
  }
 }
}
