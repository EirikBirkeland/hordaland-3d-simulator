"""Fit a continuous riding surface to a road graph on the Kartverket DTM.

Every junction has one elevation regardless of route or edge direction.
Bridge decks and bores are estimated between approaches rather than taken
from the bare earth raster. Heights and traffic grades are visual estimates.
"""
import json
import re
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import dijkstra, laplacian
from scipy.sparse.linalg import spsolve

# Approximate deck heights in metres above the sea, including girder depth.
# Clearance reference: https://snl.no/seilingshøyde
DECK = {'sotrabrua':54, 'sotrabroen':54, 'osterøybrua':58, 'osterøybroen':58,
        'puddefjordsbroen':31, 'puddefjordsbrua':31, 'puddefjord bru':31, 'askøybrua':68,
        'askøybroen':68, 'kallestadsundet bru':35}


def survey_levels(roads, paths, coords, files):
    """Match each OSM route to 3D surveys for the same numbered road.

    Source: https://nvdbapiles.atlas.vegvesen.no/vegnett/api/v4/
    veglenkesekvenser/segmentert?srid=4326&vegsystemreferanse=RV555
    Substitute a Fv number for county roads. Exclude side facilities and
    ramps, so a flyover cannot acquire the ground-level road's grade.
    """
    levels = np.full(len(coords), np.nan)
    distance = np.full(len(coords), 10.)
    for file in files:
        points = []
        for row in json.loads(Path(file).read_text())['objekter']:
            geom = row['geometri']
            key = row.get('vegsystemreferanse',{}).get('kortform','')
            m = re.fullmatch(r'[A-Z]V(\d+) S\d+D1 m\d+-\d+',key)
            if not m or geom['temakode'] not in (7001,7011,7012):
                continue
            ref = m[1]
            if not geom['wkt'].startswith('LINESTRING Z ('):
                continue
            pts = np.array([list(map(float,p.split())) for p in geom['wkt'][14:-1].split(',')])
            lat,lon,h = pts.T
            x,z = (lon-5.302267)*54440,(60.808954-lat)*111420
            d = np.r_[0,np.hypot(np.diff(x),np.diff(z)).cumsum()]
            s = np.linspace(0,d[-1],int(np.ceil(d[-1]))+1)
            points.append(np.column_stack([np.interp(s,d,a) for a in (x,z,h)]))
        if not points:
            continue
        ix = np.unique([i for road,path in zip(roads,paths)
                        if ref in re.findall(r'\d+',str(road.get('ref',''))) for i in path]).astype(int)
        if not len(ix):
            continue
        p = np.vstack(points)
        dist,j = cKDTree(p[:,:2]).query(coords[ix])
        use = (dist<distance[ix]) & (p[j,2]>1)
        levels[ix[use]] = p[j[use],2]
        distance[ix[use]] = dist[use]
    return levels


def clearances(coords, a, b, flags, y, lower):
    """Reserve headroom where centerlines cross at different levels.

    Intersections sharing a node are intentionally excluded. Propagating
    the elevation bounds over the graph keeps approaches driveable.
    """
    import shapely as sh
    spans = np.flatnonzero(flags != 0)
    streets = np.flatnonzero(flags == 0)
    if not len(spans) or not len(streets):
        return y
    lines = sh.linestrings(np.stack([coords[a],coords[b]],axis=1))
    i,j = sh.STRtree(lines[streets]).query(lines[spans],predicate='crosses')
    if not len(i):
        return y
    tunnel = flags[spans[i]] == 1
    top = np.where(tunnel,streets[j],spans[i])
    base = np.where(tunnel,spans[i],streets[j])
    high = np.minimum(y[a[top]], y[b[top]])
    low = np.maximum(y[a[base]], y[b[base]])
    extra = np.maximum(0,np.where(tunnel,8.3,6.7) - (high-low))
    if not np.any(extra):
        return y
    drop = np.minimum(extra*.47,np.maximum(0,low-2.0))
    floors,ceilings = np.full(len(y),-1e5),np.full(len(y),1e5)
    for v in (a,b):
        np.maximum.at(floors,v[top],high+extra-drop)
        np.minimum.at(ceilings,v[base],low-drop)
    floor, ceiling = -lower(-floors), lower(ceilings)
    # For incompatible constraints, share the error equally. An average
    # of slope-limited envelopes still respects each edge's rise limit.
    return np.where(floor>ceiling,(floor+ceiling)*.5,np.clip(y,floor,ceiling))


def grade(roads, sample, anchors=(), nvdb=()):
    """Add per-point ys in place. sample(x,z) is vectorized, anchors are x,z,y."""
    index = {}
    paths, steep, bridges = [], [], []
    for road in roads:
        path = [index.setdefault((round(p[0], 2), round(p[1], 2)), len(index))
                for p in road['points']]
        paths.append(path)
        # Allow steeper grades on small community lanes than on Rv555.
        kind = road['kind'].split('_')[0]
        slope = {'motorway':.076, 'trunk':.079, 'primary':.086, 'secondary':.10,
                 'tertiary':.112}.get(kind, .145)
        steep.extend([slope]*(len(path)-1))
        for s in road.get('structures', ()):
            if s['flag'] != 2:
                continue
            height = DECK.get((s.get('name') or '').lower())
            if not height and s.get('clearance'):
                height = float(s['clearance']) + 5
            if height:
                bridges.append((path[s['start']:s['end']+1], height))

    coords = np.array(list(index))
    n = len(coords)
    heights = np.asarray(sample(*coords.T), dtype=float)
    heights = np.where(np.isfinite(heights), np.maximum(heights+.06, 2.0), 2.0)
    flags = np.fromiter((f for road in roads for f in road['flags']), dtype=int)
    a = np.fromiter((i for path in paths for i in path[:-1]), dtype=int)
    b = np.fromiter((i for path in paths for i in path[1:]), dtype=int)
    length = np.maximum(.05, np.linalg.norm(coords[a]-coords[b], axis=1))
    rise = np.array(steep)*length
    # Confidence is proportional to the length of ordinary road represented by
    # a vertex. Cut sampling density near portals to avoid pulling the grade up.
    regular = length*(flags==0)
    w = np.bincount(a, regular, n) + np.bincount(b, regular, n)
    w = w / (2*9**2)
    end = np.unique(np.r_[a[flags==1], b[flags==1]])
    w[end] *= .12
    # A shallow centre crown gives long suspension bridges curved approaches.
    pins = {}
    for path, level in bridges:
        station = np.r_[0, np.linalg.norm(np.diff(coords[path],axis=0),axis=1).cumsum()]
        if station[-1] < 90:
            continue
        t = station/station[-1]
        pins[path[np.argmin(abs(t-.5))]] = level
        for k, i in enumerate(path):
            u = abs(2*t[k]-1)
            if u < .66:
                heights[i] = level - .016*station[-1]*u*u
                w[i] += .06
    if nvdb:
        survey = survey_levels(roads,paths,coords,nvdb)
        known = np.isfinite(survey)
        for i in list(pins):
            if known[i]:
                del pins[i]
        heights[known] = survey[known]
        w[known] = .35
    for x,z,y in anchors:
        pins[index[(round(x,2),round(z,2))]] = y

    # Sparse graph diffusion spans abrupt raster steps, viaducts and tunnels.
    # Its cost is near linear even on a graph with thousands of intersections.
    edges = coo_matrix((1/length, (a,b)), shape=(n,n)).tocsr()
    L = laplacian(edges+edges.T)
    w = np.maximum(w, 1e-10)
    for i,y in pins.items():
        heights[i],w[i] = y,1e6
    heights = spsolve((L+diags(w)).tocsc(), w*heights)
    heights = np.maximum(heights, 2.0)

    # The cost of an edge is its maximum allowable rise. Shortest-path
    # envelopes bound slopes across intersections, including short segments
    # connecting a steep lane to a major road. Average cut and fill equally.
    def lower(y):
        offset = y.min()-1
        graph = coo_matrix((np.r_[rise,rise,y-offset],
                            (np.r_[a,b,np.full(n,n)],np.r_[b,a,np.arange(n)])),
                           shape=(n+1,n+1)).tocsr()
        return dijkstra(graph,indices=n)[:n]+offset

    heights = (lower(heights)-lower(-heights))*.5
    heights = clearances(coords,a,b,flags,heights,lower)
    if pins:
        # Preserve precise joins to existing roads without forming a step.
        up = np.full(n, 1e5)
        down = up.copy()
        for i, y in pins.items():
            up[i],down[i] = y,-y
        heights = np.clip(heights, -lower(down), lower(up))
    y = np.round(heights, 3).tolist()
    for path, road in zip(paths, roads):
        road['ys'] = [y[i] for i in path]
