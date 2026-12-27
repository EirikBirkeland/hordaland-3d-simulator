// Compared the Hordaland-fish plate and wrasse.js with both supplied male
// photographs. The short jaw, high arched fin and raised cyan lines are
// replaced in fjord/blåstål.js. The rødnebb keeps its own model and colours.
export default {
  id:'cuckoo-wrasse', style:'hover', cruise:.21, burst:1.23, alert:1.34, turn:2.29,
  amplitude:.058, beat:1.84, wavelength:1.16, school:.035, bottom:.47,
  current:.12, prey:['rockpool-prawn','brown-shrimp','mussel','rough-barnacle'],
  predators:['cod','pollack','harbour-seal'], rare:0,
  observation:'Watch the pectoral fins fan as the wrasse brakes, dips its snout and turns away from the rock.',
  source:'https://snl.no/bl%C3%A5st%C3%A5l',
  photo:'https://www.hi.no/en/hi/temasider/species/wrasse',

  act(s,o) {
    // Short inspections of the substrate alternate with pectoral-fin cruising.
    const t=s.phase+s.t*(.85+.46*s.seed)
    const free=(1-s.fear)*(1-s.hunt)
    const low=free/(1+(s.alt/.94)**4)
    const inspect=(.5+.5*Math.cos(t))**3*low
    const peck=(.5+.5*Math.cos(t*6.8+s.phase))**5*inspect
    const leave=(.5+.5*Math.cos(t-1.35))**7*low
    const side=Math.sin(.52*t+s.phase)
    o.speed*=1-.81*inspect+.42*leave
    o.fin*=1+.8*inspect+.13*free*Math.sin(t*3)
    o.bend*=1-.36*free-.39*inspect+.48*leave
    o.beat*=1-.27*inspect+.38*leave
    o.lift+=-.28*inspect-.064*peck+.16*leave
    o.pitch+=-.25*inspect-.17*peck+.12*leave
    o.yaw+=side*(.27*free+.52*leave)+.18*inspect*Math.sin(4*t)
    o.roll+=side*(.08*inspect-.13*leave)
  }
}
