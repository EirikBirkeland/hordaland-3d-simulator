"""Procedural roundnose grenadier flank, Coryphaenoides rupestris.

The staggered, tall scales and broken dark margins follow the Skagerrak
specimen photographed by Henrik Carl (Fiskeatlas) and Odd Aksel Bergstad's
IMR photograph of skolest. The swept spinules echo the model's three cusps.
"""
import numpy as np


def tile(n):
    """Pack linear reflectance / 2, relief, wet roughness and tint."""
    rng = np.random.default_rng(731280)
    cols, rows = 30, 34
    shape = n, n
    f = np.fft.fftfreq(n).astype('f') * (n / 1024)
    k2 = 2 * np.pi**2 * (f[:, None]**2 + f[None, :n//2+1]**2)

    def noise(radius):
        z = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        z[0, 0] = 0
        a = np.fft.irfft2(z * np.exp(-k2 * radius**2), s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(a):
        return np.clip(a, 0, 1)

    # Bow the rows together, keep the tips fine and slightly frayed.
    u, v = np.meshgrid(np.arange(n, dtype='f') / n, np.arange(n, dtype='f') / n)
    fine, grain = noise(1.64), noise(.59)
    u = u * cols + .29 * noise(69) + .084 * noise(19) + .014 * noise(4) + .009 * fine
    v = v * rows + .36 * noise(78) + .11 * noise(26) + .019 * noise(5) + .006 * grain
    flags = rng.uniform(-1, 1, (rows, cols, 7)).astype('f')
    # Each half-column covers the tips of the preceding one. Walk back
    # from the head until the foremost arched edge covers this point.
    start = np.floor(2 * (u + .84)).astype('i')
    open_skin = np.ones(shape, dtype=bool)
    shadow = np.zeros(shape, dtype='f')
    patch = np.zeros((*shape, 7), dtype='f')
    for k in range(4):
        col = start - k
        row = 2 * np.rint((v - (col & 1).astype('f')) / 2).astype('i') + (col & 1)
        a, b, c, skew, tone, size, phase = flags[row % rows, (col // 2) % cols].transpose(2, 0, 1)
        dx = u - .5 * col.astype('f') + .053 * a
        dy = v - row.astype('f') + .044 * b + .11 * skew * dx
        edge = dx + .525 - (1.10 + .137 * c) * np.abs(dy)**(1.58 + .20 * a)
        # Short projections along the outline line up with the ridges.
        fringe = (dy + .080 * skew) / (.25 + .018 * size) + .08 * phase
        edge += (.057 + .026 * size) * np.exp(-2.8 * dy**2 - 42 * (fringe - fringe.round())**2)
        gap = edge / np.sqrt(1 + 2.7 * dy**2)
        # The narrow occlusion shadow falls onto the scale underneath.
        np.maximum(shadow, open_skin * np.exp(-((gap + .021) / .051)**2), out=shadow)
        here = open_skin & (edge >= 0)
        for channel, val in enumerate((dx, dy, gap, tone, size, phase, skew)):
            np.copyto(patch[..., channel], val, where=here)
        open_skin &= ~here
    x, y, lip, tone, size, phase, skew = patch.transpose(2, 0, 1)

    # A fan of backward-facing spines, largest near the centre of the
    # scale. Each ridge broadens at its root and rises into a pointed tip.
    along = sat((.35 - x) / .9)
    q = (y + .10 * skew * along**2) / (.156 + .105 * along + .018 * size)
    q += .058 * fine + .08 * phase
    band = q.round()
    dist = np.abs(q - band)
    lateral = np.abs(band)
    strength = sat(1.06 - .33 * lateral + .19 * size)
    growth = sat(.72 + .27 * noise(19) + .21 * tone + .11 * grain)
    tip = sat(1.15 - (lip - .016 - .049 * lateral + .036 * phase) * 8)
    rib = np.exp(-(dist / (.313 - .159 * tip))**2)
    flange = np.exp(-((dist - .37) / .115)**2)
    root = sat(1.22 - 1.64 * (x + .14)) * sat(11 * lip)
    fan = root * strength * growth
    teeth = sat(.18 + .81 * np.cos(22.4 * x + 1.7 * phase + 2.3 * band))
    spine = rib * fan * (.55 + .52 * tip + .49 * teeth)
    cusp = np.exp(-26 * q**2 - 140 * (lip - .129 - .048 * phase)**2) * growth
    spine += .56 * cusp
    furrow = fan * flange

    haze = .57 * noise(61) + .47 * noise(22) + .34 * noise(6)
    freckle = sat(.43 * grain + .46 * fine - .96 - .20 * haze + .38 * shadow)
    fleck = sat(.59 * grain + .36 * fine + .24 * haze - 1.26)
    margin = sat(.62 - .33 * haze - .21 * tone + .26 * fine + .11 * grain)
    crease = shadow * margin
    rim = np.exp(-((lip - .058) / .038)**2) * (.55 + .41 * margin)
    # Fade both sides into the seam. Filter the narrowest peaks to keep
    # individual spinules from aliasing in the height derivative.
    face = sat(1 - .84 * shadow)
    camber = sat(1 - 1.86 * y**2 - 1.20 * (x + .12)**2) * face
    relief = (.099 * camber + .138 * np.tanh(1.18 * spine) * face + .059 * rim - .029 * furrow
              - .062 * crease + .014 * fine + .012 * grain - .038 * freckle)
    for axis in (0, 1):
        relief = .86 * relief + .07 * (np.roll(relief, 1, axis) + np.roll(relief, -1, axis))
    pigment = (.036 * haze + .044 * tone * face + .045 * camber + .131 * spine
               + .071 * rim - .127 * crease - .037 * furrow + .016 * grain
               + .18 * fleck - .153 * freckle)
    hue = (.029 * haze + .034 * tone * face + .107 * spine + .042 * rim
           - .117 * crease + .15 * fleck - .145 * freckle)
    rough = (.414 + .032 * fine + .022 * grain - .023 * haze + .081 * crease
             - .073 * camber - .089 * spine - .046 * rim + .060 * freckle)
    return np.stack((sat(.50 + pigment - pigment.mean()),
                     sat(.50 + relief - relief.mean()),
                     np.clip(rough, .22, .65),
                     sat(.50 + hue - hue.mean())), axis=-1).astype('f')
