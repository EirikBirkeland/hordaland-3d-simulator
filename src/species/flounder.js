// Keep the mottling and raised eyes in the Hordaland-fish plate and
// bottomfish.js, consistent with Svensen's IMR seabed photo record.
// MBDP-NI describes a square tail. Straighten the bowed edge of the fan.
export default {
  id:'flounder', style:'flat', cruise:.16, burst:1.13, alert:1.03, turn:2.14,
  amplitude:.097, beat:1.86, wavelength:.91, school:0, bottom:0,
  current:.07, prey:['brown-shrimp','mussel','rockpool-prawn'],
  predators:['cod','harbour-seal','halibut'], rare:0,
  observation:'Follow the square tail as the flounder alternates short kicks with glides just above the sand.',
  source:'https://www2.habitas.org.uk/marbiop-ni/species.php?item=ZG8990',
  photo:'https://www.hi.no/hi/temasider/arter/skrubbe',

  refine(root,level,T) {
    const geometry=root.children[0].geometry, p=geometry.attributes.position
    // Local units are body lengths. Fade the correction to zero at the
    // tail stock and leave the small scallops between fin rays intact.
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i)
      if(x>=-.375) continue
      const v=p.getZ(i)/.084
      const span=(-x-.375)/(.125-.007*v*v)
      p.setX(i,x-.007*v*v*span)
    }
    geometry.computeVertexNormals()
  },

  act(s,o) {
    // Bend into a short stroke, then coast on the long median fins.
    // Fade the rhythm out while stationary or escaping.
    const cycle=s.t*(2.18+.73*s.seed)+s.phase
    const kick=(.5+.5*Math.cos(cycle))**5
    const moving=s.speed*s.speed/(s.speed*s.speed+.0025)
    const swim=moving*(1-s.fear)
    const glide=swim*(1-kick)
    const still=(1-moving)*(1-s.fear)*(1-s.hunt)
    o.yaw+=.36*swim*kick*Math.sin(.5*cycle+s.phase)
    o.speed+=.37*swim*kick-.19*glide
    o.beat+=.45*swim*kick-.48*glide-.77*still
    o.bend+=.31*swim*kick-.65*glide-.83*still
    o.fin+=.43*glide-.19*swim*kick-.71*still
  }
}
