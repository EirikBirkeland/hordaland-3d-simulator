"""Fine wet skin over the existing bars and scales of Scomber scombrus.

Erling Svensen's IMR school photograph (hi.no/hi/temasider/arter/makrell)
shows a smooth blue sheen interrupted by tiny broken silver flashes.
The photo is a visual reference only.
"""
import numpy as np


def tile(n):
    rng = np.random.default_rng(923169)
    shape = (n, n)
    freq = 2 * np.pi**2 * (np.fft.fftfreq(n).astype('f') * (n / 512))**2

    def field(sx, sy=None):
        # Gaussian bands in reference texels, wrapped also at the corners.
        sy = sx if sy is None else sy
        spectrum = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        spectrum[0, 0] = 0
        weight = np.exp(-freq[:n//2+1] * sx**2 - freq[:, None] * sy**2)
        a = np.fft.irfft2(spectrum * weight, s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    # Match the pitch of the small, almost flush scales on the trunk.
    # Vary their course gently, with a little drift between neighbours.
    cols, rows = 42, 46
    u, v = np.meshgrid(np.arange(n, dtype='f') / n, np.arange(n, dtype='f') / n)
    u = cols*u + .35*field(27) + .073*field(7) + .014*field(1.7)
    v = rows*v + .33*field(42, 25) + .072*field(10, 7) + .015*field(2)
    cells = rng.random((5, rows, cols), dtype='f')
    rim, hollow, facet, flash = np.zeros((4, n, n), dtype='f')
    # Only the exposed, tail-facing crescent catches the light. Each
    # margin curves left, softens at its ends and laps into the next row.
    for offset in (0, 1):
        j = np.floor(v).astype('i') + offset
        y = v - j.astype('f')
        x = u - .5*(j % 2).astype('f') - .93*y*y
        i = np.rint(x-.07).astype('i')
        stagger, tilt, width, reflect, glint = cells[:, j % rows, i % cols]
        d = x - i.astype('f') + .13*(stagger-.5) + .18*y*(tilt-.5)
        taper = sat(1 - (y / (.48+.16*width))**2)
        strength = taper * (.46 + .83*reflect)
        lip = strength * np.exp(-((d-.067)/.106)**2)
        rim += lip
        hollow += strength * np.exp(-((d+.066)/.095)**2)
        face = taper * sat(1 - ((d-.106)/.386)**2)**4
        facet += face * (reflect-.5 + .8*y*(tilt-.5))
        flash += face * glint**7

    # Broad blue shifts carry across several scales. A finer streaked
    # layer breaks the silver edges into uneven, slick reflecting facets.
    grain = field(.58)
    foil = field(1.95, .89)
    wash = .68*field(34, 19) + .54*field(12, 7) + .39*field(4.1, 3)
    blue = .47*field(27, 14) + .54*field(8, 5) + .31*foil
    wet = sat(.56 + .23*wash + .12*foil)
    lip = rim * sat(.72 + .22*foil + .14*grain + .18*wash)
    silver = (flash * (.65+.35*wet) +
              sat(.52*foil + .32*grain + .24*wash - 1.05) * (.42+.9*lip))
    tone = (.018*wash + .011*foil + .009*grain + .056*facet +
            .044*lip - .041*hollow + .119*silver)
    relief = (.068*rim - .036*hollow + .042*facet + .014*lip +
              .013*field(3) + .011*foil + .012*grain)
    roughness = (.299 - .054*wet + .008*grain - .028*lip +
                 .032*hollow - .049*silver - .034*facet)
    tint = (.073*blue + .016*wash + .053*facet +
            .064*lip - .042*hollow + .19*silver)

    def centered(a):
        return sat(.5 + a - a.mean())

    return np.stack((centered(tone), centered(relief),
                     np.clip(roughness, .20, .44), centered(tint)), axis=-1)
