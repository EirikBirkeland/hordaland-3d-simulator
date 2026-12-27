"""Cycloid scales of marine Atlantic salmon and sea trout.

The swimming salmon at Atlanterhavsparken (arter/laks) shows short silver
flashes in staggered rows. In IMR's brown-trout photographs the same fine
relief is quieter under the olive pigment. The spots belong to the model.
"""
import numpy as np


def tile(n):
    """Return a periodic patch of 22 by 22 overlapping scales."""
    rng = np.random.default_rng(772438)
    shape = (n, n)
    k = np.fft.fftfreq(n).astype('f') * (n / 512)
    k2 = (2 * np.pi**2) * (k[:, None]**2 + k[None, :n//2+1]**2)

    def blur(a, radius):
        b = np.fft.rfft2(a) * np.exp(-k2 * radius**2)
        return np.fft.irfft2(b, s=shape).astype('f')

    def noise(radius):
        a = blur(rng.standard_normal(shape, dtype='f'), radius)
        return (a - a.mean()) / max(a.std(), 1e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    # Follow the sweeping diagonal rows. Keep the local warp much shorter
    # than a scale so adjacent rows nest even around the tile boundaries.
    count = 22
    u, v = np.meshgrid(np.arange(n, dtype='f') * (count / n),
                       np.arange(n, dtype='f') * (count / n))
    x = u + .29*noise(58) + .084*noise(19) + .009*noise(4)
    y = v + .24*noise(49) + .059*noise(16) + .009*noise(4)

    # Visit half-columns from head to tail. In each, only the closest
    # row can be visible. The first lip that extends over this point owns
    # it. Keep the distance to its covering neighbour for the narrow shadow.
    seeds = 2*rng.random((7, count, count), dtype='f') - 1
    start = np.floor(2*x).astype('i') + 1
    free = np.ones(shape, dtype=bool)
    behind = np.full(shape, 2, dtype='f')
    data = np.zeros((7, n, n), dtype='f')
    for step in range(4):
        i = start - step
        j = 2*np.rint((y - (i % 2).astype('f'))*.5).astype('i') + i % 2
        dx = x - .5*i.astype('f')
        dy = y - j.astype('f')
        shift, slant, bow, sheen, tilt, clarity, phase = seeds[:, j % count, (i//2) % count]
        # Free posterior margins face left. The ends curl under the
        # next two scales, leaving a rounded diamond of exposed silver.
        curve = .46 + .04*bow
        slope = (2*curve + .68*dy**2)*dy + .024*slant
        distance = (dx - .032*shift - .024*slant*dy - (curve + .17*dy**2)*dy**2)
        distance /= np.sqrt(1 + slope**2)
        visible = free & (distance >= 0)
        for dst, src in zip(data, (distance, dx, dy, sheen, tilt, clarity, phase)):
            np.copyto(dst, src, where=visible)
        free &= ~visible
        np.minimum(behind, -distance, out=behind, where=free)

    d, dx, dy, sheen, tilt, clarity, phase = data
    grain, fine, foil = noise(.44), noise(1.06), noise(2.6)
    film = .68*noise(46) + .44*noise(13) + .28*foil
    coverage = sat(.68 + .24*clarity + .19*film + .17*foil + .05*fine)
    rim = np.exp(-((d - .062)/.048)**2) * coverage
    shadow = np.exp(-(behind/.064)**2) * coverage
    # Slightly tilted reflecting faces under a smooth mucous layer.
    face = sat(1 - .94*dx - .7*dy**2)
    facet = np.exp(-((dy + .42*tilt + (.28 + .34*phase)*dx)/.28)**2)
    facet *= sat(.66 + .32*sheen + .19*foil + .08*fine) * sat(behind*7)
    # Very fine, incomplete growth ridges inside the exposed arc.
    rings = np.sin((37 + 4*phase)*d + 3*phase + .27*foil)
    rings *= sat(6*d) * sat(5*behind) * sat(.62 + .20*film + .18*fine)
    flash = sat(.56*foil + .31*fine + .15*grain + .38*sheen + .32*facet - 1.16)
    pepper = sat(-.60*fine - .34*grain - .20*foil - 1.21)
    relief = ((.127*face + .040*rim - .043*shadow) * (.97 + .28*clarity + .07*film)
              + .027*tilt*dy + .036*facet + .020*rings + .015*foil + .013*fine)
    relief = blur(relief, .73) + .0095*grain
    tone = (.036*sheen + .055*facet + .064*rim - .107*shadow + .015*film
            + .013*rings + .013*fine + .009*grain + .154*flash - .077*pepper)
    rough = (.32 - .029*sheen - .036*facet - .042*rim + .064*shadow + .016*film
             + .010*foil + .009*fine - .048*flash + .023*pepper)
    tint = (.043*sheen + .031*phase + .027*film + .081*rim - .072*shadow
            + .046*facet + .101*flash - .067*pepper)
    return np.stack((sat(.5 + tone - tone.mean()),
                     sat(.5 + relief - relief.mean()),
                     np.clip(rough, .20, .56),
                     sat(.5 + tint - tint.mean())), axis=-1).astype('f')
