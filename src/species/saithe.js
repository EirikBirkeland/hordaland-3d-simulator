// Compared the Hordaland-fish plate and gadoids.js with the IMR account
// and its MAREANO photo description. Retain the forked tail and straight
// lateral line. The model gives the white line a yellow cast (#e3e1bd).
export default {
  id:'saithe', style:'shoal', cruise:.61, burst:2.23, alert:3.45, turn:1.76,
  amplitude:.092, beat:1.65, wavelength:1.17, school:.88, bottom:null,
  current:.17, prey:['herring'], predators:['grey-seal','harbour-seal'], rare:0,
  observation:'Follow the white stripes as the shoal surges upward, banks and glides back down.',
  source:'https://www.hi.no/hi/temasider/arter/sei-i-nordsjoen',
  photo:'https://www.hi.no/en/hi/temasider/species/northeast-arctic-saithe',

  refine(root,level,T) {
    const {position:p,color:c}=root.children[0].geometry.attributes
    const L=root.userData.size
    // Only neutralise warm pigment on the lateral canal. Retain pore
    // shadows and the lighter touch of pigment on the coarsest mesh.
    for(let i=0;i<p.count;i++) {
      const u=.5-p.getX(i)/L
      if(u<.22 || u>.86 || Math.abs(p.getY(i)/L-(.009-.005*u))>.002) continue
      const warm=c.getX(i)-c.getZ(i)
      if(warm>0) c.setZ(i,c.getZ(i)+warm)
    }
  },

  act(s,o) {
    // A shared climb moves through the shoal with small individual delays.
    // Ease off the tail at the crest and alternate the side of the turn.
    const cycle=.54*s.t+.38*Math.sin(s.phase)
    const calm=(1-s.fear)*(1-s.hunt)
    const rise=(.5+.5*Math.cos(cycle))**4*calm
    const coast=(.5-.5*Math.cos(cycle))**3*calm
    const bank=(.5+.5*Math.sin(cycle))**4*Math.sin(.5*cycle)*calm
    const drive=rise*(1+.44*s.flow/(.08+s.flow))
    o.lift+=calm*(.78*Math.sin(cycle)+1.25*(.5-s.age))
    o.pitch+=.23*rise-.14*coast
    o.yaw+=.38*bank
    o.roll-=.23*bank
    o.speed*=1+.42*drive-.19*coast
    o.beat*=1+.24*drive-.46*coast
    o.bend*=1+.22*drive-.38*coast
    o.fin*=1-.21*rise+.33*coast
  }
}
