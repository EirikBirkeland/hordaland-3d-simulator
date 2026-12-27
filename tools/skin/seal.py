"""Wet pelage for Phoca vitulina and Halichoerus grypus, four repeats.

The harbour seal flank in Commons' Common seal (Phoca vitulina) 2.jpg and
Erling Svensen's underwater grey seal portrait at hi.no/hi/temasider/arter/havert
show very short swept locks, silver guard hairs and broken dark flecks.
Geometry and pigment are procedural. The model supplies the major spots.
"""
import numpy as np


def tile(n):
    rng = np.random.default_rng(784516)
    shape = (n, n)
    scale = n / 512
    u = np.fft.rfftfreq(n).astype('f') * scale
    v = np.fft.fftfreq(n).astype('f')[:, None] * scale

    def noise(sx, sy):
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        f *= np.exp(-2 * np.pi**2 * ((sx*u)**2 + (sy*v)**2))
        z = np.fft.irfft2(f, s=shape).astype('f')
        return z / max(z.std(), 1e-6)

    # Neighbouring hairs lie in the same direction. Shorter changes of
    # slope draw them together in little fans between the broader sweeps.
    flow = .22 * noise(44, 34) + .105 * noise(13, 8) + .053 * noise(5, 3)
    oil = .68 * noise(29, 24) + .52 * noise(12, 6) + .25 * noise(5, 2)
    cloud = .51 * noise(17, 12) + .60 * noise(6, 4) + .47 * noise(2.5, 1.8)
    roots = np.tanh(.84 * cloud)

    def strands(count, length, width, spread):
        # Rasterise tapered bundles from their roots towards -U. Each
        # carries its root's pigment over its neighbours, fraying the
        # boundaries of the flecks. Wrap the entire footprint at both axes.
        density, pigment = np.zeros((2, n*n), dtype='f')
        steps = np.arange(int(np.ceil(length * scale)) + 1, dtype='i')
        reach = int(np.ceil(2.3 * width * scale + .6))
        dv = np.arange(-reach, reach + 1, dtype='i')
        for start in range(0, count, 2048):
            size = (min(count - start, 2048), 1)
            x, y = rng.random((2, *size), dtype='f') * n
            i, j = x.astype('i'), y.astype('i')
            tone = roots[j, i] + .78 * rng.standard_normal(size, dtype='f')
            slope = flow[j, i] + spread * rng.standard_normal(size, dtype='f')
            bend = .10 * rng.standard_normal(size, dtype='f')
            d = length * scale * rng.uniform(.41, 1, size).astype('f')
            r = width * scale * rng.uniform(.50, 1, size).astype('f')
            col = i - steps
            t = np.clip((x - col) / d, 0, 1)
            line = y + t * d * (slope + bend * (1 - t))
            row = np.rint(line).astype('i')[..., None] + dv
            # The roots merge gently into the coat. Clumps narrow towards
            # the exposed ends, down to a subpixel antialiasing footprint.
            radius = r * (1 - .69 * t*t)
            variance = .16 + radius**2
            strength = 4 * t * (1 - t) * radius / np.sqrt(variance)
            falloff = (row - line[..., None])**2 / variance[..., None]
            w = strength[..., None] * np.exp(-.5 * falloff)
            idx = ((row % n) * n + (col % n)[..., None]).ravel()
            density += np.bincount(idx, weights=w.ravel(), minlength=n*n)
            pigment += np.bincount(idx, weights=(w * tone[..., None]).ravel(), minlength=n*n)
        colour = pigment / (.48 + density)
        nap = np.sqrt(.1 + density)
        nap = (nap - nap.mean()) / max(nap.std(), 1e-6)
        return nap.reshape(shape), colour.reshape(shape)

    locks, mottling = strands(11700, 21, 1.85, .064)
    tips, silver = strands(47000, 15, .60, .115)
    guards, streaks = strands(3900, 24, .46, .146)
    grain = noise(.56, .41)
    # Wet, pressed locks have a glossy crown and darker narrow partings.
    split = np.clip(-.62 * locks - .48 * tips - .82, 0, 1)
    glint = np.clip(.74 * silver + .43 * tips + .20 * oil + .16 * guards - .86, 0, 1)
    hue = (.027 * roots + .032 * mottling + .045 * silver + .077 * glint
           + .082 * streaks - .052 * split)
    tone = (.029 * roots + .048 * mottling + .073 * silver + .018 * grain
            + .012 * locks + .021 * tips + .084 * glint - .055 * split
            + .127 * streaks + .010 * guards)
    height = .018 * locks + .021 * tips + .014 * grain - .029 * split + .008 * guards
    rough = (.363 - .036 * oil - .017 * locks - .019 * tips + .046 * split
             - .048 * glint - .011 * guards)

    def centred(z):
        return np.clip(.5 + z - z.mean(), 0, 1)

    return np.stack((centred(tone), centred(height), np.clip(rough, .22, .62),
                     centred(hue)), axis=-1).astype('f')
