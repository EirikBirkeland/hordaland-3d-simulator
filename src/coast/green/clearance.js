import {source} from '../village/plan.js'

// Footprints are oriented rectangles with rounded margins. A road segment
// uses the same distance test with zero depth and a half-road margin.
export function clearance(ctx) {
  const cells = new Map()
  const cell = n => Math.floor(n / 16)
  function add(x, z, u, v, c, s, margin, tallOnly = false) {
    const shape = {x, z, u, v, c, s, margin, tallOnly}
    const dx = u * Math.abs(c) + v * Math.abs(s) + margin
    const dz = u * Math.abs(s) + v * Math.abs(c) + margin
    for (let j = cell(z - dz); j <= cell(z + dz); j++) {
      for (let i = cell(x - dx); i <= cell(x + dx); i++) {
        const key = j * 65536 + i
        const list = cells.get(key)
        if (list) list.push(shape)
        else cells.set(key, [shape])
      }
    }
  }

  function box({x, z, w, d, yaw = 0}, margin) {
    add(x, z, w / 2, d / 2, Math.cos(yaw), -Math.sin(yaw), margin)
  }
  function segment(x, z, X, Z, margin, tallOnly) {
    const length = Math.hypot(X - x, Z - z)
    if (length) add((x + X) / 2, (z + Z) / 2, length / 2, 0,
      (X - x) / length, (Z - z) / length, margin, tallOnly)
  }

  // Ferry forecourt and the sloping approach to the wreck pier.
  add(356.5, 126, 41.5, 35, 1, 0, 0)
  add(54.5, -446, 14.5, 25, 1, 0, 0)
  // Keep the ridge view and the overhead cable route open above low cover.
  add(-15, -323, 9, 9, 1, 0, 0, true)
  for (const way of source) {
    if (way?.tags?.power!=='minor_line') continue
    for (let i=1; i<way.points.length; i++) {
      segment(...way.points[i-1],...way.points[i],5,true)
    }
  }
  for (const site of ctx.village?.sites ?? []) box(site, site.kind === 'boathouse' ? 2 : 1)
  for (const block of ctx.blocks ?? []) box(block, .2)
  for (const deck of ctx.decks ?? []) box(deck, .65)
  for (const {points, w, kind} of ctx.village?.roads ?? []) {
    if (kind === 'proposed') continue
    for (let i = 1; i < points.length; i++) {
      segment(...points[i - 1], ...points[i], w / 2 + (kind==='primary'?3.9:.6))
    }
  }
  for (const {x, z, heading = 0} of ctx.spots ?? []) {
    const a = heading * Math.PI / 180
    segment(x, z, x + 8 * Math.sin(a), z - 8 * Math.cos(a), 4)
  }

  return function blocked(x, z, radius = 0) {
    for (let j = cell(z - radius); j <= cell(z + radius); j++) {
      for (let i = cell(x - radius); i <= cell(x + radius); i++) {
        const list = cells.get(j * 65536 + i)
        if (!list) continue
        for (const b of list) {
          if (b.tallOnly && radius <= 1) continue
          const dx = x - b.x, dz = z - b.z
          const u = Math.max(0, Math.abs(dx * b.c + dz * b.s) - b.u)
          const v = Math.max(0, Math.abs(dz * b.c - dx * b.s) - b.v)
          if (u * u + v * v <= (b.margin + radius) ** 2) return true
        }
      }
    }
    return false
  }
}
