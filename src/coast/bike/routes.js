// Survey polylines share centimetre-rounded vertices, including junctions
// along a way. Crossing lines without a common vertex remain grade separated.
export function routes(segments,targets,point,nearestVertex){
 const nodes=new Map()
 // The extended survey spans over 100 km north to south. Reserve 24
 // bits (167.77 km) for Z so faraway villages cannot share a junction.
 const vertexKey=(x,z)=>Math.round(x*100)*16777216+Math.round(z*100)
 const vertex=(x,z)=>{
  const key=vertexKey(x,z)
  let id=nodes.get(key)
  if(id===undefined){id=nodes.size;nodes.set(key,id)}
  return id
 }
 const main=segments.filter(s=>s.s!==null)
 for(const seg of main){
  seg.a=vertex(seg.x,seg.z)
  seg.b=vertex(seg.x+seg.dx*seg.len,seg.z+seg.dz*seg.len)
 }
 // Store incident segment IDs in one packed array. The vast majority of
 // the island survey vertices only join two consecutive road chords.
 const offset=new Uint32Array(nodes.size+1),links=new Uint32Array(main.length*2)
 for(const {a,b} of main){offset[a]++;offset[b]++}
 for(let i=1;i<offset.length;i++)offset[i]+=offset[i-1]
 for(let i=main.length-1;i>=0;i--){
  const {a,b}=main[i]
  links[--offset[a]]=i
  links[--offset[b]]=i
 }
 const deadEnd=node=>offset[node+1]-offset[node]===1
 const goals=new Map(),gates=[],islands=new Map()
 const north={node:main[0].a,margin:13}
 const south={node:main.find(s=>s.id===443)?.a,margin:13,south:true}
 const host=main.findLast(s=>s.id===501)??main.filter(s=>s.id<500&&!s.south).at(-1)
 const matre=main.findLast(s=>s.id===502)
 const romarheim=main.findLast(s=>s.id===661)
 const bergen=main.findLast(s=>s.id===662)
 if(host)goals.set('Hosteland',{node:host.b,margin:14})
 if(matre)goals.set('Matre',{node:matre.b,margin:14})
 if(romarheim)goals.set('Romarheim',{node:romarheim.b,margin:14})
 if(bergen)goals.set('Bergen',{node:bergen.b,margin:14})
 for(const id of [441,442]){
  const end=main.findLast(s=>s.id===id)
  // A work barrier only closes an unfinished road. Fv570 now continues
  // at the last Hope vertex, while the Andvikvegen works remain.
  if(end&&deadEnd(end.b))gates.push({x:end.x+end.dx*end.len,z:end.z+end.dz*end.len,dx:-end.dx,dz:-end.dz,width:end.width1})
 }
 let southDefault
 for(const {name,x,z,way,isolated} of targets){
  if(goals.has(name))continue
  // Use the contact grid for landmarks offset from the pavement.
  const node=nodes.get(vertexKey(x,z))??nearestVertex(x,z)
  let segment=main[links[offset[node]]]
  if(way!=null)for(let j=offset[node];j<offset[node+1];j++){
   const candidate=main[links[j]]
   if(candidate.id===way){segment=candidate;break}
  }
  const landing=['Ytre Oppedal','Rutledal','Sløvåg'].includes(name)
  if(landing){
   const sign=segment.a===node?1:-1
   gates.push({x,z,dx:sign*segment.dx,dz:sign*segment.dz,width:sign>0?segment.width0:segment.width1})
  }
  const closure=(segment.id===441||segment.id===442)&&node===segment.b&&deadEnd(node)
  if(segment.south&&!southDefault)southDefault=name
  // At split carriageways or an overpass the nearest road in plan can
  // be the wrong one. Keep the survey's signed approach for spawning.
  const start=way===segment.id?{seg:segment,t:segment.a===node?0:segment.len,
   offset:0,heading:Math.atan2(segment.dx,-segment.dz)}:null
  goals.set(name,{node,margin:landing||closure?2:0,south:segment.south,start})
  if(isolated&&!islands.has(node)){
   // Follow only actual pavement. A click between pins anywhere on a
   // ferry island should select that island's network, even off-road.
   const island={name:isolated,home:name},stack=[node]
   islands.set(node,island)
   while(stack.length){
    const here=stack.pop()
    for(let j=offset[here];j<offset[here+1];j++){
     const {a,b}=main[links[j]],there=a===here?b:a
     if(!islands.has(there)){islands.set(there,island);stack.push(there)}
    }
   }
  }
 }
 for(const [name,goal] of goals){
  const island=islands.get(goal.node)
  if(!island)continue
  goal.island=island
  if(!island.away&&goals.get(island.home).node!==goal.node)island.away=name
 }
 // Reverse Dijkstra stops once both ends of the rider's current segment
 // are settled. Deviating from the route continues the same search.
 // The indexed min-heap lets dense street grids update a node in place
 // without scanning the entire frontier or accumulating stale entries.
 const dist=new Float64Array(nodes.size),next=new Array(nodes.size)
 const heap=new Uint32Array(nodes.size+1),slot=new Int32Array(nodes.size)
 let cached,count=0
 function enqueue(node){
  let i=slot[node]||++count
  while(i>1){
   const parent=heap[i>>1]
   if(dist[parent]<=dist[node])break
   heap[i]=parent;slot[parent]=i
   i>>=1
  }
  heap[i]=node;slot[node]=i
 }
 function pop(){
  const here=heap[1],last=heap[count--]
  slot[here]=-1
  if(!count)return here
  let i=1
  while(2*i<=count){
   let child=2*i
   if(child<count&&dist[heap[child+1]]<dist[heap[child]])child++
   if(dist[last]<=dist[heap[child]])break
   heap[i]=heap[child];slot[heap[i]]=i
   i=child
  }
  heap[i]=last;slot[last]=i
  return here
 }
 function solve(target,a,b=a){
  if(cached!==target){
   cached=target
   count=0;slot.fill(0);dist.fill(Infinity)
   dist[target.node]=0;next[target.node]=null
   enqueue(target.node)
  }
  while(count&&(slot[a]!==-1||slot[b]!==-1)){
   const here=pop()
   for(let i=offset[here];i<offset[here+1];i++){
    const seg=main[links[i]]
    const there=seg.a===here?seg.b:seg.a,alt=dist[here]+seg.len
    if(alt>=dist[there])continue
    dist[there]=alt;next[there]=seg
    enqueue(there)
   }
  }
 }
 // Only offer the quays as through-road destinations when there is
 // pavement between them. The ferry is never an edge in this graph.
 if(south.node!=null&&bergen){
  solve(south,bergen.b,north.node)
  if(Number.isFinite(dist[bergen.b])&&Number.isFinite(dist[north.node])){
   southDefault='Bergen'
   goals.set('Masfjordnes',south)
   goals.set('Duesund',north)
  }
 }
 function plan(name,pos,returning=false,fromSouth){
  const target=goals.get(name)
  // The return quay belongs to the ride, even after crossing the E39
  // junction. A pin-only request for a quay starts at the other one.
  const departure=target===north?south:target===south?north:target
  const island=islands.get(pos?.seg.a)
  const home=island?goals.get(island.home):(fromSouth??pos?.seg.south??departure?.south)?south:north
  const goal=returning?home:target
  if(goal?.node==null||islands.get(goal.node)!==island)return null
  solve(goal,pos?.seg.a??home.node,pos?.seg.b)
  let node=home.node
  const path=[],points=[],index=new Map()
  let length=0
  const add=(seg,reverse)=>{
   const item={seg,reverse,s:length}
   index.set(seg,item)
   path.push(item)
   length+=seg.len
   points.push(reverse?[seg.x+seg.dx*seg.len,seg.z+seg.dz*seg.len]:[seg.x,seg.z])
   node=reverse?seg.a:seg.b
  }
  if(pos){
   const {seg,t}=pos
   if(!Number.isFinite(dist[seg.a]))return null
   // At a vertex both costs can tie. Travel toward the nearer end of
   // the shortest-path tree to avoid duplicating this segment.
   const diff=t+dist[seg.a]-(seg.len-t+dist[seg.b])
   add(seg,Math.abs(diff)<1e-6?dist[seg.a]<dist[seg.b]:diff<0)
  }
  if(!Number.isFinite(dist[node]))return null
  while(next[node])add(next[node],next[node].b===node)
  if(!path.length)return null
  const last=path.at(-1)
  const edge=last.seg
  points.push(last.reverse?[edge.x,edge.z]:[edge.x+edge.dx*edge.len,edge.z+edge.dz*edge.len])
  function at(s){
   s=Math.max(0,Math.min(s,length))
   let i=0,j=path.length
   while(i+1<j){
    const mid=(i+j)>>1
    if(path[mid].s>s)j=mid
    else i=mid
   }
   const {seg,reverse,s:start}=path[i]
   return point(seg,reverse?seg.len-s+start:s-start,0)
  }
  function sample(s,offset=0){
   const p=at(s),a=at(s-3),b=at(s+3),heading=Math.atan2(b.x-a.x,a.z-b.z)
   p.x+=(a.x+b.x-2*p.x)*.19+Math.cos(heading)*offset
   p.z+=(a.z+b.z-2*p.z)*.19+Math.sin(heading)*offset
   p.heading=heading
   return p
  }
  function locate(p){
   const item=index.get(p.seg)
   if(!item)return null
   const sign=item.reverse?-1:1
   return {u:item.s+(item.reverse?p.seg.len-p.t:p.t),offset:p.offset*sign,heading:p.heading+(sign<0?Math.PI:0)}
  }
  return {sample,locate,points,name,origin:pos,returning,length,end:Math.max(0,length-goal.margin)}
 }
 return {plan,goals,gates,southDefault,islands}
}
