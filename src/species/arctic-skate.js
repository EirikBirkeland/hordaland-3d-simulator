// The Hordaland-fish plate and skate.js match the DFO specimens' short tail,
// broad disc and stout median thorns. Keep the 29 thorns but carry the
// master's star-shaped bases into the high mesh, where they were round.
// https://www.sharktrust.org/species/arctic-skate
export default {
  id:'arctic-skate', style:'ray', cruise:.14, burst:.84, alert:1.28, turn:.91,
  amplitude:.058, beat:.72, wavelength:.67, school:0, bottom:.04,
  current:.06, prey:['northern-shrimp','glacial-eelpout'], predators:[], rare:2,
  observation:'Watch for short pushes close to the seabed, then a slow ripple along the wings as the skate glides.',
  source:'https://www.nature.scot/doc/sharks-and-skates-scotland-report-arctic-skate-amblyraja-hyperborea',
  photo:'https://www.dfo-mpo.gc.ca/species-especes/profiles-profils/arcticskate-raieboreale-eng.html',

  refine(root,level,T) {
    if(level!=='high') return
    const g=root.children[0].geometry, {position:p,color:c}=g.attributes
    const shade=new T.Color()
    // Each thorn has two ten-point rings and a pale tip. Move opposite
    // vertices together along their chord to alternate ridges and grooves.
    for(let i=0;i+20<p.count;i++) {
      if(shade.fromBufferAttribute(c,i).getHex()!==0x242123 ||
         shade.fromBufferAttribute(c,i+20).getHex()!==0xd8c4af) continue
      for(let j=0;j<2;j++) for(let k=0;k<5;k++) {
        const a=i+10*j+k,b=a+5
        const f=(k%2 ? -1 : 1)*(j ? .061 : .086)
        const dx=f*(p.getX(a)-p.getX(b)), dz=f*(p.getZ(a)-p.getZ(b))
        p.setX(a,p.getX(a)+dx).setZ(a,p.getZ(a)+dz)
        p.setX(b,p.getX(b)+dx).setZ(b,p.getZ(b)+dz)
      }
      i+=20
    }
    g.computeVertexNormals()
  },

  act(s,o) {
    // Kuhnz et al. (2019, p. 4) observed adults combining pelvic punts
    // with undulation and young skates making faster pectoral strokes.
    // https://www.vliz.be/imisdocs/publications/339702.pdf#page=4
    const young=(1-s.age)**2, calm=(1-s.fear)*(1-s.hunt)
    const near=calm*(1-young)/(1+(s.alt/(.105*s.size+.01))**4)
    const cycle=s.t*(2.03+.54*s.seed)+s.phase
    const push=near*(.5+.5*Math.cos(cycle))**5
    const ripple=near*(.5+.5*Math.cos(cycle-1.44))**2
    o.speed*=1+.5*young*calm-.42*near+.94*push
    o.beat*=1+.46*young-.38*near+.36*ripple
    o.bend*=1-.49*near+.39*ripple
    o.fin*=1+.32*young-.48*near+.63*ripple
    o.yaw+=.19*calm*Math.sin(cycle*.19+s.phase)
  }
}
