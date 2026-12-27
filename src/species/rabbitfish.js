// The Havmus plate and twilight.js agree with IMR on the eyes, dorsal
// spine and tail filament. Shark-References photo descriptions from
// Gravdalsviken mention pale markings continuing onto the pectorals.
// Only the master mesh carries the irregular mottling onto those fins.
export default {
  id:'rabbitfish', style:'hover', cruise:.19, burst:.91, alert:1.92, turn:.91,
  amplitude:.039, beat:.98, wavelength:1.41, school:.025, bottom:.82,
  current:.19, prey:['northern-shrimp','rugose-squat-lobster'],
  predators:[], rare:1,
  observation:'Watch the pectoral fins sweep through a bank, then ease into a glide with the tail almost still.',
  source:'https://www.hi.no/en/hi/temasider/species/rabbit-fish',
  photo:'https://shark-references.com/species/view/Chimaera-monstrosa',

  refine(root,level,T) {
    if(level==='master') return
    const {position:p,color:c}=root.children[0].geometry.attributes
    const length=root.userData.size
    const pearl=new T.Color(0xe2e1d7), web=new T.Color()
    for(let i=0;i<p.count;i++) {
      // Clear the trunk, eyes and pelvic fins. Use the master's pearl
      // colour for two broken streaks along each broad fin.
      const z=Math.abs(p.getZ(i))/length
      if(z<.061 || p.getX(i)<.17*length) continue
      const x=p.getX(i)/length
      const band=z-.36*(.35-x)+.009*Math.sin(77*x)
      const inner=(band-.079)/.022, outer=(band-.151)/.019
      const pale=Math.exp(-inner*inner)+.62*Math.exp(-outer*outer)
      const wash=(.24+.11*Math.cos(62*x+29*z))*pale
      web.fromBufferAttribute(c,i).lerp(pearl,wash)
      c.setXYZ(i,web.r,web.g,web.b)
    }
  },

  act(s,o) {
    // Alternate left and right banks. Work the pectorals through the
    // turn and coast on a shallower stroke during the straight traverse.
    const cycle=(.32+.11*s.seed)*s.t+s.phase
    const free=(1-s.fear)*(1-s.hunt)
    const bank=Math.sin(cycle)
    const turn=free*bank**4
    const coast=free*(.5+.5*Math.cos(2*cycle-.64))**2
    const low=1/(1+(s.alt/(.32*s.size))**4)
    o.yaw+=.24*bank*turn
    o.roll-=.17*bank*turn
    o.lift+=.31*turn-.25*coast
    o.speed*=1-.33*turn+.13*coast
    o.fin*=(1.17+.25*turn-.81*coast)*(1-.48*low)
    o.beat*=1+.29*turn-.34*coast
    o.bend*=1-.42*free-.24*coast
  }
}
