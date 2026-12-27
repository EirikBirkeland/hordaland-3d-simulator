"""Cut the Nordhordland survey only at previously built road vertices.

Run ways, anchors = seam(ways) before island_graph.graph(..., stops=anchors).
After filtering components, pass the surviving anchors to island_grade.grade.
"""
import json
from pathlib import Path
from collections import defaultdict
from scipy.spatial import cKDTree
from island_graph import local

ROOT = Path(__file__).resolve().parents[2]


def catalog():
    # Preserve both ends of cut ways. The Bergen compiler simplifies road
    # interiors but keeps every shared OSM node, including road 662 junctions.
    heights, spans = {}, defaultdict(list)
    city = json.loads((ROOT/'public/data/bergen-city.json').read_text())
    for r in city['roads']:
        p = r['points']
        spans[r['osm']].append((tuple(p[0]), tuple(p[-1])))
        heights.update(zip(map(tuple,p),r['ys']))
    for name in ('bergen', 'austfjord', 'masfjordnes', 'romarheim'):
        path = ROOT/'src/coast/highway/places'/name/'alignment.js'
        for line in path.read_text().splitlines():
            if line.strip().startswith('['):
                x,z,y,*_ = json.loads(line.strip().rstrip(','))
                heights[x,z] = y
    return heights, spans


def seam(ways):
    levels, spans = catalog()
    # Southern Fv570 is sparsely sampled at the quay and uses decimetre
    # control points north of Hope. Snap OSM node identities once, across
    # every intersecting way, so side branches end on existing pavement.
    approx = [p for p in levels if p[1]<16000 and p[0]<6000]
    tree = cKDTree(approx)
    osteroy = {w['id'] for w in json.loads(
        (ROOT/'tools/roads/osteroy-roads.json').read_text())['elements']}
    snapped = {}
    for w in ways:
        if w.get('tags',{}).get('ref','') not in ('570','5434'):continue
        for g in w['geometry']:
            if not g:continue
            p = local(g['lat'],g['lon'])
            if p in levels or p[0]>6000:continue
            d,j = tree.query(p,distance_upper_bound=2.4)
            if d<2.4:snapped[p] = approx[j]

    # Gulen and Hosteland use a resampled ribbon. Match original survey
    # nodes against that ribbon, leaving the Austrheim shore across the
    # Fensfjord independent even where the bounding boxes coincide.
    hosteland = json.loads((ROOT/'public/data/hosteland.json').read_text())['roads']
    north = {tuple(p):y for r in hosteland for p,y in zip(r['points'],r['ys'])}
    levels.update(north)
    north_pts = list(north)
    source = json.loads((ROOT/'tools/roads/region.json').read_text())['elements']
    original = {w['id'] for w in source if w['type']=='way'}
    survey = list({local(g['lat'],g['lon']) for w in ways if w['id'] in original
                   for g in w['geometry'] if g})
    if survey:
        dist,idx = cKDTree(north_pts).query(survey,distance_upper_bound=4.5)
        snapped.update({p:north_pts[j] for p,d,j in zip(survey,dist,idx) if d<4.5})

    clipped, anchors = [], {}
    for w in ways:
        if not w.get('geometry') or w['id'] in osteroy:continue
        coords = [local(g['lat'],g['lon']) if g else None for g in w['geometry']]
        used = set()
        for a,b in spans.get(w['id'],()):
            if a in coords and b in coords:
                i,j = sorted((coords.index(a),coords.index(b)))
                if i==j and coords[-1]==b:j=len(coords)-1
                used.update(range(i,j))
        ref = w.get('tags',{}).get('ref','').replace(' ','')
        pts = [snapped.get(p,p) for p in coords]
        start = None

        def emit(i,j):
            chunk = w['geometry'][i:j+1]
            if 'nodes' in w:
                row = dict(w,nodes=w['nodes'][i:j+1],geometry=chunk)
            else:
                row = dict(w,geometry=chunk)
            for k in range(i,j+1):
                p = pts[k]
                if p in levels:anchors[p]=levels[p]
                if p!=coords[k]:
                    chunk[k-i] = dict(lat=60.808954-p[1]/111420,lon=5.302267+p[0]/54440)
            clipped.append(row)

        for i,(p,q) in enumerate(zip(pts,pts[1:])):
            skip = (p is None or q is None or p==q or i in used)
            if not skip:
                # Duesund and the Hosteland shore north of the ferry already
                # carry their own roads. Keep the opposite Austrheim shore.
                # Andvikvegen beyond OSM 1959139822 continues northeast.
                # Its first sample lies inside the eastern chart margin.
                andvik = ref=='5434' and min(p[0],q[0])>=1879.7
                skip = not andvik and any(-1500<x<2300 and -800<z<4500 for x,z in (p,q))
                if w['id'] in spans and all(-8000<=x<=9500 and z>=16000 for x,z in (p,q)) and len(spans[w['id']])==1:
                    skip=True
                if p in levels and q in levels:
                    skip = True
                if ref=='570' or (ref=='5434' and not andvik):
                    skip = True
                if ref=='E39' and w['tags'].get('highway') in ('trunk','motorway'):
                    skip = True
            if skip:
                if start is not None:emit(start,i)
                start=None
            elif start is None:
                start=i
        if start is not None:emit(start,len(pts)-1)
    return clipped, [(x,z,y) for (x,z),y in anchors.items()]
