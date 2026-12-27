// The Hordaland-fish plate and Seawater.no photo show the orange spotting
// and bony ridge behind the eyes. Keep the six knobs on the master.
// In bottomfish.js the medium tail has 15 samples across its span, so
// using the high-detail indices (6 and 15) shifts one spot and loses one.
export default {
  id:'plaice', style:'flat', cruise:.21, burst:1.14, alert:1.23, turn:1.93,
  amplitude:.093, beat:2.16, wavelength:.86, school:0, bottom:0,
  current:.07, prey:['brown-shrimp','mussel','brittle-star'],
  predators:['cod','harbour-seal','grey-seal'], rare:0,
  observation:'Watch the fin edges ripple in the current while the spotted tail stays still against the sand.',
  source:'https://www.marlin.ac.uk/species/detail/2172',
  photo:'https://www.seawater.no/fauna/chordata/platessa.html',

  refine(root,level,T) {
    if(level!=='medium') return
    const {position:p,color:c}=root.children[0].geometry.attributes
    // Match the two spots on the plate, using the original pigment and
    // alternating ray shading. Restore the displaced ray from its peer.
    for(let i=2;i<p.count-3;i++) {
      if(Math.abs(p.getX(i)+.451)>.003 || Math.abs(p.getZ(i)+.01)>.002 ||
         c.getX(i)<.8) continue
      c.copyAt(i-2,c,i)
      const shade=.63/1.06
      c.setXYZ(i+3,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade)
      c.copyAt(i,c,i+2)
      break
    }
  },

  act(s,o) {
    // Arnold (1969) observed posterior fin beats in current. Webb (2002)
    // recorded a small positive tilt and steadier cadence off the bed.
    const near=1/(1+(s.alt/(.16*s.size))**4)
    const rest=near*(1-s.fear)/(1+(s.speed/.1)**4)
    const pressure=s.flow/(s.flow+.085)
    const ripple=(.5+.5*Math.cos(s.t*(1.47+.46*s.seed)+s.phase))**6
    const drive=s.speed/(s.speed+.21)
    o.fin*=rest*(.12+pressure*(.52+1.34*ripple))+(1-rest)*.83
    o.beat*=rest*.24+(1-rest)*(1.16+near*(.93*drive-.56))
    o.bend*=1-.83*rest+.28*drive*(1-rest)
    o.pitch+=(1-near)*(.115-.06*drive)
  }
}
