import { BufferAttribute, Vector3, MathUtils } from '../../../vendor/three/three.module.js'

const { abs, min, round, sin } = Math

// Half thickness in metres at the base of the blade. The old tips and
// ruffled margins taper, with finer variations fixed in the resting tissue.
const depth = { 'forest-kelp': 0.00136, oarweed: 0.00104, 'sugar-kelp': 0.00118 }
function section(base, point, x, t) {
  const u = x - 4*round(x/4)
  const edge = u**4*MathUtils.smoothstep(t, 0, 0.18)
  const { x: a, y: b, z: c } = point
  const swell = 1 + 0.15*sin(31*a + 9*b - 17*c) + 0.09*sin(61*c - 44*b + 29*a)
  return base*swell*(1 - 0.37*t)*(1 - 0.39*edge)
}

// The palm and all its fingers occupy the final portion of the index buffer.
// Cancel oppositely wound edges, leaving just free margins and perforations.
export function thickenBlades(geometry, id, detail, firstBlade) {
  const master = detail === 'master'
  if (!depth[id] || !(master || detail === 'high')) return
  const { position, normal, uv } = geometry.attributes
  const count = position.count, index = geometry.index.array
  const start = index.findIndex(i => i >= firstBlade)
  if (start < 0) return
  const edges = new Set()
  const p = new Vector3(), n = new Vector3(), along = new Vector3()
  const ab = new Vector3(), ac = new Vector3(), face = new Vector3()
  const limit = new Float32Array(count).fill(0.002)
  function edge(i, j) {
    if (!edges.delete(j*count+i)) edges.add(i*count+j)
  }
  // A tightly creased triangle can turn inside out on one face of the
  // blade. Keep the in-plane part of each offset below half its altitude.
  function constrain(i, clearance) {
    const slope = n.fromBufferAttribute(normal, i).cross(face).length()
    if (slope*limit[i] > clearance) limit[i] = clearance/slope
  }
  for (let k = start; k < index.length; k += 3) {
    const a = index[k], b = index[k+1], c = index[k+2]
    edge(a,b)
    edge(b,c)
    edge(c,a)
    p.fromBufferAttribute(position, a)
    ab.fromBufferAttribute(position, b).sub(p)
    ac.fromBufferAttribute(position, c).sub(p)
    const longest = Math.sqrt(Math.max(ab.lengthSq(), ac.lengthSq(), ab.distanceToSquared(ac)))
    const clearance = 0.45*face.crossVectors(ab, ac).length()/longest
    if (clearance < 0.002) {
      face.normalize()
      constrain(a, clearance)
      constrain(b, clearance)
      constrain(c, clearance)
    }
  }

  // At normal diving distances retain only the narrow cut edge. For a
  // close inspection add an underside and round the edge between the two.
  const offset = count - firstBlade
  const rimStart = count + (master ? offset : 0)
  const rim = new Map()
  for (const key of edges) {
    const i = Math.floor(key/count)
    rim.set(i, { index: rimStart + rim.size, tangent: new Vector3() })
  }
  const total = rimStart + rim.size
  for (const [name, attr] of Object.entries(geometry.attributes)) {
    const array = new attr.array.constructor(total*attr.itemSize)
    array.set(attr.array)
    if (master) array.set(attr.array.subarray(firstBlade*attr.itemSize), count*attr.itemSize)
    const expanded = new BufferAttribute(array, attr.itemSize, attr.normalized)
    for (const [i, r] of rim) expanded.copyAt(r.index, attr, i)
    geometry.setAttribute(name, expanded)
  }

  const Index = total >= 65535 ? Uint32Array : Uint16Array
  const faces = new Index(index.length + (master ? index.length - start : 0) + edges.size*(master ? 12 : 6))
  faces.set(index)
  let next = index.length
  if (master) {
    for (let k = start; k < index.length; k += 3) {
      faces[next++] = index[k] + offset
      faces[next++] = index[k+2] + offset
      faces[next++] = index[k+1] + offset
    }
  }
  for (const key of edges) {
    const i = Math.floor(key/count), j = key%count
    const a = rim.get(i), b = rim.get(j)
    faces.set([j, i, a.index, j, a.index, b.index], next)
    next += 6
    if (master) {
      faces.set([b.index, a.index, i+offset, b.index, i+offset, j+offset], next)
      next += 6
      along.fromBufferAttribute(position, j).sub(p.fromBufferAttribute(position, i)).normalize()
      a.tangent.add(along)
      b.tangent.add(along)
    }
  }

  const { position: surface, color } = geometry.attributes
  for (let i = firstBlade; i < count; i++) {
    const lip = rim.get(i)
    if (!master && !lip) continue
    p.fromBufferAttribute(position, i)
    n.fromBufferAttribute(normal, i)
    const x = uv.getX(i), t = uv.getY(i)
    let r = min(limit[i], section(depth[id], p, x, t))
    // A pinhole cuts into thicker tissue. Leave its opening clear even
    // where its circumference is tightly curled.
    if (lip && t > 0 && t < 1 && abs(x - 4*round(x/4)) < 0.99) r = min(r, 0.00044)
    p.addScaledVector(n, r).toArray(surface.array, 3*i)
    const back = master ? i+offset : lip.index
    p.addScaledVector(n, -2*r).toArray(surface.array, 3*back)
    if (lip) {
      if (master) {
        const out = lip.tangent.cross(n).normalize()
        p.addScaledVector(n, r).addScaledVector(out, min(0.0004, 0.5*r)).toArray(surface.array, 3*lip.index)
      }
      color.setXYZ(lip.index, 0.83*color.getX(i)+0.087, 0.83*color.getY(i)+0.039, 0.83*color.getZ(i)+0.006)
    }
  }
  geometry.setIndex(new BufferAttribute(faces, 1))
  geometry.computeVertexNormals()
}
