"""Periodic shell sand and gravel. See src/surface/bed.js for decoding."""
import numpy as np


def sat(a):
    return np.clip(a, 0, 1)


def noise_field(rng, n):
    """Gaussian-filtered periodic fields. Radii in texels at 1024."""
    f = np.fft.fftfreq(n).astype('f') * (n / 1024)
    k = (2 * np.pi**2) * f**2

    def noise(sx, sy=None):
        power = k[None, :n//2+1] * sx**2 + k[:, None] * (sy or sx)**2
        field = np.fft.rfft2(rng.standard_normal((n, n), dtype='f'))
        field[0, 0] = 0
        out = np.fft.irfft2(field * np.exp(-power), s=(n, n)).astype('f')
        return out / max(out.std(), 1e-6)
    return noise


def pack(luma, tint, height):
    """Linear brightness, material code, and two centred height slopes."""
    def slope(axis):
        derivative = (np.roll(height, -1, axis) - np.roll(height, 1, axis)) * .5
        return .5 + .48 * np.tanh(derivative * (len(height) / 1024))

    data = np.stack((luma, tint, slope(1), slope(0)), axis=-1)
    return sat(data).astype('f')


def fragments(rng, radius, population, wash, grain, luma, tint, height):
    """Scatter a size class of partly buried stones and broken valves."""
    n = len(luma)
    scale = n / 1024
    reach = int(2 + 1.55 * radius * scale)
    offsets = np.arange(-reach, reach + 1, dtype='i')
    for start in range(0, population, 192):
        count = min(population - start, 192)
        x, y = rng.integers(n, size=(2, count, 1, 1))
        fraction = sat(.70 + .41 * wash[y, x])
        hit = rng.random(x.shape) < fraction
        x, y = x[hit, None, None], y[hit, None, None]
        if not len(x):
            continue
        rand = lambda: rng.random(x.shape, dtype='f')
        r = radius * (.46 + .54 * rand())
        angle = np.pi * rand()
        dx = (offsets.astype('f') + rand() - .5) / (r * scale)
        dy = (offsets[:, None].astype('f') + rand() - .5) / (r * scale)
        u = np.cos(angle) * dx + np.sin(angle) * dy
        v = np.cos(angle) * dy - np.sin(angle) * dx
        iy, ix = (y + offsets[:, None]) % n, (x + offsets) % n
        g = grain[iy, ix]

        # Clip some pebbles on a fault plane. Curve thin angular pieces
        # and score them with radial ribs and growth rings.
        valve = rand() < .39
        width = np.where(valve, .19 + .47*rand(), .38 + .59*rand())
        v = (v - (.5-rand())*u*u) / width
        elliptical = np.sqrt(u*u + v*v)
        bevel = np.maximum(np.abs(u-.14*v), np.abs(v+.07*u))
        edge = elliptical + (.73*rand())*(bevel - elliptical)
        edge = np.maximum(edge, u + v*(rand()-.5) + .59*rand()) + .069*g
        rib = np.cos((v/np.maximum(.001, np.abs(2.4+u)))*(24. + 32.*rand()))
        ring = np.cos((u+.18*v*v)*(8. + 9.*rand()))
        relief = np.where(valve, .14 + .09*v*v + .044*rib + .018*ring,
                          .55 - .29*edge*edge + .10*u)
        chip = sat(.5 + (1-edge)*r*width*1.6)
        rim = sat(.62 - np.abs(1.01-edge)*r*width*.80)

        brightness = np.where(valve, .64 + .32*rand(), .09 + .58*rand()**1.6)
        pigment = np.where(valve, .81 + .19*rand(), .08 + .65*rand())
        color = brightness + .044*g + .075*(.65-edge) + valve*(.058*rib + .029*ring)
        # Wrap both the raised fragments and their recessed contact rims.
        luma[iy, ix] += (color - luma[iy, ix])*chip - rim*.29
        tint[iy, ix] += (pigment - tint[iy, ix])*chip
        height[iy, ix] += chip*r*relief - rim*.17


def tile(n):
    rng = np.random.default_rng(21135)
    noise = noise_field(rng, n)
    # Fine sediment, streaks of iron-stained sand and patches where the
    # current has winnowed out the fines to reveal heavier constituents.
    wash = .65*noise(79, 36) + .48*noise(25, 14) + .39*noise(5)
    stain = .64*noise(55) + .48*noise(14) + .41*noise(3)
    silt = .64*noise(13) + .46*noise(4) + .28*noise(1.7)
    grain = noise(.49)
    coarse = noise(1.25)
    grit = .48*grain + .75*coarse
    void = sat(-.95*grit - .86)
    lime = sat(.90*grit + .22*wash - .95)
    luma = .47 + .053*silt - .028*wash + .084*grain + .05*coarse - .21*void + .22*lime
    tint = .46 + .097*stain + .059*coarse + .067*noise(.6) + .23*lime
    height = 1.55*noise(39) + .75*noise(10) + .41*silt + .30*grit - .23*void + .09*lime

    # Depressions in the silt have softly raised, crumbly lips.
    pit = 1.2*noise(6.5) + .31*silt + .07*grain
    hollow = sat((pit - 2.29)*1.26)
    lip = sat(1 - np.abs(pit - 2.02)*1.9)
    luma += .055*lip - .31*hollow
    height += .59*lip - 1.58*hollow

    for radius, population in ((2.8, 22600), (5.5, 5900), (10., 1170), (16., 162)):
        fragments(rng, radius, population, wash, grain, luma, tint, height)
    return pack(luma, tint, height)
