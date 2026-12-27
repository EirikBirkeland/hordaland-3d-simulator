import {wood,zinc,concrete,glass} from '../../../village/finishes.js'

const {sin,cos,hypot,atan2,PI}=Math
const sides=[-1,1],trim=0xe8e2cf,iron=0x384345,pile=0x574e42
const reds=[0x92372a,0x814032,0xa34832,0x773632,0x973f32]
const pane=glass(0x344951)

function panel(g,x,y,z,w,h,color){
 g.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color)
}

// The wide double doors face down the gangway. The road sees the
// smaller landward door, white verge boards and the loft window.
function naust(g,w,d,id){
 const a=w/2,b=d/2,h=3.07+.13*(id%4),pitch=.62+.05*(id%3)
 const red=reds[id%reds.length],peak=h+a*pitch,run=a+.24
 const roof=g.finish(zinc,[0,0,3.4],[3,0,0])(id%2?0x555958:0x3e464a)
 const base=.38-g.low,near=g.near(410)
 g.box(0,-base/2,0,w-.09,base,d-.09,{layer:concrete,color:0x7f7e73})
 for(const s of sides){
  const face=g.local(0,0,s*b,s<0?PI:0),side=g.local(s*a,0,0,s*PI/2)
  const boards=face.finish(wood,[3.5,0,0],[0,3,0])
  panel(face,0,0,0,w,h,boards(red))
  face.tri([-a,h,0],[a,h,0],[0,peak,0],boards(red))
  panel(side,0,0,0,d,h,side.finish(wood,[3.5,0,0],[0,3,0])(red))
  const f=face.near(410),m=side.near(410),door=s>0?w*.69:1.08,top=s>0?h-.33:2.19
  panel(f,0,0,.025,door+.23,top+.12,trim)
  panel(f,0,0,.048,door,top,boards(id%3?0x682d28:0x655846))
  if(s>0)panel(f,0,0,.061,.052,top,iron)
  panel(f,0,h+.09,.023,.92,.74,trim)
  panel(f,0,h+.17,.044,.76,.57,pane)
  panel(f,0,h+.16,.06,.052,.59,trim)
  for(const v of sides){
   panel(f,v*(a-.068),0,.021,.136,h,trim)
   panel(m,v*1.49,1.46,.022,1.06,.92,trim)
   panel(m,v*1.49,1.54,.044,.9,.76,pane)
   panel(m,v*1.49,1.54,.059,.058,.76,trim)
  }
  const slope=-s*Math.atan(pitch),len=hypot(run,run*pitch),y=peak-run*pitch/2+.047
  g.box(s*run/2,y,0,len,.154,d+.56,roof,0,0,slope)
  for(const v of sides)near.box(s*run/2,y-.034,v*(b+.296),len,.19,.062,trim,0,0,slope)
 }
 g.box(0,peak+.12,0,.19,.116,d+.58,iron)
 const timber=g.finish(wood,[0,0,3.5],[4,0,0])(0xa2927c)
 g.box(0,-.13,b+.58,w+.16,.26,1.26,timber)
 for(const s of sides){
  const x=s*(a-.18)
  g.box(x,-(base+.85)/2,b+1,.22,base+1.28,.22,pile)
 }
}

// A few stations describe the flare and sheer of the open fishing boat.
// Keep the hull and rubbing strake together at longer viewing distances.
function boat(g,id){
 const white=0xdedfd5,stripe=[0x3c6375,0x954435,0x426760][id%3]
 const colors=[0x4f5351,white,stripe,0xa1ada8,0x737e7c]
 const stations=[[0,.71,.49],[1.32,.9,.48],[2.6,.88,.53],[3.83,.6,.65],[4.68,0,.8]]
 for(const s of sides){
  let last
  for(const [z,r,h] of stations){
   const x=r*s,cut=r===0?.44:0
   const row=[[0,-.34,z-cut],[x*.83,.13,z-cut/2],[x,h-.095,z],[x,h,z],[x*.76,.17,z-cut/2],[0,.17,z-cut/2]]
   if(last)for(let j=0;j<5;j++){
    g.quad(last[j],last[j+1],row[j+1],row[j],colors[j])
   }
   last=row
  }
 }
 g.box(0,.16,0,1.43,.66,.065,white)
 const m=g.near(180)
 for(const z of [.56,2.05,3.48])m.box(0,.38,z,z>3?1.22:1.54,.079,.32,0xb19a73)
 if(id%3){
  m.box(0,.18,-.17,.22,.95,.26,iron)
  m.box(0,.63,-.21,.37,.39,.51,0x303b43)
 }
}

function berth(g,d,id){
 const start=d/2+1.15,run=13-start,drop=g.y-.5
 const deck=g.finish(wood,[0,0,3.4],[3,0,0])(0xac9b85)
 g.box(0,-drop/2-.089,start+run/2,1.32,.18,hypot(run,drop),deck,0,atan2(drop,run))
 const sea=g.local(0,-g.y,13),m=sea.near(180)
 sea.box(0,.39,3.5,1.8,.22,7,deck)
 sea.box(0,.056,3.5,1.55,.47,6.78,0x314650)
 const s=id%2?1:-1
 for(const z of [.4,6.6]){
  sea.box(s*.76,.63,z,.14,.29,.14,pile)
  m.box(s*.76,.8,z,.146,.057,.146,trim)
 }
 if(id%7===0)return
 boat(sea.local(s*2.04,0,1.14),id)
 m.rod([s*.76,.69,.4],[s*1.37,.47,1.14],.021,0x947957,4)
 m.rod([s*.76,.69,6.6],[s*2.04,.77,5.82],.021,0x947957,4)
}

// Follow rays out to the first low bank, then turn along the local
// downhill direction. Pins can be inland, on the shore or on a bridge.
function banks(height,pin){
 const sites=[],startDry=height(pin.x,pin.z)>.98
 for(let i=0;i<24;i++){
  const angle=i*PI/12,dx=sin(angle),dz=cos(angle)
  const sample=t=>height(pin.x+dx*t,pin.z+dz*t)
  let dry=startDry
  for(let t=16;t<=352;t+=16){
   const land=sample(t)>.98
   if(land||!dry){dry=land;continue}
   let lo=t-16,hi=t
   for(let j=0;j<6;j++){
    const mid=(lo+hi)/2
    if(sample(mid)>.98)lo=mid
    else hi=mid
   }
   const x=pin.x+dx*lo,z=pin.z+dz*lo
   const u=height(x-4,z)-height(x+4,z),v=height(x,z-4)-height(x,z+4)
   if(hypot(u,v)>.03)sites.push({x,z,yaw:atan2(u,v),score:lo+12*hypot(u,v)})
   break
  }
 }
 return sites.sort((a,b)=>a.score-b.score)
}

export function harbours({g,height,lot,clearance,pins}){
 const occupied=[]
 for(const pin of pins){
  const seed=Math.abs(Math.round(pin.x*17+pin.z*29))
  let count=0
  for(const {x,z,yaw} of banks(height,pin)){
   // Opposing jetties can face each other across a narrow sound.
   if(occupied.some(p=>hypot(p.x-x,p.z-z)<43))continue
   const id=seed+count*13,w=4.8+.28*(id%4),d=6.2+.32*(id%5)
   const shore=g.local(x,0,z,yaw)
   // Check both sides so the skiff cannot rest on the opposite bank
   // of a narrow inlet. Leave the full berth clear of bridge decks.
   const open=[13,16.5,20].every(t=>{
    const X=x+t*shore.s,Z=z+t*shore.c
    return clearance(X,Z)>4&&[-3,0,3].every(u=>height(X+u*shore.c,Z-u*shore.s)<=.01)
   })
   if(!open||clearance(x+8*shore.s,z+8*shore.c)<2)continue
   const frame=lot(x,z,w,d,yaw,0)
   if(!frame)continue
   naust(frame,w,d,id)
   berth(frame,d,id)
   occupied.push({x,z})
   if(++count>=1+seed%2)break
  }
 }
}
