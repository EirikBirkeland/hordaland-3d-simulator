import {canopy} from './boughs.js'

const tau = 2*Math.PI
const along = (p,q,t) => p.map((v,i)=>v+(q[i]-v)*t)
const step = ([x,y,z],a,d,h,side=0) =>
  [x+Math.cos(a)*d-Math.sin(a)*side, y+h, z+Math.sin(a)*d+Math.cos(a)*side]

// Join the rings through each crook so no open ends show against the sky.
// The first axis stays in the radial plane of the limb as its pitch changes.
function limb(g,path,widths,a,n,bark) {
  const c=Math.cos(a), s=Math.sin(a)
  let prev
  for(let j=0;j<path.length;j++) {
    const p=path[j], lo=path[j-1]||p, hi=path[j+1]||p
    const dx=hi[0]-lo[0], dy=hi[1]-lo[1], dz=hi[2]-lo[2]
    const run=dx*c+dz*s, len=Math.hypot(run,dy)
    const ring=[]
    for(let i=0;i<n;i++) {
      const t=tau*i/n
      const r=widths[j]*(n>6 && i%2 ? .85 : 1)
      const u=r*Math.cos(t)/len
      ring.push(step(p,a,dy*u,-run*u,r*Math.sin(t)))
    }
    if(prev) for(let i=0;i<n;i++) {
      const k=(i+1)%n
      const tint=g.tint(bark,i%2 ? .85 : 1.08)
      const low=j===1 && n>6 ? 0x39372a : tint
      g.quad(prev[i],ring[i],ring[k],prev[k],low,tint,tint,low)
    }
    prev=ring
  }
}

// Local +X is downwind. Keep the low, spreading scaffold and its asymmetry
// fixed at all distances, irrespective of detail added to the individual tips.
export function oak(g,seed,lod) {
  const layout=g.rng(seed), r=g.rng(seed+3149)
  const angle=tau*layout(), lean=.43+.49*layout(), bend=.36*(layout()-.5)
  const bark=g.mix(0x4a4135,0x696356,layout())
  const green=g.mix(0x405a32,0x60733a,layout())
  const foot=[0,-.56,0], knee=[.12*lean,.61,bend*.5]
  const fork=[.36*lean,1.42+.29*layout(),bend]
  const neck=[.24*lean,2.36,bend-.13]
  const head=[.79*lean,3.47,bend+.08]
  const peak=[1.25*lean,5.18+.25*layout(),bend]
  const bows=[]
  for(let j=0;j<9;j++) {
    const low=j<6, i=low ? j : j-6
    const a=angle+(i+.28*layout())*tau/(low ? 6 : 3)+(low ? 0 : .55)
    const reach=(low ? 1.79 : 1.22)+.39*layout()+.18*lean*Math.cos(a)
    const y=(low ? 3.04+.32*(i%2) : 4.64)+.57*layout()+.18*Math.cos(a)
    const p=step([lean*(low ? .71 : 1.11),y,bend],a,reach,0)
    bows.push({a,p,base:low ? (i%2 ? neck : fork) : head,
      color:g.tint(green,(low ? .84 : .99)+.17*layout())})
  }

  if(lod===0) {
    limb(g,[foot,knee,fork,neck,head],[.43,.246,.223,.165,.104],angle,10,bark)
    for(let j=0;j<5;j++) {
      const a=angle+tau*j/5
      g.stick(knee,step([0,0,0],a,.58+.24*r(),-.28),.14,.049,bark,3,0x3f392c)
    }
    // A snapped spur below the lowest living boughs.
    const spur=step(fork,Math.PI+.24,.55,.27)
    g.stick(fork,spur,.091,.049,bark,5,0x776954)
    g.stick(spur,step(spur,2.72,.07,.18),.049,0,0x776954,4,0xa59370)
    g.stick(head,peak,.105,.03,bark,4)
  } else if(lod===2) {
    g.stick(foot,neck,.27,.14,bark,3)
  } else {
    limb(g,[foot,fork,neck,head],[.29,.22,.16,.098],angle,3,bark)
  }

  canopy(g,peak,angle,1.37,1.16,g.tint(green,1.08),lod)
  for(const i of [0,6,1,3,7,2,5,8,4]) {
    const {a,p,base,color}=bows[i]
    const w=base===head ? 1.17 : 1.32
    canopy(g,p,a,w*1.09,1.12,color,lod)
    if(lod===2) {
      g.tri(fork,step(fork,a,0,-.19),p,bark)
      continue
    }
    if(lod===1) {
      // Two crossed, tapering faces retain the forks when seen edge-on.
      g.tri(step(base,a,0,0,-.089),step(base,a,0,0,.089),p,bark)
      g.tri(step(base,a,-.056,.066),step(base,a,.056,-.066),p,bark)
      continue
    }
    const sign=r()<.5 ? -1 : 1
    const crook=step(along(base,p,.37),a,.02,.06+.18*r(),.24*sign)
    const elbow=step(along(base,p,.71),a,.15,-.34,-.12*sign)
    const side=step(p,a,-.23,-.15+.36*r(),sign*.74)
    const tip=step(p,a,.56,-.19,-sign*.41)
    const crest=step(p,a,-.21,.27)
    limb(g,[base,crook,elbow,tip],[base===head ? .071 : .105,.07,.042,.014],a,4,bark)
    g.stick(crook,side,.039,.012,bark,3)
    g.stick(elbow,crest,.032,.009,bark,3)
  }
}
