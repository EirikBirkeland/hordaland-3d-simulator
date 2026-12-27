// The Bergnebb plate and wrasse.js have the paired dark marks described
// by IMR and in the MarLIN photo description. Keep the master's markings.
// Coarser meshes spread the tail spot across the ridge of the tail base.
export default {
  id:'goldsinny', style:'hover', cruise:.115, burst:.83, alert:1.08, turn:3.7,
  amplitude:.068, beat:2.7, wavelength:1.22, school:.09, bottom:.18,
  current:.12, prey:['brown-shrimp','rockpool-prawn'],
  predators:['cod','pollack'], rare:0,
  observation:'Watch for two quick nose dips during a hover, then a short dart to the next patch of seabed.',
  source:'https://www.hi.no/hi/temasider/arter/leppefisk/bergnebb',
  photo:'https://www.marlin.ac.uk/species/detail/1527',

  refine(root,level,T) {
    if(level==='master') return
    const {position:p,color:c}=root.children[0].geometry.attributes
    const scale=100/root.userData.size
    const flank=new T.Color(0xb8753e), back=new T.Color(0x644530)
    const pigment=new T.Color(), skin=new T.Color()
    // Only the first body rings need adjustment. Preserve the separate
    // spot on each flank and fade excess pigment to the original palette.
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i)*scale
      if(x>-26) break
      if(x<-34 || c.getX(i)>.035) continue
      const y=p.getY(i)*scale
      const d=((x+30.5)/3.68)**2+((y-2.23)/2.7)**2
      if(d<=.62) continue
      const edge=T.MathUtils.smoothstep(d,.62,1.2)
      skin.copy(flank).lerp(back,Math.min(1,Math.max(0,y/5.2))**1.7)
      pigment.fromBufferAttribute(c,i).lerp(skin,edge)
      c.setXYZ(i,pigment.r,pigment.g,pigment.b)
    }
  },

  act(s,o) {
    // Brake on the pectorals for two pecks, then turn and dart away.
    const cycle=s.t*(1.06+.43*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const forage=calm/(1+(s.alt/.46)**4)
    const hold=forage*(.5+.5*Math.cos(cycle))**3
    const peck=hold*(.5-.5*Math.cos(7*cycle))**3
    const dart=forage*(.5+.5*Math.cos(cycle-1.52))**12
    const side=Math.sin(.54*cycle+s.phase)
    o.lift+=.045*dart-.1*hold-.028*peck
    o.pitch+=.14*dart-.08*hold-.39*peck
    o.speed*=1-.86*hold+.29*peck+.77*dart
    o.yaw+=side*(.21*calm+.55*dart)
    o.roll+=.18*side*dart
    o.fin*=1+.74*hold-.19*dart
    o.beat*=1-.52*hold+.63*dart
    o.bend*=1-.61*hold+.46*dart
  }
}
