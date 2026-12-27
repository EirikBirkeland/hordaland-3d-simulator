"""Glossy kelp lamina, with the length of the blade along V.

MarLIN photographs saclat4.jpg and saclat2.jpg (Saccharina latissima)
show short puckers and sparse pale flecks. Compare the smoother brown
Laminaria blades in lamdig8.jpg and the crusts in lamhyp4.jpg. The large
folds and stipe growth are modelled separately. No photographic inputs.
"""
import numpy as np


def tile(n):
    rng = np.random.default_rng(13751309)
    shape = (n, n)
    scale = n / 512
    freq = np.fft.fftfreq(n).astype('f') * scale
    u, v = freq[None, :n//2+1], freq[:, None]

    def noise(sx, sy=None, period=None):
        # A band of frequencies across the folds gives a succession of
        # ridges with varying spacing and no fixed number along a blade.
        k = abs(v) - 1 / period if period else v
        power = (sx * u)**2 + ((sy or sx) * k)**2
        spectrum = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        spectrum[0, 0] = 0
        data = np.fft.irfft2(spectrum * np.exp(-2*np.pi**2 * power), s=shape)
        return (data / max(data.std(), 1e-6)).astype('f')

    def sat(a):
        return np.clip(a, 0, 1)

    def drift(a, shift, axis):
        # Bend the finer folds with the larger ones, wrapping both ends.
        t = np.arange(n, dtype='f')
        pos = (t if axis else t[:, None]) + scale * shift
        i = np.floor(pos).astype('i')
        lo = np.take_along_axis(a, i % n, axis)
        hi = np.take_along_axis(a, (i+1) % n, axis)
        return lo + (hi-lo) * (pos - i.astype('f'))

    bow = 13 * noise(47, 37) + 3.6 * noise(14, 21)
    twist = 9 * noise(38, 29) + 1.7 * noise(11, 9)
    flute = drift(noise(8, 44), bow, 1)
    fibres = drift(noise(1.15, 11), bow + 1.2 * noise(7), 1)
    gather = sat(.43 + .41 * noise(28, 54) + .13 * flute)
    ribs = drift(noise(16, 10, 34), twist, 0)
    crinkle = drift(noise(6, 4, 11), twist, 0)
    crest = np.tanh(.94 * ribs + .22 * crinkle) * gather
    pinch = np.exp(-2.4 * (ribs + .11 * crinkle + 1.15)**2) * gather

    # Fine flecks come and go in patches of older, less glossy tissue.
    grain = noise(.64)
    stipple = noise(1.45)
    stain = .62 * noise(43) + .38 * noise(11, 18) + .21 * noise(4)
    age = sat(.23 + .44 * noise(31) + .22 * noise(9) + .09 * stipple)
    pits = sat(.93 * stipple + .26 * grain - 1.76)
    flecks = sat(.86 * noise(1.05) + .28 * grain + .97 * age - 2.29)

    # Young colonies spread as adjoining lobes. Fuse the footprints
    # before raising a chalky rim, leaving a mottled, thinner interior.
    patch = np.full(shape, -8, dtype='f')
    colonies = np.random.default_rng(1848)
    for _ in range(36):
        x, y = colonies.uniform(0, n, 2)
        radius = colonies.uniform(.9, 4.7) * scale
        extent = int(np.ceil(4 * radius + 4 * scale))
        px = np.arange(int(x)-extent, int(x)+extent+1)
        py = np.arange(int(y)-extent, int(y)+extent+1)
        idx = np.ix_(py % n, px % n)
        d = patch[idx]
        for _ in range(colonies.integers(2, 8)):
            dx, dy = colonies.uniform(-1.3, 1.3, 2) * radius
            r = colonies.uniform(.45, 1.1) * radius
            edge = r - np.hypot(px - x - dx, py[:, None] - y - dy)
            np.maximum(d, edge / scale, out=d)
        patch[idx] = d
    patch += .59 * stipple + .27 * grain
    cover = sat(.62 + .68 * patch)
    rim = np.exp(-.87 * (patch - .56)**2)
    crust = cover * sat(.48 + .40 * rim + .09 * grain + .12 * age)
    deposits = crust + .65 * flecks * (1 - cover)

    tone = (.048 * stain + .019 * flute + .012 * fibres + .046 * crest
            - .031 * pinch + .010 * stipple + .008 * grain - .14 * pits
            + .31 * deposits - .033 * age)
    height = (.045 * flute + (.019 - .011 * gather) * fibres
              + .16 * crest - .052 * pinch + (.009 + .022 * gather) * crinkle
              + .013 * stipple + .011 * grain - .082 * pits + .12 * deposits + .047 * cover)
    rough = (.278 + .083 * age - .029 * crest + .012 * grain
             + .028 * pinch + .055 * pits + .23 * deposits + .04 * cover)
    tint = .016 * stain + .008 * crest - .11 * pits + .39 * deposits
    return np.stack((sat(.5 + tone - tone.mean()),
                     sat(.5 + height - height.mean()),
                     np.clip(rough, .20, .68),
                     sat(.5 + tint - tint.mean())), axis=-1).astype('f')
