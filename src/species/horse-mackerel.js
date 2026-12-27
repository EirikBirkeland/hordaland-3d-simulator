export default {
  id:'horse-mackerel', style:'shoal', cruise:.57, burst:2.15, alert:3.1, turn:2.93,
  amplitude:.079, beat:3.03, wavelength:1.18, school:.95, bottom:null,
  current:.15, prey:['sprat'], predators:['saithe','grey-seal','porpoise'], rare:0,
  observation:'Follow the silver flank as the fish rolls into a shallow dive, then accelerates back into the shoal.',
  source:'https://www.hi.no/hi/temasider/arter/hestmakrell',
  photo:'https://www.opalesurfcasting.net/connaissances/faune-et-flore/le-chinchard-commun-trachurus-trachurus.html',
  rig:{
    eye:[104,16,31,31], mouth:[5,7,80,-23,-3],
    gill:[231,-63,59,56,56], movement:[1.26,45,3.4]
  },
  act(s,o) {
    // A pair of opposed, banked turns. A short downward dart between
    // them gives way to a faster, rising return to the school.
    const calm=(1-s.fear)*(1-s.hunt)
    const cycle=s.t*.91-.53*s.seed+.18*Math.sin(s.t*.46+s.phase)
    const dive=calm*(.5+.5*Math.cos(cycle))**8
    const rise=calm*(.5+.5*Math.cos(cycle-1.23))**7
    const bank=(dive-rise)*Math.cos(s.phase)
    const coast=calm*(.5+.5*Math.cos(cycle-2.39))**6
    o.yaw+=.42*bank
    o.roll+=.4*bank
    o.pitch+=.20*rise-.23*dive
    o.lift+=.14*(rise-dive)
    o.speed*=1+.09*dive+.35*rise-.12*coast
    o.beat*=1+.15*dive+.39*rise-.38*coast
    o.bend*=1+.19*rise-.32*coast
    o.fin*=1+.37*dive-.24*rise+.14*coast
  }
}
