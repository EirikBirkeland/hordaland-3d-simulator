// The Lyr plate in Hordaland-fish.jpg and gadoids.js match the curved line
// and projecting lower jaw in SNL's Biopix photo descriptions. Only the
// descriptions were available. MarLIN notes short pectorals. The original
// fins reach four times their base width, so draw their tips in a little.
export default {
  id:'pollack', style:'hover', cruise:.38, burst:2.12, alert:3.15, turn:1.82,
  amplitude:.102, beat:1.46, wavelength:1.13, school:.19, bottom:1.48,
  current:.12, prey:['herring','northern-shrimp'],
  predators:['harbour-seal','grey-seal'], rare:0,
  observation:'Watch the pollack hang almost still above the bottom, dart upward and settle back down.',
  source:'https://www.marlin.ac.uk/species/detail/9',
  photo:'https://snl.no/lyr',

  refine(root,level,T) {
    const geometry=root.children[0].geometry
    const p=geometry.getAttribute('position'), length=root.userData.size
    // Both pairs of fins follow the tail in the mesh. Leave the lower
    // pelvic pair and the pectoral roots against the gill covers untouched.
    for(let i=p.count-1;i>=0 && p.getX(i)>0;i--) {
      if(p.getY(i)<-.044*length) continue
      const x=p.getX(i)
      if(x<.24*length) p.setX(i,x+.28*(.24*length-x))
    }
    geometry.computeVertexNormals()
  },

  act(s,o) {
    // Wait below a shoal, kick up, then glide back to the ambush depth.
    // Leave the heading free for the engine when pursuing real prey.
    const cycle=s.t*(.36+.16*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const hold=calm*(.5+.5*Math.cos(cycle+1.5))**2
    const kick=calm*(.5+.5*Math.cos(cycle))**22
    const crest=calm*(.5+.5*Math.cos(cycle-.42))**8
    const sink=calm*(.5+.5*Math.cos(cycle-1.08))**7
    o.speed*=1-.86*hold+.84*kick-.31*sink
    o.beat*=1-.61*hold+.65*kick-.4*sink
    o.bend*=1-.68*hold+.42*kick-.31*sink
    o.fin*=1+.69*hold-.32*kick
    o.pitch+=.1*hold+.37*kick-.24*sink
    o.lift+=.9*crest-.32*hold
    o.yaw+=.21*sink*Math.sin(s.phase+.6*cycle)
  }
}
