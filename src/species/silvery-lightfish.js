// The Hordaland-fish plate and twilight.js have the large eyes and bright
// flanks described for Thorvaldsen's adult specimen in IMR Fig. 1. Only
// the photo description was available. Keep the belly lights and soften
// the gold iris toward the specimen's silver, especially at lower detail.
export default {
  id:'silvery-lightfish', style:'shoal', cruise:.062, burst:.38,
  alert:.85, turn:3.7, amplitude:.087, beat:4.2, wavelength:1.04,
  school:.84, bottom:null, current:.63, rare:0,
  prey:[], predators:['saithe','haddock','pollack'],
  observation:'Follow one fish through the shoal. Watch it change depth in short steps and ease its tail between them.',
  source:'https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2019.00787/full',
  photo:'https://www.hi.no/templates/reporteditor/report-pdf?id=29084&nc=5164753553#page=5',

  refine(root,level,T) {
    const {position:p,color:c}=root.children[0].geometry.attributes
    const length=root.userData.size
    for(let i=0;i<p.count;i++) {
      const x=(p.getX(i)/length-.365)/.054
      if(Math.abs(x)>1.01) continue
      const y=(p.getY(i)/length-.025)/.053
      const r2=x*x+y*y
      if(r2<.36 || r2>1.02) continue
      const red=c.getX(i), green=c.getY(i), blue=c.getZ(i)
      const warmth=Math.min(red,green)-blue
      const light=.2126*red+.7152*green+.0722*blue
      if(warmth<=.12*light) continue
      const mix=.8*Math.min(1,(warmth/light-.12)*6)
      c.setXYZ(i,red+mix*(light-red),green+mix*(light-green),blue+mix*(light-blue))
    }
    c.needsUpdate=true
  },

  act(s,o) {
    // Several short swims in the same vertical direction, each followed
    // by a pause, compress the longer migrations observed in Masfjorden.
    const cycle=s.t*(1.46+.39*s.seed)+s.phase
    const stroke=(.5+.5*Math.cos(cycle))**3
    const calm=(1-s.fear)*(1-s.hunt)
    const step=calm*stroke*Math.sin(cycle/6+s.phase)
    o.lift+=.055*step
    o.pitch+=.29*step
    o.speed*=1+calm*(1.45*stroke-.76)
    o.beat*=1+calm*(1.03*stroke-.67)
    o.bend*=1+calm*(1.1*stroke-.79)
    o.fin*=1+calm*(.28-.42*stroke)
  }
}
