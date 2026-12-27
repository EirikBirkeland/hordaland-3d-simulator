"""Compile medium-detail building masses from OSM ways with geometry.
Usage: python3 island_buildings.py OSM_EXTRACTS_DIRECTORY
Use <place>.json, Overpass way[building](bbox);out geom qt; for the boxes
below. The northern snapshot used four merged OSM map extracts in this
same format. The Bergen query filters to the building classes listed here.
Coordinates and building classes © OpenStreetMap contributors, ODbL 1.0.
"""
from pathlib import Path
import sys, json, math, re, struct, base64

# Query bounds for source snapshots in south, west, north, east order.
boxes = dict(osteroy=(60.432,5.437,60.72,5.835),sotra=(60.148,4.82,60.55,5.175),
             bergen=(60.242,5.175,60.465,5.436),north=(60.55,4.725,60.68,4.958),
             askoy=(60.462,4.67,60.708,5.442),nord=(60.704,4.59,60.875,5.49),
             fensfjord=(60.874,4.55,61.024,5.49))
root=Path(__file__).resolve().parents[2]
towns=root/'src/coast/highway/places'
rows = bytearray()
# Avoid placing duplicate houses over the previous village surveys.
seen={row[7] for row in json.loads((root/'public/data/hosteland-houses.json').read_text())['buildings']}
for source in ['austfjord/footprints.js','masfjordnes/town.js']:
    seen.update(map(int,re.findall(r'^\s*\[(\d{6,}),',(towns/source).read_text(),re.M)))
# x, z in metres, dimensions in decimetres, angle in 1/100 radians,
# type with optional storey count, and colour seed.
record=struct.Struct('<iiHHhBB')
bergen_types = set('house apartments semidetached_house terrace residential commercial office industrial warehouse church sports_hall school yes retail hotel hospital university civic public'.split())
for place in boxes:
    file = Path(sys.argv[1]) / (place+'.json')
    if not file.is_file():
        continue
    start = len(rows)
    for way in json.loads(file.read_text())['elements']:
        tags = way.get('tags', {})
        cat = tags.get('building')
        key = way['id']
        if place=='bergen' and cat not in bergen_types:
            continue
        if not cat or key in seen or cat in ('garage','garages','shed','hut','roof','carport','greenhouse'):
            continue
        seen.add(key)
        p = [complex((pt['lon']-5.302267)*54440,(60.808954-pt['lat'])*111420) for pt in way.get('geometry',[]) if pt]
        if len(p)<4 or p[0]!=p[-1]:
            continue
        area = abs(sum((a*b.conjugate()).imag for a,b in zip(p,p[1:])))*.5
        boathouse = cat=='boathouse'
        if area<(23 if boathouse else 42):
            continue
        edge = max((a-b for a,b in zip(p,p[1:])),key=abs)
        axis = edge/abs(edge)
        local = [a*axis.conjugate() for a in p]
        x0,x1 = min(a.real for a in local),max(a.real for a in local)
        z0,z1 = min(a.imag for a in local),max(a.imag for a in local)
        center = complex(x0+x1,z0+z1)*axis*.5
        if -805<center.real<805 and -810<center.imag<1200:
            continue
        w,d = x1-x0,z1-z0
        if d>w:
            w,d,axis = d,w,axis*1j
        fill = math.sqrt(area/(w*d))
        w,d = min(105,w*fill),min(65,d*fill)
        if d<3.2:
            continue
        value = tags.get('building:levels','')
        floors = min(14,int(value)) if value.isdigit() else 0
        if cat in ('commercial','retail','warehouse','industrial','sports_hall','school','hangar'):
            kind=4
        elif cat in ('office','apartments','hotel','hospital','university','civic','public') or floors>=3 or area>350:
            kind=3
        elif boathouse or cat in ('barn','farm_auxiliary','cabin'):
            kind=2
        elif floors==1 or (not floors and area<158 and key%3==0):
            kind=1
        else:
            kind=0
        rows.extend(record.pack(round(center.real),round(center.imag),round(w*10),round(d*10),
                                round(-math.atan2(axis.imag,axis.real)*100),kind+10*floors,key%256))
    print(place,(len(rows)-start)//record.size,flush=True)

target = towns/'islands/outlines.js'
with target.open('w') as f:
    f.write('// Adapted from December 2026 OpenStreetMap footprints © OpenStreetMap contributors, ODbL 1.0. See tools/roads/island_buildings.py.\n')
    f.write("export const outlines='"+base64.b64encode(rows).decode("ascii")+"'\n")
