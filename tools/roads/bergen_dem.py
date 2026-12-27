"""Bake Hordaland's E39 southern terrain. Run after bergen.py WORKDIR.

Run bergen.py WORKDIR, then bergen_dem.py WORKDIR --profile to get the
6 m road samples. Run bergen.py WORKDIR --compile before the full terrain
bake via bergen_dem.py WORKDIR. Supply bergen-lakes-game.json for banks.
--coarse alone writes a preliminary 32 m profile without fetching details.
Uses Kartverket NHM DTM (CC BY 4.0) and the E39 alignment from
OpenStreetMap (ODbL). Reuses south_dem's validated UTM raster cache.
"""
import base64
import json
import sys
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import shapely as sh
from shapely import affinity
from scipy.ndimage import map_coordinates
from scipy.spatial import Delaunay, cKDTree

import height
import south_dem as d

WORK = Path(sys.argv[1])
DATA = Path(__file__).resolve().parents[2] / 'public/data'
ROAD = np.array(json.loads((WORK / 'bergen-lines.json').read_text())['662'])


def utm(x, z):
    return height._utm.transform(5.302267 + x/54440, 60.808954 - z/111420)


def raster(name, west, north, size, cols, rows, keys):
    d.WEST, d.NORTH, d.RESOLUTION = west, north, size
    d.WIDTH, d.HEIGHT = cols, rows
    folder = WORK / ('bergen-' + name)
    folder.mkdir(exist_ok=True)
    nx, ny = np.max(keys, axis=0) + 1
    tiles = np.full((ny*rows, nx*cols), np.nan, dtype='float32')
    with ThreadPoolExecutor(6) as pool:
        for (i, j), data in zip(keys, pool.map(lambda k: d.tile(folder, *k), keys)):
            tiles[j*rows:(j+1)*rows, i*cols:(i+1)*cols] = data
    return tiles


def levels():
    coarse = raster('coarse', -43200, 6772800, 32, 660, 800,
                    [(0, 0), (1, 0), (0, 1), (1, 1)])
    if '--coarse' in sys.argv:
        h = d.sections(ROAD, coarse)
        (WORK / 'bergen-coarse-profile.json').write_text(json.dumps({'662':h[:, 10].tolist()}))
        sys.exit()
    e, n = utm(*ROAD.T)
    keys = set()
    for dx in (-50, 50):
        for dz in (-50, 50):
            keys.update(zip(((e+35040+dx)//4800).astype(int), ((6770400-n+dz)//4800).astype(int)))
    fine = raster('fine', -35040, 6770400, 6, 800, 800, sorted(keys))
    h = d.sections(ROAD, fine)
    for name, data in [('profile', h[:, 10]), ('sections', h)]:
        (WORK / f'bergen-{name}.json').write_text(json.dumps({'662':data.tolist()}))
    if '--profile' in sys.argv:
        sys.exit()
    return coarse, fine


def pack(a):
    delta = np.diff(a, axis=0, prepend=[[0, 0, 0]]).astype('<i4')
    return base64.b64encode(zlib.compress(delta.tobytes(), 6)).decode()


def extend():
    """Replace the original artificial sea ramp south of Romarheim."""
    source = json.loads((DATA / 'romarheim.json').read_text())
    def read(key):
        raw = zlib.decompress(base64.b64decode(source[key]))
        return np.cumsum(np.frombuffer(raw, '<i4').reshape(-1, 3), 0)
    xyz = read('xyz')
    idx = read('index')
    selected = (xyz[:, 2] >= 921000)[idx].all(1)
    patch = sh.coverage_union_all(sh.polygons(xyz[:, ::2][idx[selected]]))
    land = sh.union_all([patch, sh.box(-800000, 1097800, 1129800, 5500000),
                         sh.box(1129800, 1200000, 2450000, 5500000)])
    return xyz/100, affinity.scale(land, .01, .01, origin=(0, 0)), np.flatnonzero(selected)*3


def sites(region, route, lakes):
    """Concentrate geometry on the pavement edges, shorelines and urban quays."""
    tree = cKDTree(route)
    edge = sh.get_coordinates(region.boundary)
    # Match the outermost vertices of masland-horizon.json on both edges.
    rim = np.linspace(-11330, 11298, 52)
    east = np.linspace(-11330, 10978, 52)
    groups = [edge, np.column_stack((rim, np.full_like(rim, 10978))),
              np.column_stack((np.full_like(east, 11298), east))]
    for a, b in zip(edge, edge[1:]):
        length = np.linalg.norm(a-b)
        if length > 500:
            groups.append(np.linspace(a, b, int(length/125)))
    def grid(x0, z0, x1, z1, step, radius=None):
        g = np.mgrid[x0:x1:step, z0:z1:step].reshape(2, -1).T
        if radius:
            g = g[tree.query(g, distance_upper_bound=radius)[0] < radius]
        groups.append(g)
    grid(-7900, 9200, 24500, 55000, 170)
    grid(-4000, 9200, 19400, 48000, 60, 780)
    # Offset ribbons are cheaper than a high resolution grid along 60 km.
    def ribbon(line, distances):
        normal = np.gradient(line, axis=0)[:, ::-1]*[1, -1]
        normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), .001)
        groups.extend(line + normal*d for d in distances)
    ribbon(route, [-5, 0, 5])
    ribbon(route[::2], [-10, 10])
    ribbon(route[::4], [-22, 22])
    ribbon(route[::7], [-46, 46])
    ribbon(route[::10], [-82, 82])
    quay = sh.LineString([[1030,45830],[1161.7,45952.1],[1232,46021.5]])
    ribbon(sh.get_coordinates(sh.segmentize(quay, 4)), [-40, -16, -9, -.4, .6, 5])
    grid(580, 44900, 1560, 46500, 11)
    grid(-3100, 25500, 0, 32600, 20, 250)
    for lake in lakes:
        for ring in [lake['points'], *lake.get('holes', [])]:
            line = sh.get_coordinates(sh.segmentize(sh.LinearRing(ring).simplify(3), 17))
            ribbon(line, [-2, 2])
    g = np.unique(np.round(np.vstack(groups), 2), axis=0)
    return g[sh.intersects_xy(region, *g.T)]


def triangulate(g, region):
    # Fill concave gaps along the sawtooth northern edge, shared with 661.
    faces = Delaunay(g).simplices
    near = g[faces, 1].min(axis=1) <= 11400
    keep = np.ones(len(faces), bool)
    keep[near] = sh.covers(region, sh.polygons(g[faces[near]]))
    faces = faces[keep]
    holes = sh.difference(region, sh.coverage_union_all(sh.polygons(g[faces])))
    parts = sh.get_parts(sh.constrained_delaunay_triangles(holes))
    if len(parts):
        v = sh.get_coordinates(parts).reshape(-1, 4, 2)[:, :3]
        f = cKDTree(g).query(v)[1]
        a, b, c = v.transpose(1, 0, 2)
        cross = (b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0])
        f[cross<0] = f[cross<0, ::-1]
        faces = np.vstack([faces, f])
    return faces[:, ::-1]


def grades(g, road, y, flags, ys):
    """Project onto the two spans adjacent to the closest road sample."""
    dist, near = cKDTree(road).query(g, distance_upper_bound=30)
    active = dist < 30
    x = g[active]
    previous = np.clip(near[active]-1, 0, len(road)-2)
    following = np.clip(near[active], 0, len(road)-2)
    def span(k):
        tangent = road[k+1]-road[k]
        offset = x-road[k]
        t = np.sum(offset*tangent, axis=1) / np.maximum(np.sum(tangent**2, axis=1), 1e-6)
        t = np.clip(t, 0, 1)
        return np.linalg.norm(offset-tangent*t[:,None], axis=1), ys[k]+t*(ys[k+1]-ys[k])
    d0, h0 = span(previous)
    d1, h1 = span(following)
    d = np.minimum(d0, d1)
    h = np.where(d0<d1, h0, h1)
    kind = flags[np.where(d0<d1, previous, following)]
    t = np.clip(1-(d-6.1)/np.where(kind == 1, 4, 16), 0, 1)
    deck = np.minimum(y[active], h-.6+np.maximum(0, d-5)*2)
    y[active] = np.where(kind == 2, deck, y[active]+(h-.17-y[active])*t*t*(3-2*t))



def terrain(surveys, g):
    coarse, fine = surveys
    x, z = g.T
    e, n = utm(x, z)
    y = map_coordinates(coarse, [(6772800-n)/32-.5, (e+43200)/32-.5],
                        order=1, mode='nearest', output=np.float64)
    detail = map_coordinates(fine, [(6770400-n)/6-.5, (e+35040)/6-.5],
                             order=1, mode='constant', cval=np.nan)
    y = np.where(np.isfinite(detail), detail, y)
    # The sea in the survey is exactly zero. Lower its floor below the waves.
    y = np.where(np.isfinite(y) & (y > .05), y, -3)
    # The distant backdrop fades into water beyond the playable region.
    inset = np.minimum.reduce([x+8000, 24500-x, 55000-z])
    fade = np.clip(inset/2400, 0, 1)
    y = -3+(y+3)*fade*fade*(3-2*fade)
    return y


def bank(g, y, lake):
    poly = sh.Polygon(lake['points'], lake.get('holes'))
    a, b, c, d = poly.bounds
    x, z = g.T
    mask = (x>a-40)&(x<c+40)&(z>b-40)&(z<d+40)
    pts = g[mask]
    inside = sh.contains_xy(poly, *pts.T)
    dist = sh.distance(sh.points(pts), poly.boundary)
    level = lake['y'] + np.where(inside, -np.minimum(6, .4*dist+.1), .19*dist+.08)
    y[mask] += np.where(inside, 1, np.clip(1-(dist-3)/35, 0, 1))*(level-y[mask])


def harbour(g, y):
    x, z = g.T
    edge = np.interp(x, [1030, 1161.7, 1232], [45830, 45952.1, 46021.5])
    depth = (edge-z)*.724
    along = (x-1030)*.728 + (z-45830)*.685
    pad = np.clip(np.minimum.reduce([along+18, 300-along, 60-depth, depth+20])/15, 0, 1)
    h = np.where(depth<0, -2, 1.5+.63*np.clip(depth/10, 0, 1))
    y += (h-y)*pad


def morton(a):
    # Interleave local centimetre coordinates so adjacent vertices have small deltas.
    def spread(x):
        x = x.astype(np.uint64)
        for shift, mask in [(16, 0x0000ffff0000ffff), (8, 0x00ff00ff00ff00ff),
                            (4, 0x0f0f0f0f0f0f0f0f), (2, 0x3333333333333333),
                            (1, 0x5555555555555555)]:
            x = (x | x << shift) & mask
        return x
    x, z = np.rint((a-a.min(0))*100).T
    return spread(x) | spread(z) << 1


def save(vertices, faces, remove):
    centers = vertices[faces].mean(1)[:, ::2]
    keys = np.floor(centers/640).astype(int)@[1000, 1]
    order = np.lexsort((morton(centers), keys))
    faces = faces[order]
    cuts = np.r_[0, np.flatnonzero(np.diff(keys[order]))+1, len(order)]
    tiles = []
    for a, b in zip(cuts, cuts[1:]):
        cloud = vertices[faces[a:b].ravel()]
        center = np.rint((cloud.min(0)+cloud.max(0))*.5)
        radius = int(np.linalg.norm(cloud-center, axis=1).max())+3
        if center[0]<12400 and center[2]<12400:
            radius += 800  # Include the join to the existing horizon DEM.
        tiles.append([int(a*3), int(b*3), *center.astype(int).tolist(), radius])
    data = dict(source='© Kartverket NHM DTM CC BY 4.0 / © OpenStreetMap contributors ODbL 1.0',
                xyz=pack(np.rint(vertices*100)), index=pack(faces), tiles=tiles, remove=remove.tolist())
    path = DATA / 'bergen.json'
    path.with_suffix('.tmp').write_text(json.dumps(data, separators=(',', ':')))
    path.with_suffix('.tmp').replace(path)


def bake(surveys):
    old, region, remove = extend()
    sh.prepare(region)
    lake_file = WORK / 'bergen-lakes-game.json'
    lakes = json.loads(lake_file.read_text()) if lake_file.exists() else []
    approach = DATA.parents[1] / 'src/coast/highway/places/romarheim/alignment.js'
    rows = [json.loads(row.strip().rstrip(',')) for row in approach.read_text().splitlines()
            if row.strip().startswith('[')]
    tail = np.array([row[:3] for row in rows[-36:-1]])
    road = np.vstack([tail[:, :2], ROAD])
    flags = np.r_[np.zeros(len(tail)), json.loads((WORK / 'bergen-flags.json').read_text())]
    ys = np.r_[tail[:, 2], json.loads((WORK / 'bergen-grade.json').read_text())['662']]
    g = sites(region, road, lakes)
    g = g[morton(g).argsort()]
    faces = triangulate(g, region)
    y = terrain(surveys, g)
    for lake in lakes:
        bank(g, y, lake)
    harbour(g, y)
    # Retain the northern seam of the original Romarheim survey.
    seam = g[:,1] < 9420
    near = old[old[:,2]>9000]
    distance, index = cKDTree(near[:, ::2]).query(g[seam])
    y[seam] += np.clip(1-distance/55,0,1)*(near[index, 1]-y[seam])
    grades(g, road, y, flags, ys)
    save(np.column_stack((g[:,0], y, g[:,1])), faces, remove)


if __name__ == '__main__':
    bake(levels())
