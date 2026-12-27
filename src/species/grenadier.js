// The model in rupestris.js includes the barbel in each mesh.
export default {
  id:'grenadier', style:'hover', cruise:.145, burst:.78, alert:2.1, turn:.92,
  amplitude:.118, beat:.78, wavelength:.87, school:.17, bottom:1.64,
  // FishBase includes lanternfish as secondary prey alongside shrimps.
  // https://www.fishbase.se/Fieldguide/FieldGuideSummary.php?c_code=304&genusname=Coryphaenoides&speciesname=rupestris
  current:.42, prey:['northern-shrimp','glacier-lanternfish'], predators:[], rare:0,
  observation:'Watch the long tail rise as the grenadier slows to a hover, then sweep as it glides forward.',
  source:'https://www.hi.no/hi/temasider/arter/skolest',
  photo:'https://www.hi.no/en/hi/temasider/species/roundnose-grenadier',

  act(s,o) {
    // ROV observations describe a level glide and a tail-up posture.
    // https://www.ices.dk/sites/pub/CM%20Doccuments/2002/L/L1802.PDF#page=8
    const cycle=s.t*(.4+.18*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const hover=calm*(.5+.5*Math.cos(cycle))
    // COSEWIC reports very little movement in still water.
    // https://www.canada.ca/en/environment-climate-change/services/species-risk-public-registry/cosewic-assessments-status-reports/roundnose-grenadier.html
    const still=1/(1+(s.flow/.09)**2)
    const glide=calm*(.5+.5*Math.cos(cycle-2.35))**5
    o.speed*=1-.72*hover-.2*calm*still+.23*glide
    o.pitch-=.36*hover
    o.yaw+=.22*hover*Math.sin(cycle*.59+s.phase)
    o.beat*=1-.55*hover-.19*calm*still+.11*glide
    o.bend*=1-.68*hover+.26*glide
    o.fin*=1+.47*hover
  }
}
