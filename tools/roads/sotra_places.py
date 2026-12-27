"""Øygarden destinations, north to south. Snap these to the connected graph.

Representative WGS84 points © Kartverket, Sentralt stadnamnregister, CC BY 4.0.
https://ws.geonorge.no/stedsnavn/v1/navn (municipality 4626)
"""

STOPS = [
    ('Hellesøykaien', 60.66069, 4.79112),
    ('Tjeldstø', 60.59623, 4.84449),
    ('Kollsnes', 60.55333, 4.83056),
    ('Blomvåg', 60.52984, 4.87588),
    ('Rong', 60.51223, 4.90266),
    ('Toft', 60.47756, 4.94458),
    ('Misje', 60.45196, 4.96507),
    ('Turøy', 60.44800, 4.91662),
    ('Landro', 60.42362, 4.96662),
    ('Vindenes', 60.42264, 5.00066),
    ('Ågotnes', 60.40306, 5.01927),
    ('Knappskog', 60.37906, 5.05602),
    ('Knarrvika', 60.37074, 5.15320),
    ('Straume', 60.36131, 5.12199),
    ('Algrøyna', 60.35831, 4.95310),
    ('Kolltveit', 60.35823, 5.08222),
    ('Bildøy', 60.35255, 5.10269),
    ('Fjell', 60.33039, 5.07635),
    ('Møvik', 60.32641, 5.00542),
    ('Lokøyna', 60.32069, 4.96340),
    ('Telavåg', 60.26293, 4.98644),
    ('Skogsvågen', 60.25512, 5.10163),
    ('Klokkarvik', 60.22474, 5.15093),
    ('Glesvær', 60.20440, 5.04036),
    ('Sæle', 60.16889, 5.07733),
]


def places():
    return [dict(name=name, x=round((lon-5.302267)*54440, 2),
                 z=round((60.808954-lat)*111420, 2)) for name, lat, lon in STOPS]
