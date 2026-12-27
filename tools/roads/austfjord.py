"""Compile Fv570 from Hope to Andåskrysset. Run python3 austfjord.py WORKDIR
to prepare lines.json, then repeat with --compile after sampling Kartverket's
DTM into profile.json. The included OpenStreetMap snapshot is Overpass
way[highway][ref="570"](60.66,5.31,60.78,5.5);out geom;

Bridge names and elevation controls adapted from Statens vegvesen, NVDB
objects 272478499, 272478501, 272478498, 272477591, 272478750 and 274136546,
and 3D centreline sequences 805739 and 805738, retrieved 27 December 2026.
https://nvdbapiles.atlas.vegvesen.no/vegnett/api/v4/veglenkesekvenser/segmentert?vegsystemreferanse=FV570&srid=4326
"""
import json
import math
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
TARGET = HERE.parents[1] / 'src/coast/highway/places/austfjord/alignment.js'
WORK = Path(sys.argv[1])
HOPE = (1696.7, 5743.4, 58.217)   # Last vertex of 441
ANDAS = (10000.37, 16079.89, 81.348)  # Vertex 3181 of 662

# OSM way IDs and short-span elevation controls at the mapped deck ends.
# The bridge heights are interpolated from nearby NVDB roadway points.
BRIDGES = {
    608336221: ('Mjåanger II', 10.74, 10.28),
    1157450087: ('Mjåanger', 4.72, 4.51),
    608336220: ('Nord-Kvingo', 23.91, 24.87),
    608336218: ('Kvingo', 28.89, 29.45),
    746467217: ('Kjekallevågen bru', 5.78, 17.48),
    1062497990: ('Dyrdal', 38.35, 38.76),
}


def survey():
    data = json.loads((HERE / 'austfjord-roads.json').read_text())
    # OSM ways on this stretch all run from south to north. Enter partway
    # through way 608336222 at Hope and follow shared nodes to the island.
    ways = {e['nodes'][-1]: e for e in data['elements'] if e['tags'].get('oneway') != 'yes'}
    node = 5763664419
    ways[node] = next(e for e in ways.values() if node in e['nodes'])
    line, tags = [HOPE[:2]], []
    while node != 6985598143:
        way = ways.pop(node)
        pos = way['nodes'].index(node)
        node = way['nodes'][0]
        for g in reversed(way['geometry'][:pos]):
            point = (round((g['lon']-5.302267)*54440, 2), round((60.808954-g['lat'])*111420, 2))
            if math.dist(line[-1], point) > .25:
                line.append(point)
                tags.append(dict(way['tags'], way=way['id']))
    # Treat the last 12 m around a small traffic island as a single approach
    # to the E39 ribbon. The joining vertex is nearest the island's midpoint.
    line.append(ANDAS[:2])
    tags.append(tags[-1])
    return line, tags


def sample(points, tags):
    # Cubic Hermite interpolation retains all the survey points at abutments.
    def tangent(i):
        a, b = points[max(i-1, 0)], points[min(i+1, len(points)-1)]
        return [(y-x)/math.dist(a,b) for x,y in zip(a,b)]

    line, spans = [points[0]], []
    for i, (a,b) in enumerate(zip(points, points[1:])):
        length = math.dist(a,b)
        count = math.ceil(length/4)
        u, v = tangent(i), tangent(i+1)
        for j in range(1, count+1):
            t = j/count
            f = 1-t
            line.append([round(a[k]+(b[k]-a[k])*t*t*(3-2*t)+length*t*f*(f*u[k]-t*v[k]), 2)
                         for k in range(2)])
            spans.append(tags[i])
    return line, spans


def records(tags):
    flags, structures = [], []
    for i, t in enumerate(tags):
        flag = 2 if t.get('bridge') == 'yes' else 0
        if flag and (not flags or flag != flags[-1]):
            name = BRIDGES[t['way']][0]
            structures.append(dict(start=i, end=i+1, name=name, flag=flag))
        elif flag:
            structures[-1]['end'] = i+1
        flags.append(flag)
    return flags, structures


def pavement(line, raw, structures, tags):
    import numpy as np
    from scipy.ndimage import gaussian_filter1d, median_filter

    d = np.r_[0., np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    # Regular metre spacing makes smoothing independent of curve density.
    s = np.linspace(0, d[-1], round(d[-1])+1)
    y = median_filter(np.interp(s, d, raw), 11, mode='nearest')
    for span in structures:
        x, end = d[span['start']], d[span['end']]
        _, north, south = BRIDGES[tags[span['start']]['way']]
        if span['name'] == 'Kjekallevågen bru':
            # NVDB segment 805738, projected onto the OSM bridge. Station
            # offsets run southward from the end of the low causeway.
            a, b = round(x)-24, round(end)+24
            control = [s[a]-x, 0, 39.51, 77.95, 109.23, 130.60, 159.55, 183.41,
                       202.14, 219.90, 242.20, 272.29, 301.23, 334.57, end-x, s[b]-x]
            deck = [y[a], north, 7.66, 9.52, 11, 12.12, 13.3, 14.2,
                    14.86, 15.4, 15.93, 16.62, 16.96, 17.27, south, y[b]]
        else:
            # Interpolate over each stream bed from the approaches.
            a, b = round(x)-12, round(end)+12
            control = [s[a]-x, 0, end-x, s[b]-x]
            deck = [y[a], north, south, y[b]]
        y[a:b] = np.interp(s[a:b]-x, control, deck)

    y = gaussian_filter1d(np.maximum(y+.05, 2.1), 10, mode='nearest')
    # Constrain the maximum gradient equally on cut and fill, then ease
    # the vertical curves. Join the rising Hope tangent and flatten at E39.
    rise = .102*s

    def envelope(w):
        return np.minimum(np.minimum.accumulate(w-rise)+rise,
                          np.minimum.accumulate((w+rise)[::-1])[::-1]-rise)

    y = .5*(envelope(y) - envelope(-y))
    y = gaussian_filter1d(y, 8, mode='nearest')
    # Reserve the last 16 m for the level apron at Andåskrysset.
    for distance, target in [(s, HOPE[2]+.0201*s), (s[-1]-s-16, ANDAS[2])]:
        t = np.clip(distance/42, 0, 1)
        y += (target-y)*(1-t)**2*(1+2*t)
    heights = np.interp(d, s, y).round(3)
    slope = np.max(np.abs(np.diff(heights)/np.diff(d)))
    print(f'{len(line)} points over {d[-1]:.1f} m, pavement {heights.min():.2f} to '
          f'{heights.max():.2f} m, steepest grade {100*slope:.1f}%')
    return heights.tolist()


def compile_road(line, flags, structures, limits, tags):
    raw = json.loads((WORK / 'profile.json').read_text())['663']
    heights = pavement(line, raw, structures, tags)
    (WORK / 'grade.json').write_text(json.dumps({'663': heights}))
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    with TARGET.open('w') as out:
        out.write('// Generated by tools/roads/austfjord.py. OpenStreetMap contributors, ODbL 1.0, 2026-12-27.\n'
                  '// Elevations from Kartverket NHM, CC BY 4.0, and Statens vegvesen, NVDB. Units are metres.\n'
                  '// Rows give east, south, pavement, ground and outgoing structure flag and km/h.\n'
                  'export const structures=' + json.dumps(structures, ensure_ascii=False, indent=1) +
                  '\nexport const alignment=[\n')
        for i, point in enumerate(line):
            row = [*point, heights[i], round(raw[i],1)]
            if i < len(flags):
                row.extend([flags[i], limits[i]])
            out.write(' '+json.dumps(row, separators=(',', ':'))+',\n')
        out.write(']\n')


if __name__ == '__main__':
    line, tags = sample(*survey())
    flags, structures = records(tags)
    limits = [int(t['maxspeed']) for t in tags]
    if '--compile' in sys.argv:
        compile_road(line, flags, structures, limits, tags)
    else:
        WORK.mkdir(parents=True, exist_ok=True)
        for name, data in [('lines', {'663':line}), ('flags',flags), ('structures',structures), ('limits',limits)]:
            (WORK / f'{name}.json').write_text(json.dumps(data, ensure_ascii=False))
