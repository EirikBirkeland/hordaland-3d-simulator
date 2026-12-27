// The Hyse plate and gadoids.js match the large eyes and shoulder mark
// in the Telnes underwater photo description. The first dorsal looks
// rounder on the plate than the pointed fin Telnes describes.
export default {
  id:'haddock', style:'cruise', cruise:.32, burst:1.47, alert:2.52, turn:1.59,
  amplitude:.096, beat:1.58, wavelength:1.13, school:.55, bottom:.64,
  current:.22, prey:['brittle-star','mussel','northern-shrimp'],
  predators:['cod','minke'], rare:0,
  observation:'Watch an adult slow for two quick nose dips near the bottom. Young haddock tend to swim higher.',
  source:'https://www.hi.no/en/hi/temasider/species/haddock/northeast-arctic-haddock',
  photo:'https://www.seawater.no/fauna/chordata/aeglefinus.html',

  refine(root,level,T) {
    const geometry=root.children[0].geometry
    const p=geometry.getAttribute('position'), length=root.userData.size
    // Sharpen only the raised web, centred on the tallest ray at each detail.
    const peak=level==='master' ? .202 : level==='high' ? .198 : .189
    for(let i=0;i<p.count;i++) {
      const y=p.getY(i)/length
      if(y<=.11) continue
      const x=p.getX(i)/length
      if(x<.09 || x>.27) continue
      const offset=(x-peak)/.016
      const tip=Math.exp(-offset*offset)
      p.setY(i,length*(y+(y-.11)**2*(2.25*tip-.63)))
    }
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  },

  act(s,o) {
    // Juveniles range higher in the water column. Adults brake and probe
    // twice on a low pass, briefly levelling out between probes.
    const cycle=s.t*(.51+.15*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const young=(1-s.age)**2
    const search=calm*(1-young)/(1+(s.alt/1.15)**4)
    const low=search*(.5+.5*Math.cos(cycle))**3
    const probe=search*((.5+.5*Math.cos(cycle+.54))**32+
                    .84*(.5+.5*Math.cos(cycle-.54))**32)
    o.lift+=young*calm*(1.74+.48*Math.sin(cycle))-.43*low
    o.pitch+=.075*calm*young*Math.cos(cycle)-.34*probe
    o.yaw+=.15*calm*Math.sin(cycle*.71+s.phase)+.28*low*Math.sin(cycle*2)
    o.speed*=1-.46*low-.26*probe
    o.beat*=1-.34*low-.17*probe
    o.bend*=1-.47*low
    o.fin*=1+.61*low+.21*probe
  }
}
