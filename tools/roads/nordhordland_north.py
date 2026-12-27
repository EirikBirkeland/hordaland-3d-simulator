"""Fit the northern lip of the Nordhordland survey into the Hosteland mesh."""
import base64
import json
from pathlib import Path
import zlib

import numpy as np
from scipy.spatial import cKDTree, Delaunay
import shapely as sh

from austfjord_dem import banks, triangles
from nordhordland_dem import sample
from osteroy_dem import combined_roads
from sotra_terrain import DATA, sites, grade, clearance, save, smooth

WEST, EAST, SOUTH = -42000, -1488, -800


def footprint(nodes):
    source = json.loads((DATA/'hosteland.json').read_text())
    def decode(key):
        packed = zlib.decompress(base64.b64decode(source[key]))
        return np.cumsum(np.frombuffer(packed, '<i4').reshape(-1, 3), axis=0)
    xyz, faces = decode('xyz')/100, decode('index')
    x, z = xyz[:, ::2].T
    affected = (x < EAST) & (z >= SOUTH-360)
    nearby = (x < EAST) & (z > nodes.min(0)[1]-460)
    affected[nearby] |= cKDTree(nodes).query(xyz[nearby, ::2], distance_upper_bound=420)[0] < 420
    removed = np.flatnonzero(affected[faces].any(1))
    cells = xyz[faces[removed], ::2]
    domain = sh.coverage_union_all(sh.polygons(cells))
    if not sh.is_valid(domain):
        raise ValueError(sh.is_valid_reason(domain))
    sh.prepare(domain)
    vertices = xyz[np.unique(faces[removed])]
    edge = np.unique(sh.get_coordinates(domain.boundary),axis=0)
    edge = edge[(edge[:,1] != SOUTH) | (edge[:,0] >= EAST)]
    _, index = cKDTree(vertices[:,::2]).query(edge)
    return domain, vertices, vertices[index], (removed*3).tolist()


def bake(path=(Path(__file__).resolve().parents[2] / 'work/nordhordland-north.json')):
    roads = [r for r in combined_roads() if any(p[1]<SOUTH+70 and p[0]<EAST+70 for p in r['points'])]
    nodes = np.asarray([p for r in roads for p in r['points'] if p[1]<SOUTH+70 and p[0]<EAST+70])
    domain, old, fixed, removed = footprint(nodes)
    bounds = (WEST,int(domain.bounds[1])-1,EAST,SOUTH)
    points = sites(bounds,sample,roads)
    border = points[:,1] == SOUTH
    inside = sh.contains_xy(domain,*points.T)
    points = points[border | inside]
    # Keep each existing node except for the southern rim, which now
    # has the denser common survey intervals used on the other side.
    members = old[(old[:,2] != SOUTH) | (old[:,0] >= EAST)]
    g = np.unique(np.vstack([members[:,::2],points]),axis=0)
    faces = triangles(g,domain)
    survey = sample(*g.T)
    y = np.where(survey>.05,survey,-3.)
    distance, original = cKDTree(old[:,::2]).query(g)
    blend = smooth((g[:,1]-SOUTH+300)/240)
    blend = np.maximum(blend,smooth((260-cKDTree(nodes).query(g)[0])/180))
    blend[distance>0] = 1
    y += (1-blend)*(old[original,1]-y)
    lakes = json.loads(Path(__file__).with_name('nordhordland-lakes.json').read_text())
    banks(g,y,lakes)
    grade(g,y,roads)
    clearance(Delaunay(g),y,roads)
    distance, indices = cKDTree(g).query(fixed[:,::2])
    if np.any(distance != 0):
        raise ValueError('Missing Hosteland edge')
    y[indices] = fixed[:,1]
    tmp = path.with_suffix('.draft')
    save(tmp,np.column_stack((g[:,0],y,g[:,1])),faces)
    packed = json.loads(tmp.read_text())
    packed['remove'] = removed
    tmp.write_text(json.dumps(packed,separators=(',',':')))
    tmp.replace(path)


if __name__ == '__main__':
    bake()
