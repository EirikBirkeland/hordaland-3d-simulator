"""Wet skin for eel, conger and wolffish. One eighth of a body length.

Photo cues: Erling Svensen's swimming eel and wolffish beside a skate,
Øystein Paulsen's wolffish portrait (IMR), and MarLIN's Conger conger
profiles. Smooth sheen over diffuse mottling, little pinpricks of pale
pigment, short folds across the flank. No photographs used in the bake.
"""
import numpy as np


def tile(n):
    rng = np.random.default_rng(745810)
    shape = n, n
    scale = n / 512
    f = np.fft.fftfreq(n).astype('f') * (np.pi * scale)
    u, v = f[None, :n//2+1], f[:, None]

    def field(sx, sy=None, skew=0.):
        # A shear in frequency space inclines the short skin folds.
        k2 = (sx * u)**2 + ((sy or sx) * (v + skew * u))**2
        a = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        a[0, 0] = 0
        a = np.fft.irfft2(a * np.exp(-2 * k2), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    # Pigment seen through the clear surface layer. Both dark and pale
    # grains gather in patches and sometimes form larger broken flecks.
    grain = field(.78)
    soft = field(1.8)
    clouds = .38 * field(32, 23) + .53 * field(12, 8) + .5 * field(4.7)
    fleck = sat(.6 * soft + .4 * grain + .25 * clouds + .27 * field(3) - 1.18)
    ink = sat(.55 * field(1.12) - .32 * grain - .30 * clouds + .31 * field(3.8) - .90)
    milk = sat(clouds * .53 + .23 * soft + .18 * grain - .75)

    # Tangled, tapering creases. The depressions have shallow raised
    # shoulders on either side and run obliquely in loose groups.
    tilt = sat(.48 + .45 * field(32))
    tissue = tilt * field(3.6, 14, .41) + (1 - tilt) * field(4, 16, -.32)
    tissue += .29 * field(4) + .052 * soft
    dist = np.abs(tissue) / .188
    depth = sat(.41 + .33 * field(14, 23) + .22 * field(5.8, 9))
    crease = depth * np.exp(-dist**2)
    shoulder = depth * np.exp(-.48 * (dist - 1.95)**2)

    # Recessed pores with translucent rims. The mouth stretches to
    # a short, curved slit on one side. Wrap each footprint on the torus.
    pores, lips, slits = np.zeros((3, n, n), dtype='f')
    for _ in range(245):
        cx, cy = rng.uniform(0, n, 2)
        r = scale * rng.uniform(.83, 2.35)
        angle = rng.normal(.0, .65)
        reach = r * rng.uniform(2.8, 6.7)
        w = int(np.ceil(reach + 3 * r))
        px = np.arange(int(cx)-w, int(cx)+w+1)
        py = np.arange(int(cy)-w, int(cy)+w+1)
        dx, dy = px - cx, py[:, None] - cy
        c, s = np.cos(angle), np.sin(angle)
        x, y = dx*c + dy*s, dy*c - dx*s
        d = np.sqrt((x * .83)**2 + y**2) / r
        bend = rng.uniform(-.21, .21) * x**2 / reach
        slit = np.exp(-((y - bend) / (.51 * r))**2) * sat(1 - (x / reach)**2)
        strength = rng.uniform(.4, 1)
        idx = np.ix_(py % n, px % n)
        pores[idx] = np.maximum(pores[idx], strength * np.exp(-d*d))
        lips[idx] = np.maximum(lips[idx], strength * np.exp(-2.8 * (d - 1.54)**2))
        slits[idx] = np.maximum(slits[idx], strength * slit * sat(-x / r))

    # Broad, glossier streaks follow the body. The coating smooths the
    # finest grain there while leaving the pores and folds perceptible.
    film = sat(.47 + .23 * field(39, 14) + .19 * field(11, 4))
    fine = .012 * grain + .016 * soft + .018 * field(1.23, 3.5) + .012 * field(4.5, 1.35)
    relief = (.03 * field(10, 6) + .022 * tissue + (1 - .43 * film) * fine
              + .036 * lips - .14 * pores - .064 * slits
              - .075 * crease + .024 * shoulder + .014 * fleck)
    pigment = (.022 * clouds + .012 * soft + .008 * grain + .032 * milk
               + .18 * fleck - .116 * ink + .062 * lips - .19 * pores
               - .059 * slits - .05 * crease + .012 * shoulder)
    roughness = (.315 - .088 * film + .014 * soft + .011 * grain
                 + .044 * crease + .074 * pores - .021 * lips + .027 * ink)
    tint = (.017 * clouds + .046 * milk + .164 * fleck - .067 * ink
            + .058 * lips - .086 * pores - .039 * crease)
    return np.stack((sat(.5 + pigment - pigment.mean()),
                     sat(.5 + relief - relief.mean()),
                     np.clip(roughness, .20, .52),
                     sat(.5 + tint - tint.mean())), axis=-1).astype('f')
