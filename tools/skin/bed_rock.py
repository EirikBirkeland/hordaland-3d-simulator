"""Folded gneiss, intersecting joints and surface crust on a periodic tile."""
import numpy as np
if __package__:
    from .bed_sand import sat, pack, noise_field
else:
    from bed_sand import sat, pack, noise_field


def sample(a, x, y):
    """Bilinear lookup for folded, periodic fields."""
    n = len(a)
    ix, iy = np.floor(x).astype('i'), np.floor(y).astype('i')
    u, v = x-ix.astype('f'), y-iy.astype('f')
    jx, jy = (ix+1) % n, (iy+1) % n
    ix, iy = ix % n, iy % n
    return ((1-u)*a[iy, ix] + u*a[iy, jx])*(1-v) + ((1-u)*a[jy, ix] + u*a[jy, jx])*v


def joints(rng, u, v, cols, rows):
    """Difference of the two closest seed distances, with per-block offsets."""
    x, y = u*cols, v*rows
    n = len(x)
    seeds = rng.random((rows, cols, 3), dtype='f')
    ix, iy = np.floor(x).astype('i'), np.floor(y).astype('i')
    x, y = x-ix.astype('f'), y-iy.astype('f')
    first = second = np.full((n, n), 99, dtype='f')
    step = np.zeros((n, n), dtype='f')
    for b in (-1, 0, 1):
        for a in (-1, 0, 1):
            p = seeds[(iy+b) % rows, (ix+a) % cols]
            dx = x - (a + .12 + .76*p[...,0])
            dy = y - (b + .12 + .76*p[...,1])
            d = dx*dx + dy*dy
            step = np.where(d < first, p[...,2]-.5, step)
            second = np.minimum(second, np.maximum(first, d))
            first = np.minimum(first, d)
    return (np.sqrt(second) - np.sqrt(first)) * (1024/rows), step


def tile(n):
    rng = np.random.default_rng(91963)
    noise = noise_field(rng, n)
    scale = n / 1024
    row = np.arange(n, dtype='f') / n
    grain, grit, chip = noise(.56), noise(1.45), noise(3.5)
    # Joints cut obliquely across the layers. Exposure and local
    # weathering vary so that only part of each joint is open.
    u = row[None,:] + (.6*noise(7) + 3*noise(44) + .33*grit)/1024
    v = row[:,None] + (.68*noise(7) + 3*noise(44) + .29*grit)/1024
    gap, shift = joints(rng, u, v, 6, 9)
    hair, facet = joints(rng, u, v, 23, 37)
    weather = .67*noise(62) + .37*noise(25) + .22*noise(7)
    exposed = sat(.62 + .49*weather - .13*chip)
    joint = np.exp(-gap/4)*exposed
    fracture = np.exp(-hair/1.6)*sat(.17 + .39*weather - .3*chip + .9*joint)
    # The rock's foliation is disrupted by those faults. Thin mica
    # ribbons wrap around pale feldspar and quartz-rich lenses.
    x = u*n + scale*(10*noise(35) + 3*noise(11))
    y = v*n + scale*(26*noise(90, 57) + 6*noise(28) + 1.3*noise(6)
                     + 5.6*shift + .41*grit + .21*grain)
    layer = sample(.68*noise(98, 14) + .43*noise(36, 5.6) + .24*noise(10, 2), x, y)
    thread = sample(.53*noise(31, 2) + .46*noise(7, .91), x, y)
    vein = sample(.89*noise(104, 32) + .23*noise(37, 12), x, y)
    quartz = sat(1.4 - 13*np.abs(vein) + .39*layer + .3*grit) * sat(.62+.59*noise(69))
    feldspar = sat(.83*layer + .40*thread + .26*grit - .62)
    mica = sat(-.84*layer - .64*thread - .41*grit - .65)
    pit = sat(-.75*grit - .47*grain + .41*weather - 1.26)
    height = (9*noise(57) + 3.8*noise(18) + 2.3*layer + .56*shift + .79*facet
              + .72*quartz - .43*mica - .5*pit - 4*joint - 1.15*fracture)
    luma = (.45 + .044*layer + .046*thread + .097*facet + .087*shift
            + .34*quartz + .19*feldspar - .14*mica - .14*pit)
    # Encrusting algae occupy islands. Successive edges form light
    # scalloped rims above a reddish interior, with fine, pale nodules.
    wet = .60*noise(41) + .50*noise(16) + .36*noise(6) + .24*chip + .14*grit
    rust = .68*noise(67) + .45*noise(19) + .36*noise(5) + .21*grit
    rose = sat((wet - .74)*2.6)
    edge = sat(1 - 4*np.abs(wet - .86))
    bud = sat(grit*.97 + grain*.36 - 1.51)*rose
    olive = sat(-.54*rust - .41*wet - .29)
    iron = sat(.56*rust - .20)
    tint = .49 - .39*olive + .24*iron + .045*grit + .042*layer
    tint += (.96 - tint)*rose
    luma += .071*rose + .17*edge + .19*bud - .09*iron - .11*olive
    height += 1.5*rose + .42*edge + .67*bud + .15*olive

    luma += .064*grain + .034*grit + .047*chip - .37*joint - .27*fracture
    height += .33*grain + .4*grit + .54*chip
    return pack(luma, tint, height)
