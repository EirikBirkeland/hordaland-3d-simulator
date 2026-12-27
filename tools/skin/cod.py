"""Gadoid flank, small overlapping cycloid scales under a translucent skin.

Photo cues from Kåre Telnes at seawater.no (Gadus morhua IMG2017-4729,
IMG2015-9114, Pollachius virens IMG2016-0153) and Erling Svensen at hi.no
(Merlangius merlangus, 30 Nov 2013). Fine pigment clusters interrupt the
broken silver arcs. The broad rust patches and bars live on the models.
"""
import numpy as np


def tile(n):
    rng = np.random.default_rng(421575)
    shape = n, n
    freq = np.fft.fftfreq(n).astype('f') * (n / 1024)
    k2 = (2 * np.pi**2) * (freq[:, None]**2 + freq[None, :n//2+1]**2)

    def noise(width):
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        a = np.fft.irfft2(f * np.exp(-k2 * width**2), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    def smooth(a):
        a = sat(a)
        return a*a*(3 - 2*a)

    # Each successive half-column overlaps the gap in the preceding
    # column. Soft bends shared by several rows follow the flank.
    # Keep an even row count so the stagger also wraps vertically.
    cols, rows = 36, 26
    u = np.arange(n, dtype='f') / n
    x = cols*u + .31*noise(81) + .067*noise(24) + .010*noise(3)
    y = rows*u[:, None] + .27*noise(93) + .058*noise(23) + .008*noise(3)
    column = np.floor(2*x).astype('i')
    seeds = rng.random((7, rows, cols), dtype='f') - .5

    grain = noise(.64)
    fleck = noise(1.36)
    fine = noise(3.7)
    veil = .54*noise(40) + .61*noise(15) + .29*fine
    gloss = sat(.58 + .21*veil + .18*fine + .15*fleck)
    body = np.zeros(shape, dtype='f')
    relief = np.zeros_like(body)
    pearl = np.zeros_like(body)
    rough = np.zeros_like(body)
    for offset in (-2, -1, 0, 1):
        i = column + offset
        stagger = i % 2
        j = 2*np.rint((y - stagger.astype('f'))*.5).astype('i') + stagger
        a, b, turn, width, flash, lift, phase = seeds[:, j % rows, (i // 2) % cols]
        dx = x - .5*i.astype('f') - .069*a
        dy = y - j.astype('f') - .093*b
        # Signed inward distance from the posterior (left) edge.
        radius = 1.54 + .12*width
        q = np.hypot((dx + .061*turn*dy)/radius - 1, dy/(.862 + .04*b))
        d = radius*(1 - q) + .004*fleck
        mask = smooth(.50 + 12*d)
        lip = np.exp(-((d - .079)/.060)**2)
        fold = np.exp(-((d + .018)/.042)**2)
        # Paired low ridges just inside the margin and broken remnants
        # of the growth rings across the exposed, gently tilted blade.
        rings = np.sin(52*d + 6*phase + .55*fine) * sat(1 - 1.4*d)
        blade = np.exp(-((d - .18)/.34)**2) * sat(1 - .58*dy**2)
        mirror = (.58 + .76*flash)*(.24 + .84*gloss)
        shine = mirror*(.59*lip + .45*blade + .17*rings)
        gain = .91 + .48*lift + .18*veil
        height = gain*(.111*blade + .070*lip + .017*rings + .033*turn*dy)

        relief += mask*(height - relief) - .060*fold*gain
        pearl += mask*(shine - pearl)
        body += mask*(.076*flash + .019*rings - body) - .087*fold*gain
        rough += mask*(.357 - .078*flash - .056*blade - rough) + .047*fold

    # Irregular islands of pigment contain fine, much darker pinpoints.
    cloud = .49*noise(22) + .56*noise(9) + .34*fine + .20*fleck
    mottle = smooth(.93*cloud - .045)
    pepper = sat(.62*fleck + .33*grain + .24*fine + .33*mottle - .93)
    silver = sat(.62*grain - .39*fleck + .45*pearl - 1.24)
    sheen = pearl*(1 - .44*mottle) + .48*silver

    # Smooth the steepest overlaps under the skin before adding grain.
    adjacent = sum(np.roll(relief, k, axis) for k in (-1, 1) for axis in (0, 1))
    relief = .64*relief + .09*adjacent
    relief += .022*fine + .013*fleck + .012*grain + .015*veil
    tone = body + .139*sheen - .072*mottle - .193*pepper + .017*grain + .016*veil
    hue = .137*sheen - .092*mottle - .24*pepper + .013*veil
    rough += .034*mottle - .078*sheen - .020*veil + .014*grain
    return np.stack((sat(.5 + tone - tone.mean()), sat(.5 + relief - relief.mean()),
                     np.clip(rough, .2, .60), sat(.5 + hue - hue.mean())), axis=-1).astype('f')
