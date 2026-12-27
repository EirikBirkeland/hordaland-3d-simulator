"""Bergen district and airport stops on the driveable graph."""

# Local x,z survey points from OpenStreetMap, snapped again after simplifying
# the network. The terminal approach runs on an elevated departures deck.
STOPS = [
    ('Bergen stasjon', 1679.77, 46576.39),
    ('Danmarks plass', 2051.72, 48586.43),
    ('Haukeland', 3003.74, 48366.60),
    ('Fjøsanger', 2162.05, 52203.01),
    ('Nesttun', 2738.05, 54587.54),
    ('Lagunen', 1308.20, 57154.07),
    ('Sandsli', -863.52, 56479.60),
    ('Kokstad', -2334.25, 57871.70),
    ('Flesland', -3761.09, 58133.91),
    ('Hjellestad', -3633.00, 62411.27),
    ('Krokeide', -645.03, 65167.41),
    ('Fyllingsdalen', -621.38, 51345.12),
    ('Laksevåg', -291.89, 47157.28),
    ('Loddefjord', -3925.56, 49850.79),
    ('Drotningsvik', -6325.66, 48540.28),
    ('Eidsvåg', 948.07, 41629.60),
    ('Tertnes', -1144.52, 38665.43),
    ('Salhus', -1566.56, 33607.92),
    ('Hordvik', -595.92, 32183.87),
    ('Ytre Arna', 7448.13, 39024.68),
    ('Indre Arna', 9180.08, 43591.05),
    ('Garnes', 8841.09, 40223.13),
]


def pins(roads):
    surface, decks = [], []
    for road in roads:
        penalty = 0 if road['kind'] in ('trunk', 'primary', 'secondary', 'tertiary') else 35**2
        for i, (x, z) in enumerate(road['points']):
            flags = road['flags'][max(0, i-1):i+1]
            if 1 in flags:
                continue
            if 2 in flags:
                decks.append((x, z, road['id'], 0))
            else:
                surface.append((x, z, road['id'], penalty))

    result = []
    for name, east, south in STOPS:
        candidates = surface
        if name == 'Flesland':
            candidates = [p for p in decks if abs(p[0]-east)<40 and abs(p[1]-south)<100] or surface
        x, z, way, _ = min(candidates,
            key=lambda p: (p[0]-east)**2+(p[1]-south)**2+p[3])
        if (x-east)**2+(z-south)**2 <= 500**2:
            result.append(dict(name=name, x=x, z=z, way=way))
    return result
