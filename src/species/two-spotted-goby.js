// Pomatoschistus flavescens, a planktivore that shoals above kelp.
export default {
  id:'two-spotted-goby', style:'shoal', cruise:.081, burst:.51, alert:1.08, turn:4.85,
  amplitude:.075, beat:4.25, wavelength:.93, school:.83, bottom:null,
  current:.21, prey:[], predators:['cod','pollack','saithe','sea-trout'], rare:0,
  observation:'Watch for the little pauses in midwater as each fish picks out a speck of plankton, then darts after it.',
  source:'https://www.museumstavanger.no/uploads/arbok/2019-2015/2019-RUDOLF-SVENSEN.-Norske-kutlinger.pdf#page=7',
  photo:'https://www.britishmarinelifepictures.co.uk/gobiusculus-flavescens',
  rig:{
    eye:[101,24,36,34],
    mouth:[0,6,96,-23,-4],
    gill:[215,-53,44,41,55],
    movement:[1.75,76,3.4]
  },
  act(s,o) {
    // The pectorals hold station. A short, slightly upward snap follows
    // the turn, with a second smaller pulse to rejoin the passing shoal.
    const calm=(1-s.fear)*(1-s.hunt)
    const cycle=s.t*(1.56+.61*s.seed)+s.phase+.33*Math.sin(.88*s.t+s.phase)
    const hold=(.5+.5*Math.cos(cycle+1.43))**2
    const snap=(.5+.5*Math.cos(cycle))**17
    const reach=(.5+.5*Math.cos(cycle-1.33))**6
    const turn=Math.sin(.85*s.t+s.phase)*hold
    const push=1.06*snap+.36*reach
    o.yaw+=.54*calm*turn
    o.roll+=.12*calm*turn
    o.pitch+=calm*(.07*hold+.26*snap-.15*reach)
    o.lift+=.039*calm*(snap-reach)
    o.speed*=1+calm*(push-.91*hold)
    o.beat*=1+calm*(.68*push-.61*hold)
    o.bend*=1+calm*(.47*push-.82*hold)
    o.fin*=1+calm*(hold*(.65+.16*Math.sin(s.t*19+s.phase))-.21*snap)
  }
}
