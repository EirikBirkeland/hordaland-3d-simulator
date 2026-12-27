"""A 73 mm patch of Eledone cirrhosa skin.

Kåre Telnes' Korsvika photographs 7013 and 7047 show ivory granules in
clouds amid branching russet streaks. The Halten close-up 3277 shows
finer orange stippling between the little peaks of the skin.
https://www.seawater.no/fauna/mollusca/cirrhosa.html
Photographic references only. All surface data is procedural.
"""
import numpy as np


def tile(n):
    """Return half the linear tone multiplier, relief, roughness and tint."""
    rng = np.random.default_rng(70473277)
    shape = (n, n)
    scale = n / 1024
    f = np.fft.fftfreq(n).astype('f') * scale
    k2 = (2 * np.pi**2) * (f[:, None]**2 + f[None, :n//2+1]**2)

    def noise(width, aspect=1.0):
        power = k2
        if aspect != 1:
            power = k2 + (2 * np.pi**2 * (aspect**2 - 1)) * f[None, :n//2+1]**2
        spectrum = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        spectrum[0, 0] = 0
        field = np.fft.irfft2(spectrum * np.exp(-power * width**2), s=shape).astype('f')
        return field / max(field.std(), 1e-6)

    def sat(x):
        return np.clip(x, 0, 1)

    grain = noise(.67)
    fine = noise(1.55)
    knots = noise(3.7)
    folds = noise(9, 1.32)
    blush = .59 * noise(53) + .54 * noise(21, 1.45) + .38 * folds + .24 * knots

    # Smaller neighbours of the modelled papillae. Each has a broad
    # fluted skirt and a narrow irregular summit.
    tissue = np.zeros(shape, dtype='f')
    for _ in range(1670):
        cx, cy = rng.uniform(0, n, 2)
        r = rng.uniform(6.5, 19) * scale
        extent = int(np.ceil(2.1 * r))
        x = np.arange(int(cx)-extent, int(cx)+extent+1)
        y = np.arange(int(cy)-extent, int(cy)+extent+1)
        idx = np.ix_(y % n, x % n)
        dx = (x - cx) / r
        dy = (y[:, None] - cy) / (r * rng.uniform(.67, 1.16))
        angle = np.arctan2(dy, dx) + rng.uniform(0, 2*np.pi)
        radius = np.hypot(dx, dy) * (1 + .13*np.cos(3*angle) + .08*np.sin(5*angle))
        radius *= np.clip(1 + .123*knots[idx] + .074*fine[idx], .70, 1.32)
        mound = sat(1 - (radius * .79)**1.36)**2 * rng.uniform(.34, 1.0)
        tissue[idx] = np.maximum(tissue[idx], mound)

    # Activity varies together in patches, staying lower on the cream tips.
    activity = sat(.49 + .34*blush + .095*fine - .62*tissue)
    border = sat(.96 - np.abs(.74*folds + .28*knots + .064*fine)*3.2)
    furrow = border * sat(.48 + .37*noise(16) - 1.35*tissue)

    jitter = .064*grain + .093*fine

    def cells(count, full, offset):
        # Random subpixel centres. Expansion controls both diameter
        # and opacity. Offset the two populations so their patches overlap
        # only in places. Wrap every disc onto the opposite edges.
        x, y, size, opacity, angle, aspect = rng.random((6, count), dtype='f')
        x *= n
        y *= n
        ix, iy = x.astype('i'), y.astype('i')
        expansion = sat(.72 * activity[iy, ix] + .46 * opacity + offset)
        r = full * (.26 + .74*expansion) * (.52 + .48*size) * scale
        alpha = (.32 + .68*expansion) * sat(1.6*r)
        s, c = np.sin(angle*np.pi), np.cos(angle*np.pi)
        shape_factor = 1 + .77 * aspect
        discs = np.zeros(shape, dtype='f')
        reach = int(np.ceil(full * scale * 1.2 + .5))
        dx0, dy0 = ix.astype('f') - x, iy.astype('f') - y
        for j in range(-reach, reach+1):
            py = (iy + j) % n
            dy = dy0 + j
            for i in range(-reach, reach+1):
                px = (ix + i) % n
                dx = dx0 + i
                d = np.hypot(dx*c + dy*s, (dy*c - dx*s)*shape_factor)
                edge = r - d + jitter[py, px] * r
                stamp = alpha * sat(.53 + edge / (.82 + .17*r))
                np.maximum.at(discs, (py, px), stamp)
        return discs

    russet = cells(34400, 4.3, -.08)
    amber = cells(54900, 2.45, .02)
    # Small pale flecks cluster where the surrounding pigment retracts.
    flecks = sat(.58*knots + .27*fine + .22*grain - .85) * (1 - .69*activity)
    crown = sat(tissue * (1.7 + .30*fine + .23*knots) - .20)
    ivory = sat(.62*tissue + .63*crown + flecks + .12*knots - .06)
    ochre = .61*russet + .39*amber
    pigment = (.072*(.5 - activity) + .027*knots + .017*fine + .009*grain
               + .211*ivory - .254*ochre - .066*furrow)
    tint = .305*ivory - .281*russet - .032*amber - .066*furrow - .043*blush

    # Chromatophores are beneath the wet surface. Separate the relief
    # from their colour, so that expanded cells don't read as pits.
    beads = sat(.53*knots + .39*fine + .15*grain - .60)
    relief = (.268*tissue + .034*crown + .065*beads + .026*folds + .022*knots
              + .022*fine + .015*grain - .085*furrow)
    rough = (.39 + .022*blush + .023*knots + .019*fine + .013*grain
             - .079*tissue - .045*beads + .073*furrow)
    return np.stack((sat(.50 + pigment - pigment.mean()),
                     sat(.50 + relief - relief.mean()),
                     np.clip(rough, .21, .61),
                     sat(.50 + tint - tint.mean())), axis=-1).astype('f')
