import * as T from '../../../vendor/three/three.module.js'
import { random } from '../../sites.js'

const { sin, cos, PI } = Math
const umber = new T.Color(0x492914), copper = new T.Color(0xa75d29)
const olive = new T.Color(0x999127), amber = new T.Color(0xd6a744)
// Arc fraction and half-width profile. The last row runs into a rounded lip.
const rows = [[0,.14],[.10,.26],[.18,.40],[.27,.6],[.39,.78],[.51,.91],[.60,1],[.71,.98],[.81,.88],[.90,.72],[.958,.51],[1,0]]

export function understory(seed) {
  const rand = random(Math.imul(seed, 2654435761))
  const positions = [], colors = [], indices = [], uv = []
  const yaw = 2 * PI * rand(), drift = .012 + .022 * rand()
  const hue = rand()

  // Five older blades arch out over the gravel around two upright shoots.
  for (let i = 0; i < 7; i++) {
    const outer = i < 5
    const az = yaw + (outer ? i * 2 * PI / 5 : (i - 5) * PI + .62) + .38 * (rand() - .5)
    const start = outer ? .28 + .19 * rand() : .09 + .13 * rand()
    const bend = outer ? 1.08 + .60 * rand() : .31 + .43 * rand()
    const length = (outer ? .173 : i === 5 ? .252 : .205) + .027 * rand()
    const radius = length / bend, width = .019 + rand() * .013
    const twist = (rand() - .5) * 2.7, phase = 2 * PI * rand()
    const pigment = copper.clone().lerp(olive, .27 * hue + .73 * rand())
    if (outer) pigment.lerp(umber, .43 * rand())

    for (const [t, breadth] of rows) {
      const angle = start + bend * t
      const reach = radius * (cos(start) - cos(angle))
      const y = radius * (sin(angle) - sin(start))
      const roll = twist * t + .24 * sin(phase + 8 * t) * t
      const row = positions.length / 3
      const shade = umber.clone().lerp(pigment, T.MathUtils.smoothstep(t, .03, .65))
      const edge = breadth ? 1 : 0
      for (let side = -edge; side <= edge; side++) {
        // Rotate the cupped, puckered margins in the plane across the arc.
        const ripple = sin(phase + 14 * t + .91 * side)
        const w = side * width * breadth * (1 + .16 * ripple)
        const fold = Math.abs(w) * (.22 + .32 * ripple) * Math.min(1, 5 * t)
        const across = w * cos(roll) - fold * sin(roll)
        const lift = w * sin(roll) + fold * cos(roll)
        const r = reach - lift * cos(angle)
        positions.push(r * cos(az) - across * sin(az) + drift * t * t,
          y + lift * sin(angle), r * sin(az) + across * cos(az))
        const c = shade.clone().lerp(amber, (side ? .17 : .025) * t + .14 * t ** 5)
        c.multiplyScalar(.63 + .37 * t + .09 * ripple)
        colors.push(c.r, c.g, c.b)
        uv.push(4 * (i + 1) + side, t)
      }
      if (!t) continue
      const p = row - 3
      if (!breadth) indices.push(p, p + 1, row, p + 1, p + 2, row)
      else indices.push(p, p + 1, row, row, p + 1, row + 1,
        p + 1, p + 2, row + 2, p + 1, row + 2, row + 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
