// The Blålange plate and cold.js match the short chin barbel and long second
// dorsal in the Icelandic specimen notes at hafogvatn.is/is/sjavardyr/blalanga.
// Only photo descriptions were accessible for that fish and IMR's seabed views.
// Keep the master fin bands. On coarser meshes the pale rim spreads across
// much of the web and obscures the dark band in the species description.
// https://www.fishbase.org/summary/1383
export default {
  id:'blue-ling', style:'cruise', cruise:.36, burst:1.68, alert:2.9, turn:1.08,
  amplitude:.122, beat:.93, wavelength:.89, school:.06, bottom:.68, current:.16,
  prey:['greater-argentine','glacier-lanternfish','northern-shrimp'],
  predators:[], rare:2,
  observation:'Watch the blue ling hover just off the bottom, then beat its tail hard to rise and glide away.',
  source:'https://www.hi.no/en/hi/temasider/species/blue-ling',
  photo:'https://www.hi.no/hi/temasider/arter/blalange',

  refine(root,level,T) {
    if(level==='master') return
    const {position:p,color:c}=root.children[0].geometry.attributes
    const length=root.userData.size
    // The last point beyond the peduncle ends the last caudal ray.
    // Walk back along the ray tips to the start of the second dorsal.
    const rows=level==='high'?4:level==='medium'?3:2
    let i=p.count-1
    while(i>=0 && p.getX(i)>-.46*length) i--
    const band=new T.Color(0x242831), rim=new T.Color()
    for(;i>=rows && p.getX(i)<.175*length;i-=rows) {
      // Estimate the fraction of dark web inside each coarse outer cell.
      const dark=.76-.42*T.MathUtils.smoothstep(p.getX(i)/length,-.38,-.22)
      rim.fromBufferAttribute(c,i).lerp(band,dark*(5-rows)/3)
      c.setXYZ(i,rim.r,rim.g,rim.b)
    }
  },

  act(s,o) {
    // Model a benthopelagic patrol. A short climb clears the seabed,
    // then the long body straightens into a slower descending glide.
    const t=s.t*(.34+.09*s.seed)+s.phase
    const free=(1-s.hunt)*(1-s.fear)
    const hover=free*(.5+.5*Math.cos(t+1.65))**5/(1+(s.alt/1.05)**4)
    const rise=free*(.5+.5*Math.cos(t))**8
    const bank=free*(.5+.5*Math.cos(t-1.45))**4
    const glide=free*(.5+.5*Math.cos(t-2.75))**2
    const side=Math.sin(.5*t+s.phase)
    // Damp the engine's vertical sway so a hovering fish stays level.
    const sway=Math.min(.25,.27*s.size)*Math.sin(s.phase+.75*s.t)
    o.lift+=.41*rise+.47*bank-.11*glide-.18*hover-.82*free*sway
    o.pitch+=.12*rise-.05*glide+.08*hover
    o.yaw+=.33*bank*side
    o.roll-=.13*bank*side
    o.speed*=1+.53*rise-.29*glide-.81*hover
    o.beat*=1+.37*rise-.41*glide-.64*hover
    o.bend*=1+.25*rise-.38*glide-.56*hover+.16*s.hunt
    o.fin*=1+.41*bank+.22*glide-.23*rise+.75*hover
  }
}
