import {spray} from './boughs.js'

// Dark coastal spruce. The older boughs bend under their own weight,
// with hanging lateral sprays and the year's growth pointing back up.
export function spruce(g, seed, lod) {
  const r = g.rng(seed)
  const height = 9.5 + r(), spread = 1.92 + .25 * r(), lift = 2 + .65 * r()
  const lean = .05 + r() * .45, bow = (r() - .5) * .24
  const green = g.mix(0x334836, 0x515c37, r() * .76)
  const bark = g.mix(0x514439, 0x695944, r())
  const axis = y => [lean * (y / height) ** 2, y, bow * Math.sin(3.1 * y / height)]
  const phase = r() * 2 * Math.PI
  const taper = .68 + .18 * r()
  const radius = (t, a) => spread * (1 - t) ** taper *
    (1 + .07 * Math.cos(a) + .064 * Math.sin(t * 22 + phase))
  const top = axis(height)
  const base = axis(-.47)
  const ankle = axis(.43), trunk = axis(lift + 2)
  const onStem = y => {
    const [a, b] = y < trunk[1] ? [ankle, trunk] : [trunk, top]
    const t = (y - a[1]) / (b[1] - a[1])
    return [a[0] + t * (b[0] - a[0]), y, a[2] + t * (b[2] - a[2])]
  }
  if(lod>0) {
    g.stick(base,trunk,.17,.09,bark,3)
    g.stick(trunk,top,.09,0,bark,3)
  } else {
    g.stick(base, ankle, .235, .146, g.tint(bark, .58), 6, bark)
    g.stick(ankle, trunk, .146, .09, bark, 6, g.tint(bark, .73))
    g.stick(trunk, top, .09, .008, bark, 5)
    for (let i = 0; i < 4; i++) {
      const a = phase + i * 2.4, p = onStem(.57 + 1.4 * r()), d = .2 + .46 * r()
      g.stick(p, [p[0] + d * Math.cos(a), p[1] - .14 * r(), p[2] + d * Math.sin(a)], .036, .009, bark, 3)
    }
    // Trunk flare continues into buttressed roots.
    for (let i = 0; i < 4; i++) {
      const a = phase + i * 1.57
      const radial = (d, y, w) => [d * Math.cos(a) + w * Math.sin(a), y, d * Math.sin(a) - w * Math.cos(a)]
      const ridge = radial(.29, .1, 0), foot = radial(.52 + r() * .21, -.17, 0)
      const left = radial(.13, -.07, -.13), right = radial(.13, -.07, .13), high = radial(.11, .4, 0)
      g.tri(left, ridge, high, bark)
      g.tri(right, high, ridge, bark)
      g.tri(left, foot, ridge, g.tint(bark, .7))
      g.tri(ridge, foot, right, g.tint(bark, .76))
    }
  }

  // Keep the same spiral of branch tips from deck height to a flyover.
  // Sloping planes carry both the combs below and the needles above.
  const forks=g.rng(seed+675)
  for(let i=0;i<38;i++){
    const t=(i+.75*forks())/38,y=lift+t*(height-lift)
    const a=phase+i*2.4+.81*(forks()-.5)
    const c=Math.cos(a),s=Math.sin(a)
    const len=radius(t,a)*(.81+.46*forks())
    const root=onStem(y+.46*(1-t)+(forks()-.5)*.27)
    const sag=(.26+.21*forks()-.49*t)*len+.18-.31*t
    const p=[root[0]+.51*len*c,root[1]-.5*sag-.13,root[2]+.51*len*s]
    const u=[.64*len*c,-sag*.59,.64*len*s]
    const half=.31+.21*len,width=.38*len
    const col=g.tint(green,(.86+.31*forks())*(1+.21*t))
    const low=g.tint(col,.77),high=g.tint(col,1.34)
    const sign=i%2?1:-1
    spray(g,p,u,[-s*width*sign,half,c*width*sign],3,low,high,a)
    if(lod===2 && i%3!==0)continue
    spray(g,p,u,[s*width*sign,.67*half,-c*width*sign],3,low,high,a)
    if(lod>0)continue
    const tip=[root[0]+len*c,root[1]-sag,root[2]+len*s]
    const arch=[p[0],p[1]+.21,p[2]]
    g.stick(root,arch,.026,.016,bark,3)
    g.stick(arch,tip,.016,0,bark,3)
    for(const side of [-1,1]){
      const q=[p[0]+.14*len*c-.37*width*s*side,p[1]-.08,p[2]+.14*len*s+.37*width*c*side]
      const b=a+side*.76
      const branch=[.32*len*Math.cos(b),-.18*half,.32*len*Math.sin(b)]
      spray(g,q,branch,[.34*width*s,.58*half,-.34*width*c],3,low,high,b)
    }
  }
  // Fine upright leader above the final whorl.
  for(let j=0;j<2;j++){
    const a=phase+j*1.57
    const u=[.21*Math.cos(a),0,.21*Math.sin(a)]
    spray(g,axis(height-.32),u,[0,.46,0],1,green,g.tint(green,1.34),a)
  }
}
