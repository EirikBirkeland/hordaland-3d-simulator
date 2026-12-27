import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

const {sin,cos,PI,hypot}=Math
const stone=[0x8d8a81,0x86837c,0x767977,0x666c6a,0x727068,0x959388]
const leaves=[0x818347,0x727a3b,0x9c964f,0x747c43,0x657337,0x95935d]

// The lake's western edge follows the E39 here. Work in metres across and
// along the straight, with the local vertical origin at the lake surface.
export function build({x,z,g,height}){
 const water=232.55,yaw=-.261,c=cos(yaw),s=sin(yaw)
 const bank=g.local(x,water,z,yaw).near(180),fine=bank.near(80)
 const ground=(u,v)=>height(x+c*u+s*v,z-s*u+c*v)-water
 const grain=bank.finish(concrete,[1.5,.5,0],[0,.5,1.7])
 const rnd=random(3796263318)
 const choose=list=>list[Math.floor(rnd()*list.length)]
 // Two small inlets bring the water almost to the foot of the road fill.
 // Solve on the actual terrain to preserve their asymmetric shapes.
 function shore(v){
  let a=9,b=32
  for(let k=0;k<10;k++){
   const u=(a+b)/2
   if(ground(u,v)>0)a=u
   else b=u
  }
  return (a+b)/2
 }

 // Angular split stones with buried feet, wet bases and drier upper faces.
 function rock(u,v,r){
  if(u-r<10.15||hypot(u,v)+r>81)return
  const y=ground(u,v),h=r*(.48+.63*rnd())
  if(y+h<.055)return
  const f=r>.24?bank:fine
  const tint=grain(choose(stone)),n=5+Math.floor(3*rnd())
  const lean=(rnd()-.5)*.32,a=rnd()*PI,base=[],rim=[],top=[]
  const peak=[u+.1*r,y+h,v-.13*r]
  for(let j=0;j<n;j++){
   const t=a+2*PI*(j+rnd()*.38)/n
   const dx=cos(t)*r*(.62+.32*rnd()),dz=-sin(t)*r*(.78+.21*rnd())
   const b=.42+.38*rnd()
   base.push([u+dx*.93,y-r*.94,v+dz*.93])
   rim.push([u+dx,y+h*(.14+.28*rnd()),v+dz])
   top.push([u+dx*b,y+h*(.71+.25*rnd())+lean*dz,v+dz*b])
  }
  for(let j=0;j<n;j++){
   const k=(j+1)%n
   f.quad(base[j],base[k],rim[k],rim[j],tint,[.23,.23,.54,.54])
   f.quad(rim[j],rim[k],top[k],top[j],tint,[.54,.54,.91,.91])
   f.tri(top[j],top[k],peak,tint,[.91,.91,1.06])
  }
 }

 // Fan the blades out from a common root. Short, straw-coloured blades
 // bend down over the longer green ones in sparse clumps at the waterline.
 function sedge(u,v,h){
  const y=ground(u,v)
  if(y<-.13||y>.42||hypot(u,v)>81||u<10.7)return
  const tint=choose(leaves),phase=2*PI*rnd()
  for(let i=0;i<11;i++){
   const t=phase+i*2.4,a=cos(t),b=sin(t),w=.018+.024*rnd()
   const L=h*(.66+.35*rnd()),d=L*(.14+.42*rnd())
   const p=u+a*.084,q=v+b*.084
   const left=[p-b*w,y-.11,q+a*w],right=[p+b*w,y-.11,q-a*w]
   const bend=[p+a*d*.39,y+L*.65,q+b*d*.39]
   const l=[bend[0]-b*w*.66,bend[1],bend[2]+a*w*.66]
   const r=[bend[0]+b*w*.66,bend[1],bend[2]-a*w*.66]
   const tip=[p+a*d+.06*L,y+L*(i<3?.56:1),q+b*d]
   const mat=i<3?0xada065:tint,f=i%3===2?fine:bank
   f.quad(left,right,r,l,mat,[.21,.21,.94,.94])
   f.tri(l,r,tip,mat,[.94,.94,1.2])
  }
 }

 // The steeper southern embankment has broken rock above the waterline
 // as well. Keep the quiet stretches of shallow shore between these fans.
 for(const [centre,span,scale] of [[-70,6,.44],[-51,4,.36],[-22,10,.54],
     [-8,4,.33],[25,4,.46],[46,9,.59],[68,4,.38]]){
  for(let j=0;j<4*span;j++){
   const v=centre+span*(rnd()+rnd()-1),u=shore(v)
   const r=scale*(.21+.91*rnd()**2)
   const across=u+(rnd()-.56)*2.8
   rock(across,v,r)
   for(let i=0;i<3;i++)rock(across+(rnd()-.5)*2,v+rnd()-.5,r*(.19+.31*rnd()))
  }
 }
 // Larger fragments caught halfway down the high fill south of the pin.
 for(const centre of [49,60,71]){
  for(let i=0;i<9;i++){
   const u=11.4+2.2*rnd(),v=centre+5*(rnd()-rnd())
   rock(u,v,.21+.56*rnd())
   rock(u+rnd(),v+rnd(),.12+.17*rnd())
  }
 }
 for(const [centre,span] of [[-72,5],[-62,5],[-40,7],[-14,3],[4,8],[18,5],[36,4],[58,4],[74,4]]){
  for(let j=0;j<span*2;j++){
   const v=centre+span*(2*rnd()-1),u=shore(v)+1.9*(rnd()-.58)
   const h=.38+.52*rnd()
   for(let k=0;k<4;k++)sedge(u+rnd()-.5,v+rnd()-.5,h*(.72+.38*rnd()))
  }
 }
 // Smaller tufts run up the shallows between the two inlets.
 for(const [u,v] of [[11,-27],[11,-18],[15,-6],[17,-3],[14,13],[13,21],[13,24],[18,31]]){
  for(let i=0;i<7;i++)sedge(u+rnd()-.5,v+2.8*(rnd()-rnd()),.24+.25*rnd())
 }
}
