// The institute's underwater photo descriptions give the bronze mottling
// and large eye. FAO's diagnostic account guides the two notches, ray
// counts and reach of the adult pectorals. See www.fao.org/4/t0243e/T0243E40.pdf
export default {
  id:'hake', style:'cruise', cruise:.35, burst:2.65, alert:2.9, turn:1.51,
  amplitude:.086, beat:1.32, wavelength:1.18, school:.16, bottom:1.1,
  current:.14, prey:['herring','whiting','northern-shrimp'], predators:[], rare:0,
  observation:'Watch it slow just above the seabed, tip its jaws up and accelerate into open water.',
  source:'https://www.hi.no/hi/temasider/arter/lysing',
  photo:'https://www.hi.no/hi/temasider/arter/lysing',
  rig:{
    eye:[103,17,22,21],
    mouth:[9,-4,119,-31,3],
    gill:[230,-56,49,54,59],
    movement:[.81,72,4.4]
  },
  act(s,o) {
    // A low patrol with a pause to sight upwards, a short climbing
    // pursuit and a long coast. Steer less once committed to a strike.
    const a=s.t*(.39+.085*s.seed)+s.phase
    const free=(1-s.fear)*(1-s.hunt)
    const pause=free/(1+(s.alt/1.75)**4)*(.5+.5*Math.cos(a+1.03))**4
    const dash=free*(.5+.5*Math.cos(a))**22
    const coast=free*(.5+.5*Math.cos(a-1.05))**4
    const sweep=Math.sin(.56*a+s.phase)
    o.yaw+=.28*pause*sweep-.09*coast*sweep
    o.roll-=.08*pause*sweep
    o.pitch+=.14*pause+.22*dash-.06*coast
    o.lift+=.49*dash+.61*coast-.17*pause
    o.speed*=1-.75*pause+.97*dash-.16*coast
    o.beat*=1-.68*pause+.92*dash-.57*coast
    o.bend*=1-.73*pause+.39*dash-.61*coast+.1*s.hunt
    o.fin*=1+.65*pause-.43*dash+.22*coast
  }
}
