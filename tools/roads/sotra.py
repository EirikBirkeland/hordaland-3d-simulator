"""Compile all connected Øygarden island roads west of Sotrabrua.
Invoke with work/sotra after fetching the OSM ways in Overpass out geom
format (roads.json). Pass --graph-only to export a survey without heights.
Overpass input filter for the islands (including the bridge east end):
way[highway~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)(_link)?$"](60.13,4.71,60.71,5.18);out geom;
The grade pass uses the Kartverket tiles from sotra_dem.py and Statens
vegvesen NVDB files for RV555, FV560, FV561, FV5222, FV5238 and FV5288.
See island_grade.survey_levels for the corresponding source URL.
"""
from collections import defaultdict
from pathlib import Path
import argparse
import json
import math

HERE = Path(__file__).resolve().parent
BRIDGE = 23819587
JOIN = [-7978.16, 48674.48, 43.37]  # West abutment, NVDB Rv555
KINDS = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary',
         'residential', 'unclassified', 'living_street'}


def local(g):
    return (round((g['lon']-5.302267)*54440, 2), round((60.808954-g['lat'])*111420, 2))


def permitted(w):
    t = w.get('tags', {})
    return (w.get('type') == 'way' and w.get('geometry')
            and t.get('highway', '').removesuffix('_link') in KINDS
            and not any(t.get(k) in ('private', 'no') for k in
                        ('motorcar', 'motor_vehicle', 'vehicle', 'access')))


def survey(work):
    # Remove the Sotrabrua crossing at its western abutment, leaving the
    # bridge and mainland streets to Bergen. Use connectivity rather than a
    # straight longitude cut, since a meridian slices through whole villages.
    ways = json.loads((work/'roads.json').read_text())['elements']
    nodes = defaultdict(list)
    bridge = next(w for w in ways if w['id'] == BRIDGE)
    assert local(bridge['geometry'][-1]) == tuple(JOIN[:2])
    for w in ways:
        if w['id'] != BRIDGE and permitted(w):
            for n in w['nodes']:
                nodes[n].append(w)
    stack = [bridge['nodes'][-1]]
    island = {}
    while stack:
        for w in nodes.pop(stack.pop(), []):
            if w['id'] not in island:
                island[w['id']] = w
                stack.extend(w['nodes'])
    write(work/'island-ways.json', sorted(island))
    return list(island.values())


def write(file, data):
    tmp = file.with_suffix('.tmp')
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False))
    tmp.replace(file)


def compile(work, graph_only):
    from island_graph import graph, main_component, snap
    from sotra_places import places
    roads = main_component(graph(survey(work), 10000, None), JOIN[:2])
    pins = snap(roads, places())
    assert any(JOIN[:2] in r['points'] for r in roads)
    data = {'source': '© OpenStreetMap contributors ODbL 1.0 / Kartverket NHM and SSR CC BY 4.0 / Statens vegvesen NVDB',
            'roads': roads, 'destinations': pins}
    write(work/'graph.json', data)
    km = sum(math.dist(a,b) for r in roads for a,b in zip(r['points'], r['points'][1:])) / 1000
    print(f'{len(roads)} roads, {km:.1f} km, {len(pins)} destinations', flush=True)
    if not graph_only:
        import sotra_dem
        from island_grade import grade
        grade(roads, sotra_dem.sample, anchors=[JOIN],
              nvdb=[work/'nvdb555.json', *sorted(work.glob('fv*.json'))])
        write(HERE.parents[1]/'public/data/sotra.json', data)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('work', type=Path)
    args.add_argument('--graph-only', action='store_true')
    options = args.parse_args()
    compile(options.work, options.graph_only)
