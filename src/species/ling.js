// The Hordaland-fish plate and deepfish.js match the IMR photo descriptions
// for the long mottled body and chin barbel. MarLIN's first dorsal spot
// shows in the plate but disappears on the low mesh with no inner fin rays.
export default {
  id:'ling', style:'cruise', cruise:.235, burst:1.57, alert:2.15, turn:1.04,
  amplitude:.108, beat:.92, wavelength:.81, school:0, bottom:.34,
  current:.105, prey:['cod','herring','plaice','flounder'],
  predators:['grey-seal','harbour-seal'], rare:0,
  observation:'Follow the ling through a broad S-turn near the bottom. Watch its snout rise as it slows.',
  source:'https://www.marlin.ac.uk/species/detail/10',
  photo:'https://www.hi.no/en/hi/temasider/species/ling',

  refine(root,level,T) {
    if(level!=='low') return
    const {position:p,color:c}=root.children[0].geometry.attributes
    const length=root.userData.size
    const ink=new T.Color('#101319'), pigment=new T.Color()
    // Project the spot onto the two trailing rays. The edge at the
    // very back stays pale, as it does on the denser meshes.
    for(let i=0;i<p.count;i++) {
      const y=p.getY(i)/length
      if(y<.07) continue
      const dx=(p.getX(i)/length-.226)/.017
      if(Math.abs(dx)>=1) continue
      pigment.fromBufferAttribute(c,i).lerp(ink,1-dx**4)
      c.setXYZ(i,pigment.r,pigment.g,pigment.b)
    }
  },

  act(s,o) {
    const cycle=s.t*(.31+.11*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const sweep=calm*Math.sin(cycle)
    // Ease into a chin-up hover low over the bed midway through a turn.
    const hold=calm*(.5+.5*Math.sin(cycle))**5/(1+(s.alt/.78)**4)
    o.yaw+=.53*sweep
    o.roll-=.085*sweep
    o.lift-=.16*hold
    o.pitch+=.17*hold
    o.speed*=1-.84*hold
    o.bend*=1-.72*hold+.15*s.hunt
    o.beat*=1-.58*hold+.21*s.hunt
    o.fin*=1+.47*hold
  }
}
