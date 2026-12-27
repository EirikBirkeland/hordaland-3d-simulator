// Gasterosteus aculeatus, a male in breeding colours.
export default {
  id:'stickleback', style:'hover', cruise:.074, burst:.63, alert:.76, turn:4.4,
  amplitude:.072, beat:3.45, wavelength:1.15, school:.06, bottom:.13,
  current:.14, prey:[], predators:['cod','pollack','sea-trout'], rare:0,
  observation:'Watch him hang head-down, fanning with both pectoral fins, then dart from side to side.',
  source:'https://lister.artsdatabanken.no/rodlisteforarter/2021/300',
  photo:'https://doris.ffessm.fr/Especes/Gasterosteus-aculeatus-Epinoche-a-trois-epines-1449',
  rig:{
    eye:[122,24,36,35], mouth:[0,5,81,-19,-3],
    gill:[243,-70,57,40,56], movement:[1.59,67,3.6]
  },

  act(s,o){
    // A nest-tending male fans the clutch, then patrols in short zigzags.
    const cycle=s.phase+s.t*(1.12+.29*s.seed)
    const calm=(1-s.fear)*(1-s.hunt)
    const fan=calm*(.5+.5*Math.cos(cycle))**2/(1+(s.alt/.32)**4)
    const sweep=calm*(.5-.5*Math.cos(cycle))**3
    const zig=4.5*cycle
    const kick=sweep*Math.sin(zig)**4
    o.pitch+=-.35*fan+.095*sweep
    o.yaw+=.85*sweep*Math.sin(zig)+.034*fan*Math.sin(11*cycle)
    o.roll+=.16*sweep*Math.cos(zig)
    o.lift+=.053*sweep-.037*fan
    o.speed*=1-.94*fan+.98*kick
    o.beat*=1-.64*fan+.78*kick
    o.bend*=1-.82*fan+.67*kick
    o.fin*=1+fan*(.79+.19*Math.sin(15*cycle))-.18*kick
  }
}
