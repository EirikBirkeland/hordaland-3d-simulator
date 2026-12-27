"""From tools/roads, run python3 houses.py."""
import collections
import math

from shapely.geometry import Polygon, box
from shapely.affinity import scale, rotate
from shapely.strtree import STRtree

from plan import local, json, nodes, path, start, nearest, line, LineString, Path


def footprint(e, roads, cutoff):
    t = e['tags']
    if 'building' not in t or 'geometry' not in e or t.get('location') == 'indoor':
        return
    if t['building'] in ('tent', 'static_caravan', 'container') or len(e['geometry']) < 4:
        return
    poly = Polygon(list(map(local, e['geometry'])))
    if not poly.is_valid or poly.area < 14 or poly.centroid.y > -802:
        return
    road = roads.geometries[roads.nearest(poly)]
    if poly.distance(road) > cutoff:
        return
    rect = poly.minimum_rotated_rectangle
    fit = (poly.area / rect.area) ** .5
    if fit < .98:
        rect = scale(rect, xfact=fit, yfact=fit)
    for attempt in range(4):
        if rect.distance(road) > 5:
            break
        rect = scale(rect, xfact=.9, yfact=.9)
    else:
        return
    a, b, c = rect.exterior.coords[:3]
    w, d = math.dist(a, b), math.dist(b, c)
    if d > w:
        a, b = b, c
        w, d = d, w
    if d < 2.35:
        return
    yaw = math.atan2(a[1]-b[1], b[0]-a[0])
    center = rect.centroid
    point = road.interpolate(road.project(center))
    if (point.x-center.x)*math.sin(yaw)+(point.y-center.y)*math.cos(yaw) < 0:
        yaw += math.pi
    row = [round(v, 1) for v in (center.x, center.y, w, d)]
    return row + [round(yaw, 4), t['building'], int(t.get('building:levels', 0)), e['id']]


def outline(row):
    x, z, w, d, yaw = row[:5]
    return rotate(box(x-w/2, z-d/2, x+w/2, z+d/2), -yaw, use_radians=True)


def clear_adjoining(rows, protected=0):
    # Trim only the affected walls of adjoining boathouses. The first
    # corridor is protected when extending the network to Gulen.
    polys = list(map(outline, rows))
    for attempt in range(12):
        pairs = STRtree(polys).query(polys, predicate='dwithin', distance=.86).T
        changed = set()
        for a, b in pairs:
            if a == b or a < protected:
                continue
            x, z, w, d, yaw = rows[a][:5]
            dx, dz = rows[b][0]-x, rows[b][1]-z
            u = abs(dx*math.cos(yaw)-dz*math.sin(yaw))/w
            v = abs(dz*math.cos(yaw)+dx*math.sin(yaw))/d
            k = 2 if u > v else 3
            rows[a][k] = max(2.35, round(rows[a][k]-.25, 1))
            changed.add(a)
        if not changed:
            break
        for a in changed:
            polys[a] = outline(rows[a])
    # Exclude any smaller annex still swallowed by a larger envelope.
    remove = set()
    for a, b in STRtree(polys).query(polys, predicate='intersects').T:
        if a >= b or a in remove or b in remove:
            continue
        remove.add(b if a < protected or polys[b].area <= polys[a].area else a)
    return [r for i, r in enumerate(rows) if i not in remove]


def settlements(detail, region, additions):
    west = path(start, nearest((-4540, -4044)))
    corridor = LineString([nodes[u] for u, v, w in west]+[nodes[west[-1][1]]]).union(line)
    original = STRtree([corridor])
    rows = clear_adjoining([r for e in detail['elements'] if (r := footprint(e, original, 510))])
    fixed = len(rows)
    ids = {r[7] for r in rows}
    # Restrict the region extract to connected, drivable links. Short
    # sections keep the spatial index tight even along switchbacks.
    segments = [LineString(p[i:i+13]) for road in additions for p in [road['points']]
                for i in range(0, len(p)-1, 12)]
    roads = STRtree(segments)
    for e in region['elements']:
        if e['id'] in ids:
            continue
        row = footprint(e, roads, 460)
        if row:
            rows.append(row)
    for i, row in enumerate(rows):
        rect = outline(row)
        dist = rect.distance(segments[roads.nearest(rect)])
        # A new side road can run closer to old houses than the old route.
        # Keep their positions and make just enough space for the shoulder.
        while dist < 4.35 and min(row[2:4]) > 3.1:
            row[2:4] = [round(v*.93, 1) for v in row[2:4]]
            rect = outline(row)
            dist = rect.distance(segments[roads.nearest(rect)])
        if i >= fixed:
            row.append(round(dist))
    return clear_adjoining(rows, fixed)


if __name__ == '__main__':
    detail = json.load(open('detail.json'))
    region = json.load(open('region-houses.json'))
    additions = json.load(open('additions.json'))['roads']
    rows = settlements(detail, region, additions)
    data = {
        'source': '© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright',
        'timestamp': detail['osm3s']['timestamp_osm_base'],
        'regionalTimestamp': region['osm3s']['timestamp_osm_base'],
        'fields': 'x,z,width,depth,yaw,building,levels,way ID,optional distance to regional road (m)',
        'buildings': rows,
    }
    target = Path('hosteland-houses.json')
    target.write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False))
    print(len(rows), collections.Counter(r[5] for r in rows))
