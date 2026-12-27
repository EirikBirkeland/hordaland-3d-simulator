"""Glossy shrimp cuticle, with pigment visible through the surface.

References: Kåre Telnes's Pandalus montagui and Nephrops photographs
(seawater.no), Hans Hillewaert's Crangon claw macro, Jim Anderson's
Palaemon at MarLIN, and IMR's live Pandalus borealis. The sparse islands
of rust dots, fine branches, pearl flecks and cloudy streaks under a clear
surface are procedural. Plate margins and larger stripes are on the mesh.
"""
import numpy as np


def tile(n):
    """Four repeats per body length. Channels are tone, height, roughness, tint."""
    rng = np.random.default_rng(2074932)
    shape = (n, n)
    scale = n / 512
    f2 = 2 * (np.pi * np.fft.fftfreq(n) * scale)**2

    def noise(u, v=None):
        # Periodic Gaussian fields, some stretched along the long axis.
        power = f2[None, :n//2+1] * u**2 + f2[:, None] * (u if v is None else v)**2
        a = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        a[0, 0] = 0
        b = np.fft.irfft2(a * np.exp(-power), s=shape).astype('f')
        return b / max(b.std(), 1e-6)

    def sat(x):
        return np.clip(x, 0, 1)

    cloud = .68 * noise(43) + .54 * noise(18, 9) + .32 * noise(4)
    bloom = .82 * noise(25) + .5 * noise(9) + .21 * noise(3)
    fibre = .67 * noise(17, 2.8) + .45 * noise(7, 1.3)
    fine = noise(1.35)
    grain = noise(.54)

    # Concentrate pigment in small patches with clear spaces between.
    # The cuticle stays smooth over each chromatophore. Its pigment may
    # be contracted into the core or spread out in fine uneven fingers.
    dark = np.zeros(shape, 'f')
    stain = np.zeros_like(dark)
    pearl = np.zeros_like(dark)
    for bright in (False, True):
        density = (sat(.23 - .31 * cloud + .19 * bloom) if bright
                   else sat(.19 + .47 * bloom + .16 * cloud))
        for cx, cy, toss in rng.random((1070 if bright else 2450, 3)):
            x, y = cx * n, cy * n
            if toss > density[int(y), int(x)] + .04:
                continue
            size = (.87 + 2.2 * rng.random()**1.65) * scale
            reach = int(np.ceil(4.8 * size))
            u = np.arange(int(x)-reach, int(x)+reach+1)
            v = np.arange(int(y)-reach, int(y)+reach+1)
            idx = np.ix_(v % n, u % n)
            dx, dy = (u - x) / size, (v[:, None] - y) / size
            phase, tilt = rng.uniform(0, 2*np.pi, 2)
            a = np.arctan2(dy, dx) + phase
            r = np.sqrt(dx**2 + dy**2) * np.maximum(.55, 1 + .17*np.sin(2*a) + .10*fine[idx])
            intensity = rng.uniform(.46, 1)
            if bright:
                edge = 1 + .18*np.sin(3*a + tilt) + .13*grain[idx]
                chip = np.exp(-1.21 * (r / np.maximum(.32, edge))**4)
                pearl[idx] = np.maximum(pearl[idx], intensity * (.83*chip + .17*np.exp(-.38*r*r)))
            else:
                spread = rng.random()**1.5
                angle = (a * rng.integers(5, 10) + .72 * np.sin(3*a + tilt)
                         + r*np.cos(tilt) + .71*fine[idx] + .22*grain[idx])
                rays = sat(.54 + .49*np.sin(angle) + .31*np.sin(3*a + tilt))
                core = np.exp(-(1.17 + .53*spread) * r*r)
                arms = rays**2 * np.exp(-(.76 * r / (.56 + spread))**2)
                cell = core + .72 * (1 - core) * arms
                dark[idx] = np.maximum(dark[idx], intensity * cell)
                stain[idx] = np.maximum(stain[idx], intensity * np.exp(-.29 * r*r))

    dark *= sat(.92 + .13*grain)
    # Fine bright fragments, denser in the translucent streaks.
    fleck = sat(.56 * grain + .41 * fine + .24 * fibre - 1.43)
    light = sat(pearl + .83*fleck) * (1 - .6*dark)
    pigment = (.033*cloud + .021*fibre - .019*bloom + .009*grain
               + .013*fine + .36*light - .33*dark - .051*stain)
    hue = (.029*cloud + .009*fibre - .017*bloom
           + .48*light - .39*dark - .14*stain)

    # Taut outer surface with minute pores, shallow longitudinal ripples
    # and scattered granular patches that break up reflected light.
    pin = noise(.96)
    pit = sat(.83*pin - 1.49)
    lip = np.exp(-7.4 * (pin - 1.5)**2)
    dust = sat(.59 * grain + .61 * fine - .79) * sat(.62 - .33*cloud)
    relief = (.031 * noise(6) + .024*fibre + .017*fine + .012*grain
              + .033*dust + .016*lip - .057*pit)
    rough = (.308 - .024*cloud - .019*fibre + .018*fine + .014*grain
             + .13*pit + .058*dust - .034*light)
    return np.stack((sat(.5 + pigment - pigment.mean()),
                     sat(.5 + relief - relief.mean()),
                     np.clip(rough, .20, .57),
                     sat(.5 + hue - hue.mean())), axis=-1).astype('f')
