export default {
  id:'sea-scorpion', style:'hover', cruise:.117, burst:1.08, alert:1.12, turn:2.26,
  amplitude:.102, beat:2.14, wavelength:.94, school:0, bottom:.06, current:.034,
  prey:['brown-shrimp','shore-crab'], predators:['cod'], rare:0,
  observation:'Look for fins spread over the sand. A quick flick of the tail carries the fish to the next patch of cover.',
  source:'https://www.seawater.no/fauna/chordata/scorpius.html',
  photo:'https://snl.no/vanlig_ulke',
  rig:{
    eye:[131,80,34,32], mouth:[0,-21,172,-53,4],
    gill:[311,-89,80,76,127], movement:[.87,88,6.1]
  },

  act(s,o) {
    // Pectoral brace, single tail kick, then gentle braking as the fins reopen.
    const phase=s.phase+(.56+.28*s.seed)*s.t+.32*Math.sin(.77*s.t+s.phase)
    const calm=(1-s.hunt)*(1-s.fear)
    const plant=calm/(1+(s.alt/.24)**4)
    const kick=(.5+.5*Math.cos(phase))**22
    const brake=(.5+.5*Math.cos(phase-.74))**10
    const turn=Math.sin(.57*phase+s.phase)
    o.speed*=1-.94*plant+(.98+.93*plant)*calm*kick
    o.bend*=1-.84*plant+(.93+.41*plant)*calm*kick
    o.beat*=1-.81*plant+(.94+.46*plant)*calm*kick
    o.fin*=1-.53*plant+.98*calm*brake
    o.roll+=.13*turn*calm*(kick-brake)
    o.pitch+=calm*(.17*kick-.08*brake)
    o.yaw+=turn*plant*(.19+.47*brake)
    o.lift+=calm*(.11*kick-.035*brake)-.075*plant
  }
}
