// The Hordaland-fish plate and gadoids.js agree with Aukan's Norwegian
// cod photo record on mottling and the single chin barbel. The model's
// barbel spans nearly two eye diameters. MarLIN describes about one.
export default {
  id:'cod', style:'cruise', cruise:.31, burst:1.62, alert:2.65, turn:1.36,
  amplitude:.103, beat:1.24, wavelength:1.08, school:.23, bottom:.61,
  current:.19, prey:['herring','northern-shrimp','shore-crab'],
  predators:['harbour-seal','grey-seal','porpoise'], rare:0,
  observation:'Watch the cod slow down and tip its chin toward the seabed, then sweep away with a stronger tail beat.',
  source:'https://www.marlin.ac.uk/species/detail/2095',
  photo:'https://ksu.no/artikler/livet-under-vann/126395-torsk-gadus-morhua',

  refine(root,level,T) {
    const geometry=root.children[0].geometry
    const p=geometry.getAttribute('position'), length=root.userData.size
    // The barbel is a continuous run of rings between cheek and dorsal fin.
    // Locate the exposed tip, then follow those rings back to the jaw.
    let end=p.count
    while(end && (p.getX(end-1)<.4*length || p.getY(end-1)>-.08*length)) end--
    if(!end) return
    let start=end
    while(start && p.getX(start-1)>.4*length && p.getY(start-1)<-.038*length &&
          Math.abs(p.getZ(start-1))<.006*length) start--
    const chinX=(level==='master' ? .462 : .466)*length
    // Keep the first ring inside the shallower jaws at lower detail.
    const chinY=-.035*length
    for(let i=start;i<end;i++) {
      p.setX(i,chinX+.58*(p.getX(i)-chinX))
      p.setY(i,chinY+.58*(p.getY(i)-chinY))
    }
    geometry.computeVertexNormals()
  },

  act(s,o) {
    // A brief nose-down search interrupts a wider patrol. Shift propulsion
    // from tail to paired fins while braking, then push off and level out.
    const cycle=s.t*(.46+.19*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const near=calm/(1+(s.alt/1.2)**4)
    const dip=near*(.5+.5*Math.cos(cycle))**4
    const push=near*(.5+.5*Math.cos(cycle-1.62))**7
    const sweep=Math.sin(.47*cycle+s.phase)
    o.lift+=.14*push-.34*dip
    o.pitch+=.095*push-.29*dip
    o.speed*=1-.68*dip+.29*push
    o.yaw+=(.21*calm+.35*dip)*sweep
    o.beat*=1-.46*dip+.3*push
    o.bend*=1-.49*dip+.21*push
    o.fin*=1+.65*dip-.19*push
  }
}
