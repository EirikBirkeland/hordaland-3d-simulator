export default {
  id:'black-goby', style:'hover', cruise:.091, burst:.82, alert:.88, turn:2.87,
  amplitude:.084, beat:3.04, wavelength:.85, school:0, bottom:.022, current:.031,
  prey:['brown-shrimp'], predators:['cod','pollack'], rare:0,
  observation:'Watch the raised eyes. A short dart ends with a dip of the head and a spread of the pectoral fins.',
  source:'https://www.seawater.no/fauna/chordata/niger.html',
  photo:'https://www.britishmarinelifepictures.co.uk/gobius-niger-2',
  rig:{
    eye:[94,52,31,29], mouth:[0,-9,101,-37,3],
    gill:[241,-65,53,47,86], movement:[1.46,63,4.1]
  },
  act(s,o) {
    // Station holding on the fused pelvic fins, then a dart and a peck.
    const t=s.t*(.85+.41*s.seed)+s.phase+.38*Math.sin(s.phase+.61*s.t)
    const calm=(1-s.hunt)*(1-s.fear)
    const perch=calm/(1+(s.alt/.14)**4)
    const dart=(.5+.5*Math.cos(t))**40
    const dip=(.5+.5*Math.cos(t-.52))**52
    const look=Math.sin(.5*t+s.phase)
    o.speed*=1-.94*perch+(.98+.78*perch)*calm*dart
    o.beat*=1-.84*perch+(.96+.61*perch)*calm*dart
    o.bend*=1-.84*perch+(.96+.46*perch)*calm*dart
    o.fin*=1-.43*perch+.95*calm*dip
    o.pitch+=perch*(.083+.094*dart-.32*dip)
    o.lift+=.042*calm*dart-perch*(.013+.023*dip)
    o.yaw+=look*(.16*perch+.42*calm*dart)
    o.roll+=.074*look*calm*(dart-dip)
  }
}
