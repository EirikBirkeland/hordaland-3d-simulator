export default {
  id:'dragonet', style:'hover', cruise:.095, burst:.86, alert:1.24, turn:3.28,
  amplitude:.093, beat:2.48, wavelength:1.07, school:0, bottom:.067,
  current:.055, prey:['brown-shrimp'], predators:['cod','anglerfish'], rare:0,
  source:'https://www.marlin.ac.uk/species/detail/2078/1000',
  photo:'https://snl.no/vanlig_fl%C3%B8yfisk',
  observation:'Watch the male lift his chin and turn broadside, then flick his tail to skim over the sand.',
  rig:{
    eye:[102,40,24,22], mouth:[0,-20,59,-27,2.2],
    gill:[203,17,43,17,59], movement:[1.09,74,3.4]
  },

  act(s,o) {
    // The male turns broadside and lifts his head, then skims off low.
    const cycle=s.t*(.69+.22*s.seed)+s.phase
    const free=(1-s.fear)*(1-s.hunt)
    const near=free/(1+(s.alt/.45)**4)
    const display=near*(.5+.5*Math.cos(cycle))**4
    const push=near*(.5+.5*Math.cos(cycle-1.94))**14
    const skim=near*(.5+.5*Math.cos(cycle-2.67))**4
    const side=Math.sin(s.phase+.49*cycle)
    o.yaw+=side*(.86*display-.56*push+.14*near)
    o.roll+=.085*side*display
    o.pitch+=display*(.19+.063*Math.cos(10*cycle))+.11*push-.103*skim
    o.lift+=.036*display+.069*push-.026*near
    o.speed*=1-.62*near-.21*display+1.06*push+.52*skim
    o.fin*=1+.82*display-.21*push
    o.beat*=1-.59*near+1.28*push
    o.bend*=1-.65*near+1.13*push
  }
}
