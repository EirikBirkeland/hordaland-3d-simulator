// Surface lots 4740951 and 132751374, © OpenStreetMap contributors.
// The long axis follows the mall's frontage aisle on Kvernhusmyrane.
import {concrete} from '../../../../village/finishes.js'

const asphalt={layer:concrete,color:0x707273}
const paving={layer:concrete,color:0xb0aaa0}
const paint=[0x383d41,0xdadbd6,0x42596b,0x939b9e,0x9a443d,0xe5e5df,0x28353e,0x7a838d,0x4d5652]
const steel=0x515b60, white=0xe6e4d7

// Low-detail parked vehicles. Connect the body, glazing and roof with
// tapered panels so that the silhouettes also read from the elevated E39.
function vehicle(g,i){
 const van=i%13===0, estate=i%3===0
 const l=van?2.34:estate?2.24:2.03,w=van?.94:.89
 const belt=van?1.02:.88,h=van?1.99:estate?1.61:1.46
 const color=van?0xd9d9ce:paint[i%paint.length]
 const ring=(r,y,a,b)=>[[-r,y,a],[-r,y,b],[r,y,b],[r,y,a]]
 const join=(a,b,col)=>{
  for(let j=0;j<4;j++){
   const k=(j+1)%4
   g.quad(a[j],a[k],b[k],b[j],col)
  }
 }
 const sill=ring(w,belt,-l,l)
 const glass=ring(w-.055,belt+.045,-l+.14,l-(van?.54:.94))
 const roof=ring(w-.17,h,-l+(van?.21:estate?.46:.72),l-(van?1.1:1.72))
 join(ring(w-.04,.2,-l+.06,l-.06),sill,color)
 join(sill,glass,color)
 join(glass,roof,0x34434e)
 g.quad(...roof,color)
 g.shadow(0,.02,0,2.24,2*l+.43,.62)
 const close=g.near(180)
 for(const sign of [-1,1]){
  const z=sign*l
  close.box(0,.51,z,.48,.12,.04,white)
  for(const side of [-1,1]){
   const x=side*w
   close.rod([x*.74,.316,z*.62],[x*1.015,.316,z*.62],.32,0x252629,7)
   close.box(x*.76,belt-.14,z,.34,.12,.04,sign>0?0xd2d7cf:0xad302a)
  }
 }
}

function bench(g){
 for(const x of [-.75,.75])g.box(x,.23,0,.11,.46,.52,steel)
 for(const z of [-.18,0,.18])g.box(0,.47,z,2,.08,.155,0x976745)
 for(const x of [-1.65,1.65]){
  g.box(x,.27,0,.94,.54,.94,0x928c83)
  g.box(x,.67,0,.82,.39,.82,0x50643e)
 }
}

export function build({g,height}){
 const f=g.local(-802,0,29177,.512).near(540)
 const floor=height(-810,29170)
 function level(x,z){
  const p=f.local(x,0,z)
  const t=Math.min(1,Math.max(0,(z+10)/23))
  const y=height(p.x,p.z)
  return y+.15+Math.min(.32,Math.max(0,(floor-y)*(1-t)))
 }
 const point=(x,z,h=0)=>[x,level(x,z)+h,z]
 function strip(a,b,c,d,material,lift=0){
  const nx=Math.ceil((b-a)/3),nz=Math.ceil((d-c)/3)
  const at=(i,j)=>point(a+(b-a)*i/nx,c+(d-c)*j/nz,lift)
  const edge=(p,q)=>{
   const lower=([x,y,z])=>[x,y-.65,z]
   f.quad(p,lower(p),lower(q),q,0x85847d)
  }
  for(let i=0;i<nx;i++){
   for(let j=0;j<nz;j++)
    f.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),material)
   if(material!==white){
    edge(at(i+1,0),at(i,0))
    edge(at(i,nz),at(i+1,nz))
   }
  }
  if(material!==white)for(let j=0;j<nz;j++){
   edge(at(0,j),at(0,j+1))
   edge(at(nx,j+1),at(nx,j))
  }
 }
 strip(-75,63,-10,6,asphalt)
 strip(-82,-75,-10,6,paving)
 strip(-75,61,-11,-9,paving,.06)
 strip(-56,-49,6,17.5,asphalt)
 strip(49,61,6,10,asphalt)
 strip(-49,45,6,10,paving)
 strip(70,114,-35,-19,asphalt)
 strip(69,114,-38,-34,paving,.06)
 strip(70,77,-19,3,asphalt)
 strip(66,70,-35,-10,paving)
 const detail=f.near(180)
 function row(x,z,count,seed){
  for(let i=0;i<=count;i++){
   const u=x+2.6*i
   detail.quad(point(u,z-2.4,.036),point(u,z+2.4,.036),
    point(u+.095,z+2.4,.036),point(u+.095,z-2.4,.036),white)
   const id=seed+i*7
   if(i===count||id%11<5)continue
   const a=u+1.3+(id%3-1)*.07,b=z+(id%5-2)*.045
   vehicle(f.local(a,level(a,b),b,id%5<2?Math.PI:0),id)
  }
 }
 row(-63,-6.35,6,17)
 row(-41,-6.35,21,43)
 row(21,-6.35,14,119)
 row(-39,3.35,21,92)
 row(22,3.35,8,117)
 row(77,-31,13,45)
 row(77,-22,11,143)
 for(const x of [-42,19]){
  for(let j=-4;j<=1;j++)strip(x-1.45,x+1.45,j*1.03,j*1.03+.52,white,.043)
  for(const dx of [-2,2]){
   const p=detail.local(x+dx,level(x+dx,7),7)
   p.box(0,.46,0,.14,.92,.14,steel)
   p.box(0,.79,0,.15,.085,.15,white)
  }
 }
 for(const x of [-31,-8,31])bench(detail.local(x,level(x,8),8))
 for(const x of [-46,-18,12,41]){
  const pole=f.local(x,level(x,8),8)
  pole.rod([0,-.12,0],[0,6.5,0],.076,steel)
  pole.box(0,6.5,0,1.6,.12,.32,steel)
  for(const dx of [-.63,.63])pole.box(dx,6.42,0,.32,.065,.27,white)
 }
}
