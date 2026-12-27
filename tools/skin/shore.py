"""25 mm patch of shore crab cuticle, repeated three times per shield width.

Kåre Telnes's Carcinus maenas photos on seawater.no (IMG2009_7711,
DSC06369) show dark punctures in loose strings on the pale claws and a
mottled, more granular shield. The mesh supplies the large marks and folds.
"""
import numpy as np


def tile(n):
    """Return periodic tone, height, roughness and tint for the shell."""
    rng = np.random.default_rng(771106369)
    shape = (n, n)
    unit = n / 512
    k = (np.fft.fftfreq(n) * unit).astype('f')
    k2 = 2 * np.pi**2 * (k[:, None]**2 + k[None, :n//2+1]**2)

    def noise(radius):
        field = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        field[0, 0] = 0
        v = np.fft.irfft2(field * np.exp(-k2 * radius**2), s=shape).astype('f')
        return v / max(v.std(), 1e-6)

    def sat(v):
        return np.clip(v, 0, 1)

    # Separate the deeper, cloudy pigment from the shallower broken film.
    grit, fine, fleck = noise(.56), noise(1.24), noise(2.8)
    cloud = .39 * noise(21) + .55 * noise(9) + .34 * fleck + .18 * fine
    film = .38 * noise(17) + .59 * noise(6) + .29 * fleck + .22 * fine + .15 * grit
    exposed = sat(.53 + .46 * film - .28 * cloud)
    stain = sat(.58 * cloud - .25 * film + .19 * grit - .38)
    # Small rounded beads break through the film in patches. Smooth, rubbed
    # areas retain the pigment variation but have less relief.
    grain = .83 * fine + .42 * grit - .21 * fleck
    bump = sat(.65 * grain + .16 * fleck - .12)
    bead = bump * (.23 + .77 * exposed)
    ivory = bead * sat(.72 * grain + .19 * fleck - .61)

    # Groups of slightly oblique pores. They vary in size along each arc.
    # The lip is shallow and incomplete, with the hole offset towards it.
    pit, halo, rim = np.zeros((3, n, n), dtype='f')
    for _ in range(184):
        x, y = rng.uniform(0, n, 2)
        theta = rng.uniform(0, 2 * np.pi)
        turn = rng.normal(0, .19)
        scale = .7 + 2.8 * rng.random()**2
        for _ in range(rng.integers(2, 7)):
            c, s = np.cos(theta), np.sin(theta)
            r = scale * rng.uniform(.64, 1.22) * unit
            b = int(np.ceil(4.1 * r))
            xx = np.arange(int(x) - b, int(x) + b + 1)
            yy = np.arange(int(y) - b, int(y) + b + 1)
            dx, dy = xx - x, yy[:, None] - y
            u = (c * dx + s * dy) / r
            v = (c * dy - s * dx) / (r * rng.uniform(.67, .98))
            idx = np.ix_(yy % n, xx % n)
            d = np.sqrt((u*u + v*v) * np.maximum(.52, 1 + .16 * fine[idx]))
            depth = rng.uniform(.52, 1.)
            core = np.exp(-1.46 * ((u - .17)**2 + v*v))
            lip = np.exp(-6.5 * (d - 1.14)**2) * sat(.49 + .38 * u)
            pit[idx] = np.maximum(pit[idx], depth * core)
            rim[idx] = np.maximum(rim[idx], depth * lip)
            halo[idx] = np.maximum(halo[idx], np.exp(-.47 * d*d) * rng.uniform(.39, 1.))
            theta += turn + rng.normal(0, .23)
            step = unit * rng.uniform(4 + 2 * scale, 14 + 4 * scale)
            x = (x + np.cos(theta) * step) % n
            y = (y + np.sin(theta) * step) % n

    # Dark pigment spreads beyond the pore mouths into the shell. A few
    # tiny isolated pits are mixed in with the groups above.
    pepper = sat(.71 * noise(.92) - .21 * fleck - 1.4)
    dark = sat(.77 * halo + .53 * pit + .56 * pepper)
    cavity = sat(pit + .25 * halo + .61 * pepper)
    relief = (.024 * noise(5) + .013 * fine + .009 * grit + .069 * bead
              + .065 * rim - .152 * cavity)
    tone = (.031 * film - .028 * cloud - .048 * stain + .016 * grit
            + .048 * bead + .166 * ivory + .080 * rim - .334 * dark)
    rough = (.351 + .031 * film + .038 * exposed + .049 * bead + .018 * grit
             + .113 * cavity - .047 * rim)
    hue = (.023 * film - .016 * cloud - .026 * stain + .184 * ivory
           + .082 * rim - .222 * dark)
    return np.stack((sat(.5 + tone - tone.mean()),
                     sat(.5 + relief - relief.mean()),
                     np.clip(rough, .215, .65),
                     sat(.5 + hue - hue.mean())), axis=-1).astype('f')
