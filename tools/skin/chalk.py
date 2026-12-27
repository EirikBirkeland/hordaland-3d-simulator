"""Fine calcified shell sculpture over the models' radial ribs and bands.

Observed chipped, pale lips in HI's Ostrea edulis photographs, broken growth
checks in Kåre Telnes's Pecten maximus (dsc03822) and Ian Smith's Balanus
balanus (MarLIN o_ifsmith20110524), and rubbing on the Andøy Patella vulgata
and MarLIN o_sembal5. The fields and lamellae below use no image samples.
"""
import numpy as np


def tile(n):
    rng = np.random.default_rng(54682)
    size = (n, n)
    freq = np.fft.fftfreq(n).astype('f') * (n / 512)
    u2 = (2 * np.pi**2) * freq[None, :n//2+1]**2
    v2 = (2 * np.pi**2) * freq[:, None]**2

    def noise(u, v=None):
        f = np.fft.rfft2(rng.standard_normal(size, dtype='f'))
        f[0, 0] = 0
        f *= np.exp(-u2*u*u - v2*(u if v is None else v)**2)
        x = np.fft.irfft2(f, s=size).astype('f')
        return x / x.std()

    def sat(a):
        return np.clip(a, 0, 1)

    # A shared displacement lets adjacent growth fronts echo little bends
    # in the folds. Tiny notches break through the thin, unsupported edges.
    sand = noise(.52)
    grit = noise(1.27)
    cloud = .71 * noise(37) + .51 * noise(12) + .33 * noise(4.4)
    scour = .58 * noise(28) + .46 * noise(8) + .31 * noise(2.5)
    worn = sat(.82 * scour + .19 * grit + .08 * sand - .15)
    warp = 2.9 * noise(34, 12) + .73 * noise(11, 4.1) + .27 * grit
    notch = sat(.74 * noise(3.5) + .31 * grit + .14 * sand - .58)
    warp += 1.8 * notch + .12 * sand
    chip = sat(2.1*noise(5.8, 3.3) + .68*grit + .24*sand - 1.57)

    # Clusters of nested arcs, with a lifted outer lip and progressively
    # shallower trailing checks. Fade each cluster into abraded shell to
    # avoid drawing a second full set of rings over the sculpted valves.
    lean = .52 * np.tanh(noise(51))
    lip, hollow, shelf, checks = np.zeros((4, n, n), dtype='f')
    for _ in range(224):
        ox, oy = rng.uniform(0, n, 2)
        length = rng.uniform(21, 70)
        step = rng.uniform(4.3, 9.6)
        width = rng.uniform(.78, 1.84)
        angle = lean[int(oy), int(ox)] + rng.normal(0, .096)
        bend = rng.uniform(-.09, .29)
        radius = int(np.ceil(np.hypot(length, 3.8*step + 24) * n/512))
        x = int(ox) + np.arange(-radius, radius+1)
        y = int(oy) + np.arange(-radius, radius+1)
        idx = np.ix_(y % n, x % n)
        dx, dy = (x - ox) * (512/n), (y[:, None] - oy) * (512/n)
        c, s = np.cos(angle), np.sin(angle)
        t = ((dy*c - dx*s) / length).astype('f')
        d = (dx*c + dy*s + bend * length * t*t).astype('f') + warp[idx]
        a = sat(1 - t*t)**2 * rng.uniform(.33, 1)
        # Some of the brittle outer layer breaks off in thin slivers.
        splinter = chip[idx]
        edge = d + rng.uniform(1.35, 4.65)*splinter
        q = edge / width
        ledge = a * sat(.54 - .63*q) * sat(1 + edge/(2*step))
        crest = a * np.exp(-((q + 1.15) * .68)**2)
        cut = a * np.exp(-((q - .86) * .93)**2)
        # The fine increments squeeze together near a chipped terminus.
        f = edge / step * (1 + .13*t + .25*notch[idx])
        line = np.exp(-22 * (f - np.rint(f))**2)
        fine = a * (line - .36) * sat(1.3 - abs(f+.65) / 2.9)
        lip[idx] = np.maximum(lip[idx], crest)
        hollow[idx] = np.maximum(hollow[idx], cut)
        shelf[idx] = np.maximum(shelf[idx], ledge)
        checks[idx] += fine

    intact = (1 - .81*worn) * sat(.82 + .21*noise(5.3) + .09*grit)
    lip *= intact
    hollow *= intact
    shelf *= intact
    checks = np.tanh(checks) * intact
    # Fine fluting, irregular pinholes and larger, chalk-rimmed hollows.
    thread = (.6*noise(9.7, 1.4) + .47*noise(17, 3.8)) * (1 - .7*worn)
    micro = sat(.91*noise(.78) + .25*cloud - 1.61)
    etched = noise(2.25) + .16*grit + .09*sand + .25*scour
    pits = sat(1.58*(etched - 2.13))
    rim = np.exp(-((etched - 2.07)*4.6)**2)
    cavity = sat(.8*micro + pits)
    powder = sat(.62*grit + .37*sand + .35*scour - .79)
    film = sat(.72*cloud + .41*noise(2.9) + .25*grit + .21*sand - .6)
    chalk = .67*worn + .61*powder + .43*rim + .9*lip
    relief = (.128*lip + .087*shelf - .113*hollow + .118*checks
              + .021*thread + .018*scour + .017*grit + .01*sand
              + .04*powder + .039*rim - .161*cavity)
    # Smooth isolated sub-pixel peaks before taking finite differences.
    for axis in (0, 1):
        relief = .84*relief + .08*(np.roll(relief, -1, axis) + np.roll(relief, 1, axis))
    pigment = (.154*lip + .063*shelf - .228*hollow + .138*checks
               + .017*thread + .018*grit + .014*sand + .11*chalk
               - .043*cloud - .093*film - .242*cavity)
    tint = .227*chalk + .077*checks - .165*film - .135*cavity - .12*hollow
    rough = (.49 + .024*grit + .016*sand + .031*cloud + .077*hollow
             + .114*cavity + .047*powder - .106*worn - .067*lip)
    return np.stack((sat(.5 + pigment - pigment.mean()),
                     sat(.5 + relief - relief.mean()),
                     np.clip(rough, .25, .68),
                     sat(.5 + tint - tint.mean())), axis=-1).astype('f')
