// A rock-pool perch followed by a short feeding excursion. The duration
// and angles of each move are animation choices.
export default {
  id:'shanny',style:'hover',cruise:.078,burst:.63,alert:.85,turn:4.38,
  amplitude:.093,beat:3.31,wavelength:.83,school:0,bottom:.027,
  current:.032,prey:['mussel','shore-crab'],predators:['cod','pollack'],rare:0,
  observation:'Watch the shanny prop itself up on spread fins, dart forward and dip its head to pick at the rock.',
  source:'https://lister.artsdatabanken.no/rodlisteforarter/2021/11871',
  photo:'https://doris.ffessm.fr/Especes/Lipophrys-pholis-Mordocet-2695',
  rig:{
    eye:[94,62,28,28],mouth:[2,-18,90,-44,-4],
    gill:[233,-65,52,57,77],movement:[1.51,71,3.8]
  },
  act(s,o) {
    const {sin,cos}=Math
    const phase=s.phase+s.t*(.94+.33*s.seed)+.24*sin(.64*s.t)
    const near=(1-s.fear)*(1-s.hunt)/(1+(s.alt/.17)**4)
    const look=(.5+.5*cos(phase+1.16))**5
    const hop=(.5+.5*cos(phase))**21
    const peck=(.5+.5*cos(phase-.97))**33
    const perched=near*(1-hop)
    const side=sin(.5*phase+s.phase)
    o.speed*=1-.935*perched+.99*near*hop
    o.beat*=1-.73*perched+.67*near*hop
    o.bend*=1-.84*perched+.39*near*hop
    o.fin*=1+perched*(.53+.085*sin(14*s.t))-.29*near*hop
    o.pitch+=near*(.095+.119*look-.31*peck)
    o.lift+=near*(.034*hop-.01*peck)
    o.roll+=near*side*(.09*look+.16*hop)
    o.yaw+=near*(.92*side*look-.21*side*peck+.08*sin(3*phase))
  }
}
