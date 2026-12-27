export default {
  id:'anglerfish', style:'angler', cruise:.14, burst:1.18, alert:1.1, turn:1.13,
  amplitude:.12, beat:.92, wavelength:.8, school:0, bottom:.06, current:.04,
  prey:['whiting','herring','dab','goldsinny','northern-shrimp'], predators:[], rare:0,
  observation:'Watch for two small movements of the broad side fins while the tail stays almost still.',
  source:'https://seawater.no/fauna/chordata/piscatorius.html',
  photo:'https://www.hi.no/hi/temasider/arter/breiflabb',

  act(s,o) {
    // A small brace and a lighter readjustment interrupt long quiet spells.
    // Transfer propulsion to the tail only as the fish starts swimming.
    const cycle=s.t*(.48+.23*s.seed)+s.phase
    const brace=(.5+.5*Math.cos(cycle))**46
    const adjust=(.5+.5*Math.cos(cycle-.81))**62
    const rest=1/(1+(s.speed/.115)**2+(s.alt/(.2*s.size))**4)
    o.fin*=rest*(.09+1.29*brace+.82*adjust)+(1-rest)*.59
    o.beat*=1-.79*rest
    o.bend*=1-.84*rest
  }
}
