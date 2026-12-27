const { sin, cos, floor, ceil, min, max, hypot, atan2 } = Math

// Each mark is specified in blade coordinates (u, t, half-width, half-length).
// The oldest tissue carries a few larger tears and smaller nearby pinholes.
function marks(seed, broad) {
  if (broad) return [
    [-0.56, 0.642, 0.041, 0.0036],
    [ 0.43, 0.774, 0.078, 0.0096],
    [ 0.54, 0.811, 0.028, 0.0021],
    [-0.62, 0.895, 0.056, 0.0062]
  ]
  const wear = sin(seed)
  if (wear < 0.36) return []
  const u = 0.57*cos(3.1*seed), t = 0.719 + 0.113*sin(4.2*seed)
  const tears = [[u, t, 0.106+0.071*wear, 0.011+0.004*cos(5*seed)]]
  if (wear > 0.88) tears.push([0.68*u, t-0.086, 0.071, 0.0046])
  return tears
}

// Replace a small rectangle of the regular mesh with rings that follow
// the blade's own corrugations. Each ray starts at an existing grid vertex
// and ends on the ragged rim, so the patch shares every outside edge.
function perforate(hole, rows, sample, indices) {
  const { x, y, rx, ry, left, right, bottom, top, phase } = hole
  const border = []
  for (let i = left; i < right; i++) border.push([i, bottom])
  for (let j = bottom; j < top; j++) border.push([right, j])
  for (let i = right; i > left; i--) border.push([i, top])
  for (let j = top; j > bottom; j--) border.push([left, j])

  const layers = max(2, ceil(max(right-left, top-bottom)/4))
  const spokes = border.map(([i, j]) => {
    const dx = i-x, dy = j-y
    const b = dy/ry, a = dx/rx - 0.31*sin(phase)*b
    const angle = atan2(b, a)
    const scallop = 0.11*sin(3*angle+phase) + 0.061*cos(5*angle-phase) + 0.037*sin(9*angle)
    const inner = (1+scallop)/hypot(a, b)
    const lip = min(0.19*inner, 0.43*(1-inner))
    const line = [rows[j][i]]
    for (let k = 1; k <= layers; k++) {
      const r = k === layers ? inner : 1-(1-inner-lip)*k/(layers-1)
      line.push(sample(x+dx*r, y+dy*r, k === layers ? 0.32+0.11*cos(4*angle+phase) : 0))
    }
    return line
  })
  for (let n = 0; n < spokes.length; n++) {
    const a = spokes[n], b = spokes[(n+1)%spokes.length]
    for (let k = 1; k <= layers; k++) {
      indices.push(a[k-1], b[k-1], b[k], a[k-1], b[k], a[k])
    }
  }
}

// Winged kelp has separate tears coming in from the edge. Avoid replacing
// a rectangle that would bridge one of the open slits between blade rows.
function crossesSlit(split, left, right, bottom, top) {
  for (let j = bottom+1; j <= top; j++) {
    for (let i = left; i < right; i++) if (split(j, i)) return true
  }
  return false
}

// Pass true for a broad sugar kelp blade, or supply explicit marks for
// species with a different growth pattern. getRow also accepts fractional
// row numbers so all of its attributes stay continuous around each rim.
export function perforatedGrid(nx, ny, getRow, seam, vertex, indices, seed, pattern = false, split = null) {
  const holes = []
  const damage = Array.isArray(pattern) ? pattern : marks(seed, pattern)
  for (const [u, t, width, length] of damage) {
    const x = (u+1)*nx/2, y = t*ny, rx = width*nx/2, ry = length*ny
    if (rx <= 0 || ry <= 0 || min(x, nx-x) < 1.45*rx) continue
    const padX = max(0.59, 1.45*rx), padY = max(0.59, 1.45*ry)
    const left = max(0, floor(x-padX)), right = min(nx, ceil(x+padX))
    const bottom = floor(y-padY), top = ceil(y+padY)
    if (bottom <= 0 || top >= ny) continue
    if (holes.some(h => left < h.right && right > h.left && bottom < h.top && top > h.bottom)) continue
    if (split && crossesSlit(split, left, right, bottom, top)) continue
    holes.push({ x, y, rx, ry, left, right, bottom, top, phase: seed+17*t })
  }

  const rows = seam ? [seam] : []
  for (let j = rows.length; j <= ny; j++) {
    const row = getRow(j/ny, j), current = [], prev = rows[j-1]
    const gaps = holes.filter(h => j >= h.bottom && j <= h.top)
    for (let i = 0; i <= nx; i++) {
      // Skip both the replaced faces and their now unused internal vertices.
      if (gaps.some(h => i > h.left && i < h.right && j > h.bottom && j < h.top)) continue
      current[i] = vertex(...row(2*i/nx-1))
      if (!prev || !i || split?.(j, i-1)) continue
      if (gaps.some(h => i > h.left && i <= h.right && j > h.bottom)) continue
      indices.push(prev[i-1], prev[i], current[i], prev[i-1], current[i], current[i-1])
    }
    rows.push(current)
  }
  function sample(i, j, wear) {
    const point = getRow(j/ny, j)(2*i/nx-1)
    const c = point[1]
    // Thin amber edge on the exposed fibres.
    c.r += (0.53-c.r)*wear
    c.g += (0.26-c.g)*wear
    c.b += (0.042-c.b)*wear
    return vertex(...point)
  }
  for (const hole of holes) perforate(hole, rows, sample, indices)
  return rows[ny]
}
