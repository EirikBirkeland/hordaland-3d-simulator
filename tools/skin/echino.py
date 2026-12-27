"""Small papillae and granules between the modelled echinoderm projections.

Photo cues from Kåre Telnes (seawater.no): Parastichopus tremulus IMG2020-9061
and dsc03056 show pale tapered buds, dark flecks and transverse puckering.
Echinus esculentus CRW_5948 and Strongylocentrotus droebachiensis IMG2021-0001
show little ivory points against darker collars. No image input.
"""
import numpy as np


def tile(n):
    """Periodic linear tone, relief, roughness and tint at five patches per body."""
    rng = np.random.default_rng(61352)
    shape = (n, n)
    scale = n / 512
    freq = np.fft.fftfreq(n).astype('f') * scale
    f2 = 2 * np.pi**2 * freq**2

    def field(width, length=None):
        filt = f2[None, :n//2+1] * width**2 + f2[:, None] * (length or width)**2
        spectrum = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        spectrum[0, 0] = 0
        a = np.fft.irfft2(spectrum * np.exp(-filt), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    # Fine, broken creases across the length, in between the broad folds
    # already in the mesh. Keep them shallow on the firmer projections.
    grain = field(.56)
    dermis = field(1.5)
    nap = field(.96, 3.4)
    tissue = field(4.2, 7.1)
    wrinkle = field(7, 23) + .28 * tissue + .051 * dermis
    crease = np.exp(-14 * wrinkle**2) * sat(.64 + .4 * field(21))
    flush = .53 * field(49) + .53 * field(16) + .29 * tissue + .18 * dermis
    scatter = .52 * field(28) + .53 * field(9) + .38 * field(3)

    # Small papillae have a broad foot and a narrower, often off-centre
    # chalky tip. Vary their development independently of the footprint.
    mound, collar, cap, mote = np.zeros((4, n, n), dtype='f')
    for k in range(320):
        x, y = rng.uniform(0, n, 2)
        radius = (2.7 + 11 * rng.random()**2) * scale
        dark = k >= 230
        if dark:
            radius = rng.uniform(1.35, 4.2) * scale
        elif mound[int(y), int(x)] > .1:
            continue
        extent = int(np.ceil(2.2 * radius))
        px = np.arange(int(x) - extent, int(x) + extent + 1)
        py = np.arange(int(y) - extent, int(y) + extent + 1)
        region = np.ix_(py % n, px % n)
        u = (px - x) / radius
        v = (py[:, None] - y) / radius * rng.uniform(.86, 1.24)
        u = u + v * rng.uniform(-.25, .25)
        edge = np.clip(1 + .12 * dermis[region] + .08 * nap[region], .62, 1.43)
        r2 = (u*u + v*v) * edge
        if dark:
            # Irregular pigment grains with a sharp centre.
            fleck = sat(1.44 - 1.55 * r2) * rng.uniform(.52, 1)
            mote[region] = np.maximum(mote[region], fleck)
            continue
        du, dv = rng.uniform(-.22, .22, 2)
        tip = ((u-du)**2 + (v-dv)**2) * edge
        raised = rng.uniform(.38, 1) * min(1, radius / (6 * scale))
        bud = raised * (.68 * np.exp(-1.95*r2) + .32 * np.exp(-7.8*tip))
        rim = np.exp(-23 * (np.sqrt(r2) - .94)**2) * (.4 + .6 * raised)
        white = np.exp(-rng.uniform(2, 7) * tip) * rng.uniform(.23, 1.25)
        mound[region] = np.maximum(mound[region], bud)
        collar[region] = np.maximum(collar[region], rim)
        cap[region] = np.maximum(cap[region], white)

    # A translucent stipple remains on the sides of the buds. Much smaller
    # pale beads gather in patches, leaving smoother, wetter skin between.
    bead = sat(.61 * dermis + .32 * grain + .25 * scatter - .75)
    stipple = sat(.68 * grain + .31 * nap + .29 * scatter - 1.04)
    pit = sat(-.57 * grain - .41 * dermis + .18 * scatter - 1.04)
    cap *= sat(.86 + .22 * grain + .15 * tissue + .17 * dermis)
    crease *= 1 - mound
    relief = (.225 * mound - .038 * collar + .039 * cap + .045 * bead
              + .016 * tissue + .013 * nap + .014 * dermis + .009 * grain
              + .031 * stipple - .053 * pit - .068 * crease + .04 * mote)
    tone = (.038 * flush + .018 * scatter + .017 * dermis + .012 * grain
            + .055 * mound + .255 * cap - .048 * collar - .078 * crease
            + .106 * bead + .09 * stipple - .101 * pit - .36 * mote)
    rough = (.385 + .019 * tissue + .016 * grain + .022 * scatter
             + .063 * crease + .069 * pit - .077 * mound - .061 * bead
             + .035 * collar + .106 * mote + .048 * stipple)
    tint = (.017 * scatter - .012 * flush + .46 * cap + .093 * bead
            + .063 * stipple - .064 * collar - .084 * pit - .394 * mote)
    return np.stack((sat(.5 + tone - tone.mean()),
                     sat(.5 + relief - relief.mean()),
                     np.clip(rough, .20, .68),
                     sat(.5 + tint - tint.mean())), axis=-1).astype('f')
