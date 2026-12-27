// Hordaland-fish.jpg and wrasse.js retain the rounded green, spotted body
// described in the Institute of Marine Research kelp photo record. Only
// the description was available. Newfoundland's profile describes six
// pairs of pads inside a circular lip. The simpler meshes had a convex disc.
export default {
  id:'lumpsucker', style:'hover', cruise:.15, burst:.81, alert:1.06, turn:1.84,
  amplitude:.068, beat:1.62, wavelength:1.21, school:0, bottom:.24,
  current:.045, prey:['moon-jelly','lions-mane'], predators:['grey-seal'], rare:1,
  observation:'Watch the lumpsucker pause near the bottom, then fan its fins and rise in a short burst.',
  source:'https://www.gov.nl.ca/fisheries/files/research-development-fdp-pdf-lumpfish.pdf',
  photo:'https://www.hi.no/hi/nyheter/2025/november/rognkjeks-lavere-kvoterad-for-ra-rogn',

  refine(root,level,T) {
    const mesh=root.children[0].geometry
    const p=mesh.getAttribute('position'), c=mesh.getAttribute('color')
    const unit=root.userData.size/100
    const rim=new T.Color(0xa7ae86), face=new T.Color(0x424e42)
    const matches=(i,tint)=>(c.getX(i)-tint.r)**2+(c.getY(i)-tint.g)**2+(c.getZ(i)-tint.b)**2<1e-9
    for(let i=0;i<p.count;i++) {
      const y=p.getY(i)/unit
      if(y> -20.2) continue
      const x=p.getX(i)/unit, z=p.getZ(i)/unit
      if(level==='master') {
        // Shape the two inner rings into paired pads, leaving the lip clear.
        const u=(x-15.6)/9.55, v=z/8.55, r=Math.hypot(u,v)
        if(y< -22 && r>.35 && r<.61) {
          const pad=Math.sin(6*Math.atan2(v,u))**4
          p.setY(i,(y-.64*pad)*unit)
        }
      } else {
        // Reverse the dome of the two small ovals under the belly.
        const r=Math.hypot((x-16)/9.2,z/8.2)
        if(matches(i,rim) && (y< -20.4 || level==='low')) {
          const scale=r>.1 ? .83/r : 1
          p.setXYZ(i,(16+(x-16)*scale)*unit,(r>.1 ? -23.36 : -21.77)*unit,z*scale*unit)
        } else if(matches(i,face)) {
          p.setY(i,(-21.86-1.64*r+.47*(y+22.7))*unit)
        }
      }
    }
    mesh.computeVertexNormals()
  },

  act(s,o) {
    const cycle=s.t*(.36+.12*s.seed)+s.phase
    const free=(1-s.fear)*(1-s.hunt)
    const low=free/(1+(s.alt/.48)**6)
    const rest=low*(.5+.5*Math.tanh(4*Math.cos(cycle)))
    const push=free*(.5+.5*Math.cos(cycle-2.12))**12
    const coast=free*(.5+.5*Math.cos(cycle-2.87))**5
    o.lift+=.26*coast+.14*push-.033*rest
    o.pitch+=.25*push-.095*coast
    o.yaw+=.38*coast*Math.sin(s.phase+.48*cycle)
    o.speed*=1-.93*rest+.81*push
    o.beat*=1-.78*rest+.46*push
    o.bend*=1-.83*rest+.56*push-.18*coast
    o.fin*=1-.64*rest+.79*push+.22*coast
  }
}
