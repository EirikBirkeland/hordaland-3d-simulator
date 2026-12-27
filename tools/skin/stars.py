"""Fine sea star ossicles, skin folds and clusters of pearly spinelets.

Photographic cues from Kåre Telnes, seawater.no (research/field/photos):
Marthasterias glacialis IMG2013-9426 for the splayed grains, Porania
pulvillus IMG2012_2956 for the branching stipple and Asterias rubens
IMG2009_0296 for the mottled backing. No photographs used during baking.
"""
import numpy as np


def tile(n):
    """Return a periodic square of reflectance, height, roughness and tint."""
    rng = np.random.default_rng(218643)
    shape = (n, n)
    scale = n / 512
    freq = np.fft.fftfreq(n).astype('f') * scale
    k2 = 2 * np.pi**2 * (freq[:, None]**2 + freq[None, :n//2+1]**2)

    def noise(sigma):
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        a = np.fft.irfft2(f * np.exp(-k2 * sigma**2), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    grain, fine, fleck = noise(.62), noise(1.35), noise(3.15)
    cloud = .44 * noise(30) + .52 * noise(15) + .45 * noise(6)
    flush = .34 * noise(39) + .52 * noise(19) + .52 * noise(8) + .26 * fleck

    # Pale low folds run together, emerging intermittently through the
    # pigment. Their narrow crests carry more stipple than the soft skin.
    fold = noise(12) + .24 * noise(5) + .05 * fleck + .015 * fine
    ridge = np.exp(-7 * fold**2) * sat(.65 + .32 * cloud + .15 * flush)
    crest = np.exp(-64 * fold**2) * ridge
    crease = np.exp(-23 * (abs(fold) - .66)**2) * sat(.49 + .33 * cloud)

    # Drift the ossicles off their staggered rows. Build each low cushion
    # and its irregular fan of tiny, radially elongated grains in the same
    # coordinate system, wrapping both footprints around the tile.
    rows, cols = 38, 36
    j, i = np.indices((rows, cols), dtype='f').reshape(2, -1)
    count = len(j)

    def scatter():
        return rng.uniform(-1, 1, count).astype('f')

    def drift():
        field = 6.8 * noise(21) + 1.4 * noise(7)
        return field[(j*n/rows).astype(int), (i*n/cols).astype(int)]

    x = (i + .5 * (j % 2) + .32 * scatter()) * (512/cols) + drift()
    y = (j + .32 * scatter()) * (512/rows) + drift()
    radius = 5.5 + 1.8 * scatter()
    strength = .72 + .26 * scatter()
    angle = np.pi * scatter()

    def domes(field, u, v, r, aspect, theta, gain, reach):
        extent = int(np.ceil(reach * scale))
        offset = np.arange(-extent, extent+1)
        px = np.rint(u * scale).astype(int)[:, None] + offset
        py = np.rint(v * scale).astype(int)[:, None] + offset
        dx = (px.astype('f') / scale - u[:, None])[:, None, :]
        dy = (py.astype('f') / scale - v[:, None])[:, :, None]
        c, s = np.cos(theta)[:, None, None], np.sin(theta)[:, None, None]
        q = ((dx*c + dy*s)**2 + ((dy*c - dx*s) / aspect[:, None, None])**2)
        h = np.maximum(0, 1 - q / r[:, None, None]**2)
        np.maximum.at(field, (py[:, :, None] % n, px[:, None, :] % n),
                      h * gain[:, None, None])

    plate = np.zeros(shape, dtype='f')
    domes(plate, x, y, radius * 1.29, .83 + .16 * scatter(), angle, strength, 10)
    tuft = np.zeros_like(plate)
    for k in range(7):
        theta = angle + k * 2.4 + .55 * scatter()
        dist = radius * (.56 + .35 * scatter())
        r = (2.14 + .68 * scatter()) * (.65 + .06 * radius)
        gain = (.78 + .24 * scatter()) * (.24 + strength)
        gain *= scatter() > -.61 + .117 * k
        domes(tuft, x + dist * np.cos(theta), y + dist * np.sin(theta),
              r, .68 + .21 * scatter(), theta, gain, 4)

    # Wrinkled boundaries and the smaller, irregular points between tufts.
    collar = np.exp(-88 * (plate - .18)**2) * sat(plate * 12)
    plate = sat(plate * (1 + .15 * fleck + .07 * fine))
    tuft = sat(tuft * (.79 + .48 * ridge + .10 * fine + .07 * grain))
    dots = sat(.74 * noise(1.13) + .21 * fine - .59)
    stipple = dots * sat(.23 + 1.3 * ridge + .41 * plate)
    pits = sat(.72 * noise(1.05) - 1.07) * (1 - .81 * plate)
    relief = (.115 * plate - .031 * collar + .139 * tuft + .095 * stipple + .065 * ridge
              + .03 * crest - .024 * crease - .074 * pits
              + .016 * fleck + .01 * fine + .0065 * grain)
    pigment = (.029 * cloud + .03 * flush + .022 * fleck + .012 * grain
               + .06 * plate - .031 * collar + .24 * tuft + .23 * stipple - .134 * pits
               + .07 * ridge + .075 * crest - .022 * crease)
    tint = (.02 * flush + .042 * plate + .37 * tuft + .23 * stipple
            - .10 * pits + .066 * ridge + .061 * crest)
    rough = (.416 + .024 * cloud + .019 * fine + .012 * grain + .071 * plate
             - .117 * tuft - .046 * stipple - .051 * ridge + .082 * pits)
    return np.stack((sat(.5 + pigment - pigment.mean()),
                     sat(.5 + relief - relief.mean()),
                     np.clip(rough, .22, .65),
                     sat(.5 + tint - tint.mean())), axis=-1).astype('f')
