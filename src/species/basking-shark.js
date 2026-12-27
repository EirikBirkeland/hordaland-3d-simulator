// Filter feeding by ram ventilation. Keep water moving through the mouth
// even between strokes. No pursuit target for suspended zooplankton.
export default {
  id:'basking-shark', style:'shark', cruise:.96, burst:1.82, alert:3.9, turn:.36,
  amplitude:.078, beat:.29, wavelength:1.25, school:.28, bottom:null,
  current:.14, prey:[], predators:[], rare:0,
  observation:'Follow a long feeding pass, then watch the shark bank slowly and dip back beneath the plankton layer.',
  source:'https://www.hi.no/hi/temasider/arter/brugde',
  photo:'https://exploreyourshore.ie/marine-surveys/irish-basking-shark-project/',
  rig:{
    eye:[88.3,42.7,6.8,5.9], mouth:[61,-82,102.5,-29.1,-8],
    gill:[190,-84,75,10,83], spacing:22, movement:[.18,26,2.5]
  },
  act(s,o) {
    const pass=s.t*(.132+.044*s.seed)+s.phase
    const calm=1-s.fear
    const dip=(.5-.5*Math.cos(pass))**5
    const bank=calm*dip*Math.cos(.5*pass+s.phase)
    const rise=calm*Math.sin(pass)*dip
    const stroke=calm*(.5+.5*Math.sin(3*pass+s.phase))**3
    o.lift+=calm*(.72-2.15*dip)
    o.pitch-=.11*rise
    o.yaw+=.37*bank
    o.roll-=.16*bank
    o.speed*=1+.08*stroke+.05*calm*dip
    o.beat*=1-.13*calm+.22*stroke+.12*calm*dip
    o.bend*=1-.21*calm+.23*stroke+.14*calm*dip
    o.fin*=1-.58*calm
  }
}
