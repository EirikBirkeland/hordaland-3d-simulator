"""Periodic 55 mm patch of Cancer pagurus cuticle, layered over shell colours.

The spacing and pale crowns of the granules follow the dorsal photograph at
https://commons.wikimedia.org/wiki/File:Cancer_pagurus.jpg. No image input.
"""
import numpy as np


def tile(n):
    """Pack linear reflectance / 2, relief, roughness and pigment shift."""
    rng = np.random.default_rng(251814)
    shape = (n, n)
    scale = n / 1024
    frequency = np.fft.fftfreq(n).astype('f') * scale
    k2 = (2 * np.pi ** 2) * (frequency[:, None] ** 2 + frequency[None, :n//2+1] ** 2)

    def noise(sigma):
        # Fourier filtering keeps the fields isotropic and periodic.
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        a = np.fft.irfft2(f * np.exp(-k2 * sigma**2), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    # The tiny cream crowns occur in staggered, curving rows. Distort
    # the rows coherently, then vary the sizes and colours individually.
    x, y = np.meshgrid(np.arange(n, dtype='f') / n, np.arange(n, dtype='f') / n)
    x = x * 66 + .61 * noise(54) + .18 * noise(15) + .031 * noise(3)
    y = y * 76 + .58 * noise(50) + .20 * noise(17) + .035 * noise(3)
    seeds = rng.random((5, 76, 66), dtype='f')
    d2 = np.full(shape, 9, dtype='f')
    tint = np.zeros(shape, dtype='f')
    for row in (-1, 0, 1):
        j = y.round().astype('i') + row
        u = x - (j % 2).astype('f') * .5
        for col in (-1, 0, 1):
            i = u.round().astype('i') + col
            a, b, radius, aspect, warmth = seeds[:, j % 76, i % 66]
            dx = u - i.astype('f') + .29 * (a - .5)
            dy = y - j.astype('f') + .30 * (b - .5)
            q = (dx**2 + (.54 + .4 * aspect) * dy**2) / (.168 + .128 * radius)**2
            tint = np.where(q < d2, warmth, tint)
            np.minimum(q, d2, out=d2)

    grain = noise(.65)
    fine = noise(1.6)
    haze = .60 * noise(37) + .43 * noise(12) + .34 * noise(5) + .19 * fine
    rust = .72 * noise(75) + .53 * noise(23) + .33 * noise(8) + .21 * fine
    wear = sat(.7 * haze + .38 * rust + .2 * grain - .87)
    d2 *= np.maximum(.45, 1 + .14 * fine + .065 * grain)
    dome = np.exp(-.73 * d2)
    crown = np.exp(-1.28 * d2**1.6) * (.32 + .82 * tint) * sat(.83 - .25 * haze)
    foot = np.exp(-1.85 * (np.sqrt(d2) - 1.28)**2) * (.72 + .28 * tint)
    # A much finer, irregular second population fills the interstices.
    bead = sat(.60 * fine + .34 * grain - .37) * (1 - dome)
    pore = sat(.64 * noise(.92) - 1.03) + sat(.65 * noise(3.1) - 1.61)
    cavity = sat(pore * (1.11 - .44 * dome) + .12 * foot)

    # Thin, tapering scores in the upper pigmented layer. Wrap the
    # footprint of each scratch across the edges, including its bent tip.
    scratches = np.zeros(shape, dtype='f')
    for _ in range(53):
        cx, cy = rng.uniform(0, n, 2)
        angle = rng.uniform(0, np.pi)
        reach = rng.uniform(9, 68) * scale
        width = rng.uniform(.46, 1.45) * scale
        extent = int(np.ceil(1.2 * reach + 4 * width))
        px = np.arange(int(cx)-extent, int(cx)+extent+1)
        py = np.arange(int(cy)-extent, int(cy)+extent+1)
        dx, dy = px - cx, py[:, None] - cy
        c, s = np.cos(angle), np.sin(angle)
        t = (dx*c + dy*s) / reach
        v = (dx*s - dy*c + t*t * rng.uniform(-.09, .09) * reach) / width
        mark = np.exp(-v*v) * sat(1 - t*t) * rng.uniform(.27, 1)
        idx = np.ix_(py % n, px % n)
        scratches[idx] = np.maximum(scratches[idx], mark)
    score = scratches * sat(.79 + .24 * fine + .21 * grain)
    glints = sat(.62 * fine + .48 * grain + .45 * haze - 1.81)
    pale = .22 * wear + .78 * glints + .68 * score
    relief = ((.176 * dome - .025 * foot + .043 * bead) * (1 - .68 * wear)
              + .022 * noise(5) + .015 * fine + .007 * grain
              - .122 * cavity - .075 * score)
    pigment = (.039 * haze + .044 * rust + .24 * crown + .035 * bead
               + .014 * grain + .24 * pale - .043 * foot - .25 * cavity)
    hue = .025 * rust + .013 * haze + .17 * crown + .33 * pale - .18 * cavity
    rough = (.408 + .025 * haze + .018 * grain + .013 * fine + .09 * cavity
             + .046 * foot - .092 * dome - .091 * wear + .098 * score)
    return np.stack((sat(.50 + pigment - pigment.mean()),
                     sat(.50 + relief - relief.mean()),
                     np.clip(rough, .22, .65),
                     sat(.50 + hue - hue.mean())), axis=-1).astype('f')
