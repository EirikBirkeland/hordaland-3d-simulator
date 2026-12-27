// Linear light multipliers. Use the original depth-based day value so
// cloud shadows leave the diver's lamp and deep-water glow alone.
export function lightTransfer({cover=0,occlusion=0,rain=0,roughness=0,flash=0},day=1){
 const light=day*(2-day)
 // A cloud passing over the sun cuts shafts more than diffuse skylight.
 // Lightning is mostly diffuse, with just a little light in the shafts.
 const sun=(1-.87*occlusion)*(1-.13*cover-.08*rain-.07*roughness)
 return {
  direct:1+light*(sun-1+.10*flash),
  ambient:1+light*(.58*flash-.26*cover-.06*occlusion-.14*rain-.065*roughness**4),
  blue:1+light*(.08*cover+.02*rain+.024*flash),
  // Spray and bubbles shorten the attenuation length near the surface.
  visibility:1-day*day*(.27*rain+.09*roughness)
 }
}
