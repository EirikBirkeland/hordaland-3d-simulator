// Run with Node.js from any working directory. Each binary includes all of
// its buffers and images, so one file can be copied directly to a new scene.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'
import * as T from '../vendor/three/three.module.js'

import {ids,build} from '../src/library.js'
import { anatomy } from '../src/surface/anatomy.js'
import { recipe } from '../src/surface/recipes.js'
import { projectSkin, skinMaps } from './skin-export.mjs'
const levels = ['master', 'high', 'medium', 'low']
const clamp = x => Math.max(0, Math.min(1, x))
const pad = n => (4 - n % 4) % 4

// Encode the images without a browser canvas.
const crcTable = Uint32Array.from({ length: 256 }, (_, v) => {
  for (let i = 0; i < 8; i++) v = (v >>> 1) ^ ((v & 1) ? 0xedb88320 : 0)
  return v
})

function pngChunk(type, bytes) {
  const chunk = Buffer.alloc(bytes.length + 12)
  chunk.writeUInt32BE(bytes.length)
  chunk.write(type, 4)
  chunk.set(bytes, 8)
  let crc = 0xffffffff
  for (const v of chunk.subarray(4, -4)) crc = (crc >>> 8) ^ crcTable[(crc ^ v) & 255]
  chunk.writeUInt32BE((~crc) >>> 0, chunk.length - 4)
  return chunk
}

function png(width, height, colourType, pixels) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = colourType
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(pixels)),
    pngChunk('IEND', Buffer.alloc(0))
  ])
}

function skinPNG(size, rgb) {
  const row = size * 3
  const pixels = Buffer.alloc((row + 1) * size)
  for (let y = 0; y < size; y++) {
    const dst = (row + 1) * y, src = y * row
    pixels[dst] = 1 // PNG Sub filter, one delta per colour channel
    for (let j = 0; j < row; j++) {
      pixels[dst + 1 + j] = rgb[src + j] - (j < 3 ? 0 : rgb[src + j - 3])
    }
  }
  return png(size, size, 2, pixels)
}

// Ship smaller mip levels for distant static cod. Filter pigment in
// linear light to preserve the narrow bright lateral line in a dark spot.
function flankPNG(map, detail) {
  const step = detail === 'low' ? 4 : detail === 'medium' ? 2 : 1
  if (step === 1) return texturePNG(map)
  const { data, width, height } = map.image
  const pixels = new Uint8Array(data.length / (step * step)).fill(255)
  const sample = new T.Color()
  const linear = Float32Array.from({ length: 256 }, (_, i) => sample.setScalar(i / 255).convertSRGBToLinear().r)
  let k = 0
  for (let y = 0; y < height; y += step) for (let x = 0; x < width; x += step) {
    let r = 0, g = 0, b = 0
    for (let j = y; j < y + step; j++) for (let i = x; i < x + step; i++) {
      const p = (j * width + i) * 4
      r += linear[data[p]]
      g += linear[data[p + 1]]
      b += linear[data[p + 2]]
    }
    sample.setRGB(r, g, b).multiplyScalar(1 / (step * step)).convertLinearToSRGB()
    pixels[k++] = Math.round(sample.r * 255)
    pixels[k++] = Math.round(sample.g * 255)
    pixels[k++] = Math.round(sample.b * 255)
    k++
  }
  return texturePNG(map, { data: pixels, width: width / step, height: height / step })
}

// Bell maps store sRGB pixels and linear, unassociated alpha.
function texturePNG(map, { data, width, height } = map.image) {
  if (!map.isDataTexture || map.format !== T.RGBAFormat || map.type !== T.UnsignedByteType) {
    throw new Error('Only 8-bit RGBA data textures are supported')
  }
  const rgb = Uint8Array.from({ length: 256 }, (_, i) => {
    if (map.colorSpace === T.SRGBColorSpace) return i
    const x = i / 255
    return Math.round(255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055))
  })
  const stride = 1 + 4 * width
  const pixels = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    const start = 4 * width * (map.flipY ? height - 1 - y : y)
    // Zero at the start of each scanline selects the PNG "None" filter.
    for (let j = 0; j < 4 * width; j++) {
      const v = data[start + j]
      pixels[y * stride + j + 1] = j % 4 === 3 ? v : rgb[v]
    }
  }
  return png(width, height, 6, pixels)
}

function binaryGLTF(doc, binary) {
  const json = Buffer.from(JSON.stringify(doc))
  const jsonSize = json.length + pad(json.length)
  const out = Buffer.alloc(28 + jsonSize + binary.length)
  out.write('glTF', 0)
  out.writeUInt32LE(2, 4)
  out.writeUInt32LE(out.length, 8)
  out.writeUInt32LE(jsonSize, 12)
  out.write('JSON', 16)
  out.set(json, 20)
  out.fill(0x20, 20 + json.length, 20 + jsonSize)
  out.writeUInt32LE(binary.length, 20 + jsonSize)
  out.write('BIN\0', 24 + jsonSize)
  out.set(binary, 28 + jsonSize)
  return out
}

// Static, Y-up, right-handed meshes in metres. Bake the complete transform
// into each part so the authored pivot and facing survive scene extraction.
export function modelGLB(root, id, detail) {
  const skin = (detail === 'master' || detail === 'high') && ids.includes(id) ? recipe(id) : null
  const texturesByStrength = new Map()
  const baseTextures = new Map()
  const children = []
  const doc = {
    asset: { version: '2.0', generator: 'Hordaland' },
    scene: 0,
    scenes: [{ name: id, nodes: [0] }],
    nodes: [{ name: id, children, extras: { ...root.userData, id, detail } }],
    meshes: [], materials: [], accessors: [], bufferViews: [], buffers: []
  }
  const chunks = []
  let offset = 0
  function view(bytes, target) {
    const index = doc.bufferViews.length
    doc.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target })
    const padding = pad(bytes.length)
    chunks.push(bytes, Buffer.alloc(padding))
    offset += bytes.length + padding
    return index
  }
  function accessor(array, width, bounds = {}) {
    const floats = array instanceof Float32Array
    if (floats && !array.every(Number.isFinite)) throw new Error('Non-finite vertex data')
    const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
    const index = doc.accessors.length
    doc.accessors.push({
      bufferView: view(bytes, floats || bounds.normalized ? 34962 : 34963),
      componentType: floats ? 5126 : array.BYTES_PER_ELEMENT === 2 ? 5123 : 5125,
      count: array.length / width,
      type: ['SCALAR', 'VEC2', 'VEC3', 'VEC4'][width - 1],
      ...bounds
    })
    return index
  }
  function texture(name, bytes, wrap) {
    doc.images ??= []
    doc.textures ??= []
    doc.samplers ??= []
    let sampler = doc.samplers.findIndex(s => s.wrapS === wrap)
    if (sampler < 0) {
      sampler = doc.samplers.push({ magFilter: 9729, minFilter: 9987, wrapS: wrap, wrapT: wrap }) - 1
    }
    const source = doc.images.push({ name, mimeType: 'image/png', bufferView: view(bytes) }) - 1
    return { index: doc.textures.push({ source, sampler }) - 1 }
  }
  function material(mat, name, { profile, roughness }) {
    const pbr = {
      baseColorFactor: [...mat.color.toArray(), mat.opacity].map(clamp),
      metallicFactor: mat.metalness ?? 0,
      roughnessFactor: roughness ?? mat.roughness ?? 1
    }
    const out = { name, pbrMetallicRoughness: pbr, doubleSided: mat.side === T.DoubleSide }
    if (mat.transparent) out.alphaMode = 'BLEND'
    else if (mat.alphaTest > 0) {
      out.alphaMode = 'MASK'
      out.alphaCutoff = mat.alphaTest
    }
    if (mat.emissive?.getHex() > 0) {
      out.emissiveFactor = mat.emissive.toArray().map(x => clamp(x * mat.emissiveIntensity))
    }
    if (mat.isMeshBasicMaterial) {
      doc.extensionsUsed = ['KHR_materials_unlit']
      out.extensions = { KHR_materials_unlit: {} }
    }
    if (mat.map) {
      if (!baseTextures.has(mat.map)) {
        const bytes = id === 'cod' ? flankPNG(mat.map, detail) : texturePNG(mat.map)
        baseTextures.set(mat.map, texture(name, bytes, 33071))
      }
      pbr.baseColorTexture = baseTextures.get(mat.map)
    }
    if (profile) {
      let skinTextures = texturesByStrength.get(profile.strength)
      if (!skinTextures) {
        const maps = skinMaps(profile, detail)
        const map = key => {
          const info = texture(id + ' ' + key, skinPNG(maps.size, maps[key]), 10497)
          if (mat.map) info.texCoord = 1
          return info
        }
        skinTextures = { albedo: mat.map ? null : map('albedo'), normal: map('normal'), roughness: map('roughness') }
        texturesByStrength.set(profile.strength, skinTextures)
      }
      pbr.baseColorTexture ??= skinTextures.albedo
      pbr.metallicRoughnessTexture = skinTextures.roughness
      pbr.roughnessFactor = 1
      out.normalTexture = skinTextures.normal
    }
    return doc.materials.push(out) - 1
  }

  root.updateWorldMatrix(true, true)
  root.traverseVisible(part => {
    if (!part.isMesh) return
    const mat = part.material
    if (Array.isArray(mat) || part.isInstancedMesh || part.isSkinnedMesh) {
      throw new Error('Expected a static mesh with one material per part')
    }
    const name = part.name || id + ' ' + (children.length + 1)
    const geometry = part.geometry.clone().applyMatrix4(part.matrixWorld)
    if (!geometry.attributes.normal) geometry.computeVertexNormals()
    let groups = [{ label: '', start: 0, count: geometry.index?.count }]
    if (skin && (!mat.map || id === 'cod') && mat.vertexColors && geometry.attributes.color) {
      // The cod's full-body pigmentation and repeating scale relief have
      // independent unwraps. Remap both when splitting projection seams.
      if (mat.map) geometry.setAttribute('flankUV', geometry.attributes.uv)
      const size = root.userData.size
      const tissue = anatomy(id, part, size)
      // Unpainted jelly parts each have one tissue strength. Keep their
      // triangle order for blending and preserve the existing painted bells.
      groups = mat.transparent
        ? projectSkin(geometry, { ...skin, strength: skin.strength * tissue.getX(0) }, size)
        : projectSkin(geometry, skin, size, tissue)
    }
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox
    const { position, normal, color, uv, glow } = geometry.attributes
    if (!position.count || normal.count !== position.count) throw new Error('Invalid mesh ' + name)
    const attributes = {
      POSITION: accessor(position.array, 3, { min: min.toArray(), max: max.toArray() }),
      NORMAL: accessor(normal.array, 3)
    }
    if (color && mat.vertexColors) {
      // glTF COLOR_0 is linear and bounded even if a scene shader accepts HDR glints.
      attributes.COLOR_0 = color.normalized
        ? accessor(color.array, color.itemSize, { normalized: true })
        : accessor(Float32Array.from(color.array, clamp), color.itemSize)
    }
    const flank = geometry.attributes.flankUV
    if (mat.map || groups.some(g => g.profile)) attributes.TEXCOORD_0 = accessor((flank || uv).array, 2)
    if (flank) attributes.TEXCOORD_1 = accessor(uv.array, 2)
    if (glow?.array.some(x => x !== 0)) attributes._GLOW = accessor(glow.array, 1)

    const reverse = (part.matrixWorld.determinant() < 0) !== (mat.side === T.BackSide)
    let indices
    if (geometry.index || reverse) {
      const Index = position.count > 65535 ? Uint32Array : Uint16Array
      indices = geometry.index ? new Index(geometry.index.array) :
        Index.from({ length: position.count }, (_, i) => i)
      if (indices.length % 3 || indices.some(i => i >= position.count)) {
        throw new Error('Invalid triangle indices in ' + name)
      }
      if (reverse) for (let i = 0; i < indices.length; i += 3) {
        const first = indices[i]
        indices[i] = indices[i + 2]
        indices[i + 2] = first
      }
    }
    const primitives = groups.map(group => {
      const primitive = { attributes: { ...attributes }, material: material(mat, name + group.label, group) }
      if (!mat.map && !group.profile) delete primitive.attributes.TEXCOORD_0
      if (!group.profile) delete primitive.attributes.TEXCOORD_1
      if (indices) {
        const range = group.count == null ? indices : indices.subarray(group.start, group.start + group.count)
        primitive.indices = accessor(range, 1)
      }
      return primitive
    })
    const mesh = doc.meshes.push({ name, primitives }) - 1
    children.push(doc.nodes.push({ name, mesh }) - 1)
  })
  if (!children.length) throw new Error('No visible meshes in ' + id)
  doc.buffers.push({ byteLength: offset })
  return binaryGLTF(doc, Buffer.concat(chunks))
}

async function exportModels(destination) {
  if (!ids.length || new Set(ids).size !== ids.length || ids.some(id=>!/^[a-z0-9-]+$/.test(id))) {
    throw new Error('Invalid registry')
  }
  for (const detail of levels) {
    const directory = join(destination, detail)
    await mkdir(directory, { recursive: true })
    for (const id of ids) {
      try {
        const glb = modelGLB(build(id, detail), id, detail)
        await writeFile(join(directory, id + '.glb'), glb)
      } catch (error) {
        throw new Error('Could not export ' + id + ' (' + detail + ')', { cause: error })
      }
    }
  }
  console.log('Exported %d models at %d detail levels to %s', ids.length, levels.length, destination)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  if (args.length !== 1 || args[0].startsWith('-') || !args[0]) {
    console.log('Usage: node tools/export.mjs <output-directory>\nWrites master/<id>.glb, high/<id>.glb, medium/<id>.glb and low/<id>.glb.')
    if (args[0] !== '--help' && args[0] !== '-h') process.exitCode = 1
  } else {
    await exportModels(resolve(args[0]))
  }
}
