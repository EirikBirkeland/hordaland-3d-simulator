// The Gråsteinbit plate and deepfish.js match the bars and long dorsal
// in Telnes's photo description. The paired fins end in sharp corners.
// Round the lower edges following Fisheries and Oceans Canada, page 1.
// https://publications.gc.ca/collections/collection_2011/mpo-dfo/Fs22-4-27-2005-eng.pdf
export default {
  id:'wolffish', style:'eel', cruise:.16, burst:1.08, alert:1.18, turn:1.14,
  amplitude:.112, beat:1.03, wavelength:.86, school:0, bottom:.31,
  current:.065, prey:['edible-urchin','green-urchin','edible-crab','hermit-crab','scallop','mussel'],
  predators:['grey-seal','harbour-seal'], rare:1,
  observation:'Watch the wolffish hold its head up near the bottom, then swim a short way with a slow body wave.',
  source:'https://www.marlin.ac.uk/species/detail/1747',
  photo:'https://www.seawater.no/fauna/chordata/lupus.html',

  refine(root,level,T) {
    const g=root.children[0].geometry, p=g.getAttribute('position'), L=root.userData.size
    // Only the pectorals reach this far out. Ease the longest lower
    // rays back into the fan and leave the attachment at the gill intact.
    for(let i=0;i<p.count;i++) {
      if(Math.abs(p.getZ(i))<.1*L) continue
      const x=p.getX(i)/L, y=p.getY(i)/L
      if(x>.27 || y>-.05) continue
      const corner=Math.max(0,(x-.182)/.064-(y+.1215)/.068)
      p.setXY(i,L*(x-.007*corner*corner),L*(y+.020*corner*corner))
    }
    g.computeVertexNormals()
  },

  act(s,o) {
    // Rest near the bottom between short swims. A pair of quick
    // downward movements replaces the raised head when feeding.
    const cycle=s.t*(.33+.1*s.seed)+s.phase
    const near=1/(1+(s.alt/.83)**4)
    const calm=(1-s.fear)*(1-s.hunt)
    const swim=(.5+.5*Math.cos(cycle))**3
    const rest=calm*near*(1-swim)
    const crawl=calm*near*swim
    const feed=near*s.hunt*(1-s.fear)
    const nip=feed*(.5+.5*Math.sin(cycle*3))**4*(.5+.5*Math.cos(cycle*16))**2
    o.speed*=1-.94*rest+.55*crawl-.43*nip
    o.beat*=1-.73*rest+.18*crawl+.21*s.fear
    o.bend*=1-.83*rest+.23*crawl+.15*s.fear
    o.fin*=1+rest*(.28+.31*Math.sin(3.4*s.t+s.phase))+.44*nip
    o.pitch+=.15*rest-.09*feed-.23*nip
    // Dampen the shared vertical swim cycle near the bed. At resting
    // speed its full excursion would tip the head through 70 degrees.
    const heave=Math.min(.25,s.size*.27)*Math.sin(s.phase+s.t*.75)
    o.lift+=.025*crawl+.009*rest-.08*feed-.96*near*calm*heave
    o.yaw+=.28*crawl*Math.sin(.58*cycle+s.phase)
  }
}
