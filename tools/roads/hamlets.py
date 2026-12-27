"""Run python3 hamlets.py WORKDIR after austfjord.py has written lines.json.

Save the Overpass result in WORKDIR/hamlets-osm.json. Query:
[out:json][timeout:90];way[building](60.66,5.327,60.773,5.494);out geom;
The fitted footprint extract, not the raw rectangular query, ships in the game.
"""
import json
import math
from pathlib import Path
import sys

from shapely.affinity import rotate
from shapely.geometry import box, LineString, Polygon
from shapely.ops import nearest_points

WORK = Path(sys.argv[1])
HERE = Path(__file__).resolve().parents[2] / 'src/coast/highway/places/austfjord'
road = LineString(json.loads((WORK / 'lines.json').read_text())['663'])
osm = json.loads((WORK / 'hamlets-osm.json').read_text())
# Break down the largest L and T shaped plans along their mapped wall lines.
# x, z, yaw and local extents l,r,back,front for each individual roof.
parts = {
    920039181: (2456, 4648, .314, [(-13.7, 15.2, -3.8, 8.9), (-7.6, 3.6, -12.3, -2)]),
    920037346: (2550, 4737, .908, [(-11.4, 13.8, -3.7, 5.8), (-11.4, -2.9, -6.6, -2.5)]),
    920037331: (2656, 4840, -1.711, [(-17.7, 13.2, -1.2, 5.2), (-4.3, 9.7, -8.3, .2)]),
    920039266: (2504, 5346, .049, [(-5, 11, -3.6, 4), (-9.5, -2.6, -6.1, 6.8)]),
    920039821: (3790, 6295, 3.004, [(-26.3, 22.6, -7.9, 9.9), (10.7, 22.7, -12.3, -6.5)]),
    920037531: (4085, 6055, -2.436, [(-7.5, 11.1, -5.9, 1.5), (-8.6, -.6, .4, 8.1)]),
    920037445: (4060, 6266, 1.819, [(-8.6, 6.9, -3.8, 4.4), (-1.5, 3.3, -7.6, -2.4)]),
    920037430: (4132, 6358, 2.047, [(-8.5, 10.2, -2.8, 3.6), (-7.3, -2.5, -7.1, -1.1)]),
    920037437: (4277, 6391, 2.622, [(-11, 11.1, -5.3, 2.2), (-6.8, 1.1, .2, 10.7),
                                      (1, 8.2, 1.7, 5.5), (-2.6, 2.6, -9.6, -4.6)]),
    920037465: (4586, 7083, .428, [(-19.8, 18.5, -9.2, 6.8), (-7.6, 7.1, 5, 11.8),
                                    (17, 21.7, -6.5, 2.5)]),
    920037551: (4791, 7458, 1.541, [(-32.9, 22.5, -2.4, 16.5), (13.8, 22.5, -28, -1),
                                     (14.1, 25.8, -38, -26.6)]),
    920037546: (4937, 7370, 2.624, [(-5.8, 5.5, -2.2, 3.6)]),
    920037581: (5173, 7463, 2.458, [(-6.8, -.75, -.1, 3), (-.5, 6.9, -3, .2)]),
    920039163: (5462, 8505, -1.42, [(-7.1, 9.7, -5.7, .2), (-4.9, 3.3, -.8, 8.5)]),
}


def fit(poly, way):
    if way in parts:
        x, z, yaw, sections = parts[way]
        for a, b, c, d in sections:
            cx, cz = (a+b)/2, (c+d)/2
            yield (x+cx*math.cos(yaw)+cz*math.sin(yaw),
                   z-cx*math.sin(yaw)+cz*math.cos(yaw), b-a, d-c, yaw)
        return
    rect = poly.minimum_rotated_rectangle
    a, b, c = rect.exterior.coords[:3]
    w, d = math.dist(a, b), math.dist(b, c)
    fill = (poly.area/rect.area)**.5
    center = poly.centroid if fill < .96 else rect.centroid
    yield center.x, center.y, w*fill, d*fill, math.atan2(a[1]-b[1], b[0]-a[0])


def footprint(x, z, w, d, yaw):
    return rotate(box(x-w/2, z-d/2, x+w/2, z+d/2), -yaw, use_radians=True)


def collect():
    for e in osm['elements']:
        way, kind = e['id'], e['tags']['building']
        poly = Polygon([((p['lon']-5.302267)*54440, (60.808954-p['lat'])*111420)
                        for p in e['geometry']])
        if not poly.is_valid or poly.area < 9 or poly.distance(road) > 210:
            continue
        # Hope already has the farmyard up to and including way 920038111.
        if road.project(poly.centroid) < 2:
            continue
        for i, (x,z,w,d,yaw) in enumerate(fit(poly, way)):
            if d > w:
                w, d, yaw = d, w, yaw+math.pi/2
            if d < 2.3:
                continue
            # Keep the full footprint, shifting the two nearest corners just
            # enough to clear the paved shoulder and the gable overhang.
            rect = footprint(x, z, w, d, yaw)
            u, v = nearest_points(rect, road)
            gap = u.distance(v)
            if gap < 5.75:
                x += (u.x-v.x)*(5.75/gap-1)
                z += (u.y-v.y)*(5.75/gap-1)
            if (v.x-x)*math.sin(yaw)+(v.y-z)*math.cos(yaw) < 0:
                yaw += math.pi
            yaw = math.remainder(yaw, 2*math.pi)
            coords = [round(a, 1) for a in [x, z, w, d]] + [round(yaw, 4)]
            yield [way, kind, *coords, round(gap), i]


sites = sorted(collect(), key=lambda r: -r[4]*r[5])
occupied = []
out = []
for site in sites:
    way, kind, x,z,w,d,yaw,gap,i = site
    # Trim only the wall running along a shared boundary. Parts of the
    # same building are intentionally joined with intersecting roofs.
    for _ in range(18):
        rect = footprint(x,z,w,d,yaw)
        other = next((p for id_, p in occupied if id_ != way and rect.distance(p)<.75), None)
        if other is None:
            site[4:6] = w, d
            occupied.append((way, rect))
            out.append(site)
            break
        a, b = other.centroid.x-x, other.centroid.y-z
        if abs(a*math.cos(yaw)-b*math.sin(yaw))/w > abs(a*math.sin(yaw)+b*math.cos(yaw))/d:
            w = round(w-.2, 1)
        else:
            d = round(d-.2, 1)
        if min(w, d) < 2.25:
            break

pads = [r[2:7] for r in out if r[1]!='boathouse' and r[7] <= 200]
(WORK / 'pads.json').write_text(json.dumps(pads, separators=(',', ':')))
out.sort(key=lambda r: (road.project(footprint(*r[2:7]).centroid), r[0]))
lines = [
    '// Fv570 via Overpass, '+osm['osm3s']['timestamp_osm_base']+'. See tools/roads/hamlets.py.',
    '// © OpenStreetMap contributors https://www.openstreetmap.org/copyright',
    '// ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/',
    '// Way, building, east, south, ridge length, depth, yaw, road gap, wing number.',
    'export const footprints=[',
]
lines += [' '+json.dumps(r, separators=(',', ':'))+',' for r in out]
(HERE / 'footprints.js').write_text('\n'.join([*lines, ']', '']))
print(len(set(p[0] for p in out)), 'buildings,', len(out), 'roofs,', len(pads), 'pads')
