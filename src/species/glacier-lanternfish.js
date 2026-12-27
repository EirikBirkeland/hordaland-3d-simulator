// Compared the Hordaland-fish plate and silvers.js with the MASTS specimen
// photo descriptions (the images did not load). Kept the large eye, fork
// and photophore rows. Rudolf Svensen describes a dark brown back in
// https://divernet.com/scuba-news/marine-biology/quest-for-the-lanternfish/
export default {
  id:'glacier-lanternfish', style:'hover', cruise:.081, burst:.48, alert:.88, turn:3.7,
  amplitude:.092, beat:3.25, wavelength:1.08, school:.09, bottom:null,
  current:.94, prey:[], predators:['velvet-lanternshark','grenadier'], rare:0,
  observation:'Follow the row of lights as the fish drifts, beats its tail to change depth and drifts again.',
  source:'https://doi.org/10.3354/meps08174',
  photo:'https://masts.ac.uk/wp-content/uploads/2023/02/Feb23-Fisheries-session3.pdf#page=35',

  refine(root,level,T) {
    // Ease the blue-black crown of the trunk toward umber while retaining
    // scale contrast. Keep the silvery flanks, eye and tail gland clear.
    const {position:p,color:c,glow}=root.children[0].geometry.attributes
    const L=root.userData.size, smooth=T.MathUtils.smoothstep
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i)/L, y=p.getY(i)/L
      if(y<.024 || x>.34 || x<-.275 || glow.getX(i)>0) continue
      const r=c.getX(i), g=c.getY(i), b=c.getZ(i)
      const w=smooth(y,.024,.067)*(1-smooth(x,.26,.34))*
        smooth(x,-.275,-.215)*(1-smooth(g,.023,.071))*Math.max(0,b-r)
      c.setXYZ(i,r+.76*w,g-.12*w,b-.91*w)
    }
    c.needsUpdate=true
  },

  act(s,o) {
    // Compress the long pauses between vertical steps seen in Masfjorden.
    // Change the target depth during the kick and hold it through the drift.
    const t=s.phase+s.t*(.17+.07*s.seed)
    const direction=Math.cos(t), kick=direction**16
    const calm=(1-s.fear)*(1-s.hunt)
    const step=calm*kick
    o.speed*=1-.88*calm+1.71*step
    o.beat*=1-.79*calm+1.03*step
    o.bend*=1-.83*calm+1.01*step
    o.fin*=1+.26*calm-.55*step
    o.lift+=1.28*s.size*calm*Math.tanh(5*Math.sin(t))
    o.pitch+=.41*direction*step-.33*s.fear*s.alt*s.alt/(1+s.alt*s.alt)
    o.yaw+=.38*step*Math.sin(.5*t+s.phase)
  }
}
