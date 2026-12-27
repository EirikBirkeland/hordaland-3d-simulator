"""Bake Romarheim–Bergen. Run python3 bergen.py WORKDIR on the OSM out geom
extract bergen-roads.json, then rerun with --compile after Kartverket sampling.
The graph follows southbound E39 carriageways to the Sandviken exit, then the
waterfront to Bryggen. Share one road ribbon with northbound game traffic.
"""
from collections import defaultdict
from pathlib import Path
from heapq import heappop, heappush
import json
import math
import sys

HERE = Path(__file__).resolve().parent
TARGET = HERE.parents[1] / 'src/coast/highway/places/bergen/alignment.js'
WORK = Path(sys.argv[1])
JOIN = (18144.18, 9286.99)


def local(lat, lon):
    return round((lon-5.302267)*54440, 2), round((60.808954-lat)*111420, 2)


def survey():
    data = json.loads((WORK / 'bergen-roads.json').read_text())
    points, edges = {}, defaultdict(list)
    for way in data['elements']:
        tags = way.get('tags', {})
        if way['type'] != 'way' or not tags.get('highway'):
            continue
        if tags.get('access') in ('private','no') or tags.get('motor_vehicle') == 'no':
            continue
        if tags['highway'] not in ('trunk','motorway','trunk_link','motorway_link','primary','primary_link') or 'Fløyfjell' in tags.get('name',''):
            continue
        kind = tags['highway']
        priority = 1 if '39' in tags.get('ref','') else {
            'primary': 5, 'primary_link': 1.15, 'trunk': 1.1, 'trunk_link': 1.1
        }.get(kind, 2.5)
        oneway = tags.get('oneway','yes' if kind=='motorway' or tags.get('junction')=='roundabout' else 'no')
        ids = way['nodes']
        for n, g in zip(ids, way['geometry']):
            points[n] = local(g['lat'], g['lon'])
        for a, b in zip(ids, ids[1:]):
            cost = math.dist(points[a],points[b])*priority
            if oneway != '-1':
                edges[a].append((b,cost,tags))
            if oneway not in ('yes','1','true'):
                edges[b].append((a,cost,tags))

    start = next(n for n,p in points.items() if p == JOIN)
    goal = local(60.3963,5.3250)
    queue, dist, prev = [(0,start)], {start:0}, {}
    while queue:
        cost, node = heappop(queue)
        if cost > dist[node]:
            continue
        for to, step, tags in edges[node]:
            if cost+step < dist.get(to,math.inf):
                dist[to] = cost+step
                prev[to] = (node,tags)
                heappush(queue, (cost+step,to))
    node = min(dist, key=lambda n:math.dist(points[n],goal))
    coords, attrs = [points[node]], []
    while node != start:
        node, tags = prev[node]
        if math.dist(points[node],coords[-1])>.25:
            coords.append(points[node])
            attrs.append(tags)
    return coords[::-1], attrs[::-1]

def sample(points, flags):
    # Cubic Hermite interpolation with survey nodes preserved at each portal.
    def tangent(i):
        a, b = points[max(0, i-1)], points[min(len(points)-1, i+1)]
        return [(b[k]-a[k])/math.dist(a,b) for k in range(2)]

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
            spans.append(flags[i])
    return line, spans


def records(tags):
    flags, structures = [], []
    for i, t in enumerate(tags):
        flag = 1 if t.get('tunnel')=='yes' else 2 if t.get('bridge')=='yes' else 0
        if flag and (not flags or flag != flags[-1]):
            name = t.get('bridge:name',t.get('name',''))
            structures.append(dict(start=i,end=i+1,name=name,flag=flag))
        elif flag:
            structures[-1]['end'] = i+1
        flags.append(flag)
    return flags, structures


def lane_count(t):
    # Sign denotes directional paint on the selected carriageway.
    if t.get('oneway') in ('yes','1','true') or t.get('junction') == 'roundabout':
        return int(t.get('lanes', 1))
    return -int(t.get('lanes', 2))


line, tags = sample(*survey())
flags, structures = records(tags)
lanes = [lane_count(t) for t in tags]
limits = [int(t['maxspeed']) for t in tags]
if '--compile' not in sys.argv:
    for name, data in [('lines', {'662':line}), ('flags', flags), ('structures',structures),
                       ('limits',limits), ('lanes',lanes)]:
        (WORK / f'bergen-{name}.json').write_text(json.dumps(data, ensure_ascii=False))


def fit(raw):
    import numpy as np
    from scipy.ndimage import gaussian_filter1d, median_filter

    d = np.r_[0., np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    s = np.arange(math.ceil(d[-1])+1)
    y = median_filter(np.interp(s, d, raw), 17, mode='nearest')
    # Replace water, cuttings, and terrain above bores with fitted grades.
    # Control elevations are estimates, not survey elevations of decks.
    for span in structures:
        start, end = span['start'], span['end']
        x, length = d[start], d[end]-d[start]
        pad = 28 if span['flag'] == 1 else 14
        a, b = round(x)-pad, round(d[end])+pad
        name = span['name']
        if name == 'Nordhordlandsbrua':
            # Floating deck, approach gradient, then cable-stayed channel.
            a, b = round(x)-54, round(d[end])+68
            offsets = [-54, 0, *[q*length/1608 for q in (896,1246,1332,1418)], length, length+68]
            h = [y[a],11,11,35,37,35,25,y[b]]
        elif name == 'Gamle Hagelsundbrua':
            # 50 m charted clearance, plus girder depth.
            a, b = round(x)-75, round(d[end])+60
            offsets = [-75,0,335,415,length,length+60]
            h = [y[a],32,54.5,55,50,y[b]]
        elif name == 'Sauåstunnelen':
            # Only 22 m of dry land before a bridge. End on its approach.
            b = round(d[end])+10
            offsets = [a-x,b-x]
            h = [y[a],10.6]
        else:
            offsets = [a-x,b-x]
            h = [y[a],y[b]]
        y[a:b] = np.interp(s[a:b]-x, offsets, h)

    slottsgaten = next(i for i,t in enumerate(tags) if t.get('name') == 'Slottsgaten')
    y[round(d[slottsgaten]):] = 2.3
    y = gaussian_filter1d(np.maximum(y, 2.1), 11, mode='nearest')
    rise = .082*s

    def envelope(w):
        return np.minimum(np.minimum.accumulate(w-rise)+rise,
                          np.minimum.accumulate((w+rise)[::-1])[::-1]-rise)

    y = (envelope(y)-envelope(-y))*.5
    y = gaussian_filter1d(y, 11, mode='nearest')
    # Tangent and elevation at the splice to road 661.
    u = np.clip(s/75, 0, 1)
    y += (23.291-.017*s-y)*(1-u)**2*(1+2*u)
    return np.interp(d, s, y).round(3).tolist()


def compile_road():
    raw = json.loads((WORK / 'bergen-profile.json').read_text())['662']
    heights = fit(raw)
    (WORK / 'bergen-grade.json').write_text(json.dumps({'662': heights}))
    with TARGET.open('w') as out:
        out.write('// Generated by tools/roads/bergen.py. OpenStreetMap contributors, ODbL 1.0, 2026-12-27.\n'
                  '// Heights adapted from Kartverket NHM, CC BY 4.0. Units are metres.\n'
                  '// Rows: east, south, pavement, ground, structure, km/h, signed lanes, [Fv577].\n'
                  'export const structures=' + json.dumps(structures,ensure_ascii=False,indent=1) +
                  '\nexport const alignment=[\n')
        for i, (p, height) in enumerate(zip(line, heights)):
            row = [*p, height]
            if i < len(flags):
                row.extend([round(raw[i],1),flags[i],limits[i],lanes[i]])
                if tags[i]['ref'] == '577':
                    row.append(1)
            out.write(' '+json.dumps(row, separators=(',',':'))+',\n')
        out.write(']\n')


if '--compile' in sys.argv:
    compile_road()
