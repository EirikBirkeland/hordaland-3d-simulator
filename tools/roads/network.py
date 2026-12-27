"""Connected regional motorcycle roads. Run from tools/roads after build.py."""
import collections
import json
import math
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
from regionplan import nodes, net, tags, start, r, places, path, nearest
from height import dem

# OSM roads only. Never connect opposite ferry ramps or bridge a gap by proximity.
# The existing Duesund mesh continues south from start. East of Matre and
# Oppedal we leave out Stordalsvegen, the two Haugsdal roads and Sørsidevegen.
outside = [(start,5342739587), (3664211559,30158356), (3675341954,30160348),
           (30180848,6823868387), (29807532,2797543454)]
ferries = {24254554:'Ytre Oppedal', 269189894:'Rutledal', 297963554:'Sløvåg'}
# The separate ferry landing models provide the short steel linkspans.
# The DTM also samples steep terrain behind the narrow ferry aprons.
aprons = {3686712026:3., 3721555481:1.6, 3721555473:2., 4749972533:1.6}
ends = {**ferries, 4337561343:'Byrknes', 974516064:'Mjømna', 4336019738:'Skjerjehamn',
        4335866115:'Brandanger', 4035712408:'Skipavik', 3378432692:'Mjåneset'}
villages = ['Dalsøyra','Eivindvik','Dingja','Brekke','Leversund','Nordgulen','Takle',
            'Instefjord','Austgulen','Kringla','Ånneland','Sleire','Risnes','Haugsvær','Eikemo']

def connected_chains():
    g = collections.defaultdict(dict)
    for a,edges in net.items():
        for b,_,w in edges:
            g[a][b] = g[b][a] = w
    for a,b in outside:
        del g[a][b],g[b][a]
    seen = set()
    queue = [start]
    while queue:
        a = queue.pop()
        if a in seen: continue
        seen.add(a)
        queue.extend(g[a])
    assert set(ends) <= seen
    # Subtract the actual OSM edges used in build.py, retaining junctions.
    trunk = set(path(start,nearest((-2495,-2926))) + r)
    anchors = {b for a,b,w in trunk} | {start}
    for a,b,w in trunk:
        assert g[a][b] == w
        del g[a][b],g[b][a]
    stops = {a for a in seen if len(g[a]) != 2} | anchors
    used = set()
    chains = []
    for a in sorted(stops):
        for b in sorted(g[a]):
            if (a,b) in used: continue
            i,j = a,b
            chain = []
            while True:
                used.update(((i,j),(j,i)))
                chain.append((i,j,g[i][j]))
                if j in stops: break
                i,j = j,next(c for c in g[j] if c!=i)
            chains.append(chain)
    assert len(used) == sum(len(g[a]) for a in seen)
    return anchors,chains

def sample(chain, coords):
    p = np.array([coords[chain[0][0]],*[coords[b] for a,b,w in chain]])
    s = np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    step = 2.5 if s[-1]<150 else 5.2
    k = np.linspace(0,s[-1],math.ceil(s[-1]/step)+1)
    q = np.array([gaussian_filter1d(np.interp(k,s,col),3.7/step,mode='nearest') for col in p.T]).T
    q[[0,-1]] = p[[0,-1]]
    idx = np.searchsorted(s[1:],(k[1:]+k[:-1])*.5)
    types = [tags[chain[i][2]] for i in idx]
    flags = np.array([1 if t.get('tunnel')=='yes' else 2 if 'bridge' in t else 0 for t in types])
    # Keep short mapped bridges even if both abutments fall between samples.
    for i,(a,b,w) in enumerate(chain):
        if 'bridge' in tags[w] and i not in idx:
            j = np.searchsorted(k,(s[i]+s[i+1])/2)-1
            flags[max(0,j)] = 2
    if chain[0][0] in ferries or chain[-1][1] in ferries:
        flags[:] = 0
    refs = [t.get('ref','').replace(' ','') for t in types]
    ref = collections.Counter(refs).most_common(1)[0][0]
    kind = collections.Counter(t['highway'] for t in types).most_common(1)[0][0]
    width = dict(trunk=7.1,primary=6.1,secondary=5.6,tertiary=5.0)[kind]
    if all(t.get('oneway')=='yes' for t in types): width = 4.1
    road = dict(kind=kind,ref=ref,w=width,points=q.round(2).tolist(),refs=refs,flags=flags.tolist())
    return road,k,q,types,flags

def profile(chain,sample,heights,cover):
    road,k,q,types,flags = sample
    a,b = chain[0][0],chain[-1][1]
    road['cover'] = cover.round(1).tolist()
    y = np.maximum(2,cover)
    step = k[1]
    for i in np.flatnonzero(np.diff(np.r_[0,flags])):
        if not flags[i]: continue
        j = np.flatnonzero(np.r_[flags[i:],0]!=flags[i])[0]+i
        pad = round((35 if flags[i]==1 else 10)/step)
        lo,hi = max(0,i-pad),min(j+pad,len(y)-1)
        y[lo:hi+1] = np.linspace(y[lo],y[hi],hi-lo+1)
        # DTM sees water below a bridge. Respect OSM nautical clearances,
        # allow for the deck and ease approach grades outside each abutment.
        clearance = types[i].get('seamark:bridge:clearance_height')
        if clearance:
            center = float(clearance)+3
            crown = (k[i]+k[j])/2
            if types[i].get('name')=='Mjømnesundbrua':
                # The navigation span is west of centre on this crossing.
                crown += np.sign(q[i,0]-q[j,0])*.16*(k[j]-k[i])
            x = np.abs(k-crown)
            arch = types[i].get('bridge:structure')=='arch'
            run = np.maximum(0,x-((k[j]-k[i])*.4 if arch else 0))
            target = center - .075*(np.hypot(run,42)-42)
            y = np.maximum(y,target)
    y = gaussian_filter1d(y,14/step)
    # Endpoints shared by arbitrarily oriented branches must have identical y.
    for v,d,i in [(a,k,0),(b,k[-1]-k,-1)]:
        y += np.maximum(0,1-d/min(75,k[-1]))**2 * (heights[v]-y[i])
    # Blend cut and fill symmetrically by averaging upper and lower envelopes.
    # Constrain both to the endpoints before smoothing any sharp bends.
    d = np.r_[0,np.cumsum(np.linalg.norm(np.diff(q.round(2),axis=0),axis=1))]
    m = d * max(.112,abs(heights[a]-heights[b])/d[-1])
    def lower(u):
        return np.minimum(np.minimum.accumulate(u-m)+m,
                          np.minimum.accumulate((u+m)[::-1])[::-1]-m)
    y = (lower(y)-lower(-y))/2
    low = np.maximum(heights[a]-m, heights[b]-(m[-1]-m))
    high = np.minimum(heights[a]+m, heights[b]+(m[-1]-m))
    for _ in range(3):
        y = np.clip(gaussian_filter1d(y,5/step,mode='nearest'),low,high)
    # Ease down to the apron for the final 30 metres at the ferry terminals.
    if a in ferries or b in ferries:
        along = d if a in ferries else d[-1]-d
        blend = np.clip((along-30)/max(1,d[-1]-30),0,1)
        y = 1.6 + (max(heights[a],heights[b])-1.6)*blend**2*(3-2*blend)
    road['ys'] = y.round(3).tolist()
    return road

def validate(roads,destinations):
    """The rider and route map both rely on exact coordinate matches."""
    graph = collections.defaultdict(set)
    heights = {}
    for road in roads:
        points = list(map(tuple,road['points']))
        assert len(points)==len(road['ys'])==len(road['cover'])
        assert len(points)-1==len(road['refs'])==len(road['flags'])
        for point,y in zip(points,road['ys']):
            assert heights.setdefault(point,y)==y, (road['id'],point)
        for a,b in zip(points,points[1:]):
            assert a!=b and b not in graph[a], (road['id'],a,b)
            graph[a].add(b)
            graph[b].add(a)
    origin = tuple(roads[0]['points'][0])
    seen = set()
    queue = [origin]
    while queue:
        a = queue.pop()
        if a in seen: continue
        seen.add(a)
        queue.extend(graph[a])
    assert seen==set(graph)
    assert all((d['x'],d['z']) in seen for d in destinations)
    for p,adjacent in graph.items():
        if len(adjacent)==1 and p!=origin:
            # A cropped branch must never end in the middle of an OSM road.
            v = nearest(p)
            assert len(net[v])==1 and math.dist(nodes[v],p)<.01, (v,p)

def build():
    anchors,chains = connected_chains()
    existing = json.loads(Path('stage.json').read_text())['roads']
    assert [rd['id'] for rd in existing]==[500,501,502]
    xy = np.vstack([rd['points'] for rd in existing])
    ys = np.concatenate([rd['ys'] for rd in existing])
    tree = cKDTree(xy)
    coords = nodes.copy()
    endpoints = sorted({c[0][0] for c in chains}|{c[-1][1] for c in chains})
    heights = dict(zip(endpoints,np.maximum(2,dem(*np.array([nodes[v] for v in endpoints]).T))))
    for v in endpoints:
        if v in anchors:
            d,i = tree.query(nodes[v])
            assert d<4
            coords[v],heights[v] = xy[i],ys[i]
        if v in ferries: heights[v] = 1.6
    heights.update(aprons)
    samples = [sample(c,coords) for c in chains]
    cover = dem(*np.vstack([s[2] for s in samples]).T)
    roads = []
    for i,(c,s) in enumerate(zip(chains,samples)):
        n = len(s[1])
        road = profile(c,s,heights,cover[:n])
        cover = cover[n:]
        road['id'] = 600+i
        roads.append(road)
    allxy = np.vstack([xy,*[rd['points'] for rd in roads]])
    tree = cKDTree(allxy)
    def destination(name,point):
        d,i = tree.query(point)
        print(name,round(d),allxy[i])
        x,z = allxy[i]
        return dict(name=name,x=x,z=z)
    destinations = [destination(name,nodes[v]) for v,name in ends.items()]
    destinations += [destination(name,places[name]) for name in villages]
    validate(existing+roads,destinations)
    print(len(roads),'additional roads',sum(len(rd['points']) for rd in roads),'points',
          round(sum(s[1][-1] for s in samples)/1000,1),'km')
    Path('additions.json').write_text(json.dumps(dict(roads=roads,destinations=destinations),
                                                separators=(',',':'),ensure_ascii=False,allow_nan=False))

if __name__=='__main__': build()
