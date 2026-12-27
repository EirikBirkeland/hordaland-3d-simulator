// The shallow-water gunnel rests under weed and wriggles from cover.
// https://cybrary.fomb.org/fgom/Pholis_gunnellus.htm
export default {
  id:'butterfish',style:'eel',cruise:.085,burst:.71,alert:.78,turn:3.18,
  amplitude:.102,beat:1.66,wavelength:.65,school:0,bottom:.042,
  current:.052,prey:['brown-shrimp'],predators:['cod','pollack'],rare:0,
  observation:'Watch the butterfish lift its chin, wriggle forward in a short burst and settle close to the rocks.',
  source:'https://snl.no/tangsprell',
  photo:'https://www.seawater.no/fauna/chordata/gunnellus.html',
  rig:{
    eye:[44,21,10.6,10.1],mouth:[2,4,34,-13,-2],
    gill:[114,-33,30,27,25],movement:[1.24,78,2.2]
  },

  act(s,o){
    const phase=s.t*(.85+.39*s.seed)+s.phase
    const free=(1-s.fear)*(1-s.hunt)
    const pulse=offset=>(.5+.5*Math.cos(phase+offset))**9
    const dash=pulse(0),peek=pulse(.86)
    const cover=free/(1+(s.alt/.16)**4)
    const still=cover*(1-dash)
    o.speed*=1-.91*still+.97*cover*dash
    o.beat*=1-.79*still+.74*cover*dash+.22*s.fear
    o.bend*=1-.84*still+.61*cover*dash+.15*s.fear
    o.pitch+=cover*(.16*peek-.09*pulse(-.74))
    o.lift+=cover*(.042*dash-.028*pulse(-.67))
    o.yaw+=cover*(.41*peek+.58*dash)*Math.sin(phase*1.5+s.phase)
    o.roll+=cover*.15*dash*Math.sin(phase*7)
    o.fin*=1+.34*still-.38*cover*dash
  }
}
