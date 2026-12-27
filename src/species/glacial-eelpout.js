// Hordaland-fish.jpg and cold.js retain the plain, tapering body described
// in the USGS juvenile photo record. Only photo descriptions and captions
// were accessible, including the resting fish in Mohns Ridge Fig. 2C.
// USGS gives a head length of 22–28%, compared with the model's 20.8%.
// https://pubs.usgs.gov/sir/2016/5038/sir20165038_profiles9.pdf#page=47
// The Arctic skate is a documented predator in the Mohns Ridge paper.
export default {
  id:'glacial-eelpout', style:'eel', cruise:.088, burst:.66, alert:1.26, turn:1.17,
  amplitude:.136, beat:.89, wavelength:.77, school:0, bottom:.066,
  current:.055, prey:['brittle-star'], predators:['arctic-skate'], rare:2,
  observation:'Watch it rest with its head raised, then ripple forward in a short arc just above the seabed.',
  source:'https://fishes-fnam.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=109453',
  photo:'https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2025.1666456/full',

  refine(root,level,T) {
    const geometry=root.children[0].geometry
    const p=geometry.getAttribute('position'), length=root.userData.size
    // Carry the gill cover and paired fins back together. The snout and
    // anal fin origin stay fixed and the orbit keeps its circular outline.
    const smooth=x=>x*x*(3-2*x)
    for(let i=0;i<p.count;i++) {
      const u=.5-p.getX(i)/length
      if(u<=0 || u>=.448) continue
      const offset=u<.059 ? .005*smooth(u/.059)
        : u<.102 ? .005
        : u<.208 ? .005+.012*smooth((u-.102)/.106)
        : .017*smooth((.448-u)/.24)
      p.setX(i,p.getX(i)-length*offset)
    }
    geometry.computeVertexNormals()
  },

  act(s,o) {
    const cycle=s.t*(.34+.13*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const low=calm/(1+(s.alt/.24)**4)
    const push=(.5+.5*Math.cos(cycle))**6
    const rest=low*(1-push)
    const sweep=low*push
    o.speed*=1-.94*rest+.69*sweep
    o.beat*=1-.79*rest+.38*sweep
    o.bend*=1-.76*rest+.33*sweep
    o.fin*=1-.23*rest+.37*sweep
    o.lift+=.049*sweep-.017*rest
    o.pitch+=.104*rest-.063*sweep
    o.yaw+=.69*sweep*Math.cos(.5*cycle)
  }
}
