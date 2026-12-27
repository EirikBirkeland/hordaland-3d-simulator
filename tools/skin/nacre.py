"""Dark outer shell with overlapping growth lines and worn mineral patches.

Kåre Telnes's Modiolus modiolus series and Littorina littorea photos CRW_7851
and dsc03231 (Seawater.no) show dark, glossy grooves, transverse scars and
scattered pale mineral peeking through the coating. No image input.
"""
import numpy as np


def tile(n):
    """Periodic linear tone, height, roughness and pigment shift."""
    rng = np.random.default_rng(70348)
    shape = (n, n)
    k = (np.fft.fftfreq(n) * (n / 512) * np.pi * np.sqrt(2)).astype('f')
    kx, ky = k[:n // 2 + 1] ** 2, k[:, None] ** 2

    def noise(sx, sy=None):
        sy = sx if sy is None else sy
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        a = np.fft.irfft2(f * np.exp(-sx*sx*kx - sy*sy*ky), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(x):
        return np.clip(x, 0, 1)

    def bell(x):
        return np.exp(-x*x)

    # The two sets of lines follow different arcs. Sample long narrow fields
    # along the growth fronts, wrapping both ends of the interpolation.
    v, u = np.indices(shape, dtype='f') * (512 / n)
    y = v + 16 * noise(58, 89) + 2.3 * noise(23, 37) + .36 * noise(6)
    x = u + 11 * noise(62, 49) + 1.5 * noise(26, 15) + .47 * noise(4)

    def streaks(sx, sy):
        z = noise(sx, sy)
        q = (y if sx > sy else x) * (n / 512)
        i = np.floor(q).astype('i')
        t = q - i
        axis = 0 if sx > sy else 1
        a = np.take_along_axis(z, i % n, axis)
        b = np.take_along_axis(z, (i + 1) % n, axis)
        return a + (b - a) * t

    # Successive laminae vary in width. The projecting lip curls up to a
    # bright narrow crest immediately beside a dark recessed hairline.
    count = 39
    steps = rng.uniform(7, 20, count)
    steps *= 512 / steps.sum()
    edges = np.cumsum(steps)
    mids = edges - .5 * steps
    front = y % 512
    i = np.searchsorted(mids, front) - 1
    d = ((front - edges[i] + 256) % 512 - 256).astype('f')
    gap = np.where(d < 0, steps[i], steps[(i + 1) % count]).astype('f')
    taper = sat((.5 * gap - np.abs(d)) / 1.63)
    strength = rng.uniform(.28, 1, count).astype('f')[i]
    width = rng.uniform(.74, 1.44, count).astype('f')[i]
    grain = noise(.58)
    grit = noise(1.35)
    fibres = streaks(22, .82)
    cross = streaks(1.06, 13)
    d = d / width + .19 * grit + .11 * grain
    seam = bell((d - .61) / .94)
    lip = bell((d + 1.41) / 1.43)
    ridge = bell((d + 1.76) / 2.73)
    lift = taper * sat(strength + .21 * noise(28, 8) + .09 * cross)
    # Short transverse growth checks with a broken pale edge.
    check = streaks(1.55, 46)
    scar = sat(.91 * check - 1.39 + .27 * noise(11) + .13 * grit)
    split = sat(.79 * check - 1.77 + .25 * grain)

    # The wet periostracum wears away in flakes. Edges follow the seams
    # locally. Deeper scuffs cut through the fine lines and turn matte.
    swash = .65 * noise(42) + .64 * noise(14) + .34 * noise(4.3)
    bands = .67 * streaks(64, 6.4) + .42 * streaks(31, 2.1)
    wear = (.29 * swash + .75 * streaks(9, 3.6) + .31 * grit
            + .13 * grain + .45 * lip * lift + .35 * scar)
    scuff = sat(.86 * wear - .47)
    chip = sat(2.1 * wear - 3.66)
    border = bell((wear - 1.68) / .205)
    pits = sat(.74 * noise(1.12) + .29 * grain + .28 * scuff - 1.42)
    flecks = sat(.74 * grit + .45 * grain + .51 * scuff - 1.61)
    intact = (1 - .45 * scuff) * (1 - chip)

    depth = lift * intact
    relief = ((.077 * lip + .053 * ridge - .080 * seam) * depth
              + (.017 * fibres + .013 * cross + .051 * scar) * intact
              + .015 * bands + .017 * swash + .009 * grain + .011 * grit
              - .085 * split - .084 * chip + .034 * border
              - .124 * pits + .057 * flecks)
    # Large fields of exposed shell stay stained. Keep the isolated fresh
    # chips bright without drawing a repeating pattern of bleached patches.
    area = np.fft.irfft2(np.fft.rfft2(chip) * np.exp(-64 * (kx + ky)), s=shape)
    stain = sat((area - .048) * 3.6).astype('f')
    pale = (.19 * scuff + .72 * chip) * (1 - .32 * stain) + .52 * flecks + .31 * scar
    tone = (.037 * noise(49) + .045 * bands + .018 * swash
            + (.078 * lip + .039 * ridge - .179 * seam) * depth
            + .021 * fibres + .015 * cross + .015 * grain + .012 * grit
            + .32 * pale - .067 * border - .22 * pits - .12 * split)
    hue = (.018 * bands + .008 * cross + .32 * pale
           - .112 * seam * depth - .15 * pits - .09 * split)
    rough = (.316 + .026 * swash + .022 * grit + .014 * grain
             + .016 * cross + (.077 * seam - .049 * lip) * depth
             + .065 * scuff + .102 * chip + .15 * pits + .076 * flecks)
    return np.stack((sat(.5 + tone - tone.mean()),
                     sat(.5 + relief - relief.mean()),
                     np.clip(rough, .20, .68),
                     sat(.5 + hue - hue.mean())), axis=-1).astype('f')
