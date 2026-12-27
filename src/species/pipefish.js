export default {
  id:'pipefish', style:'hover', cruise:.074, burst:.33, alert:1.04, turn:.88,
  amplitude:.028, beat:1.15, wavelength:1.12, school:0, bottom:.65,
  current:.32, prey:[], predators:[], rare:0,
  rig:{
    eye:[46,3.5,4.5,4.25],
    mouth:[0,2.3,7,.45,-.28],
    gill:[80,-7.5,8,6,8.8],
    movement:[1.13,94,.52]
  },
  observation:'Watch the long snout dip as the fish drifts among the fronds, then flick up for a mouthful of plankton.',
  source:'https://www.hi.no/en/hi/temasider/species/snake-pipefish',
  photo:'https://www.asturnatura.com/especie/entelurus-aequoreus',

  act(s,o) {
    // Hold the trunk almost still while the dorsal fin works. Small prey
    // are taken with a quick upward pivot after a slower head-down drift.
    const phase=s.phase+s.t*(.77+.27*s.seed)
    const free=(1-s.fear)*(1-s.hunt)
    const drift=free*(.5+.5*Math.cos(phase+1.12))**2
    const snap=free*(.5+.5*Math.cos(phase))**76
    const sway=Math.sin(s.phase+1.41*phase)
    o.speed*=1-.84*drift+.82*snap
    o.lift+=.082*free*sway-.042*drift
    o.pitch+=.075*free*sway-.31*drift+.35*snap
    o.yaw+=.24*drift*Math.sin(phase*2.3+s.seed)
    o.roll+=.087*free*Math.cos(phase*1.41+s.phase)
    o.bend*=1-.62*drift+.56*s.fear
    o.beat*=1-.38*drift+.32*snap
    o.fin*=1+.47*drift+.31*snap
  }
}
