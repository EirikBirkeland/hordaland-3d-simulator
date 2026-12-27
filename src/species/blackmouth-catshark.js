// Compared the Hordaland-fish plate and cold.js with the photo descriptions
// for Svensen's Norwegian specimens and Murch's identification notes.
// The pale-rimmed saddles and long tail match. The pectorals lack the
// faint circular marks Murch describes on the fins.
export default {
  id:'blackmouth-catshark', style:'shark', cruise:.22, burst:1.17, alert:1.65,
  turn:1.22, amplitude:.146, beat:.94, wavelength:.8, school:0, bottom:.23,
  current:.11, prey:['northern-shrimp','glacier-lanternfish'], predators:[], rare:1,
  observation:'Watch the catshark sweep from side to side, then slow its tail as it settles near the bottom.',
  source:'https://www.sharksandrays.com/blackmouth-catshark/',
  photo:'https://www.hi.no/hi/temasider/arter/hagjel',

  refine(root,level,T) {
    if(level==='low') return
    const {position:p,color:c}=root.children[0].geometry.attributes
    const length=root.userData.size
    const pale=new T.Color('#eee6d4'), shade=new T.Color()
    // Only the pectorals extend this far laterally ahead of midbody.
    for(let i=0;i<p.count;i++) {
      const z=Math.abs(p.getZ(i))/length
      if(z<.057 || z>.121 || p.getX(i)<.16*length) continue
      const x=p.getX(i)/length
      const v=(z-.028)/.109
      const top=-.025-.026*v+.011*Math.sin(Math.PI*v)
      if(p.getY(i)/length<top-.002) continue
      const a=Math.hypot(x-.257,z-.078)
      const b=Math.hypot(x-.216,z-.085)
      const d=Math.min(Math.abs(a-.013),Math.abs(b-.01))
      const amount=.17*Math.exp(-(d*d)/.000042)
      shade.fromBufferAttribute(c,i).lerp(pale,amount)
      c.setXYZ(i,shade.r,shade.g,shade.b)
    }
  },

  act(s,o) {
    const calm=(1-s.fear)*(1-s.hunt)
    const cycle=s.t*(.21+.1*s.seed)+s.phase
    const low=calm/(1+(s.alt/.7)**4)
    const settle=low*(.5+.5*Math.cos(cycle))**5
    const leave=low*(.5+.5*Math.cos(cycle-1.25))**9
    const sweep=Math.sin(cycle*3.4+s.phase)*(calm-settle)
    o.yaw+=.64*sweep
    o.roll+=.095*sweep
    o.lift+=.13*leave-.17*settle
    o.pitch+=.12*leave-.11*settle
    o.speed*=1-.9*settle+.31*leave
    o.beat*=1-.78*settle+.28*leave
    o.bend*=1-.8*settle+.18*leave
  }
}
