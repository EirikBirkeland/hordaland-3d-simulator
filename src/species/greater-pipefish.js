export default {
  id:'greater-pipefish', style:'hover', cruise:.067, burst:.39, alert:1.03, turn:1.34,
  amplitude:.021, beat:1.16, wavelength:1.59, school:.026, bottom:.23, current:.19,
  prey:['rockpool-prawn'], predators:['pollack','cod','sea-trout'], rare:0,
  observation:'Watch the snout as the fish hovers. It dips slowly, flicks up at passing prey and settles again.',
  source:'https://lister.artsdatabanken.no/rodlisteforarter/2021/19672',
  photo:'https://www.atlanterhavsparken.no/arter/stor-kantnal',
  rig:{
    eye:[87,5,7.8,7.5], mouth:[0,1.5,12,-2.8,-.75],
    gill:[127,-9,11,8,10], movement:[1.34,92,.84]
  },
  act(s,o){
    // A deliberate approach, a quick upward snap, then a slow reset.
    // The rigid trunk stays almost straight as the fins hold position.
    const phase=s.phase+s.t*(.82+.37*s.seed)
    const sway=Math.sin(.63*phase+.45*Math.sin(.9*phase))
    const calm=1-s.fear
    const stalk=calm*(.5+.5*Math.cos(phase+.57))**3
    const snap=calm*(.5+.5*Math.cos(phase))**180*(.47+.53*s.hunt)
    const drift=calm*(.5-.5*Math.cos(phase))**2
    o.speed*=1-.84*stalk+1.35*snap+.26*drift
    o.pitch+=.23*drift-.36*stalk+.55*snap
    o.lift+=.055*drift-.035*stalk+.078*snap
    o.yaw+=calm*sway*(.12+.19*drift)
    o.roll+=.075*calm*Math.sin(phase+.33)
    o.bend*=1-.58*calm-.26*stalk+.28*snap
    o.beat*=1-.42*calm+.32*snap
    o.fin*=1+.47*calm+.34*stalk+.16*Math.cos(phase*5)
  }
}
