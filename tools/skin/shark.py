"""Northern shark skin, centred on Squalus acanthias.

HI's pigghå swimming photograph shows soft grey-green mottling. The close
views of svarthå (Etmopterus-spinax-30-10-2011-3-) and hågjel show broken
rows of tiny highlights. The larger spots, saddles and pores are on the mesh.
The three-pointed crowns follow the adult spurdog description at
https://www.vims.edu/research/units/programs/multispecies_fisheries_research/speciesofinterest/spiny-dogfish.php
"""
import numpy as np


def tile(n):
    rng = np.random.default_rng(597414)
    shape = (n, n)
    k2 = 2 * np.pi**2 * (np.fft.fftfreq(n).astype('f') * n / 512)**2

    def noise(sx, sy):
        f = np.fft.rfft2(rng.standard_normal(shape, dtype='f'))
        f[0, 0] = 0
        kernel = np.exp(-k2[None, :n//2+1] * sx**2 - k2[:, None] * sy**2)
        a = np.fft.irfft2(f * kernel, s=shape).astype('f')
        return a / max(a.std(), 1e-6)

    def sat(x):
        return np.clip(x, 0, 1)

    # Bend short staggered rows into the lie of the skin. Neighbouring
    # crowns differ in breadth, tilt, polish and degree of exposure.
    cols, rows = 54, 76
    j, i = np.indices((rows, cols), dtype='f')
    a, b, size, width, tilt, polish, rise = rng.random((7, rows, cols), dtype='f')
    sample = ((j*n/rows).astype('i'), (i*n/cols).astype('i'))
    u = (i + .5*(j % 2) + .58*(a-.5) + .43*noise(34, 21)[sample]
         + .20*noise(18, 6)[sample])
    v = j + .46*(b-.5) + .61*noise(33, 22)[sample] + .15*noise(14, 9)[sample]
    sweep = .14*noise(33, 18)[sample] + .35*(tilt-.5)
    # Resolve the median keel and the two shorter lateral keels before
    # averaging into texels. The higher denticle wins where crowns overlap.
    ss = 2 if n <= 512 else 1
    m = n * ss
    crown = np.zeros(m*m, dtype='f')
    sheen = np.zeros_like(crown)
    span = int(np.ceil(.94*m/cols))
    offset = np.arange(-span, span+1, dtype='i')
    attrs = np.stack((u*m/cols, v*m/rows, size, width, sweep, polish, rise))
    # Batch the patches so the temporary grids stay small.
    for group in np.array_split(attrs.reshape(7, -1), 18, axis=1):
        cx, cy, s, w, angle, shine, lift = group[:, :, None, None]
        px = np.floor(cx).astype('i') + offset
        py = np.floor(cy).astype('i') + offset[:, None]
        x = (cx - px.astype('f')) * (cols/m) / (.89 + .23*s)
        dy = (py.astype('f') - cy) * (rows/m) / (.82 + .19*w + .13*s)
        y = np.abs(dy - x*angle - .095*x*x)

        # Rounded root at the head (+U). The central point projects
        # further towards the tail (-U) than the two flanking points.
        root = sat((x + .51 - .53*(1.62*y)**3) * 4.2)
        tip = np.maximum(.82 - 1.99*y, .41 - 1.57*np.abs(y-.36))
        mask = root * sat((tip-x)*6.5) * sat((.65-y)*8)
        mid = np.exp(-(y/.109)**2)
        side = np.exp(-((y-.35+.045*x)/.095)**2)
        rib = mid + (.42 + .31*w)*side
        h = mask * (.048 + .041*sat(x+.42) + .071*rib) * (.61+.58*lift)
        value = mask * (.33*rib + .55*(shine-.5) + .74*shine**16*mid)
        idx = (py % m)*m + px % m
        np.maximum.at(crown, idx, h)
        visible = (h == crown[idx]) & (h > 0)
        sheen[idx[visible]] = value[visible]

    def resolve(field):
        return field.reshape(n, ss, n, ss).mean(axis=(1, 3))

    enamel = resolve(sheen)
    ridge = resolve(crown)
    grain = noise(.68, .53)
    fleck = noise(1.95, 1.28)
    patch = .68*noise(37, 23) + .54*noise(13, 8) + .35*noise(5, 4)
    film = .56*noise(24, 9) + .38*noise(8, 3) + .19*fleck
    pit = sat(-.68*fleck - .31*grain - 1.25) * sat(1 - 7*ridge)
    pearl = sat(.54*fleck + .25*grain + .25*patch - 1.04) * sat(12*ridge)
    height = ridge*(1-.13*film) + .009*grain + .012*fleck + .014*film - .073*pit
    tone = (.032*patch + .019*film + .009*grain + .011*fleck + .092*enamel
            + .49*ridge - .164*pit + .162*pearl)
    tint = .021*patch + .008*film + .086*enamel - .094*pit + .114*pearl
    rough = (.47 - .83*ridge - .076*enamel + .022*grain + .027*film
             - .046*pearl + .084*pit)
    return np.stack((sat(.5 + tone - tone.mean()),
                     sat(.5 + height - height.mean()),
                     np.clip(rough, .22, .65),
                     sat(.5 + tint - tint.mean())), axis=-1).astype('f')
