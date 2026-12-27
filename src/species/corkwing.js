// Territorial male. IMR describes the shallow nesting grounds and strong
// site fidelity. The timing and extent of each patrol are animation choices.
export default {
  id:'corkwing', style:'hover', cruise:.136, burst:.91, alert:1.2, turn:3.08,
  amplitude:.062, beat:2.36, wavelength:1.13, school:.036, bottom:.203,
  current:.097, prey:['brown-shrimp','rockpool-prawn','mussel'],
  predators:['cod','pollack'], rare:0,
  observation:'Watch the male fan his fins over one spot, then bank into a short patrol close to the rocks.',
  source:'https://www.hi.no/resources/klimastatus-pa-bestander/20211214_Wrasse_Corkwing_narrative.pdf',
  photo:'https://www.seawater.no/fauna/chordata/melops.html',
  rig:{
    eye:[149,42,26,25], mouth:[0,-11,81,-29,-4],
    gill:[298,-107,79,65,82], movement:[1.19,76,4.7]
  },
  act(s,o) {
    const cycle=s.t*(.76+.27*s.seed)+s.phase
    const patrol=(1-s.fear)*(1-s.hunt)/(1+(s.alt/.68)**4)
    const watch=patrol*(.5+.5*Math.cos(cycle))**2.4
    const bank=patrol*(.5+.5*Math.cos(cycle-1.88))**6
    const flick=patrol*(.5+.5*Math.cos(cycle-2.61))**13
    const side=Math.sin(.5*cycle+.3*s.phase)
    const fan=Math.sin(11.6*s.t+s.phase)
    o.yaw+=.93*bank*side+.14*watch*Math.sin(3*cycle)
    o.roll+=.28*bank*side+.021*watch*fan
    o.lift+=.071*flick-.082*watch
    o.pitch+=.19*flick-.21*watch
    o.speed*=1-.92*watch-.31*bank+.92*flick
    o.fin*=1+watch*(.79+.17*fan)+.26*bank
    o.beat*=1-.56*watch+.77*flick
    o.bend*=1-.73*watch+.46*bank+.38*flick
  }
}
