export default {
 id:'kvikksolvmonsteret',style:'eel',cruise:.52,burst:4.6,alert:5.4,turn:.51,
 amplitude:.078,beat:.29,wavelength:.95,school:0,current:.13,prey:[],predators:[],rare:0,
 act(s,o){
  o.lift=.64*Math.sin(.31*s.t)
  o.roll=.12*Math.cos(.36*s.t+s.seed)
  o.bend=.83+.24*Math.sin(.46*s.t+s.seed)
 }
}
