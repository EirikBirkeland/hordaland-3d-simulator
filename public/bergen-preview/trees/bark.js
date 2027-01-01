// Periodic value noise. Both input axes span one turn around the tile.
function field(random) {
  const grid = new Float32Array(256 * 256)
  for (let i = 0; i < grid.length; ++i) grid[i] = random() * 2 - 1
  return (x, y, width, height, offset) => {
    x *= width
    y *= height
    const i = Math.floor(x), j = Math.floor(y)
    x -= i
    y -= j
    x *= x * (3 - 2 * x)
    y *= y * (3 - 2 * y)
    const a = (i & (width - 1)) + offset & 255
    const b = ((i + 1) & (width - 1)) + offset & 255
    const c = ((j & (height - 1)) + offset & 255) << 8
    const d = (((j + 1) & (height - 1)) + offset & 255) << 8
    const top = grid[c + a] * (1 - x) + grid[c + b] * x
    return top + (grid[d + a] * (1 - x) + grid[d + b] * x - top) * y
  }
}

function saturate(t) {
  return Math.max(0, Math.min(1, t))
}

// Cut lenticels through the pale outer skin. Draw across both edges
// when necessary so each split continues on the next repeat.
function lenticels(ctx, size, random, birch) {
  ctx.save()
  ctx.scale(size / 512, size / 512)
  const count = birch ? 540 : 170
  for (let n = 0; n < count; n++) {
    const x = random() * 512, y = random() * 512
    const w = 1 + random() ** 3 * (birch ? 19 : 8)
    const h = (0.3 + random() ** 4 * (birch ? 2 : 0.9)) * (0.6 + w / 20)
    const tilt = random() * 0.24 - 0.12
    const alpha = (birch ? 0.38 : 0.12) + random() * 0.42
    const edge = []
    for (let i = -5; i <= 5; i++) edge.push((1 - Math.abs(i) / 6) * (0.4 + random()))
    for (let u = x + w + 1 >= 512 ? -1 : 0; u <= (x < w + 1 ? 1 : 0); u++) {
      for (let v = y >= 502 ? -1 : 0; v <= (y < 10 ? 1 : 0); v++) {
        ctx.save()
        ctx.translate(x + 512 * u, y + 512 * v)
        ctx.rotate(tilt)
        for (let rim = 1; rim >= 0; rim--) {
          ctx.globalAlpha = alpha * (rim ? 0.52 : 1)
          ctx.fillStyle = rim ? '#f9eed5' : '#211b19'
          ctx.beginPath()
          for (let i = 0; i <= 10; i++) ctx.lineTo((i - 5) * w / 5, h * (rim - edge[i]))
          for (let i = 10; i >= 0; i--) ctx.lineTo((i - 5) * w / 5, h * (rim + edge[10 - i]))
          ctx.fill()
        }
        ctx.restore()
      }
    }
  }
  ctx.restore()
}

export function paint(ctx, size, random, species) {
  const noise = field(random)
  const oak = species === 'oak', spruce = species === 'spruce', birch = species === 'birch'
  const base = oak ? [111, 99, 82] : spruce ? [114, 89, 73]
    : birch ? [211, 204, 185] : [142, 138, 124]
  const image = ctx.createImageData(size, size)
  const pixels = image.data
  const relief = new Float32Array(size * size)
  for (let j = 0, k = 0; j < size; j++) {
    const y = j / size
    for (let i = 0; i < size; i++, k++) {
      const x = i / size
      const cloud = noise(x, y, 8, 8, 10)
      const fleck = noise(x, y, 128, 128, 39)
      const grain = random() - random()
      const warp = noise(x, y, 16, 32, 80) + 0.32 * noise(x, y, 64, 64, 70) + 0.13 * fleck
      const u = x + cloud * 0.016 + warp * 0.006
      const v = y + warp * 0.005
      const fibre = noise(u, v, 128, 32, 57)
      const patch = noise(u, v, 32, 32, 127)
      let light = cloud * 14 + fleck * 10 + grain * 16
      let height = fibre * 0.09 + fleck * 0.04
      let warmth = patch * 5
      if (oak || spruce) {
        // Long interlocking oak furrows, shorter flaking spruce plates.
        const plate = noise(u, v, oak ? 32 : 16, oak ? 8 : 32, 0)
        const split = noise(u, v, 64, oak ? 16 : 64, 94)
        const seam = Math.abs(plate + split * 0.29 + fibre * 0.12)
        const groove = saturate(1 - seam * 5)
        const crack = saturate(1 - Math.abs(split + fleck * 0.15) * 7)
        height += Math.min(0.6, seam) - groove * 0.38 - crack * 0.21
        light += plate * 11 + patch * 14 + fibre * 18 - groove * 48 - crack * 23
        warmth += spruce ? 12 * plate : -groove * 5
      } else if (birch) {
        const peel = noise(u, v, 8, 128, 100)
        const scar = saturate((patch + fibre * 0.38 + fleck * 0.31 - 0.82) * 5)
        light += peel * 16 - scar * 137 + patch * 6
        height += peel * 0.12 - scar * 0.42
        warmth += 6 * peel - scar * 9
      } else {
        const ripple = noise(u, v, 32, 8, 14)
        light += ripple * 13 + patch * 9 + fibre * 7
        height += ripple * 0.22 + patch * 0.1
      }
      relief[k] = height
      const lichen = saturate((noise(u, v, 16, 16, 160) + patch * 0.55 + fleck * 0.4 - 0.79) * 4)
      const blend = lichen * 0.54
      pixels[k * 4] = (base[0] + light + warmth) * (1 - blend) + (153 + grain * 30) * blend
      pixels[k * 4 + 1] = (base[1] + light) * (1 - blend) + (158 + grain * 30) * blend
      pixels[k * 4 + 2] = (base[2] + light - warmth * 0.6) * (1 - blend) + (119 + grain * 30) * blend
      pixels[k * 4 + 3] = 255
    }
  }
  // Shallow grazing light brings out broken edges even on distant limbs.
  const strength = (oak || spruce ? 36 : 20) * size / 512
  for (let j = 0, k = 0; j < size; j++) {
    const prev = ((j + size - 1) % size) * size
    for (let i = 0; i < size; i++, k++) {
      const left = relief[i ? k - 1 : k + size - 1]
      const shade = strength * (relief[k] - 0.62 * left - 0.38 * relief[prev + i])
      for (let c = 0; c < 3; c++) pixels[4 * k + c] += shade
    }
  }
  ctx.putImageData(image, 0, 0)
  if (!oak && !spruce) lenticels(ctx, size, random, birch)
}
