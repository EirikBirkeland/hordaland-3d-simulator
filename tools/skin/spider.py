"""Cuticle between the large modelled spines, four patches per carapace.

Photographic cues from Kåre Telnes, seawater.no: gritty speckling on Hyas
araneus DSC07477 and H. coarctatus CRW_9709, fine tufts on Macropodia
rostrata CRW_9378 and pale tipped knobs on Lithodes maja IMG2011_7575.
The pattern and relief are entirely procedural.
"""
import numpy as np


def tile(n):
    rng = np.random.default_rng(13382)
    shape = (n, n)
    scale = n / 512
    freq = np.fft.fftfreq(n).astype('f') * scale
    k2 = 2 * np.pi**2 * (freq[:, None]**2 + freq[None, :n//2+1]**2)

    def noise(sigma):
        spectrum = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        spectrum[0, 0] = 0
        a = np.fft.irfft2(spectrum * np.exp(-k2 * sigma**2), s=shape).astype('f')
        return a / max(1e-6, a.std())

    def sat(a):
        return np.clip(a, 0, 1)

    def patch(x, y, radius):
        # Evaluate in the feature's own continuous frame, wrapping writes
        # so tips and roots may fall on opposite sides of a tile boundary.
        k = int(np.ceil(radius * scale)) + 1
        i = np.arange(int(x) - k, int(x) + k + 1)
        j = np.arange(int(y) - k, int(y) + k + 1)
        return np.ix_(j % n, i % n), (i - x) / scale, (j[:, None] - y) / scale

    dust, fine, grit = noise(.55), noise(1.15), noise(2.4)
    rust = .37 * noise(26) + .63 * noise(10) + .44 * noise(4) + .20 * fine
    coat = .70 * noise(40) + .46 * noise(16) + .35 * noise(5) + .21 * grit
    film = sat(.55 * coat + .17 * fine + .25)

    # Small blunt tubercles. Each tapers into the cuticle at the base,
    # with a slightly off-centre lighter, smoother chitinous crown.
    knob, ivory, margin = np.zeros((3, n, n), dtype='f')
    for x, y in rng.uniform(0, n, (560, 2)):
        r = 2.4 + 9.2 * rng.random()**2
        idx, u, v = patch(x, y, 2.1 * r)
        theta = rng.uniform(0, 2*np.pi)
        c, s = np.cos(theta), np.sin(theta)
        a = (c*u + s*v) / r
        b = (c*v - s*u) / (r * rng.uniform(.65, 1.15))
        d = np.hypot(a, b) * np.clip(1 + .09 * grit[idx] + .04 * fine[idx], .77, 1.23)
        dome = sat(1 - .9 * d**1.35)**1.7 * rng.uniform(.57, 1.13)
        cap = np.hypot(a - rng.uniform(0, .20), b) / rng.uniform(.22, .50)
        tip = np.exp(-cap**4) * rng.uniform(.41, 1.13)
        rim = np.exp(-((d - .84) * 4)**2) * rng.uniform(.32, 1)
        knob[idx] = np.maximum(knob[idx], dome)
        ivory[idx] = np.maximum(ivory[idx], tip)
        margin[idx] = np.maximum(margin[idx], rim)
    margin *= 1 - sat(2 * knob)
    ivory *= sat(1.12 - .37 * film - .12 * fine)

    # Short curved setae in tufts. Nearby hairs tend to lie the same
    # way, spreading out from sockets but gathering silt at their tips.
    flow = 1.3 * noise(42) + .45 * noise(13)
    socket, shaft, ends = np.zeros((3, n, n), dtype='f')
    for x, y in rng.uniform(0, n, (495, 2)):
        anchor = int(y), int(x)
        if rng.random() > .31 + .69 * film[anchor]:
            continue
        angle = flow[anchor] + rng.normal(0, .5)
        for _ in range(rng.integers(2, 7)):
            theta = angle + rng.normal(0, .41)
            c, s = np.cos(theta), np.sin(theta)
            length = rng.uniform(6, 26)
            dx, dy = rng.normal(0, 3 * scale, 2)
            idx, u, v = patch(x + dx, y + dy, 1.2 * length + 3)
            t = (u*c + v*s) / length
            bend = rng.uniform(-.40, .40) * t*t * length
            width = rng.uniform(.64, 1.23) * (1 - .57 * sat(t))
            q = (v*c - u*s - bend) / width
            hair = np.exp(-q*q) * sat(t * 9) * sat((1 - t) * 5)
            hair *= rng.uniform(.58, 1.08)
            socket[idx] = np.maximum(socket[idx], np.exp(-.63 * (u*u + v*v)))
            shaft[idx] = np.maximum(shaft[idx], hair)
            ends[idx] = np.maximum(ends[idx], hair * sat(1.55 * t - .44))

    # Grainy deposits break into isolated pale grains over exposed shell
    # and denser, rough-edged islands in the darker mats between knobs.
    sediment = sat(.49 * grit + .44 * fine + .24 * dust + .54 * film - .98)
    sediment *= (1 - .8 * knob)
    pores = sat(.78 * noise(.85) - 1.31) * (1 - .8 * knob)
    # A few larger angular grains sit proud of the deposit. Vary the
    # reflectance independently of grain size to mix sand and shell chips.
    chip, glint, edge = np.zeros((3, n, n), dtype='f')
    for x, y in rng.uniform(0, n, (605, 2)):
        if rng.random() > .14 + film[int(y), int(x)]:
            continue
        theta = rng.uniform(0, np.pi)
        c, s = np.cos(theta), np.sin(theta)
        r = rng.uniform(1.65, 4.9)
        idx, u, v = patch(x, y, 2 * r)
        a = (c*u + s*v) / r
        b = (-s*u + c*v) / (r * rng.uniform(.44, .98))
        d = np.maximum(np.abs(a + .24*b), np.abs(b - .16*a))
        d = np.maximum(d, .78 * (np.abs(a) + np.abs(b))) + .082 * fine[idx]
        flake = sat(2.25 - d*2) * rng.uniform(.58, 1)
        chip[idx] = np.maximum(chip[idx], flake)
        glint[idx] = np.maximum(glint[idx], flake * rng.uniform(.14, 1.27))
        edge[idx] = np.maximum(edge[idx], sat(1 - 3.1 * np.abs(d - 1.08)))

    pit = sat(pores + socket)
    pale = 1.19 * ivory + .79 * sediment + .56 * ends + 1.13 * glint
    tone = (.048 * rust - .081 * film + .018 * dust + .022 * fine + .032 * knob
            + .33 * pale - .07 * margin - .23 * pit + .096 * shaft - .081 * edge)
    relief = (.216 * knob - .024 * margin + .038 * ivory + .098 * shaft
              + .102 * sediment - .11 * pit + .019 * grit + .013 * fine
              + .009 * dust + .026 * coat + .116 * chip - .018 * edge)
    # Soften subpixel hair tips and sharp facets before normal estimation.
    for axis in (0, 1):
        adjacent = np.roll(relief, 1, axis) + np.roll(relief, -1, axis)
        relief = .82 * relief + .09 * adjacent
    rough = (.415 + .11 * film + .025 * fine + .015 * dust + .079 * pit
             + .088 * sediment + .055 * shaft - .082 * knob - .043 * ivory - .072 * chip)
    tint = (.033 * rust - .079 * film + .31 * pale + .055 * shaft
            - .186 * pit - .058 * margin)

    def centered(a):
        return sat(.5 + a - a.mean())

    return np.stack((centered(tone), centered(relief), np.clip(rough, .22, .67),
                     centered(tint)), axis=-1).astype('f')
