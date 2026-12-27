"""Overlapping cycloid scales of the labrids, facing tailwards (-U).

Kåre Telnes' underwater photos on Seawater.no show a broken, blue glint
on male Labrus mixtus (IMG2014-4199, CRW_6491) and cloudy pearl centres
between rusty scales on L. bergylta (IMG2010_5936, IMG2010_5939).
Only the surface is generated here. The fish supplies the coloured bands.
"""
import numpy as np


def tile(n):
    """Return linear albedo / 2, elevation, roughness and tint weight."""
    rng = np.random.default_rng(298417)
    size = (n, n)
    freq = np.fft.fftfreq(n).astype('f') * (n / 1024)
    k2 = 2 * np.pi**2 * (freq[:, None]**2 + freq[None, :n//2+1]**2)

    def noise(radius):
        f = np.fft.rfft2(rng.standard_normal(size, dtype='f'))
        f[0, 0] = 0
        a = np.fft.irfft2(f * np.exp(-k2 * radius**2), s=size).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    def bell(a):
        return np.exp(-a*a)

    cols, rows = 14, 10
    t = np.arange(n, dtype='f') / n
    u = cols*t[None, :] + .180*noise(105) + .052*noise(32) + .008*noise(6)
    v = rows*t[:, None] + .129*noise(92) + .045*noise(31) + .006*noise(7)
    grain = noise(.57)
    fleck = noise(1.42)
    bloom = noise(4.8)
    cloud = .65*noise(84) + .57*noise(29) + .36*noise(11)
    sheen = .39*noise(38) + .28*noise(12) + .15*bloom + .11*fleck
    pigment = .72*fleck + .38*bloom + .44*grain

    # Two interleaved files. Each free edge covers some of both its
    # neighbours. Composite the three possible layers from tail to head.
    seeds = rng.uniform(-1, 1, (rows//2, 2*cols, 6)).astype('f')
    latest = np.floor(2*u + .5).astype('i')
    tone = relief = rough = tint = 0
    for shift in (-2, -1, 0):
        i = latest + shift
        j = np.rint(.5*(v - (i % 2).astype('f'))).astype('i')
        a, b, tilt, width, silver, phase = np.moveaxis(
            seeds[j % (rows//2), i % (2*cols)], 2, 0)
        x = u - .5*i.astype('f') + .030*a
        y = v - (2*j + i % 2).astype('f') + .022*b
        # Broad rounded lobe with steeper sides near the junctions. Scale
        # x distance by the local slope to preserve a fine even rolled lip.
        curve = .45 + .041*width
        slope = .048*tilt + y*(2*curve + 1.44*y*y)
        lip = y*(.048*tilt + y*(curve + .36*y*y))
        d = (x - lip) / np.sqrt(1 + ((rows/cols)*slope)**2)
        d += .0026*fleck + .0011*grain
        opacity = sat(.5 + 18*d)
        opacity *= opacity*(3 - 2*opacity)
        shadow = bell(d*15)*sat((.977 - np.abs(y))*11) * sat(.82 - .14*cloud + .15*bloom)
        rim = bell((d - .056 - .009*bloom)*25)
        flash = sat(.48 + .43*silver + 1.17*sheen + .21*tilt*y)
        # The pigment does not fill the scale uniformly. Islands of
        # reflective platelets break up inside the darker outer ring.
        spot = ((x - .43 + .06*tilt + .09*y*y)*2.75)**2 + ((y + .057*a)*2.2)**2
        pearl = sat(1.20 - spot + .24*cloud + .19*bloom + .11*pigment)
        pearl *= sat(.59 + .41*silver + .44*sheen)
        sparkle = sat(.83*pigment + .46*sheen - 1.38) * (.23 + .57*pearl + .57*rim)
        ink = sat(.74*pigment - .36*cloud - 1.18) * (1 - .62*pearl)

        # Faint successive growth rings fan out from the covered root.
        # Break the ridges into short arcs below the wet outer membrane.
        ring = np.sin(101*d + 12*d*d + 2*phase + .45*bloom)
        ring *= bell((d - .19)*3.4)*sat(.50 + .28*bloom - .24*cloud)
        angle = np.arctan2(y + .08*b, 1.05 - x)
        rays = sat((np.cos(58*angle + 3*phase + .6*bloom) - .64)*3)
        rays *= sat(.41 - .37*bloom)*bell((x - .29)*3)
        glow = rim*(.13 + .93*flash) + .84*sparkle
        colour = (.031*silver + .116*pearl + .144*glow - .084*ink
                  + .019*ring - .037*rays - .043*bell(d*8))
        height = (.095*(1 - x) - .050*y*y + .044*rim + .022*ring
                  + .024*pearl - .033*ink + .030*sparkle - .031*rays)
        gloss = .35 - .03*silver - .087*glow - .048*pearl + .054*ink
        hue = .018*silver + .159*pearl + .252*glow - .088*ink - .049*bell(d*8)
        tone = (1-opacity)*(tone - .138*shadow) + opacity*colour
        relief = (1-opacity)*(relief - .086*shadow) + opacity*height
        rough = (1-opacity)*(rough + .10*shadow) + opacity*gloss
        tint = (1-opacity)*(tint - .108*shadow) + opacity*hue

    tone += .029*cloud + .014*bloom + .017*fleck + .015*grain
    relief += .022*bloom + .016*fleck + .014*grain
    rough += .021*cloud + .021*bloom + .018*fleck + .013*grain
    tint += .024*cloud + .010*bloom + .009*grain
    return np.stack((sat(.5 + tone - tone.mean()), sat(.5 + relief - relief.mean()),
                     np.clip(rough, .20, .61), sat(.5 + tint - tint.mean())), axis=2)
