// The Hordaland plate and twilight.js match the description of Svensen's
// IMR photo in snout shape, dorsal fins and flank spots. Only the photo
// description was available. Florida Museum describes a weak lower tail
// lobe. On the plate it reaches nearly as far down as the upper one rises.
export default {
  id:'spurdog', style:'shark', cruise:.48, burst:1.86, alert:2.7, turn:1.08,
  amplitude:.105, beat:1.17, wavelength:1.04, school:.73, bottom:null,
  current:.15, prey:['herring','mackerel','northern-shrimp'],
  predators:['grey-seal','orca'], rare:0,
  observation:'Watch the spurdog climb with stronger tail beats, bank at the crest and ease back down.',
  source:'https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/spiny-dogfish/',
  photo:'https://www.hi.no/hi/temasider/arter/piggha',

  refine(root,level,T) {
    const geometry=root.children[0].geometry
    const p=geometry.getAttribute('position'), length=root.userData.size
    // Shorten only the free lower lobe, keeping the peduncle and tip
    // of the long upper lobe in place across all detail levels.
    const base=-.02*length
    for(let i=0;i<p.count;i++) {
      if(p.getX(i)<-.28*length && p.getY(i)<base)
        p.setY(i,base+.72*(p.getY(i)-base))
    }
    geometry.computeVertexNormals()
  },

  act(s,o) {
    // Broad changes in depth around the school's route. Straighten
    // into pursuit and let the engine take over when fleeing.
    const cycle=s.t*(.21+.06*s.seed)+s.phase
    const patrol=(1-s.fear)*(1-s.hunt)
    const climb=patrol*Math.cos(cycle)
    const height=Math.sin(cycle)
    const bank=patrol*((1+height)*.5)**6*Math.sin(.5*cycle+s.phase)
    o.lift+=.86*height*patrol
    o.pitch+=.12*climb
    o.yaw+=.36*bank
    o.roll-=.16*bank
    o.speed*=1+.11*climb
    o.beat*=1+.25*climb+.14*s.hunt
    o.bend*=1+.16*climb+.1*s.hunt
    o.fin*=1-.25*patrol
  }
}
