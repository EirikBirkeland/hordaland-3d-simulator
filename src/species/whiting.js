// Hordaland-fish and gadoids.js match the slender profile in SNL's photo
// descriptions. The dark spot at the pectoral base described by MarLIN
// mostly hides under the fin. Carry it onto the exposed upper base.
export default {
  id:'whiting', style:'shoal', cruise:.29, burst:1.28, alert:2.15, turn:1.88,
  amplitude:.087, beat:1.94, wavelength:1.03, school:.64, bottom:1.12,
  current:.25, prey:['herring','brown-shrimp','striped-shrimp'],
  predators:['cod','porpoise','grey-seal'], rare:0,
  observation:'Follow one whiting as it quickens its tail beat, rises off the bottom and glides back down.',
  source:'https://www.hi.no/en/hi/temasider/species/whiting',
  photo:'https://snl.no/hvitting',

  refine(root,level,T) {
    const {position:p,color:c}=root.children[0].geometry.attributes
    const length=root.userData.size, ink=new T.Color(0x161a1b)
    const shade=new T.Color()
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i)/length
      if(x<.22 || x>.255 || Math.abs(p.getZ(i))<.043*length) continue
      const r=((x-.239)/.016)**2+((p.getY(i)/length-.001)/.011)**2
      if(r>=1) continue
      shade.fromBufferAttribute(c,i).lerp(ink,.94*Math.min(1,2*(1-r)))
      c.setXYZ(i,shade.r,shade.g,shade.b)
    }
  },

  act(s,o) {
    // Brief excursions into open water interrupt the near-bottom patrol.
    const phase=s.t*(.29+.13*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const crest=.5+.5*Math.cos(phase)
    const ascent=-Math.sin(phase)*crest**2*calm
    const high=crest**3*calm
    o.lift+=(.9+.42*(1-s.age))*high
    o.pitch+=.43*ascent
    o.speed*=1+.47*ascent-.12*high
    o.beat*=1+.76*ascent-.14*high
    o.bend*=1+.42*ascent-.17*high
    o.fin*=1-.3*ascent+.25*high
  }
}
