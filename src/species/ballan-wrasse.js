// The Hordaland-fish plate and wrasse.js show the deep, red, speckled form
// in MarLIN's account and photo captions. Only descriptions of the photos
// were available. Keep the markings and give the narrow lip rims more depth.
export default {
  id:'ballan-wrasse', style:'hover', cruise:.145, burst:.79, alert:1.55, turn:2.15,
  amplitude:.054, beat:1.38, wavelength:1.24, school:.045, bottom:.37,
  current:.13, prey:['shore-crab','rockpool-prawn','mussel'],
  predators:['cod','pollack','ling'], rare:0,
  observation:'Watch the pectoral fins fan as the wrasse pauses, leans to one side and nips toward the bottom.',
  source:'https://www.hi.no/hi/nyheter/2019/september/berggylt-trives-darlig-i-kaldt-vann-og-strom',
  photo:'https://www.marlin.ac.uk/species/detail/1739',

  refine(root,level,T) {
    const geometry=root.children[0].geometry
    const p=geometry.getAttribute('position'), length=root.userData.size
    // The lowest detail mesh tapers to the jaw without separate lips.
    const gain=level==='low' ? .31 : .17
    const seam=-.029*length
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i)/length
      if(x<=.45) continue
      const f=T.MathUtils.smoothstep(x,.45,.49)
      p.setY(i,p.getY(i)+gain*f*(p.getY(i)-seam))
    }
    geometry.computeVertexNormals()
  },

  act(s,o) {
    // Brake with paired fins, tilt for a look, then make one short peck.
    const cycle=s.t*(.69+.28*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const near=calm/(1+(s.alt/.72)**4)
    const pause=near*(.5+.5*Math.cos(cycle))**3
    const peck=near*(.5+.5*Math.cos(cycle-.47))**42
    const side=Math.sin(.5*cycle+s.phase)
    const flow=s.flow/(.24+s.flow)
    o.speed*=1-.81*pause+.57*peck
    o.yaw+=side*(.21*calm+.47*pause)
    o.roll+=.23*pause*side
    o.lift-=.12*pause+.08*peck+.09*calm*flow
    o.pitch-=.13*pause+.29*peck
    o.beat*=1-.32*calm-.31*pause+.34*peck
    o.bend*=1-.36*calm-.34*pause+.29*peck
    o.fin*=1+.28*calm+.48*pause+.17*flow
  }
}
