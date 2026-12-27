export default {
  id:'greater-weever', style:'hover', cruise:.132, burst:1.29, alert:1.07, turn:2.66,
  amplitude:.105, beat:2.38, wavelength:.97, school:0, bottom:.046, current:.042,
  prey:['brown-shrimp','striped-shrimp','sprat'], predators:[], rare:0,
  source:'https://snl.no/fjesing',
  photo:'https://artsdatabanken.no/arter/takson/26556',
  observation:'Watch for a long pause with the eyes tilted up, then a quick rise from the sand and a slow return.',
  rig:{
    eye:[98,48,22,20], mouth:[9,25,134,-40,-9],
    gill:[217,-58,45,52,54], movement:[.93,84,4.4]
  },
  act(s,o){
    // The head rises before the tail drives the fish up after passing prey.
    // On return the pectorals brake, then a brief shimmy settles the belly.
    const a=s.phase+s.t*(.41+.14*s.seed)
    const pulse=(offset,k)=>Math.exp(k*(Math.cos(a-offset)-1))
    const calm=(1-s.hunt)*(1-s.fear), near=calm/(1+(s.alt/.31)**4)
    const ready=near*pulse(-.33,18), snap=calm*pulse(0,71)
    const sink=calm*pulse(.72,6), settle=near*pulse(1.41,20)
    const tremor=Math.sin(18*s.t+s.phase)*settle
    o.pitch+=.058*near+.15*ready+.26*snap-.19*sink+.10*s.hunt
    o.lift+=.14*snap+.061*sink-.066*near+.067*s.hunt
    o.yaw+=.19*Math.sin(a*.81)*ready+.09*tremor
    o.roll+=.086*tremor
    o.speed*=1-.94*near+(.78+.87*near)*snap+.57*sink
    o.bend*=1-.84*near+(.97+.66*near)*snap+.29*settle
    o.beat*=1-.83*near+(.97+.7*near)*snap+.92*settle
    o.fin*=1-.62*near+.42*ready+.85*sink+.39*settle
  }
}
