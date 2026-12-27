// The Laks plate and pelagic.js match Atlanterhavsparken's photo description
// for the silver sides and spotted back. Keep the narrow wrist and soften
// the deep V toward the slight fork in Michigan DNR's adult identification guide.
export default {
  id:'salmon', style:'cruise', cruise:.71, burst:2.65, alert:4.1, turn:1.24,
  amplitude:.093, beat:1.62, wavelength:1.04, school:.19, bottom:null,
  current:.12, prey:['herring'], predators:['harbour-seal','grey-seal'], rare:1,
  observation:'Follow the salmon on a level run, then watch it dip and beat its tail harder on the climb back up.',
  source:'https://link.springer.com/article/10.1007/s10641-022-01269-x',
  photo:'https://www.atlanterhavsparken.no/arter/laks',

  refine(root,level,T) {
    const mesh=level==='master' ? root.children[0] : root.getObjectByName('Fins and rays')
    const p=mesh.geometry.getAttribute('position'), length=root.userData.size
    // Extend the middle rays behind the end of the peduncle, fixing both tips.
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i), y=p.getY(i)/length
      if(x>=-.42*length) continue
      const aft=T.MathUtils.smoothstep(-x/length,.42,.45)
      const span=Math.min(1,Math.abs(y)/(y<0 ? .1053 : .108))
      p.setX(i,x-.014*length*aft*(1-span*span))
    }
    if(level==='master') mesh.geometry.computeVertexNormals()
  },

  act(s,o) {
    // Tagged adults in Norwegian fjords make irregular shallow dives.
    // Vary their spacing and depth and compress each into one visible pass.
    const run=s.t*(.23+.07*s.seed)+s.phase
    const cycle=run+.73*Math.sin(.43*run+s.phase)
    const calm=(1-s.fear)*(1-s.hunt)
    const room=s.alt*s.alt/(s.alt*s.alt+1.44)
    const effort=calm*room*(.79+.21*Math.cos(.61*run))
    const arc=.5+.5*Math.cos(cycle)
    const dip=effort*arc**5
    const climb=effort*(.5+.5*Math.cos(cycle-.64))**10
    o.lift+=.52*calm-1.85*dip
    o.pitch+=.62*effort*Math.sin(cycle)*arc**4
    o.speed*=1+.29*climb
    o.beat*=1+.44*climb-.18*dip
    o.bend*=1+.23*climb
    o.fin*=1-.34*climb
  }
}
