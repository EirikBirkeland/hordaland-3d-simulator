export default {
  id:'blue-whiting', style:'shoal', cruise:.36, burst:1.51, alert:3.15, turn:2.65,
  amplitude:.082, beat:2.31, wavelength:1.1, school:.89, bottom:null, current:.21,
  prey:['silvery-lightfish'], predators:['saithe','pilot-whale'], rare:0,
  observation:'Watch a fish tilt up through the shoal in two quick strokes, then spread its fins to glide.',
  source:'https://www.hi.no/hi/temasider/arter/kolmule',
  photo:'https://www.hi.no/resources/publikasjoner/rapport-fra-havforskningen/2016/rapport_nr_29-2016_sb.pdf#page=56',
  rig:{
    eye:[105,12,27,26], mouth:[7,4,119,-24,-3.5],
    gill:[226,-53,47,54,47], movement:[1.14,57,3.6]
  },
  act(s,o){
    // In midwater each fish makes small changes of depth within the shoal.
    // A second, shorter push brings the body level at the end of a climb.
    const free=(1-s.fear)*(1-s.hunt)
    const sweep=.38*s.t+.36*Math.sin(s.phase)
    const pass=(.96+.16*s.seed)*s.t+s.phase
    const lobe=a=>(.5+.5*Math.cos(a))**24
    const push=free*(lobe(pass)+.72*lobe(pass-.89))
    const coast=free*lobe(pass-1.78)
    const bank=free*Math.sin(sweep)
    o.speed*=1+.33*push-.14*coast
    o.beat*=1+.45*push-.55*coast
    o.bend*=1+.28*push-.51*coast
    o.fin*=1-.2*push+.47*coast
    o.pitch+=free*(.081*Math.cos(sweep)+.18*lobe(pass)-.089*lobe(pass-1.24))
    o.roll+=.14*bank+.08*push*Math.sin(s.phase)
    o.yaw+=.12*bank
    o.lift+=.42*bank+.1*push
  }
}
