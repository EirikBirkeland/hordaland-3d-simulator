// Compared Hordaland-fish.jpg and deepfish.js with MFRI's Gullkarfi specimens.
// Keep the large eyes, broad tail and orange flanks. The plate's tall front
// crest obscures the lower spiny and taller soft sections of the dorsal fin.
export default {
  id:'redfish', style:'hover', cruise:.19, burst:1.16, alert:1.96, turn:1.38,
  amplitude:.084, beat:1.48, wavelength:1.29, school:.37, bottom:1.68,
  current:.14, prey:['herring','northern-shrimp'], predators:['cod','halibut'], rare:1,
  observation:'Watch the redfish rise in a short burst, then fan its pectoral fins as its tail slows.',
  source:'https://www.hi.no/en/hi/temasider/species/redfish/golden-redfish',
  photo:'https://www.hafogvatn.is/en/sjavardyr/gullkarfi',

  refine(root,level,T) {
    const geometry=root.children[0].geometry
    const p=geometry.getAttribute('position'), L=root.userData.size
    // The dorsal grids start at station 260 and end at the first anal ray.
    // Each row starts a fifth of the fin height below the back.
    const stride={master:14,high:4,medium:3,low:2}[level]
    let i=0
    while(i<p.count && (Math.abs(p.getX(i)/L-.24)>.00001 ||
      p.getY(i)<.11*L || Math.abs(p.getZ(i))>.004*L)) i++
    for(;i+stride<=p.count && p.getY(i)>0;i+=stride) {
      const station=.5-p.getX(i)/L
      const back=p.getY(i)+L*(station<.556 ? .0148 : .0162)
      const scale=.43*T.MathUtils.smoothstep(station,.46,.64)-.16
      for(let j=i+1;j<i+stride;j++) {
        const y=p.getY(j)
        p.setY(j,y+scale*Math.max(0,y-back))
      }
    }
    geometry.computeVertexNormals()
  },

  act(s,o) {
    // A short ascending drive gives way to a longer glide. The pectorals
    // open for braking and work harder to hold position in stronger flow.
    const calm=(1-s.fear)*(1-s.hunt)
    const cycle=s.phase+s.t*(.54+.21*s.seed)
    const drive=(.5+.5*Math.cos(cycle))**7
    const glide=(.5+.5*Math.cos(cycle-.84))**3
    const brake=(.5+.5*Math.cos(cycle-1.38))**6
    const hold=calm*(1-drive)
    o.speed*=1+calm*(.68*drive+.29*glide)-.82*hold
    o.bend*=1+.26*calm*drive-.81*hold
    o.beat*=1+.32*calm*drive-.58*hold
    o.fin*=1+hold*(.3+.34*brake+.26*s.flow/(s.flow+.09))-.38*calm*drive
    // Dampen the shared vertical swim cycle while hovering. A shorter
    // ascent also lets the fish level off as the tail stops beating.
    const heave=Math.min(.25,s.size*.27)*Math.sin(s.phase+s.t*.75)
    o.lift+=calm*(.05*drive+.034*glide-.85*heave)
    o.pitch+=calm*(.14*drive-.05*brake)
    o.yaw+=.24*brake*calm*Math.sin(.5*cycle+s.phase)
  }
}
