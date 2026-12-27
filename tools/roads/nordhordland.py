"""Bake the Nordhordland extension, including the isolated Fedje network.
python3 nordhordland.py WORK/nord
Survey: OpenStreetMap contributors, ODbL 1.0, Overpass road ways out geom
in (60.49,4.62,60.87,5.49), Kartverket DTM and place names, NVDB road axes.
"""
from collections import defaultdict,Counter
from pathlib import Path
import json, math, sys
import numpy as np
from island_graph import graph, snap
from nord_seam import seam

ROOT = Path(__file__).resolve().parents[2]
WORK=Path(sys.argv[1])
OUTPUT=ROOT/'public/data/nordhordland.json'


def components(roads):
    nodes=defaultdict(list)
    for i,r in enumerate(roads):
        nodes[tuple(r['points'][0])].append(i)
        nodes[tuple(r['points'][-1])].append(i)
    seen=set()
    for start in range(len(roads)):
        if start in seen:continue
        ids=[]
        stack=[start]
        while stack:
            i=stack.pop()
            if i in seen:continue
            seen.add(i)
            ids.append(i)
            p=roads[i]['points']
            stack.extend(nodes[tuple(p[0])])
            stack.extend(nodes[tuple(p[-1])])
        yield [roads[i] for i in sorted(ids)]


def sample(x,z):
    import nordhordland_dem, sotra_dem, bergen_city_dem, osteroy_dem
    out=np.zeros(len(x))
    for mask,fn in [
        (z<14000,nordhordland_dem.sample),
        ((x<-8000)&(z>=14000),sotra_dem.sample),
        ((x>=-8000)&(x<=9500)&(z>=14000),bergen_city_dem.sample),
        ((x>9500)&(z>=14000),osteroy_dem.elevation)
    ]:
        if mask.any(): out[mask]=fn(x[mask],z[mask])
    return out


def length(roads):
    return sum(math.dist(a,b) for r in roads for a,b in zip(r['points'],r['points'][1:]))


def survey():
    ways=json.loads((WORK/'roads.json').read_text())['elements']
    west=set(json.loads((WORK.parent/'sotra/island-ways.json').read_text()))
    west.update(json.loads((WORK.parent/'askoy/ways.json').read_text()))
    ways=[w for w in ways if w['id'] not in west and w['tags'].get('highway')!='service'
          and all(w['tags'].get(t) not in ('no','private','delivery','customers','agricultural')
                  for t in ['motorcar','motor_vehicle','access','vehicle'])]
    revised,anchors=seam(ways)
    ribbons=graph(revised,300000,stops=anchors)
    joins={(x,z):y for x,z,y in anchors}
    clusters=sorted(components(ribbons),key=length,reverse=True)
    if '--inspect' in sys.argv:
        for g in clusters:
            d=length(g)
            if d<1000:continue
            p=np.array([p for r in g for p in r['points']])
            print(g[0]['id'],len(g),round(d/1000,1),len(set(map(tuple,p))&joins.keys()),
                  p.min(0).astype(int),p.max(0).astype(int),Counter(r['name'] for r in g).most_common(3))
        sys.exit()
    return clusters,joins

if __name__=='__main__':
    groups,joins=survey()
    from island_grade import grade
    from nord_places import places

    roads, fedje, anchors=[],[],[]
    for g in groups:
        nodes={tuple(p) for r in g for p in (r['points'][0],r['points'][-1])}
        # Existing northern Gulen and Hosteland roads retain their own
        # survey. Do not cross into the hand-built Duesund terrain.
        if any(z < -2400 or (x>-1488 and z<-800) for x,z in nodes):continue
        shared=nodes & joins.keys()
        if shared:
            roads.extend(g)
            anchors.extend((x,z,joins[x,z]) for x,z in sorted(shared))
        elif any(x<-30000 and z<6500 for x,z in nodes) and length(g)>12000:
            fedje=g
    # Existing northern streets continue across Knarvik, Flatøy and
    # Alversund. Include them for pin snapping but don't draw them twice.
    extra=json.loads((ROOT/'public/data/bergen-city.json').read_text())['roads']
    extra=[r for r in extra if r['points'][0][1]<35500]
    spots=places()
    candidates=snap(roads+extra,spots[:-2])
    pins=[]
    for p,q in zip(candidates,spots):
        d=math.hypot(p['x']-q['x'],p['z']-q['z'])
        if d>250: print('distant pin',p['name'],round(d),p['way'])
        if d<900: pins.append(p)
    if fedje:
        roads.extend(fedje)
        pins.extend(dict(p,isolated='Fedje') for p in snap(fedje,spots[-2:]))
    print(len(roads), round(length(roads)/1000,1), 'km', len(pins),'pins',len(anchors),'joins',flush=True)
    grade(roads,sample,anchors,nvdb=sorted((WORK/'nvdb').glob('fv*.json')))
    data=dict(source='© OpenStreetMap contributors ODbL 1.0 / Kartverket NHM and SSR CC BY 4.0 / Statens vegvesen NVDB',
              roads=roads,destinations=pins)
    staging=OUTPUT.with_suffix('.staging')
    staging.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'),allow_nan=False))
    staging.replace(OUTPUT)
