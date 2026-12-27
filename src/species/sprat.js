export default {
  id:'sprat', style:'shoal', cruise:.218, burst:1.01, alert:2.3, turn:4.7,
  amplitude:.078, beat:3.58, wavelength:.98, school:.99, bottom:null,
  current:.29, prey:[], predators:['cod','saithe','mackerel','pollack','porpoise'], rare:0,
  observation:'Watch one fish tip up to snatch plankton, then flick its tail to catch its neighbours.',
  source:'https://www.hi.no/hi/temasider/arter/brisling/kyst-og-fjordbrisling',
  photo:'https://theskipper.ie/wp-content/uploads/2023/11/FFSU-FC-FIN-OC-11-23-Identification-of-Sprat-and-Herring-V1.pdf',
  rig:{
    eye:[83,18,21,21], mouth:[4,16,92,-19,-5],
    gill:[207,-63,55,49,45], movement:[1.56,47,3.25]
  },
  act(s,o) {
    // A brief feeding rise breaks the school rhythm. The tail picks up
    // just after the mouth reaches its highest point.
    const calm=1-s.fear
    const time=s.t*(1.66+.64*s.seed)+s.phase+.35*Math.sin(s.t*.69)
    const rise=calm*(.5+.5*Math.cos(time))**11
    const flick=calm*(.5+.5*Math.cos(time-.79))**9
    const sweep=calm*Math.sin(.64*s.t-.27*s.seed)
    o.lift+=.067*rise+.12*sweep
    o.pitch+=.22*rise-.091*flick
    o.roll+=.16*sweep+.09*rise*Math.cos(s.phase)
    o.yaw+=.18*sweep-.09*flick*Math.cos(2*s.phase)
    o.speed*=1-.31*rise+.39*flick
    o.beat*=1-.35*rise+.5*flick
    o.bend*=1-.27*rise+.41*flick
    o.fin*=1+.55*rise-.14*flick
  }
}
