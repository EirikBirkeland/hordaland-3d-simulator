import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { BufferAttribute } from '../vendor/three/three.module.js'

// Give the texture room for pale markings. glTF clamps the colour at both
// inputs of COLOR_0 * baseColorTexture, so compensate in the vertex colours.
const saturate = x => Math.max(0, Math.min(1, x))
const headroom = profile => 1 + .28 * saturate(profile.strength)
const srgb = x => Math.round(255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055))

// Box filter the linear channels before making the sRGB and tangent maps.
function reduce(tile, limit) {
  const source = inflateSync(readFileSync(new URL('../public/skin/' + tile + '.bin', import.meta.url)))
  const width = Math.sqrt(source.length / 4)
  const size = Math.min(width, limit)
  const step = width / size
  if (!width || !Number.isInteger(width) || !Number.isInteger(step)) {
    throw new Error('Invalid surface dimensions for ' + tile)
  }
  const data = new Float32Array(size * size * 4)
  for (let y = 0; y < width; y++) {
    const row = Math.floor(y / step) * size
    for (let x = 0; x < width; x++) {
      const out = (row + Math.floor(x / step)) * 4
      const src = (y * width + x) * 4
      for (let c = 0; c < 4; c++) data[out + c] += source[src + c]
    }
  }
  for (let i = 0; i < data.length; i++) data[i] /= step * step * 255
  return { data, size, step }
}

export function skinMaps(profile, detail) {
  const { tile, strength, bump, bright, dark } = profile
  const { data, size, step } = reduce(tile, detail === 'master' ? 512 : 256)
  const albedo = Buffer.alloc(3 * size * size)
  const normal = Buffer.alloc(albedo.length)
  const roughness = Buffer.alloc(albedo.length, 255)
  const height = (x, y) => data[4 * (((y + size) % size) * size + (x + size) % size) + 1]
  const gain = headroom(profile)
  const slope = 1.8 * bump * strength / step
  // Approximate the viewer's pigment mix with a multiplier around the
  // species' midtone. Base colour and alpha remain individual to each mesh.
  const mid = bright.map((v, c) => Math.max(.001, (v + dark[c]) / 2))
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = 4 * (y * size + x), j = 3 * (y * size + x)
    const value = data[i] * 2
    const cavity = 1 - Math.min(.45, Math.max(0, .5 - data[i + 1])) * .5 * strength
    const dye = data[i + 3] - .5
    const pigment = dye > 0 ? bright : dark
    const mix = Math.abs(dye) * (dye > 0 ? .6 : 1.2)
    for (let c = 0; c < 3; c++) {
      const multiplier = value + (pigment[c] / mid[c] - value) * mix
      albedo[j + c] = srgb(saturate((1 + (multiplier - 1) * strength) * cavity / gain))
    }
    // A glTF metallic-roughness map uses G for roughness and B for metal.
    // White B passes through the material's authored metallic factor.
    roughness[j + 1] = Math.round((.38 + (data[i + 2] - .38) * saturate(strength)) * 255)
    const du = (height(x - 1, y) - height(x + 1, y)) * slope
    const dv = (height(x, y - 1) - height(x, y + 1)) * slope
    const scale = 127.5 / Math.sqrt(1 + du * du + dv * dv)
    normal[j] = Math.round(127.5 + du * scale)
    normal[j + 1] = Math.round(127.5 + dv * scale)
    normal[j + 2] = Math.round(127.5 + scale)
  }
  return { size, albedo, normal, roughness }
}

// Assign a whole connected tissue at once. This keeps the material boundary
// at the rim of a lens or fin instead of tracing a jagged threshold through
// individual triangles. Some eyes and lips have interleaved vertex indices.
function tissueGroups(faces, tissue) {
  const parts = Uint32Array.from({ length: tissue.count }, (_, i) => i)
  function root(i) {
    while (parts[i] !== i) i = parts[i] = parts[parts[i]]
    return i
  }
  for (let i = 0; i < faces.length; i += 3) {
    const a = root(faces[i])
    parts[root(faces[i + 1])] = a
    parts[root(faces[i + 2])] = a
  }
  const detail = new Float32Array(tissue.count)
  const wet = new Float32Array(tissue.count)
  for (let i = 0; i < parts.length; i++) {
    const part = root(i)
    parts[i] = part
    // Raise the cutoff on thin membranes so body scales stay off fin rays.
    detail[part] += tissue.getX(i) - (tissue.getZ(i) > .35 ? .39 : .25)
    wet[part] += tissue.getY(i) - .5
  }
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    parts[i] = wet[part] > 0 ? 2 : detail[part] < 0 ? 1 : 0
  }
  return parts
}

// glTF has no triplanar shader. Find each triangle's least distorted plane,
// giving adjacent faces a vote near diagonal transitions. Split vertices
// only at plane or material changes. Work on the transformed clone.
export function projectSkin(geometry, profile, size, tissue) {
  const p = geometry.attributes.position.array
  const faces = geometry.index?.array ?? Uint32Array.from({ length: p.length / 3 }, (_, i) => i)
  const weights = new Float32Array(faces.length)
  const votes = new Float32Array(p.length)
  const fish = profile.axis === 'fish'
  // Share accessors across materials. The viewer can fade the projection
  // continuously. In a static model, keep eyes and thin tissues untextured.
  const groups = [
    { label: '', profile, count: 0 },
    { label: ' smooth', roughness: .34, count: 0 },
    { label: ' lens', roughness: .137, count: 0 }
  ]
  const parts = tissue && tissueGroups(faces, tissue)
  for (let i = 0; i < faces.length; i += 3) {
    const group = parts?.[faces[i]] ?? 0
    groups[group].count += 3
    if (group) continue
    const a = 3 * faces[i], b = 3 * faces[i + 1], c = 3 * faces[i + 2]
    const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2]
    const u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2]
    // Unnormalised cross products weight the votes by triangle area. Keep
    // X as the first texture coordinate along the flanks and backs of fish.
    weights[i] = Math.abs(y * w - z * v) * (fish ? .8 : 1)
    weights[i + 1] = Math.abs(z * u - x * w)
    weights[i + 2] = Math.abs(x * v - y * u) * (fish ? 1.2 : 1)
    for (let k = 0; k < 3; k++) {
      votes[a + k] += weights[i + k]
      votes[b + k] += weights[i + k]
      votes[c + k] += weights[i + k]
    }
  }
  const next = [0, groups[0].count, groups[0].count + groups[1].count]
  groups.forEach((group, i) => { group.start = next[i] })
  const slots = new Uint32Array(4 * p.length / 3)
  const keys = new Uint32Array(Math.min(faces.length, slots.length))
  const remapped = new Uint32Array(faces.length)
  let count = 0
  for (let i = 0; i < faces.length; i += 3) {
    const a = 3 * faces[i], b = 3 * faces[i + 1], c = 3 * faces[i + 2]
    const threshold = .55 * Math.max(weights[i], weights[i + 1], weights[i + 2])
    const group = parts?.[faces[i]] ?? 0
    let axis = group ? 3 : 0, best = -1
    for (let k = 0; !group && k < 3; k++) {
      if (weights[i + k] < threshold) continue
      const score = votes[a + k] + votes[b + k] + votes[c + k]
      if (score > best) {
        axis = k
        best = score
      }
    }
    for (let k = i; k < i + 3; k++) {
      const key = 4 * faces[k] + axis
      if (!slots[key]) {
        keys[count++] = key
        slots[key] = count
      }
      remapped[next[group]++] = slots[key] - 1
    }
  }
  geometry.setIndex(new BufferAttribute(count > 65535 ? remapped : new Uint16Array(remapped), 1))
  const uv = new Float32Array(2 * count)
  const scale = profile.repeats / size
  const warp = .008 * (fish ? .4 : 1.8)
  for (let i = 0; i < count; i++) {
    const axis = keys[i] % 4, src = (keys[i] >>> 2) * 3
    if (axis === 3) continue
    // Match the viewer's ZY, XZ and XY projections, including UVs outside
    // the first repeat. Wrapping vertex values would break interpolation.
    const x = p[src] * scale, y = p[src + 1] * scale, z = p[src + 2] * scale
    const u = x + warp * Math.sin(y * 5.93 + z * 3.39)
    const v = y + warp * Math.sin(z * 5.93 + x * 3.39)
    const w = z + warp * Math.sin(x * 5.93 + y * 3.39)
    uv[2 * i] = axis === 0 ? w + .61 : axis === 1 ? u + .14 : u
    uv[2 * i + 1] = axis === 0 ? v + .31 : axis === 1 ? w + .65 : v
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  const gain = geometry.hasAttribute('flankUV') ? 1 : headroom(profile)
  for (const name of ['position', 'normal', 'glow', 'color', 'flankUV']) {
    const attr = geometry.attributes[name]
    if (!attr) continue
    const n = attr.itemSize
    // Normalized RGBA16 saves space and has the required four-byte stride.
    // Keep authored alpha in its original float precision on translucent parts.
    const compact = name === 'color' && n === 3
    const values = compact ? new Uint16Array(4 * count) : new Float32Array(n * count)
    for (let i = 0; i < count; i++) {
      const src = (keys[i] >>> 2) * n
      const boost = keys[i] % 4 === 3 ? 1 : gain
      for (let c = 0; c < n; c++) {
        const v = attr.array[src + c]
        if (compact) values[4 * i + c] = Math.round(65535 * saturate(v * boost))
        else values[n * i + c] = name === 'color' && c < 3 ? v * boost : v
      }
      if (compact) values[4 * i + 3] = 65535
    }
    geometry.setAttribute(name, new BufferAttribute(values, compact ? 4 : n, compact))
  }
  return groups.filter(group => group.count)
}
