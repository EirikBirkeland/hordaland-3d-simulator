// Hordaland-fish and eels.js show the dark first dorsal spot and three free
// rays per side described by Seawater.no. Only photo descriptions were
// accessible. Keep these details and square up the arched second dorsal.
export default {
  id:'gurnard', style:'hover', cruise:.16, burst:1.12, alert:1.55, turn:1.67,
  amplitude:.089, beat:1.63, wavelength:1.02, school:.12, bottom:.061,
  current:.09, prey:['brown-shrimp','shore-crab'], predators:[], rare:0,
  observation:'Watch for short, rocking steps near the sand, then a few tail beats and a glide above the bottom.',
  source:'https://www.ices.dk/about-ICES/projects/EU-RFP/EU%20Repository/ICES%20FIshMap/ICES%20FishMap%20species%20factsheet-greygurnard.pdf',
  photo:'https://www.seawater.no/fauna/chordata/gurnardus.html',

  refine(root,level,T) {
    const geometry=root.children[0].geometry
    const p=geometry.getAttribute('position'), length=root.userData.size
    // The soft dorsal starts 453 thousandths back from the nose.
    // Each row runs from base to tip. The next fin lies under the belly.
    let start=0
    while(start<p.count && (Math.abs(p.getX(start)/length-.047)>.00001 ||
          p.getY(start)<.075*length || Math.abs(p.getZ(start))>.002*length)) start++
    if(start===p.count) return
    let end=start
    while(end<p.count && p.getY(end)>0) end++
    let stride=1
    while(start+stride<end && p.getY(start+stride)>p.getY(start+stride-1)) stride++
    if(stride<2 || end-start<=stride || (end-start)%stride) return
    for(let i=start;i<end;i+=stride) {
      const t=(i-start)/(end-start-stride)
      const extension=.014*length*(2*t-1)**2
      for(let j=1;j<stride;j++) {
        p.setY(i+j,p.getY(i+j)+extension*j/(stride-1))
      }
    }
    geometry.computeVertexNormals()
  },

  act(s,o) {
    // Alternate sensory-ray foraging with a short swim and glide.
    const phase=s.t*(.46+.14*s.seed)+s.phase
    const calm=(1-s.fear)*(1-s.hunt)
    const glide=(.5+.5*Math.cos(phase))**4
    const launch=(.5+.5*Math.cos(phase+.83))**12
    const walk=calm*(1-glide)/(1+(s.alt/.22)**4)
    const step=s.t*(4.1+1.8*s.seed)+s.phase
    o.roll+=.067*walk*Math.sin(step)
    o.yaw+=walk*(.27*Math.sin(phase*1.5)+.076*Math.sin(step+.53))
    o.pitch+=calm*(.16*launch-.17*glide*Math.sin(phase))-.044*walk
    o.lift+=.19*calm*glide
    o.speed*=1-walk*(.77+.13*Math.cos(2*step))+.63*calm*launch
    o.beat*=1-.67*walk+calm*(.68*launch-.45*glide)
    o.bend*=1-.74*walk+calm*(.56*launch-.53*glide)
    o.fin*=1+.46*walk*(1+.39*Math.sin(step))+.25*calm*glide
  }
}
