import {canopy} from './boughs.js'

const TAU = 2 * Math.PI
const along = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t)
const offset = ([x,y,z],a,d,h,s=0) =>
  [x+Math.cos(a)*d-Math.sin(a)*s, y+h, z+Math.sin(a)*d+Math.cos(a)*s]

// Patchy grey-white bark, with short horizontal scars following the trunk facets.
function bark(g,r,stem) {
  const widths = [.148,.104,.074,.061,.047,.034,.014]
  let prev
  for (let j=0;j<stem.length;j++) {
    const ring = widths[j]
    const curr = Array.from({length:6}, (_,i)=>offset(stem[j],TAU*i/6,ring*(.91+.18*r()),0))
    if (prev) for (let i=0;i<6;i++) {
      const n=(i+1)%6
      const tint = .85+.24*r()
      const low=g.tint(j===1 ? 0x453f31 : j===2 ? 0x807861 : 0xb7b1a1,tint)
      const high=g.tint(j>4 ? 0x898373 : 0xccc7b6,tint)
      g.quad(prev[i],curr[i],curr[n],prev[n],low,high,high,low)
      if (j>4) continue
      const scar=(u,v)=>offset(along(along(prev[i],curr[i],v),along(prev[n],curr[n],v),u),
                                (i+.5)*TAU/6,.0015,0)
      const patches=j===2 ? 2 : j===1 ? 0 : 1
      for (let m=0;m<patches;m++) {
        const v=(m+.12+.62*r())/patches
        g.tri(scar(.16*r(),v),scar(.32*r(),v+.014+.042*r()),scar(.48+.55*r(),v+.015*r()),
              r()>.23 ? 0x51493e : 0xdedbd0)
      }
    }
    prev=curr
  }
}

export function birch(g,seed,lod) {
  const r=g.rng(seed), detail=g.rng(seed+907)
  const a=TAU*r(), wind=.28+.64*r(), kink=r()-.5
  const coppice=kink>0
  const axis=y=>offset([0,y,0],a,wind*y*y*.032,0,kink*Math.sin(y*1.1)*.38)
  const stem=[-.42,.14,1.36,2.18,3.05,4.13,5.85].map((y,i)=>
    offset(axis(y),a,i<2 ? 0 : .16*r()-.08,0))
  const base=g.mix(0x405835,0x61733e,r())
  const spread=coppice ? 1.07 : .9
  const near=lod===0
  if (near) {
    bark(g,g.rng(seed+131),stem)
    for (let j=0;j<3;j++) {
      const t=a+TAU*j/3
      g.stick(stem[1],offset(stem[1],t,.42,-.35),.081,.032,0x655d4c,3,0x3c392e)
    }
  } else {
    g.stick(stem[0],stem[3],.099,.057,0x8c8673,3,0xc8c3b0)
    g.stick(stem[3],stem[6],.057,lod===2?0:.024,0xbcb5a0,3,0x877e6d)
  }

  // Alternate a high fork with a clump of three stems sharing one root.
  // Each side stem carries a low outward spray and a taller leading shoot.
  function onStem(k) {
    if (near) return stem[k]
    const lo=k<3 ? stem[0] : stem[3], hi=k<3 ? stem[3] : stem[6]
    return along(lo,hi,(stem[k][1]-lo[1])/(hi[1]-lo[1]))
  }
  const forks=[]
  for (let i=0;i<(coppice ? 2 : 1);i++) {
    const t=a+2.4*i+.47
    const root=onStem(coppice ? 1 : 2)
    const knee=offset(axis(1.85+.28*i),t,.31+.16*i,0,.08)
    const fork=offset(axis(2.57+.24*i),t,.63+.25*i,0,-.08)
    if (near) {
      g.stick(root,knee,.066,.047,coppice ? 0x756d5c : 0xbdb7a6,4,0xaea799)
      g.stick(knee,fork,.048,.036,0xaea799,4,0xbeb9aa)
    } else if(lod===1)g.stick(root,fork,.067,.034,0x887f69,3,0xc5beab)
    forks.push(fork)
  }
  for (let j=0;j<9;j++) {
    const t=a+j*2.4+.53*r(), f=j/8
    const y=3.18+.37*j+.33*r()
    const reach=spread*(1.05+.39*r())*(1-.93*f**3)
    const crown=offset(axis(y),t,reach,0)
    const w=spread*(1.02+.26*r()-.32*f*f)
    const h=1.05+.27*r()-.14*f
    const color=g.tint(base,.86+.15*r()+.021*j)
    const start=(j<6 && forks[j%3]) || onStem(2+Math.floor(j/3))
    const elbow=offset(along(start,crown,.58),t,.07,-.11,.23*detail()-.115)
    if (near) {
      g.stick(start,elbow,.038,.021,0xa29a86,3,0x766850)
      g.stick(elbow,crown,.022,.009,0x786955,3,0x493f31)
      g.stick(elbow,offset(crown,t,-.25,-.22,.44),.015,0,0x645643,3)
    } else if (j<8 && lod===1) {
      g.tri(start,offset(start,t,.02,.01,.055),crown,0x7f715d)
      if (j<4) g.tri(start,offset(start,t,.055,.01,-.02),crown,0x8c8065)
    } else if (lod===2)g.tri(stem[3],offset(stem[3],t,0,-.14),crown,0x887a69)
    canopy(g,crown,t,w,h,color,lod,true)
    if(near) {
      // Older shoots bow outward and then hang under the leaf sprays.
      for(let i=0;i<5;i++){
        const a=t+1.26*i+.41*detail(),reach=w*(.69+.24*detail())
        const bend=offset(crown,a,.74*reach,.12*h)
        const tip=offset(crown,a,reach,-(.27+.47*detail())*h)
        g.tri(crown,offset(crown,a,0,-.018),bend,0x544939)
        g.tri(bend,offset(bend,a,.014,0),tip,0x473a2e)
      }
    }
  }
}
