"""Slick exumbrella, 2.5 repeats across the bell.

Visual cues from the Institute of Marine Research photos of Cyanea lamarckii
(blue-above.jpg) and Periphylla periphylla (helmet-red.jpg), and Kåre
Telnes's Aurelia aurita CRW_1163 and IMG2015-9669. Pale wisps and scattered
pinpoints show through clear gel. The model supplies the radial canals.
"""
import numpy as np


def tile(n):
    """Return periodic linear tone, height, roughness and signed tint."""
    rng = np.random.default_rng(340118)
    shape = (n, n)
    scale = n / 512
    freq = (np.fft.fftfreq(n) * scale * 2 * np.pi).astype('f')
    u, v = freq[None, :n//2 + 1], freq[:, None]
    k2 = u*u + v*v

    def field(width, length=0, angle=0):
        # Gaussian blur, optionally stretched along the local fibre bundle.
        power = k2 * width**2
        if length:
            axis = u * np.cos(angle) + v * np.sin(angle)
            power = power + axis**2 * (length**2 - width**2)
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        a = np.fft.irfft2(f * np.exp(-.5*power), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    # Bend two overlapping planes of striations together. Let shallow
    # undulations bring one or the other into focus across the surface.
    y, x = np.indices(shape, dtype='f')
    x += scale * (8 * field(30) + 1.4 * field(8))
    y += scale * (8 * field(30) + 1.4 * field(8))
    i, j = np.floor(x).astype('i'), np.floor(y).astype('i')
    a, b = x - i, y - j
    i, j = i % n, j % n
    p, q = (i + 1) % n, (j + 1) % n

    def bent(f):
        return ((1-b) * (f[j, i] * (1-a) + f[j, p] * a) +
                b * (f[q, i] * (1-a) + f[q, p] * a)).astype('f')

    focus = .5 + .5 * np.tanh(.93 * field(53) + .42 * field(17))
    veil = bent(focus * field(5.6, 31, .71) +
                (1-focus) * field(4.7, 27, -1.18))
    silk = bent(focus * field(1.12, 12, .71) +
                (1-focus) * field(.96, 10, -1.18))
    haze = .66 * field(37) + .47 * field(13) + .29 * field(4.5)
    fold = np.clip(.72 + .15 * veil + .1 * haze, .22, 1) * silk
    fine, grain = field(1.68), field(.72)

    # Tiny, unevenly spaced flecks suspended at different depths. Some
    # have one or two smaller neighbours. Only the shallow ones dimple
    # the film. Wrap the footprints themselves to avoid clipped edges.
    cloud, surface = np.zeros((2, n, n), dtype='f')
    for cx, cy in rng.uniform(0, n, (245, 2)):
        radius = rng.uniform(.72, 2.15) * scale
        depth = rng.random()
        for k in range(1 + rng.poisson(.57)):
            dx, dy = rng.normal(0, 3.7 * radius, 2) if k else (0, 0)
            x0, y0 = cx + dx, cy + dy
            r = radius * (.65 + .76 * depth) * (.63 if k else 1)
            w = int(np.ceil(4*r))
            px = np.arange(int(x0)-w, int(x0)+w+1)
            py = np.arange(int(y0)-w, int(y0)+w+1)
            d2 = ((px-x0)**2 + (py[:, None]-y0)**2) / r**2
            halo = np.exp(-.56*d2)
            mark = np.exp(-1.3*d2) * rng.uniform(.63, 1.06)
            patch = np.ix_(py % n, px % n)
            cloud[patch] += (mark + .35 * halo) * (1 - .71 * depth)
            surface[patch] += (mark - .28 * halo) * (1 - depth)**2

    fleck = np.minimum(cloud, 1) * np.clip(1 + .11*fine, .63, 1.1)
    dust = np.clip(.52*grain + .22*fine + .11*haze - 1.27, 0, 1)
    # Clear film over diffuse gel. Let the broader folds carry relief
    # while the submerged strands are most apparent in transmitted colour.
    tone = (.024*haze + .016*veil + .023*fold + .009*fine + .006*grain
            + .25*fleck + .16*dust)
    relief = (.042*veil + .026*np.tanh(fold) + .033*fine + .0105*grain
              + .046*field(6) + .115*surface + .035*dust)
    rough = (.254 + .013*haze + .014*veil + .014*fine + .008*grain
             - .022*fold - .038*surface)
    tint = .021*haze + .015*veil + .025*fold + .31*fleck + .18*dust

    def centered(f):
        return np.clip(.5 + f - f.mean(), 0, 1)

    return np.stack((centered(tone), centered(relief),
                     np.clip(rough, .2, .36), centered(tint)), axis=-1).astype('f')
