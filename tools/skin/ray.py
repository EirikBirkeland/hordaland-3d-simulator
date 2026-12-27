"""Fine skin of Raja clavata and Amblyraja hyperborea.

Kåre Telnes' CRW_5227 and CRW_5242 show tiny bright points in dark
freckling, with broken cream runs between spots. Carolyn Miri's dorsal
Arctic skate photos for DFO show softer mottling and pools of gloss.
The disc markings and large thorns already belong to the mesh.
"""
import numpy as np


def tile(n):
    """A periodic patch about 28 cm wide at three repeats per animal."""
    rng = np.random.default_rng(179218)
    shape = (n, n)
    scale = n / 512
    freq = (np.fft.fftfreq(n) * scale).astype('f')
    k2 = (2 * np.pi**2) * freq**2

    def noise(sx, sy=None):
        if sy is None:
            sy = sx
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        f *= np.exp(-k2[None, :n//2+1]*sx**2 - k2[:, None]*sy**2)
        a = np.fft.irfft2(f, s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(x):
        return np.clip(x, 0, 1)

    grain = noise(.45)
    fine = noise(1.08)
    cloud = .67 * noise(32) + .55 * noise(12) + .34 * noise(4.1)
    film = .64 * noise(21, 14) + .52 * noise(6, 4) + .25 * fine

    # Broken patches of pigment under the translucent surface. The flecks
    # have uneven edges and small, more concentrated centres.
    wash = noise(12, 6) + .56 * noise(5, 2.5) + .22 * fine
    pale = sat(.74 * wash + .25 * cloud - .61 + .12 * grain)
    field = .84 * noise(2.9) + .42 * noise(1.44) + .2 * grain - .27 * cloud
    mottle = sat(.81 * field - .73) * sat(.81 - .22 * wash)
    speck = sat(.72 * noise(.66) + .39 * field - 1.24)
    pore = sat(.85 * noise(.85) - 1.75)

    # Scatter the tiny denticles at local maxima of an isotropic field.
    # Natural separation without rows. Wrap the whole footprint of each
    # denticle around the tile, including the part past its centre.
    sites = noise(1.2)
    step = max(1, round(scale))
    peak = np.ones(shape, dtype=bool)
    for i in (-step, 0, step):
        for j in (-step, 0, step):
            if i or j:
                peak &= sites > np.roll(sites, (i, j), axis=(0, 1))
    y, x = np.nonzero(peak)
    angle = .44 * noise(18)[y, x] + .37 * noise(5)[y, x]
    height = np.zeros(shape, dtype='f')
    glint = np.zeros_like(height)
    root = np.zeros_like(height)
    radius = int(np.ceil(5 * scale))
    grid = np.arange(-radius, radius+1)
    dx, dy = (v.ravel()[None, :] for v in np.meshgrid(grid, grid))
    for start in range(0, len(y), 512):
        batch = slice(start, start+512)
        py, px = y[batch, None], x[batch, None]
        a, b, c, d, e, f, g = rng.random((7, len(py), 1), dtype='f')
        u = (dx.astype('f') + a - .5) / scale
        v = (dy.astype('f') + b - .5) / scale
        theta = angle[batch, None] + .91 * (c - .5)
        cs, sn = np.cos(theta), np.sin(theta)
        size = .89 + .64 * d + .71 * e**12
        # Low, broad foot with a keel narrowing to a backward point (-X).
        s = (u * cs + v * sn) / size
        t = (v * cs - u * sn) / (size * (.66 + .24 * f))
        r = (s - .22)**2 + t**2
        base = np.exp(-.88 * r)
        keel = np.exp(-.89 * (s+.48)**2 - (t / (.39 + .44*sat(s+.81)))**2)
        strength = (.42 + .58 * g) * sat(.85 - .22 * film[py, px])
        at = (np.mod(py + dy, n), np.mod(px + dx, n))
        np.maximum.at(height, at, strength * (.49 * base + .83 * keel))
        np.maximum.at(glint, at, strength * keel * (.38 + .84 * f**3 + .63 * e**9))
        np.maximum.at(root, at, strength * np.exp(-2.6 * (np.sqrt(r)-1.09)**2))

    relief = (.132 * height - .027 * root + .015 * film + .017 * fine
              + .009 * grain - .076 * pore)
    pigment = (.032 * cloud + .115 * pale - .169 * mottle - .157 * speck
               + .021 * fine + .019 * grain + .45 * glint - .112 * root - .113 * pore)
    rough = (.363 - .042 * film + .015 * fine + .023 * grain + .058 * root
             - .098 * height + .103 * pore)
    tint = (.026 * cloud + .129 * pale - .161 * mottle - .124 * speck
            + .40 * glint - .093 * pore)
    return np.stack((sat(.5 + pigment - pigment.mean()),
                     sat(.5 + relief - relief.mean()),
                     np.clip(rough, .21, .66),
                     sat(.5 + tint - tint.mean())), axis=-1).astype('f')
