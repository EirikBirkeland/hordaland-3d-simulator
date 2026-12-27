"""Atlantic herring, Clupea harengus. A patch of silver flank.

Kåre Telnes's underwater school (seawater.no/fauna/chordata/harengus.html)
shows broken, bright flashes across smooth scales. Jan de Lange's North Sea
herring (hi.no/hi/temasider/arter/nordsjosild) show the thin, tilted margins
more clearly. Both photographs are visual references only.
"""
import numpy as np


def tile(n):
    rng = np.random.default_rng(654731)
    shape = (n, n)
    k2 = 2 * np.pi**2 * (np.fft.fftfreq(n).astype('f') * n / 512)**2

    def noise(sx, sy=None):
        if sy is None:
            sy = sx
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        kernel = np.exp(-k2[None, :n//2+1] * sx**2 - k2[:, None] * sy**2)
        a = np.fft.irfft2(f * kernel, s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(x):
        return np.clip(x, 0, 1)

    # Stagger the rows. A scale lies above all its neighbours towards
    # the tail (-U) and ends at the curved margin of the next one.
    cols, rows, skew = 14, 18, 2
    u, v = np.meshgrid(np.arange(n, dtype='f') / n, np.arange(n, dtype='f') / n)
    x = (cols*u - skew*v + .16*noise(65) + .045*noise(23)
         + .014*noise(6) + .006*noise(1.5))
    y = rows*v + .20*noise(66) + .052*noise(23) + .015*noise(6)

    def bow(d):
        return (.38 + .12*d*d) * d*d

    j = np.floor(y)
    parity = .5 * (j % 2)
    lower = np.floor(x - parity - bow(y-j)) + parity
    upper = np.floor(x + parity - .5 - bow(j+1-y)) + .5 - parity
    j += upper > lower
    i = np.maximum(upper, lower)
    dy = y - j
    # Distance forward of the free edge, and distance to the overlapping
    # scale. They meet in a point at either end of the lip.
    d = x - i - bow(dy)
    e = .5 + bow(1 - np.abs(dy)) - (x - i)
    # On crossing V=1 the row wraps two columns further along.
    row = j.astype('i')
    col = np.floor(i).astype('i') + skew * (row // rows)
    seeds = rng.random((5, rows, cols), dtype='f')
    face, sheen, angle, flash, spacing = seeds[:, row % rows, col % cols]

    haze = .61*noise(42, 28) + .39*noise(12) + .24*noise(4)
    flake = noise(1.5, 3.5)
    grain = noise(.54, .66)
    # The existing mesh already has lifted scale edges. Vary the sheen
    # of their exposed surfaces and keep the relief slight.
    clarity = sat(.57 + .34*haze + .66*(sheen-.5) + .105*flake)
    rim = np.exp(-((d-.059)/.047)**2) * sat(6*e)
    shade = np.exp(-(np.minimum(e, d)/.043)**2)
    crown = sat(8*d) * sat(6*e) * (1 - dy*dy)
    facet = crown * ((face-.5) + (angle-.5)*dy + .32*(sheen-.5)*d)

    # Faint growth arcs beneath the outer film. Their pitch changes from
    # one scale to the next, and they dissolve into the reflective field.
    phase = (d + .105*dy**2 + .012*flake) * (6.9 + 2.7*spacing)
    arcs = np.sin(2*np.pi*phase) * crown * sat(1.2 - 1.75*d) * clarity
    foil = sat(.48*flake + .21*grain + .26*haze - .81)
    gleam = (foil + flash**6 * sat(.8 + .5*flake + .26*grain)) * (crown + rim)
    lift = (.083*rim + .046*crown*(1-d) - .044*shade) * (.18 + .82*clarity)
    height = (lift + .028*arcs + .026*facet + .019*gleam
              + .016*flake + .012*grain + .012*noise(4, 2))
    silver = (.042*rim - .055*shade) * clarity + .095*facet + .075*gleam
    tone = silver + .017*haze + .016*arcs + .012*flake + .011*grain
    tint = .84*silver + .034*haze + .021*flake + .067*(sheen-.5)*crown
    rough = (.293 - .063*facet - .044*gleam + .042*shade - .021*rim
             - .029*haze + .015*grain + .014*flake + .018*arcs)
    return np.stack((sat(.5 + tone - tone.mean()),
                     sat(.5 + height - height.mean()),
                     np.clip(rough, .20, .52),
                     sat(.5 + tint - tint.mean())), axis=-1).astype('f')
