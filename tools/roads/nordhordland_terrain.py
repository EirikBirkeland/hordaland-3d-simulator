"""Close the coastal gaps between Hosteland, Sotra, Osterøy and Bergen."""
import base64
import json
from pathlib import Path
import subprocess
import zlib

import numpy as np
import shapely as sh
from scipy.spatial import Delaunay, cKDTree

import bergen_city_dem
import nordhordland_dem
from austfjord_dem import banks
from nordhordland_north import bake as bake_north
from osteroy_dem import combined_roads
from sotra_terrain import sites, grade, clearance, seam, save

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT/'public/data'


def unpack(data, key='xyz'):
    raw = zlib.decompress(base64.b64decode(data[key]))
    delta = np.frombuffer(raw, dtype='<i4').reshape(-1, 3)
    return np.cumsum(delta, axis=0)


def survey(name):
    return unpack(json.loads((DATA/(name+'.json')).read_text())) / 100


def inside(g, slack=0):
    x, z = g.T
    return ((x > -42000+slack) & (x < 9500-slack) & (z > -800+slack)
            & (z < 14000-slack) & ((x > -8000+slack) | (z < 10978-slack))
            & ((x < -1488-slack) | (x > 2296+slack) | (z > 4500+slack)))


def perimeter(roads):
    north = survey('hosteland')
    north = north[(north[:,2] == -800) & (north[:,0] >= 2296)]
    north = north[north[:,0].argsort()]
    mid = np.interp(9500, north[:,0], north[:,1])
    north = np.vstack([north[north[:,0] < 9500], [9500, mid, -800]])
    east = survey('osteroy-terrain')
    east = east[(east[:,0] == 9500) & (east[:,2] >= 10978) & (east[:,2] <= 14000)]
    east = east[east[:,2].argsort()]
    corners = [[9500,14000],[-8000,14000],[-8000,10978],[-33300,10978],
               [-42000,10978],[-42000,-800],[-1488,-800],[-1488,4500],
               [2296,4500],[2296,-800]]
    pairs = list(zip(corners, corners[1:])) + [([9500,-800],[9500,10978])]
    lines = [seam(a,b,roads) for a,b in pairs]
    lines.extend([north[:,::2], east[:,::2]])
    return lines, np.vstack([north, east, [-1488,-2.2,-800]])


def bake():
    roads = combined_roads()
    lines, fixed = perimeter(roads)
    local = subprocess.check_output(['node','--input-type=module','-e',
        "import {southRoads} from './src/coast/highway/places/masfjordnes/land.js';"
        "console.log(JSON.stringify(southRoads,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v))"],cwd=ROOT)
    for road in json.loads(local):
        road['kind'] = 'secondary'
        road.setdefault('flags', [0]*(len(road['points'])-1))
        roads.append(road)
    g = sites((-42000,-800,9500,14000), nordhordland_dem.sample, roads)
    lakes, detail = [], [g, survey('fv570')[:,::2]]
    for basename in ['austfjord-lakes-game','bergen-lakes-game','askoy-lakes','nordhordland-lakes']:
        for lake in json.loads(Path(__file__).with_name(basename+'.json').read_text()):
            rim = np.asarray(lake['points'])
            if rim[:,1].min()>14025 or rim[:,0].min()>9525 or rim[:,1].max()<-825:
                continue
            lakes.append(lake)
            for ring in [lake['points'],*lake.get('holes',[])]:
                q = sh.get_coordinates(sh.segmentize(sh.LinearRing(ring).simplify(2),15))
                n = np.gradient(q,axis=0)[:,::-1]*[1,-1]
                n /= np.maximum(.01,np.linalg.norm(n,axis=1,keepdims=True))
                detail.extend([q+n*2, q-n*2])
    g = np.round(np.vstack(detail),2)
    g = np.unique(g[inside(g,.12)], axis=0)
    # Clear the diametral disks so the triangulation retains the concave border.
    tree = cKDTree(g)
    keep = np.ones(len(g),bool)
    for line in lines:
        centers = (line[1:]+line[:-1])*.5
        radii = .50001*np.linalg.norm(np.diff(line,axis=0),axis=1)
        for ids in tree.query_ball_point(centers,radii):
            keep[ids] = False
    edge = np.unique(np.vstack(lines),axis=0)
    g = np.vstack([edge,g[keep]])
    print('Sites',len(g),'shorelines',len(lakes),flush=True)
    tri = Delaunay(g)
    faces = tri.simplices[:,::-1]
    faces = faces[inside(g[faces].mean(axis=1))]
    x,z = g.T
    y = nordhordland_dem.sample(x,z)
    south = (z > 13940) & ((x > -8000) | (z == 14000))
    y[south] += ((z[south]-13940)/60)*(bergen_city_dem.sample(*g[south].T)-y[south])
    y = np.where(y>.05,y,-3.)
    banks(g,y,lakes)
    grade(g,y,roads)
    clearance(tri,y,roads,domain=inside,fixed_count=len(edge))
    # Keep older surveyed outlines exactly intact even at a change of resolution.
    y[cKDTree(edge).query(fixed[:,::2])[1]] = fixed[:,1]
    xyz = np.column_stack([x,y,z])
    bake_north()
    north = json.loads((Path(__file__).resolve().parents[2] / 'work/nordhordland-north.json').read_text())
    faces = np.vstack([faces,unpack(north,'index')+len(xyz)])
    xyz = np.vstack([xyz,unpack(north)/100])
    tmp = DATA/'nordhordland-merged.tmp.json'
    save(tmp,xyz,faces)
    result = json.loads(tmp.read_text())
    result['remove'] = north['remove']
    tmp.write_text(json.dumps(result,separators=(',',':')))
    tmp.replace(DATA/'nordhordland-terrain.json')


if __name__=='__main__':
    bake()
