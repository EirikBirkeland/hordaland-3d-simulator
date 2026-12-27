import {Color} from '../../../vendor/three/three.module.js'

// Swatches are sRGB. Interpolate the albedos and apply the baked occlusion
// in linear light. The smaller mineral detail lives on the material.
const mica = new Color(0x656664), feldspar = new Color(0xa09b90)
const shingle = new Color(0x938166), wrack = new Color(0x514c38)
const graphite = new Color(0x56565a), quartz = new Color(0xb7ad9c)
const heath = new Color(0x435633), grass = new Color(0x7e9049)
const bracken = new Color(0x9b8048)

function smooth(a,b,x) {
 const t = Math.max(0,Math.min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}

function sample(i,j) {
 let h = Math.imul(i,0x1f123bb5) ^ Math.imul(j,0x5f356495)
 h = Math.imul(h ^ h>>>16,0x7feb352d)
 h = Math.imul(h ^ h>>>15,0x846ca68b)
 return ((h ^ h>>>16) >>> 0) / 4294967296
}

function patch(x,z) {
 const i = Math.floor(x), j = Math.floor(z)
 const u = smooth(0,1,x-i), v = smooth(0,1,z-j)
 const a = sample(i,j), b = sample(i,j+1)
 return (a+(sample(i+1,j)-a)*u)*(1-v) + (b+(sample(i+1,j+1)-b)*u)*v
}

// These fields vary across several 2 m grid cells. Keep them continuous
// in world space so neighbouring terrain tiles share the same edge colour.
export function pigment(x,y,z,nx,ny,nz,shade,out) {
 // Match the broad strike and dip of the submerged gneiss in surface/bed.
 const along = .45*x+.893*z, across = .405*x+.891*y-.204*z
 const stone = patch(along*.036,across*.135)
 const fleck = patch(.163*x-.092*z,.092*x+.163*z+.11*y)
 out.lerpColors(mica,feldspar,.67*stone+.33*fleck)

 // Sorted gravel on gentle shelves and the dark, wet fringe. The material
 // adds the sharper, wave-worn edge above the waterline.
 if (y < 1.8) {
  const level = y+.28*(fleck-.5)
  const flat = smooth(.69,.97,ny)
  const tide = smooth(-2.3,-.35,level)*(1-smooth(.45,1.62,level))
  out.lerp(shingle,flat*(1-smooth(-1.2,1.6,level)))
  out.lerp(wrack,tide*(.72+.24*stone))
 }

 if (y > .37) {
  // Hard pale lenses run along the bedding. The lower, damp joints
  // retain a colder graphite cast. Leave the submerged palette intact.
  const band = patch(.012*along+.35*fleck,.056*across+.28*stone)
  const quartzite = smooth(.11,.92,.48*stone+.34*band+.18*fleck)
  const dryRock = smooth(.37,2.1,y)
  out.lerp(graphite,dryRock)
  out.lerp(quartz,quartzite*dryRock)
 }

 if (y > .37 && ny > .46) {
  // Roots take hold above the splash zone and in sheltered pockets.
  // Bare slabs break through the turf on steep and exposed ground.
  const hollow = patch(.023*along+.08*stone,.031*across-.015*y+7)
  const soil = patch(.082*x+.038*z+3,.082*z-.038*x)
  const shelter = .54*hollow+.32*soil+.14*fleck
  const cover = smooth(.71,.94,ny+.37*(shelter-.5))
              * smooth(1.15,4.7,y+2.2*(shelter-.5))
  // Larger sweeps of grass on the open shoulders, darker heath and
  // bracken where the slope dries out and the soil thins.
  const pasture = patch(.009*x+.005*z+.38*soil,.009*z-.005*x+.36*hollow)
  const dry = .42*pasture+.31*soil+.27*(1-hollow)+.15*nz-.08*nx-.27*(1-shade)
  out.lerp(heath,cover)
  out.lerp(grass,cover*smooth(.23,.85,dry+.053*ny))
  out.lerp(bracken,cover*.57*smooth(.65,.91,dry))
 }
 return out.multiplyScalar(shade*(.87+.26*fleck))
}
