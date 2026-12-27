import json,numpy as np,math,heapq,collections
from pathlib import Path
from pyproj import Transformer
from shapely.geometry import LineString,Point
toUTM=Transformer.from_crs(4326,25833,always_xy=True)
def local(p):return ((p['lon']-5.302267)*54440,(60.808954-p['lat'])*111420)
def geo(x,z):return (x/54440+5.302267,60.808954-z/111420)
nodes={};net=collections.defaultdict(list);tags={};places={}
for e in json.load(open("region.json"))["elements"]:
 t=e['tags']
 if e['type']=='node':
  places[t.get('name','?')]=local(e)
  continue
 tags[e['id']]=t
 nodes.update(zip(e['nodes'],map(local,e['geometry'])))
 for u,v in zip(e['nodes'],e['nodes'][1:]):
  d=math.dist(nodes[u],nodes[v])
  if t.get('oneway')!='-1':net[u].append((v,d,e['id']))
  if t.get('oneway')!='yes':net[v].append((u,d,e['id']))
def nearest(p):return min(nodes,key=lambda i:math.dist(nodes[i],p))
def path(u,v):
 q=[(0,u)];dist={u:0};pr={}
 while q:
  d,i=heapq.heappop(q)
  if i==v:break
  if dist[i]<d:continue
  for j,l,w in net[i]:
   if dist.get(j,1e10)>d+l:
    dist[j]=d+l;pr[j]=(i,w)
    heapq.heappush(q,(d+l,j))
 r=[]
 while v!=u:
  i,w=pr[v];r.append((i,v,w));v=i
 return r[::-1]
start=nearest((198.2,-800.5));finish=nearest(places['Matre'])
r=path(start,finish)
pts=np.array([nodes[u] for u,v,w in r]+[nodes[finish]])
line=LineString(pts)
if __name__=='__main__':
 print('coords',pts[0],pts[-1],line.length,line.bounds)
 print('places',sorted((round(line.project(Point(p))),i,round(line.distance(Point(p)))) for i,p in places.items() if line.distance(Point(p))<900))
 d=0;prev=''
 for a,b,w in r:
  t=tags[w];desc=' '.join([t.get('ref',''),t.get('name',''),t.get('tunnel',''),t.get('bridge',''),t.get('maxspeed','')])
  if desc!=prev:print(round(d),w,desc)
  d+=math.dist(nodes[a],nodes[b]);prev=desc
