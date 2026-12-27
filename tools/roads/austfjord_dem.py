"""Bake the Fv570 terrain between Hope and Andås.

Generate lines.json using austfjord.py. Run austfjord_dem.py WORKDIR --profile
to sample Kartverket NHM DTM (CC BY 4.0), then compile the alignment and run
hamlets.py to generate pads.json. Finally run austfjord_dem.py WORKDIR to
stitch the E39 and Masfjorden meshes on the two sides of the road.
"""
import argparse
import base64
import json
from pathlib import Path
import subprocess
import zlib
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import Delaunay, cKDTree
import shapely as sh

import height
import south_dem as dem

ROOT = Path(__file__).resolve().parents[2]
dem.WEST, dem.NORTH, dem.RESOLUTION = -26880, 6776352, 4
dem.WIDTH, dem.HEIGHT = 800, 928


def pixels(points):
    x, z = points.T
    e, n = height._utm.transform(5.302267+x/54440, 60.808954-z/111420)
    return (dem.NORTH-n)/dem.RESOLUTION-.5, (e-dem.WEST)/dem.RESOLUTION-.5


def raster(work, line):
    r, c = pixels(line)
    keys = set()
    w, h = dem.WIDTH, dem.HEIGHT
    for dx in [-90, 90]:
        for dz in [-90, 90]:
            keys.update(zip(((c+dx)//w).astype(int), ((r+dz)//h).astype(int)))
    keys = sorted(keys)
    nx, ny = np.max(keys, axis=0)+1
    grid = np.full((ny*h, nx*w), np.nan, dtype='float32')
    with ThreadPoolExecutor(4) as pool:
        for (i, j), tile in zip(keys, pool.map(lambda k: dem.tile(work, *k), keys)):
            grid[j*h:(j+1)*h, i*w:(i+1)*w] = tile
    return grid


def footprint(work, line, lakes):
    """Select whole faces, including the full-width north/south transition."""
    subprocess.run(['node', Path(__file__).with_name('austfjord_rim.mjs'), work], check=True)
    source = json.loads((ROOT/'public/data/bergen.json').read_text())
    def read(key):
        data = zlib.decompress(base64.b64decode(source[key]))
        return np.cumsum(np.frombuffer(data, '<i4').reshape(-1, 3), axis=0)
    rim = np.fromfile(work/'rim-xyz.bin', '<f4').reshape(-1, 3)
    bergen = read('xyz')/100
    road = cKDTree(line)
    shores = sh.buffer(sh.union_all([sh.Polygon(l['points'], l.get('holes')) for l in lakes]), 145)
    sh.prepare(shores)
    def strip(vertices, faces):
        x, z = vertices[:, ::2].T
        d, i = road.query(vertices[:, ::2], distance_upper_bound=320)
        width = np.minimum(310, np.minimum(48+1.6*i, 100+1.7*(len(line)-i)))
        inside = (d < width) | sh.contains_xy(shores, x, z)
        # Coarse Masfjorden edges cross several finer Bergen edges. Replace
        # the same complete intervals from both, down to the end of the
        # Bergen interpolation band. The two chosen end points are in water.
        seam = (x > 5531) & (x < 7304)
        inside |= seam & (z >= 10780) & (z <= 11580)
        keep = inside[faces].any(1)
        edge = z[faces] == 10978
        edges = edge.sum(1) == 2
        keep[edges] = (seam[faces[edges]] & edge[edges]).any(1)
        cells = np.rint(vertices[:, ::2].astype(float)*100)[faces[keep]]
        return sh.coverage_union_all(sh.polygons(cells)), (np.flatnonzero(keep)*3).tolist()
    a, r = strip(rim, np.fromfile(work/'rim-idx.bin', '<i4').reshape(-1, 3))
    b, s = strip(bergen, read('index'))
    patch = sh.union(a, b)
    if not sh.is_valid(patch):
        raise ValueError(sh.is_valid_reason(patch))
    old = np.vstack([rim, bergen])
    ids = np.r_[np.arange(len(rim)), np.arange(-len(bergen), 0)]
    edge = np.unique(sh.get_coordinates(patch.boundary), axis=0)
    distance, nearest = cKDTree(np.rint(old[:, ::2]*100)).query(edge)
    if distance.max() > 0:
        raise ValueError('Terrain edge misses original survey')
    region = sh.transform(patch, lambda x: x/100)
    sh.prepare(region)
    remove = {'rim':r, 'bergen':s}
    return region, edge/100, old[nearest], ids[nearest], remove


def lakes():
    def data(name):
        return json.loads(Path(__file__).with_name(name+'-lakes-game.json').read_text())
    return data('austfjord'), [l for l in data('bergen') if l['name'] in ['Odnåstjørna', 'Husdalsvatnet']]


def pad_shape(pad):
    x, z, w, d, yaw = pad
    c, s = np.cos(yaw), np.sin(yaw)
    return [x, z], np.array([[c, -s], [s, c]]), np.array([w, d])/2


def sites(region, edge, routes, lakes, pads, grid, flags):
    """Offset samples along pavement, rock cuts, lake banks and foundations."""
    nodes = []
    def pairs(line, offsets, step=1):
        tangent = np.gradient(line, axis=0)
        normal = tangent[:, ::-1]*[1, -1]
        normal /= np.maximum(.01, np.linalg.norm(normal, axis=1, keepdims=True))
        for offset in offsets:
            nodes.append((line+offset*normal)[::step])
    road = routes[0][:, :2]
    for route in routes:
        line = route[:, :2]
        pairs(line, [-4.75, 0, 4.75])
        pairs(line, [-8.2, 8.2], 2)
        pairs(line, [-17, 17], 4)
        pairs(line, [-31, 31], 6)
    # Keep the embankment full height behind the abutment, then drop
    # below the deck inside the bridge. Give the hillside the same break.
    for i in np.flatnonzero(np.diff(flags)):
        at = i+1
        direction = road[at+1 if flags[i+1] else at-1]-road[at]
        direction /= np.linalg.norm(direction)
        lateral = direction[::-1]*[1, -1]
        for step in (-.4, .4, 1.35):
            nodes.append(road[at]+step*direction+np.linspace(-6, 6, 11)[:, None]*lateral)
    for lake in lakes:
        for ring in [lake['points'], *lake.get('holes', [])]:
            shore = sh.LinearRing(ring).simplify(2)
            pairs(sh.get_coordinates(sh.segmentize(shore, 13)), [-1.7, 1.7])
    for pad in pads:
        center, rotation, radius = pad_shape(pad)
        stencil = np.mgrid[-1:2, -1:2].reshape(2, -1).T
        for gap in (0, 4.8):
            nodes.append(center+(stencil*(radius+gap))@rotation)
    x, z, u, v = map(int, region.bounds)
    def lattice(step):
        g = np.mgrid[x:u:step, z:v:step].reshape(2, -1).T
        return g[sh.contains_xy(region, *g.T)]
    nodes.append(lattice(40))
    fine = lattice(15)
    nodes.append(fine[cKDTree(road).query(fine, distance_upper_bound=115)[0] < 115])
    # Pairs on the water line keep narrow inlets open. Sample the two
    # nearest raster cells in each direction at regular along-shore spacing.
    wet = grid <= .05
    for axis in [0, 1]:
        r, c = np.where(np.diff(wet, axis=axis))
        r, c = r[::3], c[::3]
        for i in (0, 1):
            e = dem.WEST+(c+.5+i*(1-axis))*dem.RESOLUTION
            n = dem.NORTH-(r+.5+i*axis)*dem.RESOLUTION
            lon, lat = height._utm.transform(e, n, direction='INVERSE')
            nodes.append(np.column_stack(((lon-5.302267)*54440, (60.808954-lat)*111420)))
    g = np.unique(np.rint(np.vstack(nodes)*100), axis=0)/100
    g = g[sh.contains_xy(region, *g.T)]
    # Avoid slivers on long shared edges and duplicate boundary points.
    close = cKDTree(edge).query(g, distance_upper_bound=300)[0] < 300
    keep = np.ones(len(g), dtype=bool)
    keep[close] = sh.distance(sh.points(g[close]), region.boundary) > .28
    return np.vstack([edge, g[keep]])


def triangles(g, region):
    # The convex Delaunay hull can cut across the serrated perimeter. Keep
    # all interior faces and triangulate the remaining concave pockets.
    faces = Delaunay(g).simplices
    keep = sh.covers(region, sh.polygons(g[faces]))
    faces = faces[keep]
    outside = sh.difference(region, sh.coverage_union_all(sh.polygons(g[faces])))
    parts = sh.get_parts(sh.constrained_delaunay_triangles(outside))
    if len(parts):
        v = sh.get_coordinates(parts).reshape(-1, 4, 2)[:, :3]
        distance, extra = cKDTree(g).query(v)
        if distance.max() > .001:
            raise ValueError('New contour did not follow shared edges')
        a, b, c = v.transpose(1, 0, 2)
        cross = (b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0])
        extra[cross < 0] = extra[cross < 0, ::-1]
        faces = np.vstack([faces, extra])
    return faces[:, ::-1]


def ramp(x):
    u = np.clip(x, 0, 1)
    return u*u*(3-2*u)


def relief(g, edge, old, grid):
    r, c = pixels(g)
    y = map_coordinates(grid, [r, c], order=1, output=np.float64, mode='constant', cval=np.nan)
    y[y <= .05] = -4
    # Interpolate towards the original survey at the outer fringe. For
    # coarse edges, the two neighbouring rim elevations change gradually.
    distances, indices = cKDTree(edge).query(g, k=3)
    weights = 1/np.maximum(distances, .001)**2
    v = (old[indices, 1]*weights).sum(1)/weights.sum(1)
    blend = ramp((distances[:,0]-1)/44)
    return np.where(np.isfinite(y), v+(y-v)*blend, v)


def foundations(g, y, pads):
    tree = cKDTree(g)
    for pad in pads:
        center, rotation, radius = pad_shape(pad)
        loc = tree.query_ball_point(center, np.linalg.norm(radius+6))
        local = np.abs((g[loc]-center)@rotation.T)-radius
        outside = np.maximum(local, 0)
        h = y[loc]
        levels = h[(local.max(1) < .5) & (h > .25)]
        if not len(levels):
            continue
        base = np.median(levels)
        y[loc] += .88*(base-h)*ramp(1-np.linalg.norm(outside, axis=1)/5.6)*ramp(h/.8)


def banks(g, y, lakes):
    for lake in lakes:
        polygon = sh.Polygon(lake['points'], lake.get('holes'))
        x, z, u, v = polygon.bounds
        local = ((g[:,0]>x-25)&(g[:,0]<u+25)&(g[:,1]>z-25)&(g[:,1]<v+25))
        if not local.any():
            continue
        points = g[local]
        inside = sh.contains_xy(polygon, *points.T)
        d = sh.distance(sh.points(points), polygon.boundary)
        stage = lake['y']+np.where(inside, -.14-np.minimum(d*.40, 5.5), .14+.17*d)
        y[local] += (stage-y[local])*np.where(inside, 1, ramp((20-d)/16))


def grade(g, y, route, flags=None):
    """Project onto the two chords beside each closest road vertex."""
    line, heights = route[:, :2], route[:, 2]
    near, k = cKDTree(line).query(g, distance_upper_bound=28)
    active = near < 28
    p, k = g[active], k[active]
    i = np.clip(np.column_stack([k-1, k]), 0, len(line)-2)
    tangent = line[i+1]-line[i]
    gap = p[:, None]-line[i]
    t = np.clip((gap*tangent).sum(2)/(tangent*tangent).sum(2), 0, 1)
    d = np.linalg.norm(gap-tangent*t[:, :, None], axis=2)
    choose = np.arange(len(k)), d.argmin(1)
    d, i, t = d[choose], i[choose], t[choose]
    h = heights[i]+(heights[i+1]-heights[i])*t
    if flags is None:
        # Match the E39 verge on both sides of Andåskrysset.
        y[active] += (h-.17-y[active])*ramp(1-(d-6.1)/16)
        return
    end = np.linalg.norm(p-line[-1], axis=1)
    width = 5.65+2.75*ramp((28-end)/10)
    bed = y[active]+(h-.18-y[active])*ramp(1-(d-width)/8)
    # Use measured terrain below the bridge decks. Cut back the soil where
    # the raster includes a remnant of a small crossing or embankment.
    depth = np.minimum(y[active], h-1.65+np.maximum(0, d-5)*1.25)
    transitions = np.flatnonzero(np.diff(flags))+1
    # Chainage to an abutment is independent of lateral position.
    station = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    s = station[i]+t*(station[i+1]-station[i])
    delta = cKDTree(station[transitions, None]).query(s[:, None])[0]
    blend = ramp((delta-.4)/.95)
    y[active] = np.where(flags[i] == 2, bed+(depth-bed)*blend, bed)


def pack(values):
    delta = np.diff(values, axis=0, prepend=[[0, 0, 0]]).astype('<i4')
    return base64.b64encode(zlib.compress(delta.tobytes(), 8)).decode()


def save(xyz, faces, remove, ids):
    # Tile the faces by horizontal position and renumber the vertices in
    # order of first use to keep consecutive deltas small.
    centers = xyz[faces].mean(1)[:, ::2]
    keys = np.floor(centers/640).astype(int)@[1000, 1]
    order = np.lexsort((centers[:,0], np.floor(centers[:,1]/18), keys))
    faces = faces[order]
    cuts = np.r_[0, np.flatnonzero(np.diff(keys[order]))+1, len(order)]
    tiles = []
    for a, b in zip(cuts, cuts[1:]):
        cloud = xyz[faces[a:b].ravel()]
        center = np.rint((cloud.min(0)+cloud.max(0))/2)
        radius = int(np.linalg.norm(cloud-center, axis=1).max())+3
        tiles.append([int(a*3), int(b*3), *center.astype(int).tolist(), radius])
    vertices, first = np.unique(faces.ravel(), return_index=True)
    order = vertices[first.argsort()]
    inverse = np.empty(len(xyz), dtype=np.int32)
    inverse[order] = np.arange(len(order))
    remove['seam'] = np.column_stack([inverse[:len(ids)], ids]).tolist()
    data = dict(source='© Kartverket NHM DTM CC BY 4.0 / © OpenStreetMap contributors ODbL 1.0',
                xyz=pack(np.rint(xyz[order]*100)), index=pack(inverse[faces]), tiles=tiles, remove=remove)
    path = ROOT/'public/data/fv570.json'
    path.with_suffix('.tmp').write_text(json.dumps(data, separators=(',', ':')))
    path.with_suffix('.tmp').replace(path)


def bake(work, line, grid):
    def load(name):
        return json.loads((work/f'{name}.json').read_text())
    new, old = lakes()
    region, edge, original, ids, remove = footprint(work, line, new)
    hope, e39 = map(np.array, load('adjacent'))
    route = np.vstack([hope[-60:-1], np.column_stack([line, load('grade')['663']])])
    flags = np.r_[np.zeros(59), load('flags')]
    branch = e39[np.linalg.norm(e39[:, :2]-line[-1], axis=1) < 350]
    pads = load('pads')
    g = sites(region, edge, [route, branch], new+old, pads, grid, flags)
    faces = triangles(g, region)
    y = relief(g, edge, original, grid)
    foundations(g, y, pads)
    banks(g, y, new+old)
    grade(g, y, route, flags)
    grade(g, y, branch)
    y[:len(edge)] = original[:, 1]
    save(np.column_stack([g[:,0], y, g[:,1]]), faces, remove, ids)


def main(work, profile):
    line = np.array(json.loads((work/'lines.json').read_text())['663'])
    grid = raster(work, line)
    if profile:
        banks = dem.sections(line, grid)
        for name, data in [('profile', banks[:, len(dem.OFFSETS)//2]), ('sections', banks)]:
            (work/f'{name}.json').write_text(json.dumps({'663':data.tolist()}, allow_nan=False))
    else:
        bake(work, line, grid)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('workdir', type=Path)
    parser.add_argument('--profile', action='store_true')
    args = parser.parse_args()
    main(args.workdir, args.profile)
