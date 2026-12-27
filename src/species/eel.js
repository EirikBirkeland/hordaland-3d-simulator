// Retain the Hordaland plate's olive tones and the snout pores in eels.js.
// Both fit the FELIPHOTO close-up description (text only).
// FAO puts the corner of the mouth under the pupil. In eels.js the dark
// seam runs to 62 thousandths of body length, well past the eye at 39.
export default {
  id:'eel', style:'eel', cruise:.18, burst:1.12, alert:1.65, turn:2.1,
  amplitude:.106, beat:.94, wavelength:.71, school:0, bottom:.14,
  current:.07, prey:['brown-shrimp','rockpool-prawn','shore-crab'],
  predators:['harbour-seal','grey-seal'], rare:1,
  observation:'Watch the eel slow down and sweep its snout from side to side just above the seabed.',
  source:'https://www.fao.org/4/ag419e/ag419e01.pdf#page=83',
  photo:'https://feliphoto.e-monsite.com/pages/fiches-decouverte-faune-et-flore/fiches-decouverte-les-poissons-de-nos-rivieres/l-anguille-commune.html',

  refine(root,level,T) {
    const geometry=root.children[0].geometry
    const p=geometry.getAttribute('position'), unit=root.userData.size/1000
    // Each lip strip starts at the projecting chin. Tuck the rear seam
    // into the cheek, allowing for thicker lips in the simplified meshes.
    const [stride,depth,start,end]={
      master:[15,2.4,36,46], high:[6,3.2,33,45],
      medium:[4,3.2,33,45], low:[2,6.5,28,48]
    }[level]
    for(let i=0;i<p.count;i++) {
      if(p.getX(i)<500.2*unit) continue
      for(;i+stride<=p.count;i+=stride) {
        const u=500-p.getX(i)/unit
        const inset=unit*depth*T.MathUtils.smoothstep(u,start,end)
        for(let j=i;j<i+stride;j++) {
          const z=p.getZ(j)
          p.setZ(j,z-Math.sign(z)*inset)
        }
        if(u>60) break
      }
    }
    geometry.computeVertexNormals()
  },

  act(s,o) {
    // Slow the travelling wave during a pair of short searching turns.
    // The eel straightens its course as soon as it pursues prey or flees.
    const cycle=s.t*(.52+.21*s.seed)+s.phase
    const free=(1-s.fear)*(1-s.hunt)
    const search=free*(.5+.5*Math.cos(cycle))**3/(1+(s.alt/.38)**4)
    const sweep=Math.sin(4*cycle+.6*Math.sin(s.phase))
    o.yaw+=.18*free*Math.sin(.57*cycle+s.phase)+.68*search*sweep
    o.lift-=.045*search
    o.pitch-=.13*search*(.7+.3*sweep*sweep)
    o.speed*=1-.76*search
    o.beat*=1-.48*search+.18*s.fear
    o.bend*=1-.32*search+.16*s.hunt
    o.fin*=1+.54*search-.4*s.fear
  }
}
