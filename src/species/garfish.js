// Surface patrol with a brief aim, a fast lateral strike and a coast.
// Timing and amplitudes are animation choices.
export default {
  id:'garfish', style:'shoal', cruise:.62, burst:2.75, alert:3.5, turn:2.21,
  amplitude:.068, beat:2.31, wavelength:1.33, school:.64, bottom:null,
  current:.12, prey:['sprat','herring','stickleback'], predators:['grey-seal','porpoise'], rare:0,
  source:'https://snl.no/horngjel',
  photo:'https://fjordbaelt.dk/hornfisk/',
  observation:'Watch the beak swing to one side and the tail flick as the fish darts forward just under the surface.',
  rig:{
    eye:[210,5,12,11.6],
    mouth:[0,6,181,-4,1.5],
    gill:[268,-19,19,24,20],
    movement:[1.14,21,1.8]
  },
  act(s,o) {
    const phase=s.t*(.93+.25*s.seed)+s.phase
    const calm=1-s.fear
    const aim=calm*(.5+.5*Math.cos(phase+.69))**12
    const flick=calm*(.5+.5*Math.cos(phase))**40
    const coast=calm*(.5+.5*Math.cos(phase-1.12))**6
    const side=Math.cos(.5*phase), drive=flick*(1+.6*s.hunt)
    o.yaw+=side*(.41*drive-.11*aim)
    o.roll+=side*(.21*drive-.075*coast)
    o.lift+=calm*(.35+.14*aim-.12*coast)
    o.pitch+=.07*aim-.036*coast
    o.speed*=1-.24*aim+.61*drive-.1*coast
    o.bend*=1-.44*aim+.28*drive-.6*coast
    o.beat*=1-.27*aim+.49*drive-.55*coast
    o.fin*=1+.3*aim-.38*drive+.16*coast
  }
}
