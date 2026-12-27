import {canopy} from './boughs.js'

// Wind-leaning rowan. Separate seeds keep the main forks fixed through LOD changes.
export function rowan(g, seed, lod) {
  const layout = g.rng(seed), r = g.rng(seed + 9301)
  const step = ([x,y,z], a, d, h) => [x + Math.cos(a)*d, y+h, z + Math.sin(a)*d]
  const wind = layout()*6.283, drift = .25 + .52*layout()
  const foot = [0,-.52,0], ankle = step(foot,wind,drift*.13,.69)
  const knee = step(ankle,wind+.62,drift*.51,.87)
  const fork = step(knee, wind-1.05, .19, .86)
  const crown = step(fork, wind, drift*.65, 1.44)
  const bark = g.mix(0x554f45, 0x767062, layout())
  const green = g.mix(0x354e33, 0x556734, layout())
  const fruit = layout() < .42
  const spread = .88 + .28*layout()
  const lowFork = layout()<.62
  const leaf = g.tint(green,1.34)

  function shoots(center, a, w, h, color, bunch) {
    // A pinnate spray on the exposed edge. The pinnae get smaller towards the tip.
    const p = step(center,a,.73*w,.09*h), axis = a + r()-.5, slope = .24*r()-.19
    const shoot = f => step(p,axis,.27*f,slope*f+.11*Math.min(f,1-f))
    const end = shoot(1), arch = shoot(.5)
    g.tri(center,step(center,axis+1.57,.018,0),p,0x514735)
    g.tri(p,step(p,axis+1.57,.013,0),arch,0x514735)
    g.tri(arch,step(arch,axis+1.57,.009,0),end,0x645634)
    for (let i=0;i<4;i++) {
      const f = .18+i*.18
      const root = shoot(f)
      const back = shoot(f+.14)
      for (const sign of [-1,1]) {
        const tip = step(root,axis+sign*(1.23-.11*i),.104-.009*i,r()*.06-.036)
        g.tri(root,tip,back,green,g.tint(leaf,.84+.3*r()),color)
      }
    }
    g.tri(step(end,axis+1.57,.014,0),step(end,axis-1.57,.014,0),
      step(end,axis,.073,slope*.3),color,green,leaf)
    if (bunch) {
      const node = step(center,a+1.27,.67*w,-.17*h), hub = step(node,a+.9,.07,-.1)
      g.tri(center,step(center,a+1.27,.018,.008),node,0x514735)
      g.quad(node,step(node,a,.007,0),step(hub,a,.006,0),hub,0x78602e)
      for (let i=0;i<5;i++) {
        const berry = step(hub,i*2.4,i ? .023 : 0,i ? -.012*r() : -.013)
        const point = step(berry,0,0,-.037)
        const red = g.mix(0x9c3920,0xd46c26,r())
        const left = step(berry,0,.033,0), right = step(berry,2.1,.033,0)
        const side = step(berry,4.2,.033,0)
        g.tri(left,side,right,g.tint(red,1.13),red,red)
        for (const [u,v] of [[left,right],[right,side],[side,left]])
          g.tri(u,v,point,red,red,0x632717)
      }
    }
  }

  const near = lod === 0, sides = near ? 5 : 3
  if (lod === 2) g.stick(foot,fork,.107,.046,bark,3)
  else {
    g.stick(foot,ankle,.128,.093,0x393830,sides,bark)
    g.stick(ankle,knee,.093,.066,bark,sides)
    g.stick(knee,fork,.067,.042,bark,sides)
  }
  if (near) {
    for (let i=0;i<3;i++)
      g.stick(step(foot,wind+i*2.1,.31,.31),ankle,.071,.064,0x393830,3,bark)
  }
  // Each crooked stem feeds two adjacent fans in the crown.
  const origins = [fork]
  for (let i=1;i<3;i++) {
    const angle = wind+i*2.4+.36
    const start = lowFork || i===1 ? ankle : knee
    const upper = step(knee,angle,.43+.32*layout(),.57+.58*layout())
    if (near) {
      const bend = step(start,angle-.32,.28+.11*r(),(upper[1]-start[1])*.51)
      g.stick(start,bend,.062,.044,bark,4)
      g.stick(bend,upper,.045,.034,bark,4)
    } else if (lod === 1) g.stick(start,upper,.06,.033,bark,3)
    origins.push(upper)
  }
  for (let i=0;i<6;i++) {
    const a = wind+i*2.4+layout()*.57-.15
    const height = i*.197-.64+layout()*.41
    const center = step(crown,a,spread*(1.12-.093*i+layout()*.31),height)
    const origin = origins[i%3]
    const color = g.tint(green,.89+.12*layout()+i*.028)
    canopy(g,center,a,1.14*spread,.91,color,lod)
    if (!near) {
      if (lod === 2) g.tri(fork,step(fork,a,0,-.14),center,bark)
      else g.stick(origin,center,.041,0,bark,3)
      continue
    }
    const elbow = step(origin.map((v,j)=>v+.53*(center[j]-v)),a-.8,.15+r()*.14,.06)
    const out = step(center,a-.84,.34+.26*r(),-.39+.27*r())
    const side = step(center,a+1.1,.3+.22*r(),-.19+.31*r())
    const inner = step(center,a,-.48+.19*r(),.18+.23*r())
    g.stick(origin,elbow,.042,.028,bark,4)
    g.stick(elbow,inner,.029,.011,bark,3)
    g.stick(elbow,out,.023,.007,bark,3)
    g.tri(elbow,step(elbow,a+1.57,.034,0),side,bark)
    g.tri(elbow,step(elbow,a,.034,0),side,bark)
    shoots(out,a-.81,.61*spread,.57,color,fruit && i%2===0)
    shoots(side,a+.97,.68*spread,.54,color)
    shoots(inner,a,.79*spread,.68,g.tint(color,1.06))
  }
}
