"""Granular tissue between the polyps on a 45 mm patch of Alcyonium.

Kåre Telnes' photographs IMG2010_6840 and doedmann3 at seawater.no show
the broken gold ground, minute whitish flecks and pale, puckered polyp
bases. CRW_0958 shows the gentler stipple on ivory reef coral. The open
polyps and their long arms are already modelled. No photo data is used.
"""
import numpy as np


def tile(n):
    """Return periodic tone, height, roughness and tint fields."""
    rng = np.random.default_rng(657180)
    shape = (n, n)
    scale = n / 512
    k = np.fft.fftfreq(n).astype('f') * scale
    k2 = 2 * np.pi**2 * (k[:, None]**2 + k[None, :n//2+1]**2)

    def noise(width):
        spectrum = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        spectrum[0, 0] = 0
        field = np.fft.irfft2(spectrum * np.exp(-width**2 * k2), s=shape)
        return (field / max(field.std(), 1e-6)).astype('f')

    def sat(field):
        return np.clip(field, 0, 1)

    # Scatter retracted sites at uneven intervals, allowing for neighbours
    # across every tile edge. Expanded polyps belong to the mesh.
    sites = np.empty((114, 2))
    count = 0
    for point in rng.random((1800, 2)):
        delta = np.abs(sites[:count] - point)
        if np.any(np.sum(np.minimum(delta, 1 - delta)**2, axis=1) < .059**2):
            continue
        sites[count] = point
        count += 1
        if count == len(sites):
            break

    grain = noise(.63)
    speckle = noise(1.31)
    fine = noise(2.7)
    haze = .61 * noise(43) + .49 * noise(16) + .29 * noise(6.5)
    ochre = .72 * noise(29) + .46 * noise(8) + .27 * fine
    warp_x = .78 * noise(4) + .22 * speckle
    warp_y = .78 * noise(4) + .22 * noise(1.31)
    collar, pit, fold = np.zeros((3, n, n), dtype='f')
    reach = int(np.ceil(28 * scale))
    offsets = np.arange(-reach, reach + 1)
    for x, y in sites[:count] * n:
        px, py = offsets + int(x), offsets + int(y)
        region = np.ix_(py % n, px % n)
        dx = (px - x) / scale + warp_x[region]
        dy = (py[:, None] - y) / scale + warp_y[region]
        radius = rng.uniform(6.2, 11.7)
        phase = rng.uniform(0, np.pi)
        c, s = np.cos(phase), np.sin(phase)
        u = dx * c + dy * s
        v = (dy * c - dx * s) * rng.uniform(.88, 1.35)
        # Eight irregular pleats gather towards a partially closed slit.
        r = np.hypot(u, v) / radius
        theta = np.arctan2(v, u)
        pleat = np.cos(8 * theta + 1.1 * np.sin(3 * theta) + r * rng.uniform(-3, 3))
        r *= 1 + .055 * pleat + .087 * np.sin(3 * theta + phase)
        opening = rng.uniform(.19, .49)
        fullness = rng.uniform(.35, 1)
        gather = sat(.63 + .29 * fine[region] + .26 * np.cos(theta + phase))
        rim = np.exp(-((r - opening - .34) / .38)**2) * fullness
        centre = np.exp(-(r / opening)**2) * (.35 + .65 * fullness)
        crease = ((.5 + .5 * pleat)**3 * np.exp(-((r - .54) / .42)**2)
                  * sat(4 * r) * fullness * gather)
        collar[region] += rim * (1 - .21 * pleat) * (.55 + .52 * gather)
        pit[region] += centre
        fold[region] += crease

    # Cream granules in small, discontinuous groups. A coarser layer of
    # irregular ridges shows through beneath the scattered surface grains.
    pool = .57 * fine + .34 * noise(5.2) + .21 * haze
    cluster = sat(.66 + .32 * pool + .22 * collar)
    white = sat(.60 * grain + .42 * speckle + .32 * pool - .71) * cluster
    bead = sat(.54 * speckle + .36 * fine + .24 * grain - .36)
    furrow = np.exp(-3.6 * (.67 * noise(4.2) + .27 * speckle + .1 * grain)**2)
    furrow *= sat(.49 - .32 * pool - .24 * collar)
    pinholes = sat(-.47 * grain - .43 * speckle - .23 * fine - .91)
    hollow = .89 * pit + .47 * fold + .27 * furrow + .42 * pinholes
    tissue = .029 * haze + .021 * ochre + .016 * fine
    pigment = (tissue + .078 * collar - .26 * hollow + .155 * white
               + .056 * bead + .011 * grain)
    relief = (.032 * haze + .018 * fine + .009 * grain + .011 * speckle
              + .105 * collar - .192 * hollow + .044 * white + .043 * bead)
    rough = (.449 + .024 * haze + .021 * speckle + .012 * grain
             + .092 * hollow - .069 * collar - .057 * white)
    tint = (.042 * haze - .032 * ochre + .11 * collar - .184 * hollow
            + .274 * white + .042 * bead)
    return np.stack((sat(.5 + pigment - pigment.mean()),
                     sat(.5 + relief - relief.mean()),
                     np.clip(rough, .23, .66),
                     sat(.5 + tint - tint.mean())), axis=-1).astype('f')
