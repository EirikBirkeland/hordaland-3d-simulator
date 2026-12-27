// The Piggskate plate and skate.js match the spotted disc and barred tail
// in the British Marine Life Pictures record. Keep both and add the grey
// ventral rim described at https://www.marlin.ac.uk/species/detail/2187
export default {
  id:'thornback-ray', style:'ray', cruise:.23, burst:1.04, alert:1.58, turn:1.28,
  amplitude:.044, beat:.88, wavelength:.52, school:0, bottom:.06,
  current:.09, prey:['shore-crab','brown-shrimp','herring'], predators:[], rare:0,
  observation:'Watch for short, level pushes along the bottom. The wings ripple more strongly as the ray swims clear.',
  source:'https://ciesm.org/marine/programs/skatesandrays/raja-clavata/',
  photo:'https://www.britishmarinelifepictures.co.uk/raja-clavata-6',

  refine(root,level,T) {
    // The underside follows the back in rows across the disc. Fade from
    // each end of a row and soften the tint on the more widely spaced meshes.
    const {position:p,normal:n,color:c}=root.children[0].geometry.attributes
    const grey=new T.Color(0x534f4b), tint=new T.Color()
    const strength={master:.82,high:.51,medium:.38,low:.26}[level]
    let i=0
    while(i<p.count && n.getY(i)>0) i++
    while(i<p.count && n.getY(i)<0) {
      const start=i, z=p.getZ(i)
      while(i<p.count && p.getZ(i)===z) i++
      const left=p.getX(start), right=p.getX(i-1)
      for(let j=start;j<i;j++) {
        const x=p.getX(j), edge=Math.min(x-left,right-x)
        tint.fromBufferAttribute(c,j).lerp(grey,strength*Math.exp(-edge/.009))
        c.setXYZ(j,tint.r,tint.g,tint.b)
      }
    }
  },

  act(s,o) {
    // Approximate pelvic fin punting with short advances while the disc
    // stays quiet. Blend into continuous pectoral waves clear of the bed.
    const calm=(1-s.fear)*(1-s.hunt)
    const ground=calm/(1+(s.alt/(.12*s.size+.01))**4)
    const cycle=s.phase+s.t*(2.24+.68*s.seed)
    const push=(.5+.5*Math.cos(cycle))**4
    const turn=Math.sin(.21*cycle+s.phase)
    const swim=calm-ground
    const glide=swim*(.5+.5*Math.sin(.39*cycle))**3
    o.speed*=1+ground*(1.28*push-.73)-.24*glide
    o.yaw+=turn*(.23*swim+.52*ground*push)
    o.roll-=.12*turn*swim
    o.beat*=1-.5*ground-.29*glide
    o.bend*=1-.64*ground-.31*glide
    o.fin*=1-.77*ground-.45*glide+.16*s.fear
  }
}
