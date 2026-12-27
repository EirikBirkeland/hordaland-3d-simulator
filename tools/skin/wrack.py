"""Glossy cortex for the smaller seaweed fronds, four tiles up the plant.

Photographic cues from Seaweed.ie IMG_4667.jpeg (Ascophyllum nodosum)
and MG8_1092.png (Fucus serratus), MarLIN fucves6.jpg (F. vesiculosus)
and palpal5.jpg (Palmaria palmata). Smooth reflective tissue gives way to
islands of pale stippling. Large fertile pores are already on the meshes.
No photos are sampled.
"""
import numpy as np


def tile(n):
    """Pack half the tone multiplier, height, roughness and pigment shift."""
    rng = np.random.default_rng(406212)
    shape = (n, n)
    scale = n / 512
    k = np.fft.fftfreq(n).astype('f') * scale
    k2 = (2 * np.pi**2) * k**2

    def field(u, v=None):
        if v is None:
            v = u
        filt = np.exp(-u*u*k2[None, :n//2+1] - v*v*k2[:, None])
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        a = np.fft.irfft2(f*filt, s=shape).astype('f')
        return a / max(1e-6, a.std())

    def sat(x):
        return np.clip(x, 0, 1)

    # A shared lateral bend through the lamina. Follow it at three widths
    # so that subtle lengthwise ridges and pigment run together.
    x = np.arange(n, dtype='f') + scale * (9*field(32, 43) + 2.1*field(9, 16))
    i = np.floor(x).astype('i')
    t = x - i.astype('f')
    rows = np.arange(n)[:, None]

    def bent(u, v):
        a = field(u, v)
        return a[rows, i % n]*(1-t) + a[rows, (i+1) % n]*t

    fold = bent(6.2, 28)
    threads = .76*bent(1.4, 9.7) + .40*bent(3.4, 16)
    pulp = .64*bent(17, 37) + .53*field(11) + .31*field(4.6)
    grain = field(.66)
    fine = field(1.6)
    haze = .63*field(31) + .46*field(8) + .32*field(3.4) + .24*fine
    bloom = sat(.61*haze + .20*pulp - .28)
    slick = sat(.46 + .26*fold + .20*pulp - .58*bloom)

    # Shallow pinpricks have an uneven pale shoulder below the shiny film.
    # Restrict each print to a wrapped local window. Its extent is chosen
    # so that the profile decays to zero before the window edge.
    well = np.zeros(shape, dtype='f')
    lip = np.zeros_like(well)
    for cx, cy, r, aspect, lean, strength in rng.random((830, 6)):
        cx, cy = cx*n, cy*n
        r = (.82 + 1.87*r**2)*scale
        aspect = .81 + .58*aspect
        span = int(np.ceil(4*r))
        px = np.arange(int(cx)-span, int(cx)+span+1)
        py = np.arange(int(cy)-span, int(cy)+span+1)
        idx = np.ix_(py % n, px % n)
        dv = (py[:, None]-cy)/(r*aspect)
        du = (px-cx)/r + (lean-.5)*.73*dv
        d = np.sqrt(du**2 + dv**2) * np.clip(1+.10*fine[idx]+.04*grain[idx], .76, 1.3)
        weight = (.32+.68*strength)*(.54+.46*bloom[idx])
        well[idx] = np.maximum(well[idx], weight*np.exp(-1.62*d**2))
        rim = np.exp(-5.4*(d-1.12)**2) * sat(.81+.27*fine[idx]+.18*lean*du)
        lip[idx] = np.maximum(lip[idx], weight*rim)

    # Fine light flecks cluster on paler patches. Break up the edges of
    # occasional abrasions and leave rougher, exposed tissue inside them.
    flecks = sat(.54*grain + .57*fine + .86*bloom - 1.43)
    wear = sat(.92*haze + .40*field(3.8) + .14*grain - 1.53)
    mottling = .45*field(44) + .63*pulp + .38*haze
    tone = (.052*mottling + .018*fold + .014*threads + .013*fine + .010*grain
            + .124*wear + .152*flecks + .097*lip - .28*well)
    tint = (.040*mottling + .025*bloom + .130*wear + .153*flecks
            + .061*lip - .120*well)
    height = (.051*fold + .024*threads + .030*field(4.2)
              + (.024*fine + .012*grain)*(1-.55*slick)
              + .043*flecks - .062*wear + .082*lip - .182*well)
    roughness = (.305 - .073*slick + .021*haze + .008*grain + .009*fine
                 + .061*wear + .076*flecks + .077*well - .044*lip)
    return np.stack((sat(.5 + tone - tone.mean()),
                     sat(.5 + height - height.mean()),
                     np.clip(roughness, .20, .62),
                     sat(.5 + tint - tint.mean())), axis=-1).astype('f')
