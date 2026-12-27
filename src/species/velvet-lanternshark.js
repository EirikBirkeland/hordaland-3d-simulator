// Hordaland-fish and twilight.js match the dark belly and paired dorsal
// spines in the Shark-References specimen description. The original glow
// attribute misses the luminous ridges beside the spines in Duchatelet
// et al., fig. 2, https://doi.org/10.1186/s40851-019-0126-2
export default {
  id:'velvet-lanternshark', style:'shark', cruise:.21, burst:.97,
  alert:1.9, turn:1.34, amplitude:.112, beat:1.23, wavelength:.82,
  school:.08, bottom:1.1, current:.16, rare:0,
  prey:['northern-shrimp','glacier-lanternfish','silvery-lightfish'], predators:[],
  observation:'Watch from below as the shark banks into a shallow climb and exposes its luminous belly.',
  source:'https://www.hi.no/hi/temasider/arter/svartha',
  photo:'https://shark-references.com/species/view/Etmopterus-spinax',

  refine(root,level,T) {
    const {position,glow}=root.children[0].geometry.attributes
    const units=1000/root.userData.size
    // Follow each leading edge in the model's thousandths of total length.
    // Keep the light much dimmer than the ventral photophores.
    for(let i=0;i<position.count;i++) {
      const y=position.getY(i)*units
      if(y<41 || y>108) continue
      const x=500-position.getX(i)*units
      const first=x<500
      if(first ? x<320 || x>362 || y<69 : x<599 || x>643) continue
      const span=first ? (y-64)/43 : (y-37)/62
      const ridge=(first ? 322 : 603)+32*span-3*Math.sin(Math.PI*span)
      const offset=(x-ridge-1.5)/3.8
      if(Math.abs(offset)<2) glow.setX(i,.028*Math.exp(-offset*offset))
    }
  },

  act(s,o) {
    // Sweep up through prey height, then ease the tail on the descent.
    const phase=s.t*(.38+.11*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const rise=Math.cos(phase)*calm
    const turn=Math.sin(.5*phase+s.phase)*(.22*calm+.13*rise)
    o.lift+=.42*Math.sin(phase)*calm
    o.pitch+=.155*rise
    o.yaw+=turn
    o.roll+=.66*turn
    o.beat*=1+.27*rise
    o.bend*=1+.17*rise
    o.speed*=1+.12*rise
  }
}
