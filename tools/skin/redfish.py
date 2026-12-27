"""Golden redfish and grey gurnard flank, 16 scales along a quarter body.

Photo cues only: hafogvatn.is Gullkarfi 41361122467 and hi.no HI-007349
show pale scale faces in a broken orange mesh. Kåre Telnes's gurnardus
photos at seawater.no show isolated ivory flecks among darker scales.
Body markings and lateral scutes are already on the fish.
"""
import numpy as np


def tile(n):
    """Periodic tone, relief, roughness and tint, with free margins at -U."""
    rng = np.random.default_rng(726314)
    shape = n, n
    k = np.fft.fftfreq(n).astype('f') * (n / 512)
    k2 = 2 * np.pi**2 * (k[:, None]**2 + k[None, :n//2+1]**2)

    def noise(width):
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        a = np.fft.irfft2(f * np.exp(-width**2 * k2), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(x):
        return np.clip(x, 0, 1)

    def smooth(x):
        x = sat(x)
        return x*x*(3 - 2*x)

    cols, rows = 16, 22
    u = np.arange(n, dtype='f') / n
    x = cols*u + .24*noise(57) + .064*noise(20) + .013*noise(5)
    y = rows*u[:, None] + .28*noise(64) + .071*noise(18) + .014*noise(4)
    grain, fleck, patch = noise(.60), noise(1.25), noise(3.7)
    cloud = .57*noise(36) + .50*noise(14) + .32*patch
    film = sat(.56 + .28*noise(21) + .24*patch + .13*fleck)
    cover = smooth(.41 + .35*noise(26) + .32*patch + .17*fleck)
    pigment = sat(.37 + .34*cloud + .21*fleck + .15*grain)
    chips = sat(.60*grain + .40*fleck + .27*patch - 1.14)
    relief, tone, rough, tint = np.zeros((4, n, n), dtype='f')

    # Composite towards the head. Near the tips of the bow (|dy|=1)
    # the next half-column always covers the ends of the scale.
    layer = np.floor(2*x).astype('i')
    seeds = rng.random((8, rows, cols), dtype='f') - .5
    for offset in (-2, -1, 0, 1):
        i = layer + offset
        j = 2*np.rint((y - (i % 2).astype('f'))*.5).astype('i') + i % 2
        r, lean, shift, lift, pitch, phase, colour, shine = seeds[
            :, j % rows, (i // 2) % cols]
        dx = x - .5*i.astype('f') - .079*shift
        dy = y - j.astype('f')
        bow = .46 + .12*r
        skew = .135*lean
        curve = dy*dy*(bow + (.69 - bow)*dy*dy) + skew*dy
        slope = dy*(2*bow + 4*(.69 - bow)*dy*dy) + skew
        # Distance normal to the rounded scale edge and distance along it.
        d = (dx - curve) / np.sqrt(1 + (.8*slope)**2) + .006*fleck
        t = dy*(1 + .19*dy*dy + .73*d)
        centre = sat(1 - dy*dy)
        # A short comb of raised, backward-pointing teeth. Smaller worn
        # bases sit staggered behind them. Keep most of the face smooth.
        a = t*(6.1 + 2*pitch) + phase + .06*fleck
        tip = np.exp(-((d - .014)/.064)**2)
        teeth = tip * np.exp(-((a - np.rint(a))/(.19 + .11*sat(10*d)))**2)
        roots = np.exp(-((d - .109)/.055)**2) * (.5 - .5*np.cos(2*np.pi*a))
        comb = (teeth + .49*roots)*centre*sat(.84 + .27*patch + .18*grain)
        edge = d + .037*comb
        mask = smooth(.50 + 11*edge)
        fold = np.exp(-((edge + .017)/.056)**2) * (1 - .64*cover)
        rim = np.exp(-((d - .068)/.069)**2)
        face = np.exp(-((d - .224)/.263)**2) * centre
        arcs = np.sin((50 + 10*pitch)*d + 5*phase + .36*patch) * face
        # Soft orange crescents break up the pearly scales. Occasional
        # exposed facets are brighter and wetter than their neighbours.
        rust = pigment*(rim + .45*(1 - centre))
        pearl = face*sat(.22 + 1.23*shine + .32*patch + .14*fleck)
        gain = .86 + .59*lift - .39*cover
        height = (.128*face + .059*rim + .098*comb + .017*arcs)*gain
        light = .155*pearl + .067*comb + .013*arcs - .080*rust
        relief += mask*(height - relief) - .064*fold
        tone += mask*(.095*colour + light - tone) - .088*fold
        rough += mask*(.389 - .055*face - .060*pearl + .040*comb - rough) + .037*fold
        tint += mask*(.095*colour + .23*pearl - .15*rust + .064*comb - tint) - .064*fold

    dots = sat(.62*fleck - .40*grain + .39*pigment + .16*cloud - 1.27)
    tone += .018*grain + .016*fleck - .023*cloud + .126*chips - .171*dots
    relief += .011*grain + .015*fleck + .019*patch + .012*cloud + .023*chips
    rough += .018*grain + .017*fleck - .069*film - .044*chips + .052*dots
    tint += .165*chips - .219*dots - .038*cloud
    return np.stack((sat(.5 + tone - tone.mean()), sat(.5 + relief - relief.mean()),
                     np.clip(rough, .2, .64), sat(.5 + tint - tint.mean())), axis=-1).astype('f')
