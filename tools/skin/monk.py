"""A 286 mm patch of the soft skin of Lophius piscatorius.

References are Kåre Telnes's Munkholmen and Bjørnøya photographs (DSC09224,
dsc03933 at seawater.no/fauna/chordata/piscatorius.html) and the swimming
breiflabb photographed for hi.no. Look for the dark scalloped flecks breaking
up the edges of pale patches, pinprick cream dots and shallow fleshy folds.
Only generated fields go into the material.
"""
import numpy as np


def tile(n):
    rng = np.random.default_rng(39339224)
    shape = (n, n)
    # Lengths below are measured in 0.28 mm increments. All filtering wraps.
    scale = n / 1024
    freq = np.fft.fftfreq(n).astype('f') * scale
    k = -2 * np.pi**2 * freq**2
    kx, ky = k[None, :n // 2 + 1], k[:, None]

    def blur(a, sx, sy=None):
        kernel = np.exp(kx * sx**2 + ky * (sy or sx)**2)
        return np.fft.irfft2(np.fft.rfft2(a) * kernel, s=shape).astype('f')

    def noise(sx, sy=None):
        a = blur(rng.standard_normal(shape, dtype='f'), sx, sy)
        return (a - a.mean()) / max(a.std(), 1e-6)

    def sat(x):
        return np.clip(x, 0, 1)

    def soft(x):
        x = sat(x)
        return x*x*(3 - 2*x)

    # Small dark lobes form broken chains around islands of pale skin.
    # Scatter their centres along only part of each ragged contour, then
    # coalesce adjacent lobes. This leaves open space between the chains.
    grain = noise(.61)
    stipple = noise(1.34)
    fleck = noise(2.97)
    wash = .58*noise(41) + .51*noise(17) + .48*noise(8.5)
    islands = .58*noise(18) + .61*noise(9.6) + .12*fleck + .08*wash
    margin = np.exp(-7.4 * (islands + .34)**2)
    density = sat(.47 - .055*wash + .12*noise(27) + .12*noise(11))
    ink = np.zeros(shape, dtype='f')
    for count, radius in ((15800, 2.32), (5900, 4.25)):
        indices = rng.integers(n, size=(2, count))
        centres = np.zeros(shape, dtype='f')
        np.add.at(centres, tuple(indices), rng.uniform(.65, 1.28, count))
        centres *= density * (.085 + 1.48*margin)
        ink += blur(centres, radius) * (2*np.pi*(scale*radius)**2)
    melanin = soft(2.67*ink - 1.16 + .18*stipple + .082*grain)
    shadow = soft(.19 - .42*islands - .2*wash + .12*fleck)
    pale = soft(.77*islands + .49*fleck + .28*stipple + .08*grain - .64)
    rim = np.exp(-15 * (ink - .39)**2) * soft(.5 + .47*fleck + .37*islands + .14*grain)

    # Gentle folds run along the body. Their creases interrupt the uneven
    # little pads of soft tissue, whose moist summits take a tighter highlight.
    folds = .8*noise(28, 12) + .33*noise(12, 5) + .066*fleck
    crease = np.exp(-15 * folds**2) * sat(.33 + .32*noise(38))
    tissue = .76*noise(4.9) + .56*fleck + .34*stipple
    pads = soft(.45 + .65*tissue) * (1 - .72*crease)
    bead = soft(.63*stipple + .33*tissue + .27*grain - .74)
    pores = soft(-.82*stipple - .63*grain - 1.43)
    pearl = bead * sat(.6 + .35*noise(10) + .23*islands)
    freckles = soft(.65*noise(1.93) - .41*stipple - .14*wash - 1.15)

    tone = (.018*wash + .012*fleck + .012*grain + .017*stipple + .018*pads
            + .103*pale + .171*pearl - .237*melanin + .066*rim - .036*shadow
            - .138*freckles - .064*pores - .042*crease)
    height = (.032*folds - .087*crease + .092*pads + .053*bead
              - .073*pores + .013*stipple + .009*grain)
    roughness = (.375 + .026*wash + .032*grain - .057*pads + .046*crease
                 + .052*pores + .022*melanin - .045*bead)
    hue = (.016*wash + .211*pale + .11*rim + .261*pearl - .206*melanin
           - .033*shadow - .125*freckles - .028*pores)

    def centred(a):
        return sat(.5 + a - a.mean())

    return np.stack((centred(tone), centred(height), np.clip(roughness, .20, .64),
                     centred(hue)), axis=-1).astype('f')
