"""Dorsal cetacean skin, five repeats along the animal.

Photo cues from the Hordaland studies: the sheen of the NAMMCO white-sided
dolphin, Ecomare's harbour porpoises (Michael and Berend), the short pale
parallel marks on the Mediterranean pilot whale (picture-worl.org), and
the fine ridges in Rachel Moore's humpback portrait. No image data used.
"""
import numpy as np


def tile(n):
    """Pack tone, shallow relief, roughness and signed pigment variation."""
    rng = np.random.default_rng(41923)
    shape = n, n
    scale = n / 512
    u = np.fft.rfftfreq(n).astype('f') * scale
    v = np.fft.fftfreq(n).astype('f')[:, None] * scale

    def field(width, height=None, pitch=0):
        # A nonzero pitch isolates a band of transverse ridges with locally
        # changing spacing. All fields wrap on both axes.
        if height is None:
            height = width
        power = ((u - pitch) * width)**2 + (v * height)**2
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        a = np.fft.irfft2(f * np.exp(-2 * np.pi**2 * power), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    grain = field(.52)
    fine = field(1.45)
    fleck = field(3.7, 3)
    veil = .64 * field(34, 22) + .47 * field(13, 8) + .31 * fleck + .18 * fine
    rub = .62 * field(24) + .49 * field(7) + .28 * fleck + .22 * fine

    # Bend the ridges together over the flank. Leave smooth stretches where
    # they fade into the surface, especially on the most polished patches.
    x = np.arange(n, dtype='f') + scale * (10 * field(38) + 1.2 * field(10))
    lo = np.floor(x).astype('i')
    t = x - np.floor(x)
    y = np.arange(n)[:, None]
    def bend(a):
        return (1 - t) * a[y, lo % n] + t * a[y, (lo + 1) % n]

    furrow = bend(field(2.1, 10, .172))
    fold = bend(field(4, 18, .059))
    striae = np.tanh(.94 * furrow) * (.24 + .76 * sat(.53 + .28 * rub + .15 * fold))

    # Intermittent old rake marks in twos or threes, with isolated finer
    # abrasions. Each group shares an arc, but individual tips trail off.
    mark = np.zeros(shape, dtype='f')
    edge = np.zeros_like(mark)
    for group in range(28):
        cx, cy = rng.uniform(0, n, 2)
        angle = rng.uniform(-1, 1)
        c, s = np.cos(angle), np.sin(angle)
        reach = rng.uniform(17, 58) * scale
        bend_amt = rng.uniform(-.13, .13) * reach
        spacing = rng.uniform(4, 10) * scale
        count = rng.integers(2, 4) if group < 4 else 1
        extent = int(np.ceil(1.42 * reach + 28 * scale))
        px = np.arange(int(cx) - extent, int(cx) + extent + 1)
        py = np.arange(int(cy) - extent, int(cy) + extent + 1)
        ix = np.ix_(py % n, px % n)
        dx, dy = px - cx, py[:, None] - cy
        along = (dx * c + dy * s) / reach
        across = dy * c - dx * s + bend_amt * along**2 + .37 * scale * fleck[ix]
        for i in range(count):
            q = (along + rng.uniform(-.23, .23)) / rng.uniform(.66, 1.1)
            fade = sat(1 - q*q)
            width = rng.uniform(.67, 1.72) * scale * (.45 + .55 * fade)
            offset = spacing * (i - .5 * (count - 1)) * (1 + rng.uniform(-.12, .12) * along)
            d = (across - offset) / width
            strength = rng.uniform(.35, .98) * fade
            mark[ix] = np.maximum(mark[ix], strength * np.exp(-d*d))
            edge[ix] = np.maximum(edge[ix], strength * np.exp(-.82 * (np.abs(d) - 1.73)**2))
    score = mark * sat(.76 + .19 * fine + .14 * grain + .13 * rub)

    # Patchy loss of the outer layer leaves fine pale flecks and a duller
    # finish. Keep pigment changes small over black and white markings.
    wear = sat(.89 * rub + .28 * grain + .21 * striae - 1.22)
    speck = sat(.66 * fine + .32 * grain + .22 * veil - 1.52)
    tone = (.026 * veil + .013 * rub + .009 * fine + .006 * grain + .008 * striae
            + .005 * fold + .072 * wear - .079 * speck + .19 * score - .044 * edge)
    relief = (.012 * grain + .009 * fine + .012 * fleck + .017 * fold + .027 * striae
              - .023 * wear - .081 * score + .026 * edge)
    rough = (.282 + .019 * rub + .010 * fine + .010 * grain - .012 * striae
             + .058 * wear + .092 * score - .029 * edge)
    hue = .012 * veil + .054 * wear - .050 * speck + .142 * score - .018 * edge
    return np.stack((sat(.5 + tone - tone.mean()), sat(.5 + relief - relief.mean()),
                     np.clip(rough, .2, .58), sat(.5 + hue - hue.mean())), axis=-1).astype('f')
