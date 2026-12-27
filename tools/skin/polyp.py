"""Soft, wet surface shared by anemones, cup coral and the sea lemon.

Photo cues: fine pleats on the MarLIN beadlet, glassy pink bands on Telnes's
Urticina (IMG2015-7255), speckled Caryophyllia tentacles (IMG2017-5146)
and pale grains in patches on Doris (CRW_7949). The larger tubercles and
bands belong to the models. All surface data below is procedural.
"""
import numpy as np


def tile(n):
    """Periodic tone, height, roughness and tint at four tiles per length."""
    rng = np.random.default_rng(817327)
    shape = (n, n)
    scale = n / 512
    w = np.fft.fftfreq(n).astype('f') * (np.sqrt(2) * np.pi * scale)
    fx2, fy2 = w[None, :n//2+1]**2, w[:, None]**2

    def noise(sx, sy=None):
        if sy is None:
            sy = sx
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        a = np.fft.irfft2(f * np.exp(-sx*sx*fx2 - sy*sy*fy2), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(x):
        return np.clip(x, 0, 1)

    # Broken pleats in stretched tissue. Shift both sides of each fine
    # furrow together so that little parallel ripples come and go.
    y = np.arange(n, dtype='f')[:, None]
    y = y + scale * (9 * noise(24) + 1.5 * noise(6) + .18 * noise(1.7))
    j = np.floor(y).astype('i')
    x = np.arange(n)

    def bend(a):
        low = a[j % n, x]
        return low + (a[(j+1) % n, x] - low) * (y-j.astype('f'))

    veil = .67 * noise(36) + .43 * noise(12) + .31 * noise(5)
    tension = sat(.52 + .22 * noise(19) + .14 * veil)
    folds = bend(.72 * noise(10, 2.1) + .42 * noise(5, 1.05))
    furrow = sat(-.77 * folds - .38)**1.6 * tension
    threads = bend(noise(2.1, 6.4)) * (1 - tension)

    # Shallow, irregularly spaced grains in a thin film. Raised areas
    # may be milky or nearly clear, with small eccentric pale centres.
    swell = np.zeros(shape, dtype='f')
    milk = np.zeros_like(swell)
    for _ in range(1820):
        cx, cy = rng.uniform(0, n, 2)
        r = scale * (1.8 + 5.5 * rng.random()**2)
        outer = int(np.ceil(1.65 * r))
        px = np.arange(int(cx) - outer, int(cx) + outer + 1)
        py = np.arange(int(cy) - outer, int(cy) + outer + 1)
        a = rng.uniform(0, np.pi)
        dx, dy = (px-cx) / r, (py[:, None]-cy) / r
        u = dx*np.cos(a) + dy*np.sin(a)
        v = (dy*np.cos(a) - dx*np.sin(a)) * rng.uniform(.87, 1.35)
        cap = sat(1 - .67 * (u*u + v*v))**2.2
        ou, ov = rng.uniform(-.22, .22, 2)
        core = np.exp(-7 * ((u-ou)**2 + (v-ov)**2))
        idx = np.ix_(py % n, px % n)
        rise = rng.uniform(.35, 1)
        swell[idx] = np.maximum(swell[idx], cap * rise)
        milk[idx] = np.maximum(milk[idx], (.58*cap + .42*core) * rng.random()**.6)

    # Deeper, warm pigment appears in little constellations under the
    # glassy skin. A finer powder of pale dots collects on the grains.
    fine, silk = noise(1.4), noise(.63)
    pigment = .56 * noise(29) + .53 * noise(9) + .33 * noise(3.4)
    fleck = sat(.63 * noise(2.2) + .29 * fine + .24 * pigment - .77)
    powder = sat(.59 * fine + .32 * silk + .20 * veil + .42 * swell - .91)
    light = milk * sat(.74 + .19 * veil - .18 * pigment + .12 * fine)
    grain = sat(.52 * fine + .32 * silk - .28)
    relief = (.115 * swell + .052 * grain + .015 * fine + .006 * silk
              + .021 * threads + .021 * folds * tension - .070 * furrow
              + .035 * noise(6.3) + .023 * veil)
    tone = (.043 * veil - .034 * pigment + .019 * folds * tension
            + .013 * threads - .072 * furrow + .24 * light + .13 * powder
            - .164 * fleck + .011 * fine + .007 * silk)
    tint = (.017 * veil - .019 * pigment + .24 * light + .18 * powder
            - .168 * fleck - .052 * furrow)
    rough = (.323 - .026 * veil - .067 * swell + .053 * furrow
             + .029 * pigment + .011 * silk + .013 * fine - .045 * powder)

    def centered(a):
        return sat(.5 + a - a.mean())

    return np.stack((centered(tone), centered(relief), np.clip(rough, .20, .58),
                     centered(tint)), axis=-1).astype('f')
