import {concrete} from '../../../village/finishes.js'

// OSM 368303890 is the first of four waiting lanes. Road 618 supplies
// lane one. Fit the other three into the triangle inside the Fv602 fork.
// Paint and kerb positions are illustrative. Leave both ends open.
const kerb={layer:concrete,color:0xb2b0a4}
const paving={layer:concrete,color:0x737574}
const paint=0xd8d6c4
const mix=(a,b,t)=>a+(b-a)*t

export function build({g,roads}){
 const road=roads.find(r=>r.id===618)
 if(!road||road.points.length!==53)return
 const {points,ys}=road
 const near=g.near(180),fine=g.near(80)
 // Rise across the paved strip follows the bank below the through road.
 // Taper before the single lane approach, clear of the broad junction skirt.
 const sections=[[23,.07,.08],[24,.23,.14],[26,.73,.36],[27,.92,.42],[28,1,.47],
  [32,1,.56],[36,1,.79],[40,1,.98],[41,1,1],[43,1,.86],[44,.96,.77],
  [45,.77,.60],[46,.45,.33],[47,.09,.1]]
 // Match the mitered gravel shoulder in asphalt.js including the blend to
 // the 6.1 m two-way ramp. Its last 14 m widen by half a metre per side.
 const rows=[],dist=[0]
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i],[u,v]=points[i-1]
  dist.push(dist[i-1]+Math.hypot(x-u,z-v))
 }
 let j=1
 for(let i=23;i<=47;i++){
  if(i>sections[j][0])j++
  const [a,w,h]=sections[j-1],[b,W,H]=sections[j],t=(i-a)/(b-a)
  const [x,z]=points[i],[u,v]=points[i-1],[U,V]=points[i+1]
  const l=Math.hypot(x-u,z-v),r=Math.hypot(U-x,V-z)
  const ax=(v-z)/l,az=(x-u)/l,bx=(z-V)/r,bz=(U-x)/r
  const m=1/(1+ax*bx+az*bz),nx=(ax+bx)*m,nz=(az+bz)*m
  const seam=road.w/2+.5+.5*Math.max(0,1-(dist.at(-1)-dist[i])/14)
  const width=8.02*mix(w,W,t),rise=mix(h,H,t)
  rows[i]=(f,y=0,extra=0)=>{
   const d=seam+f*width+extra
   return [x+nx*d,ys[i]-.062+f*rise+y,z+nz*d]
  }
 }
 function at(s,f,y=0,extra=0){
  const i=Math.min(46,Math.floor(s)),a=rows[i](f,y,extra),b=rows[i+1](f,y,extra)
  return a.map((x,k)=>mix(x,b[k],s-i))
 }
 const strips=[0,.12,.21,.31,.50,.69,.79,.88,1]
 const tones=[1.04,1,.84,.98,1,.97,.85,1,1.04]
 const wear=(i,k)=>mix(1,tones[k],Math.max(0,Math.min(1,(i-25)*.33,(46-i)*.5)))
 for(let i=23;i<47;i++){
  const a=rows[i],b=rows[i+1]
  // Wheel tracks are in the surface itself, so they follow the crossfall.
  for(let lane=0;lane<3;lane++){
   for(let k=1;k<strips.length;k++){
    const l=(lane+strips[k-1])/3,r=(lane+strips[k])/3
    g.quad(a(l),a(r),b(r),b(l),paving,[wear(i,k-1),wear(i,k),wear(i+1,k),wear(i+1,k-1)])
   }
  }
  g.quad(a(1),a(1,-.48),b(1,-.48),b(1),0x595953)
  for(const k of [1,2]){
   if(i<27||i>43)continue
   const l=k/3-.006,r=k/3+.006
   near.quad(a(l,.012),a(r,.012),b(r,.012),b(l,.012),paint)
  }
 }
 for(const i of [23,47]){
  const p=rows[i]
  g.quad(p(0),p(1),p(1,-.46),p(0,-.46),0x595953)
 }
 // Individual dressed kerbs with a chamfered inner lip and recessed joints.
 for(let i=28;i<44;i+=.5){
  const profile=[[-.24,-.017],[.094,-.017],[.126,.013],[.126,.176],[-.32,.176]]
  const section=s=>profile.map(([y,d])=>at(s,1,y,d))
  const a=section(i+.004),b=section(i+.496)
  for(let k=1;k<a.length;k++)near.quad(a[k-1],a[k],b[k],b[k-1],kerb)
  for(const p of [a,b]){
   near.quad(p[0],p[1],p[3],p[4],0x898a80)
   near.tri(p[1],p[2],p[3],0x898a80)
  }
 }
 // Two cast-iron gullies at the low edge alongside the running lane.
 for(const s of [31.45,42.34]){
  const slab=(a,b,l,r,y,c)=>fine.quad(at(a,l,y),at(a,r,y),at(b,r,y),at(b,l,y),c)
  slab(s,s+.23,.009,.062,.01,0x484844)
  slab(s+.012,s+.218,.013,.058,.016,0x262624)
  for(let k=1;k<12;k++){
   const a=s+.0175*k
   slab(a,a+.008,.012,.059,.021,0x64625b)
  }
 }
 // Narrow elongated numerals and stop bars face drivers waiting for the boat.
 for(let lane=0;lane<3;lane++){
  const l=(lane+.06)/3,r=(lane+.94)/3
  near.quad(at(43.8,l,.011),at(43.8,r,.011),at(43.91,r,.011),at(43.91,l,.011),paint)
  const p=(x,y)=>at(42.2+y*.77,(lane+.5)/3+.054*x,.014)
  const stroke=(x,X,y,Y)=>near.quad(p(x,y),p(X,y),p(X,Y),p(x,Y),paint)
  if(lane<2){
   stroke(-1,1,0,.12)
   stroke(-1,1,.44,.56)
   stroke(-1,1,.88,1)
   stroke(.62,1,.56,.88)
   if(lane===0)stroke(-1,-.62,.12,.44)
   else stroke(.62,1,.12,.44)
  }else{
   stroke(-1,1,.32,.44)
   stroke(.25,.63,0,.32)
   stroke(.25,.63,.44,1)
   near.quad(p(-1,.44),p(-.56,.44),p(.19,1),p(-.22,1),paint)
  }
 }
}
