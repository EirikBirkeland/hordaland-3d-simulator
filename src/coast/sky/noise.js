import * as T from '../../../vendor/three/three.module.js';

const SIZE = 512;
const MASK = SIZE - 1;

// Repeat the lattice, not the end pixels. The six octaves have periods of
// 64 down to two texels, so even fine wisps survive downsampling cleanly.
function turbulence(field, lattice, random) {
  field.fill(0);
  const fade = new Float32Array(64);
  for (let cells = 8, gain = 1; cells <= 256; cells *= 2, gain *= 0.56) {
    const stride = SIZE / cells;
    for (let i = 0; i < stride; ++i) {
      const t = (i + 0.5) / stride;
      fade[i] = t * t * t * (t * (t * 6 - 15) + 10);
    }
    for (let i = 0; i < 2 * cells * cells; i += 2) {
      const angle = random() * 2 * Math.PI;
      lattice[i] = Math.cos(angle);
      lattice[i + 1] = Math.sin(angle);
    }
    for (let y = 0; y < SIZE; ++y) {
      const row = Math.floor(y / stride);
      const j = y - row * stride;
      const v = (j + 0.5) / stride;
      const a = row * cells;
      const b = ((row + 1) % cells) * cells;
      let p = y * SIZE;
      for (let x = 0; x < cells; ++x) {
        const x1 = (x + 1) % cells;
        const tl = (a + x) * 2, tr = (a + x1) * 2;
        const bl = (b + x) * 2, br = (b + x1) * 2;
        // Interpolate the corner gradients down each column once per row.
        const l = (1 - fade[j]) * lattice[tl] + fade[j] * lattice[bl];
        const r = (1 - fade[j]) * lattice[tr] + fade[j] * lattice[br];
        const ly = (1 - fade[j]) * v * lattice[tl + 1] + fade[j] * (v - 1) * lattice[bl + 1];
        const ry = (1 - fade[j]) * v * lattice[tr + 1] + fade[j] * (v - 1) * lattice[br + 1];
        for (let i = 0; i < stride; ++i) {
          const u = (i + 0.5) / stride;
          const left = ly + u * l;
          field[p++] += gain * (left + fade[i] * (ry + (u - 1) * r - left));
        }
      }
    }
  }
}

// Each seed writes a rounded dome into the nearest-distance field, including
// over tile boundaries. This avoids a nine-cell search at every texel.
function billows(field, nearest, random, start, end) {
  field.fill(0);
  for (let cells = start, gain = 1; cells <= end; cells *= 2, gain *= 0.56) {
    const stride = SIZE / cells;
    nearest.fill(stride * stride);
    for (let y = 0; y < SIZE; y += stride) {
      for (let x = 0; x < SIZE; x += stride) {
        const cx = x + random() * stride;
        const cy = y + random() * stride;
        const x0 = Math.ceil(cx - stride), y0 = Math.ceil(cy - stride);
        for (let j = y0; j < cy + stride; ++j) {
          const dy = (j - cy) ** 2;
          const row = (j & MASK) * SIZE;
          for (let i = x0; i < cx + stride; ++i) {
            const p = row + (i & MASK);
            const d = (i - cx) ** 2 + dy;
            if (d < nearest[p]) nearest[p] = d;
          }
        }
      }
    }
    const scale = 1 / (stride * stride);
    for (let p = 0; p < field.length; ++p) {
      const dome = 1 - nearest[p] * scale;
      field[p] += gain * dome * dome;
    }
  }
}

// All channels have a midpoint of .5 and standard deviation of .13.
function pack(field, data, channel) {
  let sum = 0, squares = 0;
  for (let i = 0; i < field.length; ++i) {
    sum += field[i];
    squares += field[i] * field[i];
  }
  const mean = sum / field.length;
  const gain = 255 * 0.13 / Math.sqrt(squares / field.length - mean * mean);
  for (let i = 0; i < field.length; ++i) data[i * 4 + channel] = (field[i] - mean) * gain + 127.5;
}

export function cloudNoise() {
  let seed = 0x32d9ba43;
  function random() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }
  const field = new Float32Array(SIZE * SIZE);
  const scratch = new Float32Array(SIZE * SIZE);
  const bytes = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (const channel of [0, 2]) {
    turbulence(field, scratch, random);
    pack(field, bytes, channel);
  }
  billows(field, scratch, random, 8, 128);
  pack(field, bytes, 1);
  billows(field, scratch, random, 32, 32);
  pack(field, bytes, 3);
  const texture = new T.DataTexture(new Uint8Array(bytes.buffer), SIZE, SIZE);
  texture.name = 'Duesund cloud noise';
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
