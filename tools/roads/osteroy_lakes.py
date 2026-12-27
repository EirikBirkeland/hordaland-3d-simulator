"""Generate the lake masks shared by both terrain patches and the lake renderer.

Use an Overpass out geom extract of ways and relations tagged natural=water
in (60.425,5.33,60.716,5.737). Data © OpenStreetMap contributors, ODbL.
"""
from pathlib import Path
import json
import sys
import numpy as np
from shapely.geometry import Polygon, LineString, MultiLineString
from shapely.ops import linemerge
from osteroy_dem import sample

HERE = Path(__file__).parent
# Exclude the water systems on the other side of the fjord.
island = Polygon([(2150,28500),(7700,25500),(12000,22200),(16300,17200),
                  (20300,10400),(23500,10400),(23400,21500),(22100,35000),
                  (16400,41400),(12500,42000),(8700,37600),(5200,33000),
                  (2050,32200)])

def line(g):
    return LineString([((v['lon']-5.302267)*54440,(60.808954-v['lat'])*111420) for v in g])

def rings(members, role):
    paths = [line(m['geometry']) for m in members if m.get('geometry') and m['role']==role]
    merged = linemerge(MultiLineString(paths))
    parts = [merged] if merged.geom_type=='LineString' else merged.geoms
    return [Polygon(p) for p in parts if p.is_ring]

def basins(obj):
    if obj['type']=='way':
        path=line(obj['geometry'])
        if path.is_ring:
            yield Polygon(path)
        return
    outer, inner = [rings(obj['members'], r) for r in ['outer','inner']]
    for shell in outer:
        holes=[p.exterior for p in inner if p.area>90 and shell.contains(p)]
        yield Polygon(shell.exterior,holes)

def coords(r):
    return np.array(r.coords)[:-1].round(1).tolist()

def level(t,p):
    # Estimate the pool at a point well inside the bank. The DTM often
    # records a different storage state than the regulated high mark.
    x,z=p.representative_point().coords[0]
    pts=[[x+dx,z+dz] for dx in range(-24,25,12) for dz in range(-24,25,12)]
    y=round(float(np.median(sample(pts))),1)
    if t.get('ele'):
        ref=float(t['ele'])
        if t.get('ele:min'):
            return min(ref,max(y,float(t['ele:min'])))
        if y<0 or abs(y-ref)>3:
            return ref
    return y

def bake(source):
    features=[]
    for obj in json.loads(source.read_text())['elements']:
        tags=obj['tags']
        if tags.get('water') in ('river','stream','canal','basin'):continue
        for poly in basins(obj):
            if poly.area<23000 or not island.contains(poly.centroid) or not poly.is_valid:continue
            features.append((poly,tags))
    result=[]
    seen=[]
    for p,t in sorted(features,key=lambda a:-a[0].area):
        if any(q.intersection(p).area>p.area*.7 for q in seen):continue
        seen.append(p)
        y=level(t,p)
        if y<2:continue
        simple=p.simplify(3.5,preserve_topology=True)
        result.append(dict(name=t.get('name','Osterøy'),level=y,ring=coords(simple.exterior),
                           holes=[coords(h) for h in simple.interiors]))
    data=json.dumps(result,ensure_ascii=False,separators=(',',':'))
    (HERE/'osteroy-lakes.json').write_text(data)
    runtime=HERE.parents[1]/'src/coast/highway/places/osteroy/data.js'
    runtime.parent.mkdir(parents=True,exist_ok=True)
    lines=['// © OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright',
           '// Osterøy lake shores and islands. Levels from Kartverket NHM (CC BY 4.0) and OpenStreetMap.',
           '// Generated together with the terrain masks by tools/roads/osteroy_lakes.py.',
           'export const lakes=[']
    for a in result:
        lake=dict(name=a['name'],y=a['level'],points=a['ring'],holes=a['holes'])
        lines.append(' '+json.dumps(lake,ensure_ascii=False,separators=(',',':'))+',')
    runtime.write_text(chr(10).join([*lines,']','']))
    print(len(result),"lakes prepared")

if __name__=='__main__':
    bake(Path(sys.argv[1]))
