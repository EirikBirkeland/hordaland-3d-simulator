// A roving cleaner. Search in a loose group, brake on the pectorals and
// tilt one eye to inspect a surface before darting in to take a nip.
// https://sfi-cybium.fr/sites/default/files/pdfs-cybium/11-Galeote%255B221%255D57-68.pdf
export default {
  id:'rock-cook', style:'hover', cruise:.107, burst:.81, alert:1.19, turn:3.84,
  amplitude:.066, beat:2.84, wavelength:1.17, school:.36, bottom:.29,
  current:.13, prey:['brown-shrimp'], predators:['cod','pollack'], rare:0,
  observation:'Watch the fish turn one eye towards a rock, fan its fins to hover and dart in for a bite.',
  source:'https://lister.artsdatabanken.no/rodlisteforarter/2021/5888',
  photo:'https://www.britishmarinelifepictures.co.uk/centrolabrus-exoletus-2',
  rig:{
    eye:[147,37,30,29], mouth:[0,-6,61,-18,-4],
    gill:[287,-101,77,50,77], movement:[1.49,86,4.7]
  },
  act(s,o){
    const t=s.t*(1.23+.47*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const search=calm/(1+(s.alt/.66)**4)
    const look=search*(.5+.5*Math.cos(t))**3
    const nip=search*(.5+.5*Math.cos(t-.63))**37
    const leave=search*(.5+.5*Math.cos(t-1.44))**10
    const side=Math.sin(.53*t+.6*s.phase)
    o.yaw+=side*(.19*calm+.5*look-.45*leave)
    o.roll+=side*(.31*look-.13*leave)
    o.pitch+=-.21*look-.25*nip+.18*leave
    o.lift+=-.077*look-.049*nip+.117*leave
    o.speed*=1-.88*look+.89*nip+.61*leave
    o.fin*=1+look*(.7+.12*Math.sin(8.4*t))-.22*nip
    o.beat*=1-.58*look+.48*nip+.36*leave
    o.bend*=1-.69*look+.32*nip+.34*leave
  }
}
