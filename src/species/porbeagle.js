export default {
  id:'porbeagle', style:'shark', cruise:.97, burst:3.75, alert:3.8, turn:.94,
  amplitude:.077, beat:.93, wavelength:1.21, school:.03, bottom:null,
  current:.06, prey:['mackerel','herring','horse-mackerel'], predators:['orca'], rare:0,
  observation:'Watch the tail keep beating through a wide turn, then quicken as the shark climbs.',
  source:'https://www.hi.no/hi/temasider/arter/habrann',
  photo:'https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/porbeagle/',
  rig:{
    eye:[79,1,10.8,10.1], mouth:[68,-27,137,-30.5,-5.5],
    gill:[213,-52,43,0,69], spacing:13, movement:[.54,43,2.0]
  },
  act(s,o){
    // Slow diving circuits. The sustained beat carries through the turn,
    // with most of the extra thrust on the way back up.
    const phase=s.t*(.16+.052*s.seed)+s.phase
    const free=(1-s.fear)*(1-s.hunt)
    const turn=free*((1+Math.cos(phase))*.5)**6*Math.sin(phase*.5+s.phase)
    const ascent=free*Math.sin(phase)
    const surge=Math.max(0,ascent)**3
    o.lift-=1.54*free*Math.cos(phase)
    o.pitch+=.093*ascent
    o.yaw+=.41*turn
    o.roll-=.19*turn
    o.speed*=1+.14*surge-.06*Math.abs(turn)
    o.beat*=1+.13*ascent+.17*surge+.11*s.hunt
    o.bend*=1+.10*ascent+.16*Math.abs(turn)
    o.fin*=.77+.18*Math.abs(turn)
  }
}
