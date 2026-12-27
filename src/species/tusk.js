// The Hordaland-fish plate and deepfish.js match Artsdatabanken's photo
// descriptions for the mottled flank, single long dorsal and chin barbel.
// Western Atlantic Fish records dark pelvic tips, missing on the pale model.
// https://watlfish.com/species/lotidae/archives/2015/04/16/lyconus-brachycolus/
export default {
  id:'tusk', style:'hover', cruise:.14, burst:.91, alert:1.55, turn:1.19,
  amplitude:.087, beat:.94, wavelength:.94, school:0, bottom:.15, current:.055,
  prey:['langoustine','rugose-squat-lobster','northern-shrimp'],
  predators:['spurdog','halibut','cod'], rare:0,
  observation:'Watch the tusk hold its tail almost still, then push forward a short way along the bottom.',
  source:'https://www.canada.ca/en/environment-climate-change/services/species-risk-public-registry/cosewic-assessments-status-reports/cusk-2012/chapter-3.html',
  photo:'https://www.hi.no/en/hi/temasider/species/tusk',

  refine(root,level,T) {
    const {position:p,color:c}=root.children[0].geometry.attributes
    const length=root.userData.size
    const edge=new T.Color('#332d29'), pigment=new T.Color()
    // Only the distal pelvic rays sit this low between the belly and
    // the wider pectorals. Fade the marking on sparsely sampled fins.
    const strength=level==='master' ? .98 : level==='low' ? .56 : .83
    for(let i=0;i<p.count;i++) {
      const y=p.getY(i)/length
      if(y>-.096) continue
      const x=p.getX(i)/length, z=Math.abs(p.getZ(i))/length
      if(x<.22 || x>.272 || z<.05 || z>.073) continue
      const tip=Math.min(1,(.272-x)/.02,(-.096-y)/.009)
      pigment.fromBufferAttribute(c,i).lerp(edge,strength*tip)
      c.setXYZ(i,pigment.r,pigment.g,pigment.b)
    }
  },

  act(s,o) {
    // Brief advances between long holds. Resume swimming away from
    // the bottom or when the fish needs to pursue prey or escape.
    const cycle=s.t*(.38+.15*s.seed)+s.phase
    const near=(1-s.fear)*(1-s.hunt)/(1+(s.alt/.45)**4)
    const stroke=(.5+.5*Math.cos(cycle))**6
    const hold=near*(1-stroke)
    const push=near*stroke
    o.speed*=1-.91*hold+.44*push
    o.beat*=1-.72*hold+.34*push
    o.bend*=1-.81*hold+.32*push
    o.fin*=1+.47*hold-.14*push
    o.yaw+=.48*push*Math.sin(cycle*.5+s.phase)
    o.pitch+=.09*push-.13*near*Math.sin(cycle)*stroke
    o.lift+=.05*push-.038*hold
  }
}
