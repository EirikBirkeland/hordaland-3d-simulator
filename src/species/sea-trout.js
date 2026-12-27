// The Hordaland-fish plate and pelagic.js show a broad tail wrist and spots
// below the lateral line, consistent with the DiadSea key and its specimen
// photo descriptions. Keep both features and soften the fork in the plate.
export default {
  id:'sea-trout', style:'cruise', cruise:.56, burst:2.42, alert:3.8, turn:1.86,
  amplitude:.091, beat:1.74, wavelength:1.13, school:.16, bottom:null,
  current:.12, prey:['herring','brown-shrimp','rockpool-prawn'],
  predators:['harbour-seal','grey-seal'], rare:1,
  observation:'Watch the trout accelerate into a short dive, bank, then glide back up with softer tail beats.',
  source:'https://pubmed.ncbi.nlm.nih.gov/28913953/',
  photo:'https://www.fisheriesireland.ie/sites/default/files/2025-06/diadsea-identification-booklet-for-migratory-fish.pdf#page=6',

  refine(root,level,T) {
    // The trunk ends at 93% of total length. Extend the free rays toward
    // the longest tip to square the trailing edge without moving the wrist.
    const mesh=level==='master' ? root.children[0] : root.getObjectByName('Fins and rays')
    const g=mesh.geometry, p=g.getAttribute('position'), length=root.userData.size
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i)
      if(x>=-.43*length) continue
      const free=T.MathUtils.smoothstep(-x/length,.43,.477)
      p.setX(i,x-.84*free*(x+.5*length))
    }
    // Swimming models use hand-authored normals for the thin fin sheets.
    if(level==='master') g.computeVertexNormals()
    g.computeBoundingBox()
    g.computeBoundingSphere()
  },

  act(s,o) {
    // Fjord trout cruise high and make intermittent dives. Ease out of
    // the dive over shallow ground or when another animal takes priority.
    const cycle=s.phase+s.t*(.23+.095*s.seed)
    const calm=(1-s.fear)*(1-s.hunt)
    const room=calm*s.alt*s.alt/(1.44+s.alt*s.alt)
    const dive=room*(.5+.5*Math.cos(cycle))**5
    const down=room*(.5+.5*Math.cos(cycle+.68))**8
    const up=room*(.5+.5*Math.cos(cycle-.76))**6
    const bank=dive*Math.cos(.5*cycle)
    o.lift+=calm*.84*Math.tanh(s.depth-1.6)-1.62*dive
    o.pitch+=.16*up-.23*down
    o.yaw+=.31*bank
    o.roll-=.15*bank
    o.speed*=1+.48*down-.21*up
    o.beat*=1+.27*down-.45*up
    o.bend*=1+.16*down-.46*up
    o.fin*=1-.24*down+.32*up
  }
}
