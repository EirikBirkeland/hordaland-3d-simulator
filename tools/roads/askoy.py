"""Bake Askøy, Ramsøy and Herdla after building the Bergen city graph.

Input work/askoy/roads-full.json is an OpenStreetMap "out geom" extract
of driveable way[highway] in 60.375,4.88,60.625,5.286. Include NVDB Fv562,
Fv563 and local crossing surveys in fv*.json and cache the two adjacent
DTMs first. The original Askøybrua mesh and road IDs stay on the city side.
"""
from collections import defaultdict, Counter
from pathlib import Path
import json
import math
import numpy as np
from island_graph import graph, main_component, snap
from island_grade import grade
from askoy_places import places
from sotra import write, permitted
import sotra_dem
import bergen_city_dem

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT.parents[1]/'work/askoy'
DATA = ROOT/'public/data'
BRIDGE = 745869364


def survey():
    # The island occupies portions of both original road extracts. Walk
    # from the northern abutment, excluding the bridge, to select it once.
    ways=json.loads((WORK/'roads-full.json').read_text())['elements']
    by_node=defaultdict(list)
    for w in ways:
        if w['id']==BRIDGE:
            start=w['nodes'][-1]
            continue
        t=w['tags']
        if not permitted(w) and not (t['highway']=='service' and
                t.get('name') and not t.get('service') and
                t.get('access') not in ('private','customers','no')):
            continue
        if t.get('area')=='yes': continue
        for n in w['nodes']: by_node[n].append(w)
    island={}
    stack=[start]
    while stack:
        for w in by_node.pop(stack.pop(),[]):
            if w['id'] not in island:
                island[w['id']]=w
                stack.extend(w['nodes'])
    return island


def through_streets(island):
    """Skip named individual farm drives while retaining cross streets and quays."""
    ways=island.copy()
    while True:
        counts=Counter(n for w in ways.values() for n in w['nodes'])
        trim=[]
        for wid,w in ways.items():
            t=w['tags']
            if t['highway']!='service' or 'kai' in t.get('name','').lower():
                continue
            if sum(counts[n]>1 for n in w['nodes'])<2:
                trim.append(wid)
        if not trim: return ways.values()
        for wid in trim: del ways[wid]


def sample(x,z):
    y=np.empty(x.shape,float)
    west=x < -8000
    y[west]=sotra_dem.sample(x[west],z[west])
    y[~west]=bergen_city_dem.sample(x[~west],z[~west])
    return y


def build():
    city=json.loads((DATA/'bergen-city.json').read_text())
    bridge=next(w for w in city['roads'] if w['osm']==BRIDGE)
    join=bridge['points'][-1]
    island=survey()
    write(WORK/'ways.json',sorted(island))
    roads=main_component(graph(through_streets(island),400000),join)
    if join not in [p for r in roads for p in (r['points'][0],r['points'][-1])]:
        raise ValueError('Survey no longer meets Askøybrua')
    pins=snap(roads,places())
    grade(roads,sample,anchors=[[*join,bridge['ys'][-1]]],nvdb=sorted(WORK.glob('fv*.json')))
    print(f"{len(island)} connected source ways, {len(roads)} road ribbons, {len(pins)} pins")
    print(round(sum(math.dist(a,b) for r in roads for a,b in zip(r['points'],r['points'][1:]))/1000,1),'km')
    print('Extent:',np.array([p for r in roads for p in r['points']]).min(axis=0))
    print('Bridges:',[(s['name'],round(max(r['ys'][s['start']:s['end']+1]),1))
          for r in roads for s in r.get('structures',()) if s['flag']==2 and s['name']])
    print('Snap distances:',[(p['name'],round(math.hypot(p['x']-q['x'],p['z']-q['z'])))
          for p,q in zip(places(),pins)])
    before=len(city['roads'])
    city['roads']=[r for r in city['roads'] if r['osm'] not in island]
    print('Retired old Bergen overlap:',before-len(city['roads']))
    write(DATA/'askoy.json',dict(source='© OpenStreetMap contributors, ODbL 1.0 / Kartverket NHM and SSR, CC BY 4.0 / Statens vegvesen NVDB',
                             roads=roads,destinations=pins))
    if len(city['roads'])!=before:
        write(DATA/'bergen-city.json',city)


if __name__=='__main__':
    build()
