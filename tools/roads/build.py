from plan import *
from height import dem
from scipy.ndimage import gaussian_filter1d
west=path(start,nearest((-2495,-2926)))
split=next(i for i in range(len(west)) if west[i]!=r[i])
def road(id,chain,w):
 p=np.array([nodes[a] for a,b,k in chain]+[nodes[chain[-1][1]]])
 s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
 k=np.linspace(0,s[-1],math.ceil(s[-1]/2.4)+1)
 q=np.array([gaussian_filter1d(np.interp(k,s,col),1.28,mode='nearest') for col in p.T]).T
 q[0]=p[0];q[-1]=p[-1]
 if id==500:q[0]=[198.2,-800.5]
 indices=np.searchsorted(s[1:],(k[1:]+k[:-1])*.5)
 types=[tags[chain[i][2]] for i in indices]
 flags=np.array([1 if t.get('tunnel')=='yes' else 2 if 'bridge' in t else 0 for t in types])
 refs=[t.get('ref','') .replace(' ','') for t in types]
 y=dem(*q.T);cover=y.round(1).tolist()
 for i in np.where(np.diff(np.r_[0,flags])!=0)[0]:
  if not flags[i]:continue
  j=np.where(np.r_[flags[i:],0]!=flags[i])[0][0]+i
  pad=14 if flags[i]==1 else 3
  a=max(i-pad,0);b=min(j+pad,len(k)-1)
  y[a:b+1]=np.linspace(y[a],y[b],b-a+1)
 y=gaussian_filter1d(np.maximum(2,y),5.2)
 if id==500:y+=np.maximum(0,1-k/70)**2*(20.432-y[0])
 else:y+=np.maximum(0,1-k/65)**2*(roads[0]['ys'][-1]-y[0])
 for _ in range(3):
  for i in range(1,len(y)):y[i]=max(y[i-1]-.135*(k[i]-k[i-1]),min(y[i-1]+.135*(k[i]-k[i-1]),y[i]))
  y=gaussian_filter1d(y,1.1)
 y[0]=20.432 if id==500 else roads[0]['ys'][-1]
 print(id,s[-1],y.min(),y.max(),flags.sum(),q[-1],flush=True)
 return dict(id=id,w=w,kind='primary',ref='570' if id<502 else '571',points=q.round(2).tolist(),ys=y.round(3).tolist(),cover=cover,flags=flags.tolist(),refs=refs)
roads=[road(500,west[:split],6.1)]
roads.append(road(501,west[split:],6.1))
roads.append(road(502,r[split:],6.7))
data=dict(source='© OpenStreetMap contributors · ODbL 1.0 / © Kartverket NHM DTM · CC BY 4.0',roads=roads)
Path('stage.json').write_text(json.dumps(data,separators=(',',':')))
