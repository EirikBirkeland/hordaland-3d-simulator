import { MathUtils } from '../../../vendor/three/three.module.js'

const { abs, sin, floor } = Math
const { smoothstep } = MathUtils

// A short S-shaped buckle. Each cell has a different centre and depth.
// Both displacement and slope vanish before the next cell starts.
function crease(x, phase) {
  const cell = floor(x)
  const seed = phase + 2.38*cell
  const r = (x - cell - 0.5 - 0.078*sin(seed)) / 0.41
  if (abs(r) >= 1) return 0
  return 3.49*r*(1-r*r)**2 * sin(1.73*seed)
}

// Sample in growth coordinates so the large folds stay put as detail
// changes. Width is the local half-span, w points across the blade.
export function foldBlade(q, w, n, color, u, t, seed, width, kind, master = false) {
  const sugar = kind === 'sugar-kelp', wing = kind === 'winged-kelp'
  const radius = abs(u)
  const free = smoothstep(radius, wing ? 0.066 : sugar ? 0.12 : 0, sugar ? 0.75 : 0.91)
  const release = smoothstep(t, 0.04, sugar || wing ? 0.16 : 0.24)
  if (!free || !release || !width) return

  // Each flexible margin buckles independently. Bend each crease inwards
  // from the edge, fading out across the stiff central band and torn tip.
  const phase = seed + (u > 0 ? 2.16 : -1.41)
  const cycles = sugar ? 8.6 : wing ? 6.7 : 3.8
  const along = cycles*t + 0.31*phase + 0.09*sin(13*t + phase)
  const slant = (1-radius)*(0.21 + 0.14*sin(8*t + phase))
  const fold = crease(along + slant, phase)
  const envelope = free*release*(1 - 0.71*smoothstep(t, 0.79, 1))
  const depth = kind === 'forest-kelp' ? 0.19 : sugar ? 0.15 : 0.13

  // Finer wrinkles fan out around the larger folds. Only the master grid
  // has enough rows to resolve both sides of these narrow undulations.
  const fine = master ? crease(4.07*along + 4.9*slant + 0.11*sin(13*u + 21*t), 2*phase) : 0
  const height = depth*fold + (0.016 + 0.019*abs(fold))*fine
  q.addScaledVector(n, width*envelope*height)
  // Draw the margin in as the sheet rises or falls out of plane.
  q.addScaledVector(w, -width*envelope*u*0.039*fold*fold)
  color.multiplyScalar(1 - envelope*(0.085*fold*fold + 0.043*fine*fine))
}
