"""Askøy stops, from the ferry landing north to Herdla.

Coordinates © Kartverket Sentralt stadnamnregister, CC BY 4.0, municipality
4627. Quays at Kleppestø and Strusshamn © OpenStreetMap contributors, ODbL.
"""

STOPS = [
    ('Kleppestø', 60.40665, 5.22720),
    ('Strusshamn', 60.40326, 5.19120),
    ('Marikoven', 60.39248, 5.17686),
    ('Follese', 60.41023, 5.15436),
    ('Hetlevik', 60.42598, 5.14943),
    ('Florvåg', 60.42097, 5.23849),
    ('Erdal', 60.44264, 5.22709),
    ('Ask', 60.47873, 5.21327),
    ('Hauglandshella', 60.44609, 5.15543),
    ('Ramsøy', 60.43706, 5.05234),
    ('Ravnanger', 60.46019, 5.15205),
    ('Davanger', 60.46969, 5.11044),
    ('Kjerrgarden', 60.50185, 5.09011),
    ('Fauskanger', 60.51462, 5.02931),
    ('Herdla', 60.56748, 4.95338),
]


def places():
    return [dict(name=name, x=round((lon-5.302267)*54440, 2),
                 z=round((60.808954-lat)*111420, 2)) for name, lat, lon in STOPS]
