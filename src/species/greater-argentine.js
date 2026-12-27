// The Vassild plate and silvers.js match the large eye, silver flanks
// and forked tail in the WoRMS specimen description. Only the photo
// description was available. Retain the 67 lateral scales and low
// pectorals in keeping with the Naturalis identification key.
export default {
  id:'greater-argentine', style:'shoal', cruise:.34, burst:1.52, alert:2.7,
  turn:1.45, amplitude:.085, beat:1.52, wavelength:1.14, school:.81,
  bottom:6.5, current:.24, prey:['silvery-lightfish'],
  predators:['blue-ling','spurdog'], rare:0,
  observation:'Watch the shoal rise in a loose wave, then slow its tail beats and glide back down.',
  source:'https://fishes-fnam.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=109014',
  photo:'https://www.marinespecies.org/photogallery.php?album=698&pic=40155',

  refine(root,level,T) {
    if(level!=='low') return
    // Ten intervals across the tail skip the tips of both lobes.
    // Recover their silhouettes from the master outline in silvers.js.
    const geometry=root.children[0].geometry
    const p=geometry.getAttribute('position'), L=root.userData.size
    for(let i=0;i<p.count;i++) {
      if(p.getX(i)>-.48*L) continue
      const y=p.getY(i)/L
      if(y>.11) p.setX(i,-.499*L)
      else if(y<-.1) p.setX(i,-.496*L)
    }
    geometry.computeVertexNormals()
  },

  act(s,o) {
    // Share the timing of the climb while staggering individual strokes.
    const free=(1-s.fear)*(1-s.hunt)
    const wave=.39*s.t+.52*Math.sin(s.phase)
    const climb=Math.cos(wave)
    const glide=free*Math.max(0,-climb)**2
    const stroke=free*Math.max(0,climb)**2*(.75+.25*Math.cos(2.4*s.t+s.phase))
    o.lift+=.57*free*Math.sin(wave)
    o.pitch+=.095*free*climb
    o.speed*=1+.32*stroke-.19*glide
    o.beat*=1+.45*stroke-.61*glide
    o.bend*=1+.22*stroke-.62*glide
    o.fin*=1+.29*glide-.15*stroke
  }
}
