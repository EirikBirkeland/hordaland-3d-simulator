// The Sild plate and pelagic.js match Telnes's underwater photo description
// in the blue back, silver sides and single dorsal. Only the two intermediate
// meshes add a continuous bright lateral line, absent on the master herring
// and in the Princeton field guide description (ISBN 9780691249018, p. 45).
export default {
  id:'herring', style:'shoal', cruise:.37, burst:1.44, alert:3.7, turn:3.6,
  amplitude:.086, beat:2.64, wavelength:1.04, school:.98, bottom:null,
  current:.24, prey:[], predators:['cod','saithe','porpoise','minke','orca','humpback'],
  rare:0,
  observation:'Watch the school bank in quick succession, flashing silver, then glide on quieter tails.',
  source:'https://www.hi.no/en/hi/temasider/species/herring',
  photo:'https://www.seawater.no/fauna/chordata/harengus.html',

  refine(root,level,T) {
    if(level!=='high' && level!=='medium') return
    // Omit just the two painted ribbons aft of the gill covers. The same
    // pearl paint is also used on the cheek, which stays intact.
    const g=root.children[0].geometry
    const {position,color}=g.attributes
    const paint=new T.Color(), cheek=.29*root.userData.size
    const ribbon=i=>{
      if(position.getX(i)>cheek) return false
      const hex=paint.fromBufferAttribute(color,i).getHex()
      return hex===0xe3f9ee || hex===0xf9fcf1
    }
    const src=g.index.array, kept=[]
    for(let i=0;i<src.length;i+=3) {
      const a=src[i], b=src[i+1], c=src[i+2]
      if(!(ribbon(a) && ribbon(b) && ribbon(c))) kept.push(a,b,c)
    }
    g.setIndex(kept)
  },

  act(s,o) {
    // A common turning rhythm with a short individual delay lets the
    // silver flanks catch the light in succession. Break formation on alarm.
    const calm=1-s.fear
    const wave=.79*s.t+.46*Math.sin(.38*s.t)-.4*s.seed
    const bank=Math.sin(wave)**7*calm
    const push=Math.sin(wave+.18)**8*calm
    const glide=Math.sin(wave-.59)**6*calm
    o.yaw+=.31*bank
    o.roll+=.32*bank
    o.pitch+=.055*calm*Math.sin(.93*s.t+s.phase)
    o.speed*=1+.23*push-.1*glide
    o.beat*=1+.34*push-.45*glide
    o.bend*=1+.22*push-.49*glide
    o.fin*=1+.29*glide-.18*push
  }
}
