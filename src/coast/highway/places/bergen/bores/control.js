// Open tunnel. Both red lenses stay dark and the boom stands off the lane.
export function control({p,half,grade=0}){
  const site=p.local(-half-1.15,0,0).near(180)
  const steel=0xa3abad, housing=0x262b2d, white=0xf1f0e6, red=0xc32c24

  // Twin stop lamps face the approaching rider on the -Z side.
  site.rod([0,-.65,0],[0,2.62,0],.06,steel)
  site.box(0,2.54,0,.82,.45,.1,white)
  site.box(0,2.54,-.06,.77,.4,.04,housing)
  for(const x of [-.19,.19]){
    site.rod([x,2.54,-.08],[x,2.54,-.16],.155,0x15191b,10)
    site.rod([x,2.54,-.16],[x,2.54,-.17],.122,0x521e20,10)
    site.box(x,2.695,-.24,.31,.023,.22,housing,0,.12)
  }

  // The drive sits uphill or downhill of the lamps according to road grade.
  const gate=site.local(-.29,1.4*grade,1.4)
  gate.box(0,-.22,0,.64,.64,.62,0x898d89)
  gate.box(0,.61,0,.48,1.06,.42,0xe7a92c)
  gate.box(0,1.15,0,.51,.07,.45,housing)
  gate.rod([0,.99,-.32],[0,.99,-.19],.135,housing,8)
  for(let i=0;i<10;i++){
    gate.box(0,1.22+i*.46,-.295,.135,.46,.082,i%2?red:white)
  }
}
