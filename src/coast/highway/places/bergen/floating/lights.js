// Set the cadence from the floating spans and leave a gap at the H-pylon.
export function lights({frame,edge}){
 const pitch=113.25/3
 for(let s=7;s<1608;s+=pitch){
  const lamp=frame(s).local(edge(s,-1)+.38,.16,0).near(600)
  lamp.rod([0,0,0],[0,2.4,0],.081,0x858e90)
  lamp.rod([0,2.4,0],[0,9,0],.058,0xa8b0af)
  // Short, slightly upturned head faces in towards the carriageway.
  lamp.box(.34,9,0,.81,.135,.285,0x636e74,0,0,.08)
  const fittings=lamp.near(180)
  fittings.box(.44,8.929,0,.53,.034,.233,0xfff5d9,0,0,.08)
  fittings.box(0,.035,0,.31,.08,.31,0x717a7c)
  fittings.box(.079,.85,0,.017,.33,.077,0x566064)
 }
}
