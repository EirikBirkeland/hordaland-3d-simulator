"""A periodic 80 mm patch of European lobster (Homarus gammarus) shell.

HI-012136 and HI-027899 on hi.no show the close grain in the highlights
on glossy blue-black armour. Seawater.no IMG2016-2333 and CRW_6861 show
broken amber markings and small pinpoints of ivory. No image inputs.
"""
import numpy as np


def tile(n):
    """Return tone, microrelief, roughness and signed pigment as floats."""
    rng = np.random.default_rng(891712)
    shape = (n, n)
    scale = n / 1024
    k = np.fft.fftfreq(n).astype('f') * (scale * np.pi * 2**.5)
    u, v = k[None, :n//2+1], k[:, None]
    k2 = u*u + v*v

    def noise(radius, stretch=0):
        # The warm flecks on the flank tend to form short diagonal streaks.
        filt = k2 if not stretch else k2 + stretch * (.73*u + .68*v)**2
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        a = np.fft.irfft2(f * np.exp(-radius**2 * filt), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    grain, stipple, fine = noise(.56), noise(1.16), noise(2.2)
    haze = .72*noise(55) + .47*noise(16) + .39*noise(6.5)
    bloom = .44*noise(66) + .60*noise(21, 1.3) + .45*noise(9, 2.8)
    polish = sat(.5 + .18*haze - .11*bloom + .15*fine)

    # A loose packing of low domes. Excluding nearby seeds gives them
    # room to grow without putting the polished crowns on a regular grid.
    lottery = rng.random(shape, dtype='f')
    peaks = np.ones(shape, dtype=bool)
    reach = max(1, round(4.8*scale))
    for j in range(-reach, reach+1):
        for i in range(-reach, reach+1):
            if 0 < i*i + j*j <= reach*reach:
                peaks &= lottery > np.roll(lottery, (j, i), (0, 1))
    y, x = np.nonzero(peaks)
    count = len(y)
    radius = rng.uniform(1.45, 3.48, count) * scale
    amp = rng.uniform(.38, 1.11, count) * (1 - .44*polish[y, x])
    aspect = rng.uniform(.77, 1.25, count)
    offset = rng.uniform(-.44, .44, (2, count))
    depth = rng.random(count)**5
    bumps = np.zeros(shape, dtype='f')
    pits = np.zeros_like(bumps)
    # Small pits off-centre at the sides of some of the raised granules.
    span = int(np.ceil(8.5*scale))
    for j in range(-span, span+1):
        for i in range(-span, span+1):
            dx = (i - offset[0]) / radius
            dy = (j - offset[1]) * aspect / radius
            r2 = dx*dx + dy*dy
            idx = (y+j) % n, (x+i) % n
            bumps[idx] = np.maximum(bumps[idx], amp * np.exp(-r2**1.24))
            pits[idx] = np.maximum(pits[idx], depth * np.exp(-4*((dx+.65)**2 + dy*dy)))
    bumps *= sat(.92 + .08*fine + .04*stipple)
    pinholes = sat(.78*noise(.85) - 1.59)
    pits = sat(pits + .58*pinholes)
    beads = sat(.56*stipple + .23*grain - .22) * (1 - bumps)

    # Amber is visible below the blue enamel in diffuse patches with
    # brighter broken centres. Leave the large white spots to the mesh.
    fleck = (.68*noise(3.3, 2.7) + .48*noise(1.6, 1.3)
             + .15*grain + .34*bloom + .12*stipple)
    amber = .22*sat(.81*fleck - .91) + .78*sat(1.36*fleck - 2.49)
    pin = (.81*noise(2.32) + .49*noise(5.6, .6) + .18*stipple
           + .10*grain + .18*bloom + .24*fleck)
    ivory = sat(2.38*pin - 5.98)
    edge = sat(1.28*pin - 2.77) * (1 - ivory)

    # Short, tapered scuffs. An occasional pair shares a direction.
    wear = np.zeros(shape, dtype='f')
    for _ in range(38):
        cx, cy = rng.uniform(0, n, 2)
        a = rng.uniform(0, np.pi)
        for line in range(1 + int(rng.random() < .28)):
            angle = a + line * rng.uniform(-.11, .11)
            c, s = np.cos(angle), np.sin(angle)
            width = scale * rng.uniform(.52, 1.14)
            length = scale * rng.uniform(7, 54)
            extent = int(np.ceil(length + 6*scale))
            xx = np.arange(int(cx)-extent, int(cx)+extent+1)
            yy = np.arange(int(cy)-extent, int(cy)+extent+1)
            dx, dy = xx - cx, yy[:, None] - cy
            t = (dx*c + dy*s) / length
            d = (dx*s - dy*c + line*scale*3.4 + rng.uniform(-.1, .1)*length*t*t) / width
            score = np.exp(-d*d) * sat(1 - t*t) * rng.uniform(.35, 1)
            idx = np.ix_(yy % n, xx % n)
            wear[idx] = np.maximum(wear[idx], score)
    wear *= sat(.83 + .23*grain + .16*fine)

    relief = (.189*bumps + .056*beads - .15*pits + .022*noise(4.8)
              + .011*fine + .007*grain - .098*wear + .038*ivory)
    rough = (.373 - .096*polish - .091*bumps + .086*pits + .018*stipple
             + .021*bloom + .034*amber + .079*wear - .025*ivory)
    tone = (.061*haze + .036*fine + .021*grain + .082*bumps + .039*beads
            - .24*pits + .116*amber + .19*edge + .41*ivory + .24*wear)
    # Preserve the base blue between markings, especially in dark areas
    # where even a weak blend towards ivory would wash out the enamel.
    tint = .5 + .49*ivory + .093*edge + .14*wear - .43*amber*(1 - ivory)
    return np.stack((sat(.5 + tone - tone.mean()), sat(.5 + relief - relief.mean()),
                     np.clip(rough, .2, .66), sat(tint)), axis=-1).astype('f')
