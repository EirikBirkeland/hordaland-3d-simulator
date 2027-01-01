"""Rebuild the Årstad in-game housing map using the installed Vestland packets.
The OSM IDs, census membership and historical job IDs travel with this tool.
For a new swarm, register each manifest key in bergen-coverage-index.json
under packets as [OSM footprint ID, 1 for detail or 2 for wall and roof].
Queue records are separate from model evidence. Use --queue DIR to refresh them.
"""
import argparse
import gzip
import json
import re
import struct
from pathlib import Path

tools = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--preview', type=Path, default=tools.parent/'public/bergen-preview')
parser.add_argument('--out', type=Path)
parser.add_argument('--queue', type=Path)
args = parser.parse_args()
preview = args.preview
city = preview/'bergen'
out = args.out or preview/'completion.json'
index = json.loads((tools/'bergen-coverage-index.json').read_text())
chart = json.loads((tools/'bergen-neighbourhoods.json').read_text())
scene = (preview/'scene.js').read_text()
manifest = (city/'live.json').read_bytes()
live = json.loads(manifest)['harbourDetail']

def registry(name):
    text = scene.split('var '+name+' = ',1)[1].split(';',1)[0]
    return json.loads(re.sub(r',\s*\]',']',text))

def slots(key):
    path = city/(key+'.bin')
    data = path.read_bytes() if path.exists() else gzip.open(str(path)+'.bin').read()
    pos = 0
    while pos < len(data):
        slot, _, n, count = struct.unpack_from('<4I',data,pos)
        pos += 16+12*n+((3*n+3)&~3)+((6*n+3)&~3)+4*count
        if pos > len(data):
            raise ValueError('Truncated '+key)
        if n and count:
            yield slot

# A site listing only confirms some custom work. A single replacement record
# must cover a roof and a wall before we assign the higher status.
custom = set(index['earlier'])
shell = set()
installed = {s for file in ('facades','kronstad','krohnsminde','lakeart','harbour') for s in slots(file)}
for name in ('sites2','harbourSites','surveySites','addresses'):
    for slot, ids in registry(name):
        if slot in installed:
            custom.update(ids)
for name in ('masks','harbourSpans','surveySpans','replaced'):
    for slot, osm, _, layers, *_ in registry(name):
        if slot in installed:
            custom.add(osm)
            if 'roofs' in layers and ('walls' in layers or 'blind' in layers):
                shell.add(osm)
homes = set(slots('arstad-homes'))
# District packets also supply reviewed building slots. Match against
# their actual geometry instead of treating the OSM catalog as evidence.
reviewed_slots = homes | installed
for key in live:
    if re.fullmatch(r'hsdp[0-9]+x[0-9]+', key):
        reviewed_slots.update(slots('harbour-'+key))
# Individually reviewed built-in BIR, Sammen and legacy residential shells.
for osm, (ids, source) in index.get('reviewedKronstad', {}).items():
    if (ids and set(ids) & reviewed_slots) or (not ids and osm in scene):
        shell.add(int(osm))
for key in live:
    if re.fullmatch(r'hs(ar)?[0-9]+',key):
        homes.update(slots('harbour-'+key))
custom.update(osm for slot,osm in index['homes'].items() if int(slot) in homes)
links = {key:pair for key,pair in index['packets'].items() if str(pair[0]) in index['areas']}
for key in links.keys() & live.keys():
    if not list(slots('harbour-'+key)):
        raise ValueError('Missing geometry for '+key)

def line(points):
    return 'M'+'L'.join(str(round(x))+' '+str(round(y)) for x,y in points)
def footprint(b):
    return ''.join(line(r)+'Z' for r in b['rings'])
chart['links'] = links
chart['houses'] = []
for b in json.load(gzip.open(city/'buildings.json.bin')):
    i = b['id']
    code = index['areas'].get(str(i))
    if code is not None:
        chart['houses'].append([i,code,round(b['x']),round(b['z']),2 if i in shell else int(i in custom),footprint(b)])
if len({r[0] for r in chart['houses']}) != len(index['areas']):
    raise ValueError('Reindex census membership for this building snapshot')

roads = [[],[]]
for way in json.load(gzip.open(city/'ways.json.bin')):
    kind = way['tags'].get('highway','').split('_')[0]
    if kind not in ('trunk','primary','secondary','tertiary','motorway','residential','unclassified','living'):
        continue
    points = way['points']
    if any(-2200<x<3100 and -420<z<5500 for x,z in points):
        roads[int(kind in ('motorway','primary','trunk','secondary'))].append(line(points))
chart['roads'] = [''.join(lines) for lines in roads]
chart['lakes'] = ''.join(line(zip(r[::2],r[1::2]))+'Z' for lake in json.load(open(preview/'data/lakes.json')) for r in lake['rings'])
chart['queue'] = json.loads(out.read_text()).get('queue',{}) if out.exists() else {}
if args.queue:
    q = args.queue
    queue = {}
    for job in json.loads((q/'jobs.json').read_text()):
        i = str(job['index'])
        if (q/'approved'/(i+'.json')).exists():
            continue
        state = 'queued'
        if (q/'active'/i).exists():
            state = 'active'
        if (q/'review'/(i+'.json')).exists() or (q/'details'/(i+'.json')).exists():
            state = 'submitted'
        queue[str(job['id'])] = [job['wave'],job['task'],state]
    chart['queue'] = queue
if manifest != (city/'live.json').read_bytes():
    raise RuntimeError('Live manifest changed during the build. Run the export again.')
tmp = out.with_suffix('.tmp')
tmp.write_text(json.dumps(chart,ensure_ascii=False,separators=(',',':')))
tmp.replace(out)
print(f"{len(chart['houses'])} homes, {len(chart['districts'])} groups, {len(chart['queue'])} in queue")
