import {random} from '../../../sites.js'
import {scrub} from '../duesund/shoulders.js'
import {concrete,wood} from '../finishes.js'

// Statens vegvesen NVDB, leskur 82621173 and 136938220, signs 512 and 202.
// Corners are front left, front right, rear right, rear left in village metres.
// Road 25 runs uphill. Bay limits and kerbs estimated from the August 2026 views.
const stops=[
  {s:168.35,side:1,bay:[145,160,179,195],
   shell:[[136.24,-649],[135.73,-645.75],[133.54,-646.52],[134.05,-649.47]],
   bus:[135.40,-648.27],yieldAt:[149.49,-683.46,-1.31]},
  {s:310.14,side:-1,bay:[301,305,316,332],
   shell:[[198.99,-773.25],[199.59,-776.95],[202.11,-776.60],[201.47,-772.92]],
   bus:[200.60,-773.81],yieldAt:[201.11,-771.12,.27]}
]
export const inMainlandBay=(s,side)=>stops.some(p=>p.side===side&&s>=p.bay[0]&&s<=p.bay[3])
const cast=color=>({layer:concrete,color})
const steel=0x90948d
const mix=(a,b,t)=>a+(b-a)*t

function yieldSign(v,[x,z,yaw]){
  const y=v.height(x,z),g=v.g.local(x,y,z,yaw)
  g.rod([0,-.27,0],[0,2.41,0],.034,steel,8)
  const triangle=(size,d,color)=>g.tri([-size,2.18+size*.58,d],[size,2.18+size*.58,d],[0,2.18-size*1.15,d],color)
  triangle(.46,.044,steel)
  triangle(.45,.049,0xb72e26)
  triangle(.328,.055,0xefeede)
  // Galvanised back of the triangle.
  triangle(.46,.037,steel)
  v.ctx.blocks.push({x,z,w:.08,d:.08,yaw,bottom:y-.1,top:y+2.43})
}

function busSign(v,[x,z],y,yaw){
  const g=v.g.local(x,y,z,yaw),white=0xefeedd,blue=0x145691
  g.rod([0,-.17,0],[0,.19,0],.026,steel,8)
  g.box(0,.24,0,.033,.264,.406,white)
  for(const dir of [-1,1]){
    const n=g.local(dir*.018,.24,0,dir*Math.PI/2)
    n.box(0,0,0,.386,.244,.008,blue)
    n.box(0,.009,.008,.299,.111,.007,white)
    for(const u of [-.095,.092])n.box(u,-.055,.008,.041,.034,.008,white)
    for(let i=0;i<5;i++)n.box(-.11+i*.054,.033,.014,.042,.042,.008,blue)
  }
}

// The two casts have different, slightly skewed footprints. A shallow
// falling roof projects over a solid end panel and a plain wooden bench.
function shelter(v,p,y){
  const [a,b,c,d]=p.shell,g=v.g
  const at=(u,h,t)=>[mix(mix(a[0],b[0],u),mix(d[0],c[0],u),t),y+h,
                       mix(mix(a[1],b[1],u),mix(d[1],c[1],u),t)]
  const [x,,z]=at(.5,0,.5),yaw=Math.atan2(a[1]-b[1],b[0]-a[0])
  function slab(lo,hi,front,back,top,thick,colour){
    const corners=[[lo,front],[hi,front],[hi,back],[lo,back]]
    const layer=h=>corners.map(([u,t])=>at(u,top(t)+h,t))
    const upper=layer(0),lower=layer(-thick)
    g.quad(...upper,cast(colour))
    g.quad(...lower,cast(0x74736e))
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      g.quad(lower[i],lower[j],upper[j],upper[i],cast(colour),[.61,.61,1,1])
    }
  }
  const cap=t=>2.33-.18*t
  slab(-.024,1.024,-.06,1.035,()=>0,p.side===1?.54:1.95,0xa9a699)
  slab(-.036,1.036,-.14,1.04,cap,.146,0x908f83)
  function panel(u,t,U,T,color){
    g.quad(at(u,0,t),at(U,0,T),at(U,cap(T)-.14,T),at(u,cap(t)-.14,t),cast(color),[.61,.61,.86,.86])
  }
  function block(u,t,U,T,top){
    const [x,,z]=at(u,0,t),[X,,Z]=at(U,0,T)
    v.ctx.blocks.push({x:(x+X)/2,z:(z+Z)/2,yaw:Math.atan2(z-Z,X-x),w:Math.hypot(X-x,Z-z),
      d:.15,bottom:y-.05,top:y+top})
  }
  for(const edge of [0,1]){
    const inner=edge===0?.045:.955
    panel(edge,0,edge,1,0x969386)
    panel(inner,0,inner,.937,0xd1d0c5)
    panel(edge,0,inner,0,0x99968a)
    block((edge+inner)/2,0,(edge+inner)/2,1,2.2)
  }
  panel(0,1,1,1,0x939184)
  panel(.045,.937,.955,.937,0xc5c4bb)
  block(.02,.97,.98,.97,2.08)
  const bench=g.local(...at(.5,0,.815),Math.atan2(d[1]-c[1],c[0]-d[0]))
  const seat=bench.finish(wood,[2.4,0,0],[0,0,2.35])
  const width=Math.hypot(d[0]-c[0],d[1]-c[1])-.48
  for(const side of [-1,1])bench.box(side*(width/2-.17),.208,0,.065,.416,.28,seat(0x79634e))
  for(const i of [-1,0,1])bench.box(0,.45,.115*i,width,.064,.11,seat(0xb68c60))
  bench.shadow(0,.009,0,width+.2,.7,.52)
  v.ctx.decks.push({x,z,w:width+.5,d:2.25,yaw,y,thickness:.25})
  busSign(v,p.bus,y+2.29,yaw)
  yieldSign(v,p.yieldAt)
}

function bay(v,path,p){
  const [start,wide,end,last]=p.bay
  const rand=random(Math.floor(p.s))
  const curb=p.side===1?.13:.02
  const g=v.g,top=path.at(p.s).y+curb+.16
  let prev
  for(let s=start;s<=last;s++){
    const t=Math.min(1,(s-start)/(wide-start),(last-s)/(last-end))
    const row=[]
    for(const [u,rise] of [[3,0],[3+3.6*t,0],[3+3.6*t,curb*t],[3+5.3*t,curb*t]]){
      const {x,y,z}=path.at(s,u*p.side)
      const terrain=v.height(x,z)
      // Ease the south end of the east bay into the Fensfjordvegen junction.
      const blend=p.side<0?Math.min(1,(u-3)/3.6)*Math.max(0,1-(s-start)/6):0
      row.push([x,mix(Math.max(y+.009,terrain+.04),terrain+.08,blend)+rise,z])
    }
    const [x,h,z]=row[3]
    if(t>.3)v.ctx.terrain.reserve?.(x,z,3.9)
    const apron=Math.max(0,Math.min(1,(4-Math.abs(s-p.s))*.6))
    const edge=path.at(s,p.side*(3+t*(5.3+2*apron)))
    const toe=path.at(s,p.side*(3+t*(7.1+2*apron)))
    if(t>.7 && Math.abs(s-p.s)>3 && rand()<.72 && (p.side>0||s>313)){
      const f=path.at(s,p.side*(9.6+rand()*1.24))
      scrub(g.local(f.x,v.height(f.x,f.z),f.z),rand,1.2+rand()*2,true)
    }
    row.push([edge.x,mix(h,top-.018,apron),edge.z],[toe.x,v.height(toe.x,toe.z)-.08,toe.z])
    if(prev)for(let i=0;i<5;i++){
      const material=[0x757674,0xa6a398,0x85827a,0x85827a,0x687040][i]
      g.quad(prev[i],prev[i+1],row[i+1],row[i],material)
    }
    prev=row
  }
  if(p.side<0){
    // Fan the paving across the mouth of Fensfjordvegen.
    let prior
    for(let s=297;s<=308;s+=.5){
      const width=Math.min(10.4,3+(s-297)*1.68)
      const current=[]
      for(let j=0;j<=6;j++){
        const {x,y,z}=path.at(s,-(3+(width-3)*j/6))
        const k=Math.min(1,(width-3)*j/30)
        const h=mix(y+.014,v.height(x,z)+.089,k)
        current.push([x,h-.22*Math.max(0,(s-305)/3),z])
      }
      if(prior)for(let j=0;j<6;j++)g.quad(prior[j],prior[j+1],current[j+1],current[j],0x71726e)
      prior=current
    }
    // Teeth point at traffic emerging from the side road.
    const point=(s,d)=>{
      const {x,y,z}=path.at(s,-d)
      return [x,Math.max(y,v.roadY(x,z))+.048,z]
    }
    for(let s=301;s<303.5;s+=.54)
      g.tri(point(s,3.24),point(s+.39,3.24),point(s+.195,3.87),0xe3e0cf)
  }
  shelter(v,p,top)
}

export function mainlandStops(v,path){
  for(const p of stops)bay(v,path,p)
  const wire=v.g.near(300)
  let prior
  for(const [x,z] of [[201,-744],[203,-777],[209,-801]]){
    const base=v.height(x,z)
    wire.rod([x,base-.3,z],[x,base+7.5,z],.113,0x685747,8)
    if(prior)for(const h of [6.21,6.9,7.22]){
      const pt=t=>[mix(prior.x,x,t),mix(prior.y,base,t)+h-2*t*(1-t),mix(prior.z,z,t)]
      for(let i=0;i<10;i++)wire.rod(pt(i/10),pt((i+1)/10),.018,0x303130,3)
    }
    prior={x,y:base,z}
  }
}
