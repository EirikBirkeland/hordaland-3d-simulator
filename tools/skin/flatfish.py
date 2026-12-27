"""Submerged flatfish skin, one quarter of a body length.

Photo cues from Kåre Telnes's plaice dsc03914 (faint scalloped margins)
and flounder CRW_9534/9546 (fine pale grit), and Atlanterhavsparken's
kveite photograph (close marbling). All fields are procedural.
"""
import numpy as np


def tile(n):
    """Return periodic tone multiplier / 2, height, wet roughness and tint."""
    rng = np.random.default_rng(948351)
    shape = (n, n)
    freq = (np.pi * np.fft.fftfreq(n) * n / 512).astype('f')
    kx = 2 * freq[None, :n // 2 + 1]**2
    ky = 2 * freq[:, None]**2

    def noise(width, height=None):
        spectrum = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        spectrum[0, 0] = 0
        kernel = np.exp(-kx * width**2 - ky * (height or width)**2)
        a = np.fft.irfft2(spectrum * kernel, s=shape).astype('f')
        return a / max(a.std(), 1.e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    # Warp staggered rows in two dimensions before shaping each scale.
    # Even row count preserves the stagger across the vertical wrap.
    cols, rows = 32, 36
    axis = np.arange(n, dtype='f') / n
    u = axis[None, :] * cols + .59 * noise(51) + .14 * noise(13) + .017 * noise(2.1)
    v = axis[:, None] * rows + .58 * noise(58, 41) + .15 * noise(22, 12) + .018 * noise(2)
    seeds = rng.random((5, rows, cols), dtype='f') - .5
    first = np.full(shape, 8, dtype='f')
    second = first.copy()
    rear, glaze, shade = np.zeros((3, n, n), dtype='f')
    for j in (-1, 0, 1):
        row = v.round().astype('i') + j
        x = u - .5 * (row % 2).astype('f')
        for i in (-1, 0, 1):
            col = x.round().astype('i') + i
            a, b, c, light, oil = seeds[:, row % rows, col % cols]
            dx = x - col.astype('f') + .27 * a
            dy = v - row.astype('f') + .25 * b
            # Free edges bow towards -U. Track the closest two surfaces
            # so the narrow seam follows the actual meeting of neighbours.
            d = (dx - .39 * dy**2)**2 + (.69 + .19 * c) * dy**2
            closer = d < first
            rear = np.where(closer, -dx, rear)
            glaze = np.where(closer, oil, glaze)
            shade = np.where(closer, light, shade)
            second = np.minimum(second, np.maximum(first, d))
            first = np.minimum(first, d)

    grain = noise(.61)
    fine = noise(1.55, 1.18)
    veil = noise(13, 9)
    edge = np.sqrt(second) - np.sqrt(first)
    seam = np.exp(-(edge / .094)**2)
    lip = np.exp(-((edge - .176) / .129)**2) * sat(2.7 * rear + .23)
    face = np.exp(-3.5 * first)
    exposed = sat(.68 + .18 * veil + .11 * fine + .24 * glaze)

    # Broken pale patches span several scales. Individual cream flecks
    # sit in this pigment layer, with only sparse raised grains above it.
    marble = .25 * noise(19, 15) + .40 * noise(8, 7) + .38 * noise(4.3) + .16 * fine
    cream = sat(1.24 * marble + .61 * shade + .58 * face - 1.04)
    flecks = sat(.80 * noise(2.7, 2.1) + .37 * fine + .24 * grain + .18 * marble - 1.29)
    grit = sat(.82 * grain + .42 * fine + .29 * veil - 1.96)
    pores = sat(-.48 * grain - .59 * fine - .18 * marble - 1.13)
    pale = .108 * cream + .22 * flecks + .30 * grit

    border = exposed * (.035 * lip - .077 * seam)
    tone = (.049 * marble + .019 * fine + .016 * grain + .061 * shade
            + border + .028 * face + pale - .126 * pores)
    height = (exposed * (.042 * face + .067 * lip - .061 * seam)
              + .015 * veil + .013 * fine + .011 * grain + .047 * grit - .034 * pores)
    rough = (.347 - .039 * face + .043 * seam - .041 * lip - .052 * glaze
             + .022 * veil + .014 * fine + .09 * grit + .057 * pores)
    tint = .025 * marble + .031 * shade + .81 * pale + .45 * border - .095 * pores

    def centred(field):
        return sat(.5 + field - field.mean())

    return np.stack((centred(tone), centred(height), np.clip(rough, .20, .68),
                     centred(tint)), axis=-1).astype('f')
