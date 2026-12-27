import {section,registerSign} from '../../roadside/registry.js'

// Southeast approach to Litle Matre bru. Furniture stations are estimates
// from the August 2026 Street View frame at 60.8743049, 5.5894604.
// Face +Z back towards the viewer so +X is the right-hand verge.
const steel=0xa6b0b1, rim=0xd2d8d6, grey=0x626e73, ink=0x172127, white=0xf6f6e9
const {sin,cos,PI,atan2,hypot}=Math

// Round strokes on the reflective faces. Coordinates in letter heights.
function letter(g,x,y,h,digit,color,z){
 const stroke=(a,b,c,d)=>{
  const w=h*.073,l=hypot(d-b,c-a)
  const u=w*(d-b)/l,v=w*(a-c)/l
  const p=(i,j,k)=>[x+i*h+u*k,y+j*h+v*k,z]
  g.quad(p(a,b,1),p(c,d,1),p(c,d,-1),p(a,b,-1),color)
 }
 function arc(a,b,rx,ry,start,end,n){
  let prev
  for(let i=0;i<=n;i++){
   const t=(start+(end-start)*i/n)*PI
   const p=[a+rx*cos(t),b+ry*sin(t)]
   if(prev)stroke(...prev,...p)
   prev=p
  }
 }
 if(digit==='0')arc(0,0,.245,.433,0,2,24)
 if(digit==='5'){
  stroke(-.18,.43,.24,.43);stroke(-.11,.43,-.19,.008)
  arc(-.015,-.16,.247,.273,.79,-.86,20)
 }
 if(digit==='E'){
  stroke(-.21,-.5,-.21,.5)
  for(const j of [-.425,0,.425])stroke(-.21,j,j?.25:.18,j)
 }
 if(digit==='3'){
  arc(-.035,.209,.217,.22,.88,-.5,16)
  arc(-.038,-.214,.24,.22,.5,-.895,16)
 }
 if(digit==='9'){
  arc(-.01,.19,.225,.24,0,2,20)
  stroke(.206,.14,-.113,-.461)
 }
}

function sign(f,limit,ground){
 const y=limit?2.26:2.34
 f.rod([0,ground-.25,-.07],[0,y+.17,-.07],.039,steel,10)
 f.rod([0,ground-.22,-.07],[0,ground+.12,-.07],.118,0x8b8982,10)
 f.rod([0,ground+.12,-.07],[0,ground+.17,-.07],.069,grey,10)
 const face=f.local(0,y,0)
 for(const h of [-.135,.135])face.box(0,h,-.024,.476,.028,.04,grey)
 if(limit){
  face.rod([0,0,-.017],[0,0,.017],.371,steel,48)
  face.rod([0,0,.017],[0,0,.024],.363,0xc32f36,48)
  face.rod([0,0,.024],[0,0,.031],.282,white,48)
  letter(face,-.123,0,.34,'5',ink,.04)
  letter(face,.123,0,.34,'0',ink,.04)
 }else{
  const diamond=(r,z,color)=>face.box(0,0,z,r,r,.012,color,0,0,PI/4)
  diamond(.614,0,steel);diamond(.598,.009,ink);diamond(.576,.018,white)
  diamond(.411,.027,ink);diamond(.38,.036,0xf8c335)
  face.box(0,-.698,0,.86,.453,.034,steel)
  face.box(0,-.698,.021,.843,.44,.011,white)
  face.box(0,-.698,.031,.796,.394,.011,0x096949)
  for(const [i,c] of ['E','3','9'].entries())letter(face,(i-1)*.223,-.698,.258,c,white,.045)
 }
}

function lamp(f,ground){
 f.rod([0,ground-.18,0],[0,ground+.18,0],.157,0x8c908c,9)
 f.rod([0,ground+.12,0],[0,2.5,0],.079,steel,10)
 f.rod([0,2.5,0],[0,8.18,0],.053,rim,8)
 f.rod([0,8.13,0],[-.32,8.23,0],.045,steel,7)
 f.box(-.56,8.25,0,.71,.104,.237,rim,0,0,-.108)
 f.box(-.637,8.189,0,.512,.035,.202,0xf6f2da,0,0,-.108)
 f.near(80).box(0,1.015,.077,.069,.319,.017,grey)
}

function terminal(f){
 f.box(0,.486,0,.385,.654,.49,grey)
 f.box(0,.478,.25,.35,.61,.021,ink)
 f.box(0,.814,0,.397,.041,.53,rim)
 const stripes=f.near(165)
 for(let i=0;i<3;i++){
  const a=.195+i*.148
  stripes.quad([-.174,a,.266],[.174,a+.184,.266],[.174,a+.266,.266],[-.174,a+.082,.266],0xffbc2f)
 }
}

export function build({g,height,network}){
 const road=network.find(r=>r.id===660)
 if(!road)return
 const {points,ys,flags}=road,data=section(road)
 if(!data)return
 const {s,width,mask}=data
 let closest=Infinity,origin=0
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[X,Z]=points[i],dx=X-x,dz=Z-z
  const u=15634.8-x,v=-7281.4-z
  const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)))
  const d=hypot(u-t*dx,v-t*dz)
  if(d<closest){closest=d;origin=s[i-1]+t*(s[i]-s[i-1])}
 }
 if(closest>10)return
 const frame=g.near(410)
 function at(m){
  const d=origin+m
  let i=1
  while(i<s.length-1&&s[i]<d)i++
  const [x,z]=points[i-1],[X,Z]=points[i]
  const t=(d-s[i-1])/(s[i]-s[i-1]||1)
  const blend=a=>a[i-1]+t*(a[i]-a[i-1])
  const f=frame.local(x+(X-x)*t,blend(ys),z+(Z-z)*t,atan2(x-X,z-Z))
  return {f,w:blend(width),rail:mask[i]&mask[i-1]}
 }
 // Transverse bars fill only the southbound lane, stopping at the
 // inner edge of the fog line. Seat each on the local asphalt grade.
 for(let j=0;j<11;j++){
  const d=5.1+.93*j,a=at(d-.049),b=at(d+.049)
  const p=({f},u)=>[f.x+u*f.c,f.y+.01,f.z-u*f.s]
  const edge=({w})=>w-Math.min(.55,Math.max(.3,w-3))-.054
  frame.near(120).quad(p(a,.076),p(a,edge(a)),p(b,edge(b)),p(b,.076),0xe1dfcd)
 }
 for(const [d,type] of [[19.6,'50'],[22.5,'lamp'],[32,'E39'],[53,'lamp'],[82,'lamp']]){
  const {f,w}=at(d),p=f.local(w+(type==='lamp'?1.21:1.04),0,0,-.064)
  const ground=height(p.x,p.z)-p.y
  if(type==='lamp')lamp(p,ground)
  else sign(p,type==='50',ground)
  registerSign(road,origin+d,1,1.2)
 }
 // Close the flat approach gaps left by the regional drop-off heuristic.
 const bridge=flags?.findIndex((flag,i)=>flag===2&&s[i]>origin)
 const end=bridge>=0?s[bridge]-origin:93
 for(const side of [1,-1]){
  const start=side===1?18:60
  const count=Math.ceil((end-start)/2)
  if(count<1)continue
  let prev
  for(let i=0;i<=count;i++){
   const {f,w,rail}=at(start+i*(end-start)/count)
   const p=f.local(side*(w+.21),0,0)
   if(rail&(side>0?2:4)){prev=null;continue}
   if(!i&&side>0)terminal(p)
   if(!i||!(i%2)||i===count){
    const bottom=Math.min(-.11,height(p.x,p.z)-p.y-.13)
    p.box(side*.06,(bottom+.755)/2,0,.125,.755-bottom,.094,steel)
    p.near(95).rod([-side*.023,.619,0],[-side*.055,.619,0],.023,rim,6)
   }
   const row=[[0,.465],[.064,.523],[.064,.56],[0,.619],[.064,.68],[.064,.718],[0,.777]]
    .map(([u,y])=>[p.x-p.c*u*side,p.y+y,p.z+p.s*u*side])
   if(prev)for(let j=0;j<6;j++){
    frame.quad(prev[j],prev[j+1],row[j+1],row[j],[grey,steel,rim,grey,steel,rim][j])
   }
   prev=row
  }
 }
}
