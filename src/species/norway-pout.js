export default {
  id:'norway-pout', style:'shoal', cruise:.216, burst:1.09, alert:1.85, turn:3.68,
  amplitude:.083, beat:3.12, wavelength:1.04, school:.88, bottom:2.35,
  current:.26, prey:[], predators:['cod','saithe','whiting'], rare:0,
  observation:'Fish peel away from the school for plankton, brake with their fins and slip back into line.',
  source:'https://www.hi.no/hi/temasider/arter/oyepal',
  photo:'https://www.hi.no/hi/radgivning/kvoterad/2026/oyepal',
  rig:{
    eye:[94,11,36,35], mouth:[8,4,111,-32,-4],
    gill:[232,-61,54,53,50], movement:[1.29,56,3.4]
  },
  act(s,o) {
    // A lateral strike and recovery within a school keeping station over mud.
    const calm=(1-s.fear)*(1-s.hunt)
    const t=(1.24+.47*s.seed)*s.t+s.phase+.29*Math.sin(.52*s.t)
    const aim=Math.sin(.5*t)*calm
    const lunge=(.5-.5*Math.cos(t))**14
    const stop=(.5-.5*Math.cos(t-.54))**17
    const back=(.5-.5*Math.cos(t-1.03))**9
    const bank=Math.sin(.47*s.t+.18*s.seed)*calm
    o.yaw+=.106*bank+aim*(.58*lunge-.48*back)
    o.roll+=.12*bank+aim*(.26*lunge-.21*back)
    o.pitch+=calm*(.11*lunge-.094*stop)
    o.lift+=.135*bank+.077*lunge*calm
    o.speed*=1+calm*(.72*lunge-.53*stop+.23*back)
    o.beat*=1+calm*(.42*lunge-.58*stop+.22*back)
    o.bend*=1+calm*(.33*lunge-.55*stop+.31*back)
    o.fin*=1+calm*(.73*stop-.17*lunge)
  }
}
