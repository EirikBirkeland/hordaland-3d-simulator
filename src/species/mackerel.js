// The Hordaland-fish plate and pelagic.js match the DORIS photo captions
// on the barred back, plain belly and five finlets above and below.
// FishBase places the anal origin opposite the second dorsal. The model
// starts it 2–3% of a body length too far aft.
// https://www.fishbase.se/Fieldguide/FieldGuideSummary.php?c_code=246&genusname=Scomber&speciesname=scombrus
export default {
  id:'mackerel', style:'shoal', cruise:.79, burst:2.65, alert:3.4, turn:2.45,
  amplitude:.088, beat:3.16, wavelength:1.26, school:.96, bottom:null,
  current:.08, prey:['herring'], predators:['orca','grey-seal','harbour-seal'], rare:1,
  observation:'Watch for a flash of silver as a mackerel banks, then follow its quick tail beats as it accelerates.',
  source:'https://www.hi.no/en/hi/temasider/species/mackerel',
  photo:'https://doris.ffessm.fr/Especes/Scomber-scombrus-Maquereau-commun-4278',

  refine(root,level,T) {
    // Median fins follow the caudal fin even on the single master mesh.
    const geometry=root.children.at(-1).geometry
    const p=geometry.getAttribute('position'), n=geometry.getAttribute('normal')
    const length=root.userData.size
    let i=p.count-1
    while(i>=0 && p.getX(i)>-.49*length) i--
    if(i<0) return
    // Slide the leading rays along the belly slope, keeping the first
    // finlet fixed. Apply the inverse transpose to the authored normals.
    const stretch=level==='master' ? .022/.09 : .026/.087
    const normal=new T.Vector3()
    for(;i<p.count;i++) {
      const x=p.getX(i), y=p.getY(i)
      if(y>=0 || x<=-.164*length || x>=-.05*length) continue
      const shift=(x+.164*length)*stretch
      p.setXY(i,x+shift,y-.19*shift)
      normal.fromBufferAttribute(n,i)
      normal.x=(normal.x+.19*stretch*normal.y)/(1+stretch)
      normal.normalize()
      n.setXYZ(i,normal.x,normal.y,normal.z)
    }
  },

  act(s,o) {
    // Short alternating banks and a few faster strokes on each exit.
    // Keep the tail working through the turn and straighten in pursuit.
    const phase=s.t*(.88+.12*s.seed)+s.phase
    const cruise=(1-s.fear)*(1-s.hunt)
    const bank=Math.sin(phase)**7*cruise
    const exit=Math.sin(phase-.64)**8*cruise
    o.yaw+=.32*bank
    o.roll+=.34*bank
    o.speed*=1+.27*exit-.065*Math.abs(bank)
    o.beat*=1+.24*exit+.14*s.hunt
    o.bend*=1+.13*Math.abs(bank)
    o.fin*=1+.4*Math.abs(bank)-.29*exit
  }
}
