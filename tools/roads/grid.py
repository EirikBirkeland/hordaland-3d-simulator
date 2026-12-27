"""Run python3 tools/roads/grid.py to refresh the roadside distribution corridors."""
from collections import defaultdict
import json
import math
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[2]
query = '[out:json][timeout:55];way[power=minor_line](60.814,4.835,61.08,5.592);out geom;'


def line_index(ways):
    """Index segments by 100 m cell, allowing up to 50 m from the road."""
    bins = defaultdict(list)
    for way in ways:
        if way['tags'].get('location', 'overhead') != 'overhead':
            continue
        points = [((p['lon']-5.302267)*54440, (60.808954-p['lat'])*111420)
                  for p in way['geometry']]
        for (x, z), (u, v) in zip(points, points[1:]):
            length = math.hypot(u-x, v-z)
            if length == 0:
                continue
            segment = x, z, (u-x)/length, (v-z)/length, length
            for i in range(math.floor((min(x, u)-50)/100), math.floor((max(x, u)+50)/100)+1):
                for j in range(math.floor((min(z, v)-50)/100), math.floor((max(z, v)+50)/100)+1):
                    bins[i, j].append(segment)
    return bins


def side(bins, x, z, dx, dz, radius):
    nearest, result = 50, 0
    for u, v, a, b, length in bins.get((x//100, z//100), ()):
        # Ignore crossings and projections beyond a line end.
        t = (x-u)*a + (z-v)*b
        if not 0 <= t <= length or abs(dx*a + dz*b) < .82:
            continue
        rx, rz = u + t*a - x, v + t*b - z
        d = math.hypot(rx, rz)
        cross = dx*rz - dz*rx
        if d < nearest and abs(cross) > radius:
            nearest, result = d, 1 if cross > 0 else -1
    return result


def corridors(road, bins):
    runs = []
    points = road['points']
    distance = 0
    for (x, z), (u, v), flag in zip(points, points[1:], road['flags']):
        dx, dz = u-x, v-z
        step = math.hypot(dx, dz)
        end = distance + step
        if flag:  # Never fill across a tunnel or bridge.
            yield from runs
            runs = []
        else:
            s = side(bins, (x+u)/2, (z+v)/2, dx/step, dz/step, road['w']/2)
            if s and runs and s == runs[-1][2] and distance-runs[-1][1] <= 15:
                runs[-1][1] = end
            elif s:
                runs.append([distance, end, s])
        distance = end
    yield from runs


if __name__ == '__main__':
    data = json.loads(subprocess.check_output([
        'curl', '-fsSL', '-A', 'HordalandRegional/0.2 OSM-based virtual road scenery',
        '-G', '--data-urlencode', 'data='+query, 'https://overpass-api.de/api/interpreter']))
    if data.get('remark') or not data['elements']:
        raise ValueError(data.get('remark', 'Empty distribution network'))
    bins = line_index(data['elements'])
    roads = json.loads((root/'public/data/hosteland.json').read_text())['roads']
    lines = [
        f"// OSM power=minor_line via Overpass, {data['osm3s']['timestamp_osm_base']}. See tools/roads/grid.py.",
        '// © OpenStreetMap contributors https://www.openstreetmap.org/copyright',
        '// ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/',
        '// Road ID → [start, end, side] in horizontal metres. +1 is right in the direction of travel from point 0.',
        'export const grid={']
    count = total = 0
    for road in roads:
        rows = [[math.ceil(a), math.floor(b), s] for a, b, s in corridors(road, bins)
                if math.floor(b)-math.ceil(a) >= 80]
        if rows:
            lines.append(f" {road['id']}:" + json.dumps(rows, separators=(',', ':')) + ',')
            count += len(rows)
            total += sum(b-a for a, b, s in rows)
    print(len(data['elements']), 'ways;', len(lines)-5, 'roads;', count, 'corridors;', total, 'm')
    (root/'src/coast/highway/roadside/grid.js').write_text('\n'.join([*lines, '}', '']))
