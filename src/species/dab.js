// The Hordaland-fish plate and MBDP-NI dab photograph share the sandy
// mottling and arched lateral line. Keep both. The master in bottomfish.js
// also gives the dab four knobs behind the eye, absent in MarLIN's account.
export default {
  id:'dab', style:'flat', cruise:.14, burst:.94, alert:1.12, turn:2.42,
  amplitude:.087, beat:2.22, wavelength:.86, school:0, bottom:0,
  current:.08, prey:['brown-shrimp','brittle-star','hermit-crab'],
  predators:['cod','halibut','harbour-seal'], rare:0,
  observation:'Watch the dab raise its head over the sand, pause and snap down at prey.',
  source:'https://www.marlin.ac.uk/species/detail/2174',
  photo:'https://www2.habitas.org.uk/marbiop-ni/species.php?item=ZG8910',

  refine(root,level,T) {
    if(level!=='master') return
    // The four isolated ovals finish the mesh. Verify their poles before
    // trimming them, leaving the continuous cheek and rough scales intact.
    const g=root.children[0].geometry, p=g.attributes.position
    const oval=2+4*10, start=p.count-4*oval
    for(let k=0;k<4;k++) {
      const i=start+k*oval
      if(Math.abs(p.getX(i)-(.344-.007*k))>1e-5 ||
         Math.abs(p.getZ(i)-(-.045+.004*k))>1e-5) return
    }
    const end=g.index.count-4*80*3
    g.setIndex(new T.BufferAttribute(g.index.array.subarray(0,end),1))
    for(const [name,a] of Object.entries(g.attributes)) {
      g.setAttribute(name,new T.BufferAttribute(a.array.subarray(0,start*a.itemSize),a.itemSize,a.normalized))
    }
  },

  act(s,o) {
    // Brace over a patch of sand, then release the head much faster
    // than it rose. Suppress feeding during flight or away from the bed.
    const cycle=s.t*(.57+.23*s.seed)+s.phase
    const forage=(1-s.fear)*(.76+.24*s.hunt)/(1+(s.alt/.10)**4)
    const wait=forage*(.5+.5*Math.tanh(5*(Math.cos(cycle+.86)-.65)))
    const bite=forage*Math.exp(64*(Math.cos(cycle-.09)-1))
    const room=Math.min(1,.24+8*Math.max(0,s.alt)/s.size)
    o.pitch+=room*(.17*wait-.14*bite)
    o.speed*=1-.84*wait+.52*bite
    o.bend*=1-.71*wait+.21*bite
    o.beat*=1-.57*wait+.38*bite
    o.fin*=1+.48*wait-.33*bite
  }
}
