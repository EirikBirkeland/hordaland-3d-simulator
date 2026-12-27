"""Thin silver scales for the small mesopelagic fishes.

The steep, broken silver streaks follow Thorvaldsen's adult Maurolicus
muelleri (IMR report 29084, fig. 1). Svensen's two live Benthosema glaciale
photographs show how the intact, overlapping scales catch the light. The
fine stippling takes its cue from the Argentina silus flank close-up.
"""
import numpy as np


def tile(n):
    """Build a periodic field of overlapping left-facing cycloid scales."""
    rng = np.random.default_rng(681204)
    shape = (n, n)
    freq = np.fft.fftfreq(n).astype('f') * (n / 512)
    fu, fv = freq[None, :n//2+1], freq[:, None]

    def noise(width, length=None, lean=0):
        # The finer glints are narrow across the scale and long up its face.
        spectrum = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        spectrum[0, 0] = 0
        dist = (fu * width)**2 + ((fv + lean * fu) * (length or width))**2
        a = np.fft.irfft2(spectrum * np.exp(-2*np.pi**2 * dist), s=shape)
        return (a / max(a.std(), 1e-6)).astype('f')

    def sat(a):
        return np.clip(a, 0, 1)

    def smooth(a):
        a = sat(a)
        return a*a*(3 - 2*a)

    # Interleave two ranks per column. Moving up one period shifts the
    # tips four columns headward so the diagonal course wraps exactly.
    u, v = np.meshgrid(np.arange(n, dtype='f') / n, np.arange(n, dtype='f') / n)
    grain, cloud, mist = noise(.56), noise(39), noise(12)
    silk = noise(1.26, 6.5, .33)
    foil = .81*noise(.59, 1.9, .38) + .54*noise(.5, 1.16, -.34)
    fleck = noise(1.25)
    x = 12*u - 4*v + .132*noise(38) + .041*noise(14) + .011*silk + .005*grain
    y = 12*v + .142*noise(43) + .042*noise(15) + .008*noise(4)
    col = np.floor(2*x).astype('i')
    seeds = rng.random((7, 24, 6), dtype='f') - .5
    remaining = np.ones(shape, dtype='f')
    relief, tone, gloss, tint = np.zeros((4, n, n), dtype='f')
    for step in (1, 0, -1, -2):
        i = col + step
        j = np.rint(.5 * (y - i % 2)).astype('i')
        # Carry the headward shift into the random attributes, including
        # scales straddling the upper and lower tile boundaries.
        key = (i + 8*(j // 6)) % 24
        pos, size, bow, tilt, mirror, cast, rings = seeds[:, key, j % 6]
        b = y - (2*j + i % 2).astype('f') + .082*size
        c = b*b
        # Distance inside the rounded trailing margin, in scale spacings.
        arc = c * (.46 + .19*bow + c * (.18 + .41*c))
        t = x - .5*i.astype('f') - .14*pos - .11*b*tilt - arc
        slope = (.92 + .38*bow + .72*c + 2.46*c*c)*b + .11*tilt
        d = t / np.sqrt(1 + slope*slope)
        opacity = smooth(.5 + 16*d) * smooth((.95 - np.abs(b))*15)
        w = remaining * opacity
        remaining *= 1 - opacity
        inside = np.maximum(0, d)
        # A transparent margin, a turned lip, then a patchy silver flash.
        lip = np.exp(-((inside - .051)*21)**2)
        edge = np.exp(-((inside - .011)*44)**2)
        face = np.exp(-((inside - .145 - .09*cast - .035*b)*8.3)**2)
        flash = face * sat(.53 + .74*mirror + .36*silk + .21*mist + .14*foil)
        # Closely spaced, incomplete growth ridges follow the free edge.
        phase = (t + .19*arc + .007*fleck) * (9.6 + 2.7*rings) + cast
        bands = np.sin(2*np.pi*phase) * sat(.66 + .32*mist + .18*silk)
        bands *= smooth(inside*15) * np.exp(-1.85 * inside)
        belly = np.exp(-1.35*c - 2.8 * inside)
        strength = sat(.64 + .47*mirror + .08*cloud + .21*mist + .12*silk)
        relief += w * (.092*belly + strength*(.068*lip - .052*edge)
                       + .017*bands + .028*mirror)
        tone += w * (.068*mirror + .03*b*cast + .117*flash + .016*bands
                     + strength*(.06*lip - .126*edge))
        gloss += w * (.042*belly + .062*flash - .063*edge + .046*mirror)
        tint += w * (.078*cast + .093*flash + .04*lip - .083*edge)

    # Broken metallic flecks and scattered dark pigment points beneath a
    # wet film. Keep photophores and broader patterns in the fish model.
    glint = sat(.53*foil + .23*silk + .22*grain - .91)
    dots = sat(.84*fleck + .29*grain - 1.56) * sat(.54 + .37*mist)
    silver = .011*cloud + .010*mist + .023*silk + .016*foil + .008*grain
    tone += silver + .153*glint - .173*dots
    tint += .016*mist + .029*silk + .174*glint - .13*dots
    relief += (.016*mist + .015*silk + .012*foil + .009*grain
               + .027*glint - .024*dots)
    rough = .327 - gloss - .022*silk + .014*grain + .016*cloud - .052*glint + .066*dots
    return np.stack((sat(.5 + tone - tone.mean()), sat(.5 + relief - relief.mean()),
                     np.clip(rough, .20, .60), sat(.5 + tint - tint.mean())), axis=-1).astype('f')
