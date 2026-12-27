"""Nordhordland stops for snapping onto the regional motorcycle network.

WGS84 representative points © Kartverket, Sentralt stadnamnregister, CC BY 4.0.
https://ws.geonorge.no/stedsnavn/v1/navn for Alver, Austrheim and Fedje.
"""

STOPS = [
    # Flatøy and Holsnøy
    ('Flatøy', 60.53459, 5.25948),
    ('Frekhaug', 60.51321, 5.24252),
    ('Mjåtveit', 60.52068, 5.21339),
    ('Meland kyrkje', 60.54094, 5.19129),
    ('Holme', 60.52925, 5.15470),
    ('Fløksand', 60.53826, 5.10654),
    ('Rossland', 60.56771, 5.05377),
    ('Io', 60.56083, 5.02119),
    ('Landsvik', 60.60189, 5.05354),
    ('Husebø', 60.60454, 4.99321),
    # Alversund and Radøy
    ('Isdalstø', 60.55533, 5.26937),
    ('Alversund', 60.57095, 5.23495),
    ('Alverstraumen', 60.57784, 5.21878),
    ('Austmarka', 60.61866, 5.18074),
    ('Sæbø', 60.61353, 5.15333),
    ('Manger', 60.64144, 5.04140),
    ('Toska', 60.64266, 4.96639),
    ('Helland', 60.66875, 5.02405),
    ('Sletten', 60.67931, 5.06425),
    ('Bøvågen', 60.69903, 4.92818),
    ('Marøy', 60.70681, 4.89515),
    ('Risnes · Radøy', 60.72726, 4.91389),
    # East of Knarvik, the Austfjorden approaches and Lindås
    ('Leknes', 60.56791, 5.37829),
    ('Hjelmås', 60.59239, 5.36337),
    ('Eikanger', 60.61026, 5.38866),
    ('Fammestad', 60.65109, 5.34126),
    ('Veland', 60.67656, 5.40736),
    ('Nesbø', 60.69218, 5.40861),
    ('Myking · Alver', 60.70042, 5.32432),
    ('Sævrås kai', 60.73231, 5.27608),
    ('Seim', 60.62061, 5.26961),
    ('Hundvin', 60.67601, 5.21823),
    ('Lygra kyrkje', 60.68877, 5.11919),
    ('Vågseidet', 60.72206, 5.21698),
    ('Lindås', 60.73639, 5.16102),
    ('Mongstad', 60.80146, 5.02003),
    # Austrheim and the mainland ferry terminals
    ('Leirvågen ferjekai', 60.81466, 5.00486),
    ('Kaland', 60.80178, 4.99949),
    ('Fonnes', 60.80301, 4.97980),
    ('Kilstraumen', 60.79803, 4.93939),
    ('Kvalvågen', 60.80797, 4.91098),
    ('Årås', 60.77741, 4.93274),
    ('Austrheim', 60.76368, 4.91238),
    ('Krossøyna', 60.82088, 4.81706),
    ('Sævrøyna ferjekai', 60.78853, 4.83041),
    # Fedje is a separate road network
    ('Fedje', 60.77890, 4.71489),
    ('Stormark · Fedje', 60.75834, 4.74032),
]


def places():
    return [dict(name=name, x=round((lon-5.302267)*54440, 2),
                 z=round((60.808954-lat)*111420, 2)) for name, lat, lon in STOPS]
