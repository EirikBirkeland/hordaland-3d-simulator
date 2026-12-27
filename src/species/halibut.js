// The Hordaland-fish plate and bottomfish.js match the Atlanterhavsparken
// photo's mottling. Keep the concave tail and arched lateral line. The
// Canadian identification plate shows a white blind side where the model
// uses the same tan belly as the smaller flatfish.
// https://waves-vagues.dfo-mpo.gc.ca/Library/40584021.pdf#page=132
export default {
  id:'halibut', style:'flat', cruise:.51, burst:2.21, alert:1.87, turn:1.09,
  amplitude:.104, beat:1.18, wavelength:1.14, school:0, bottom:.06,
  current:.08, prey:['herring','haddock','cod'], predators:[], rare:1,
  observation:'Once the halibut clears the bottom, watch for a few strong tail beats followed by a banking glide.',
  source:'https://helcom.fi/wp-content/uploads/2019/08/HELCOM-Red-List-Hippoglossus-hippoglossus.pdf#page=2',
  photo:'https://en.atlanterhavsparken.no/arter/kveite',

  refine(root,level,T) {
    const {position:p,color:c}=root.children[0].geometry.attributes
    // The blind side is the first grid below the midplane. Its rows run
    // tail to nose, starting with a shared outline at y = 0.
    let i=0
    while(i<p.count && p.getY(i)>=0) i++
    if(i===p.count || !i) return
    const pearl=new T.Color(0xe9e9e3), skin=new T.Color()
    let x=p.getX(--i)
    for(;i<p.count && p.getX(i)>=x;i++) {
      x=p.getX(i)
      skin.fromBufferAttribute(c,i).lerp(pearl,.65)
      c.setXYZ(i,skin.r,skin.g,skin.b)
    }
  },

  act(s,o) {
    // Let the bottom controller handle takeoff. Once well clear, alternate
    // short bouts of propulsion with a longer glide on the fin margins.
    const clearance=Math.max(0,s.alt-.07*s.size)
    const free=clearance**2/(clearance**2+(.13*s.size)**2+.0001)
    const cycle=(.94+.27*s.seed)*s.t+s.phase
    const stroke=(.5+.5*Math.cos(cycle))**3
    const calm=(1-s.fear)*(1-s.hunt)
    const glide=free*calm*(1-stroke)
    const arc=glide*Math.sin(.5*cycle+s.phase)
    o.beat*=1+free*.33*stroke-.61*glide
    o.bend*=1+free*.38*stroke-.76*glide
    o.fin*=1+.48*glide-.15*free*stroke
    o.speed*=1+free*calm*(.38*stroke-.2)
    o.roll+=.21*arc
    o.yaw+=.27*arc
  }
}
