"""Bake the Osterøy graph and the mainland approach via Arna, Dale and Stamnes.

Input snapshots are OpenStreetMap ways, © OpenStreetMap contributors under ODbL.
Run after fetching the two Kartverket NHM terrain caches. Use the same western
anchor positions as Bergen for both entrances near Arna.
"""
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np

import bergen_city_dem
import osteroy_dem
from island_graph import graph, local, main_component, snap
from island_grade import grade

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1]/'public/data'
JOINS = {15391617,15409442}
EAST = {3246513,3697802}
BRIDGES = {414427211,184279821}

def survey(work):
    sources = [work/'osteroy-complete.json',work/'osteroy-extras.json']
    ways = {}
    for src in sources:
        if not src.exists():continue
        for w in json.loads(src.read_text())['elements']:
            if w['type']!='way':continue
            if w['tags']['highway'] in ('track','service'):
                # Include through lanes, with public access and a useful
                # length. Private drives and parking spurs are omitted.
                t=w['tags']
                if t.get('service') in ('slipway','parking_aisle','driveway'):continue
                if not (t.get('name') or t.get('ref') or len(w['nodes'])>=12):continue
                if any(g['lon']<5.506 and g['lat']<60.454 for g in w['geometry']):continue
            ways[w['id']] = w
    # Follow connectivity instead of a box around the island. This excludes
    # unrelated coastal roads across the fjord. Cut only at the western joins.
    members = defaultdict(list)
    for w in ways.values():
        if w['id'] not in EAST and JOINS.intersection(w['nodes']):continue
        for n in w['nodes']:members[n].append(w)
    chosen = {}
    pending = [4155736706]
    while pending:
        for w in members[pending.pop()]:
            if w['id'] in chosen:continue
            chosen[w['id']]=w
            pending.extend(w['nodes'])
    clipped = []
    end = set()
    for w in sorted(chosen.values(),key=lambda w:w['id']):
        t=w['tags']
        if t.get('highway')=='track':t['highway']='service'
        if w['id'] in (258971960,258971962,339318802):t['name']='Osterøybrua rampe'
        # End remote mainland branches at the raster perimeter. Never draw
        # a chord to rejoin two road ends that go beyond the surveyed region.
        chunk=[]
        for n,p in zip(w['nodes'],w['geometry']):
            x,z=local(p['lat'],p['lon'])
            if n in JOINS:end.add((x,z))
            if 10440<=z<=47000 and x<29850:
                chunk.append(p)
            else:
                if len(chunk)>1:clipped.append(dict(w,geometry=chunk))
                chunk=[]
        if len(chunk)>1:clipped.append(dict(w,geometry=chunk))
    assert len(end)==2 and BRIDGES<=chosen.keys()
    # Keep just the geometry and classification consumed by the compiler.
    extract=dict(source='© OpenStreetMap contributors, ODbL 1.0, 2026-12-27',
                 elements=[{k:w[k] for k in ['id','geometry','type','tags']} for w in clipped])
    (HERE/'osteroy-roads.json').write_text(json.dumps(extract,separators=(',',':'),ensure_ascii=False))


def load():
    extract=json.loads((HERE/'osteroy-roads.json').read_text())
    roads=main_component(graph(extract['elements'],100000),[12600,42300])
    # The E16 on-ramp divides the suspension deck from its short approach.
    # Treat only the main cable span as the navigation-clearance reference.
    for r in roads:
        for s in r.get('structures',()):
            if s['name']=='Osterøybrua' and s['end']-s['start']<50:
                s.update(name='Osterøybrua rampe',clearance=0)
    return roads

def sample(x,z):
    y=osteroy_dem.sample(np.c_[x,z])
    west=x<9500
    y[west]=bergen_city_dem.sample(x[west],z[west])
    return y

def profiles(work):
    # Keep a compact record of the 3D main-road measurements, omitting
    # the NVDB administrative, lane-level and side-facility metadata.
    import re
    for path in sorted((work/'osteroy-nvdb').glob('FV*.json')):
        rows=[]
        for row in json.loads(path.read_text())['objekter']:
            key=row.get('vegsystemreferanse',{}).get('kortform','')
            geom=row['geometri']
            if not re.fullmatch(r'FV(\d+) S\d+D1 m\d+-\d+',key):continue
            if geom['temakode'] not in (7001,7011,7012):continue
            if not geom['wkt'].startswith('LINESTRING Z ('):continue
            rows.append(dict(vegsystemreferanse=dict(kortform=key),
                             geometri=dict(wkt=geom['wkt'],temakode=geom['temakode'])))
        data=dict(source='Statens vegvesen, NVDB, NLOD 2.0, 2026-12-27',
                  url='https://nvdbapiles.atlas.vegvesen.no/vegnett/api/v4/veglenkesekvenser/segmentert?srid=4326&vegsystemreferanse='+path.stem,
                  objekter=rows)
        if rows:(HERE/('osteroy-'+path.name)).write_text(json.dumps(data,separators=(',',':')))


def compile():
    roads=load()
    anchors=[[9084.16,43591.62,15.04],[9243.55,40721.92,26.957]]
    print('Arna anchors',anchors)
    grade(roads,sample,anchors,nvdb=sorted(HERE.glob('osteroy-FV*.json')))
    places=json.loads((HERE/'osteroy-places.json').read_text())
    names=[p for p in places if p['name'] not in ('Ytre Arna','Indre Arna','Garnes')]
    pins=[]
    for place,pin in zip(names,snap(roads,names)):
        distance=math.hypot(place['x']-pin['x'],place['z']-pin['z'])
        if distance>400:print('Distant pin',place['name'],round(distance))
        if distance<=900:pins.append(pin)
    info=dict(source='© OpenStreetMap contributors, ODbL 1.0, 2026-12-27. Terrain © Kartverket CC BY 4.0. Profiles via Statens vegvesen NVDB, NLOD 2.0.',
              roads=roads,destinations=pins)
    target=OUT/'osteroy.json'
    temp=target.with_suffix('.tmp')
    temp.write_text(json.dumps(info,ensure_ascii=False,separators=(',',':')))
    temp.replace(target)
    lengths=[sum(math.dist(a,b) for r in roads for a,b,f in zip(r['points'],r['points'][1:],r['flags']) if f==flag)/1000 for flag in (0,1,2)]
    print(len(roads),'roads,',len(pins),'destinations.',np.round(lengths,2),'km surface, tunnel, bridge')
    for r in roads:
        for s in r.get('structures',[]):
            if s['clearance']>20:print(s,r['id'])

if __name__=='__main__':
    if len(sys.argv)>1:
        survey(Path(sys.argv[1]))
        profiles(Path(sys.argv[1]))
    compile()
