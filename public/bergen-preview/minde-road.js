// Bergen road bake. Repair the source triangles once, before the district builds
// its contacts, asphalt and markings. Coordinates are in metres, +z south.
export function repairMinde(T, scene, names, layers, ground, asphalt, meta, heights) {
  const layer = name => layers[names.indexOf(name)]
  const [road, normals] = layer('roads')
  const [bridge, , colors] = layer('bridges')
  const [paint] = layer('markings')
  // These offsets refer to this specific bake. Fail closed if the city is rebuilt.
  if (road.length !== 531620*9 || bridge.length !== 121232*9 || paint.length !== 294078*9 ||
      Math.abs(bridge[0]+266.274)>.01 || Math.abs(road[63453*18]+239.31)>.01 ||
      Math.abs(road[7001*18]+223.53)>.01 || Math.abs(road[42305*18]+183.82)>.02 ||
      ![0,58264,80788,76962,44258].every(k=>colors[(k+8)*9]===13)) return {contacts:bridge, lowerRoad:()=>null}

  const mix = (x,y,t) => x+(y-x)*t
  const lerp = (a,b,t) => a.map((v,i)=>mix(v,b[i],t))
  const up = ([x,y,z],h) => [x,y+h,z]
  const read = (p,k) => [p[k],p[k+1],p[k+2]]
  const distance = (a,b) => Math.hypot(b[0]-a[0],b[2]-a[2])
  const smooth = (a,b,v) => {
    const t = Math.max(0,Math.min(1,(v-a)/(b-a)))
    return t*t*(3-2*t)
  }
  const centre = [], island = [], surface = [], walls = [], lines = [], uv = []
  function face(p,a,b,c,d) { p.push(...a,...b,...c,...a,...c,...d) }
  function finish(p,name,params) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    if (p===surface) geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo,new T.MeshStandardMaterial({ side:T.DoubleSide, ...params }))
    mesh.name = 'Fjøsangerveien · '+name
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  function pave(a,b,c,d,s,t,laneCount=1,dy=.018) {
    face(surface,up(a,dy),up(b,dy),up(c,dy),up(d,dy))
    const u=laneCount, v=s/7.5, w=t/7.5
    uv.push(0,v,u,v,u,w,0,v,u,w,0,w)
  }
  function edge(a,b,c,d,inset=.35,target=lines) {
    const at = (p,q,i) => up(lerp(p,q,i/distance(p,q)),.041)
    face(target,at(a,b,inset),at(a,b,inset+.14),at(d,c,inset+.14),at(d,c,inset))
  }
  function retain(a,b,depth=Infinity) {
    const bottom = ([x,y,z]) => [x,Math.max(y-depth,Math.min(y-.08,ground(x,z)-.16)),z]
    face(walls,a,b,bottom(b),bottom(a))
  }

  // Follow the former pavement for existing paint only. Reject unrelated
  // overpasses by matching each stripe to the old surface in three dimensions.
  const stripes = new Map()
  const cell = (x,z) => Math.floor(x/8)*2048+Math.floor(z/8)
  for(let k=0;k<paint.length;k+=9) {
    const x=paint[k], z=paint[k+2]
    if (x < -340 || x > -130 || z < -325 || z > 2650) continue
    const key=cell(x,z)
    if(!stripes.has(key)) stripes.set(key,[])
    stripes.get(key).push(k)
  }
  const matches = new Map()
  function matchPaint(k,a,b,c,d) {
    const p=read(road,k), q=read(road,k+3), r=read(road,k+6), l=read(road,k+15)
    const o=lerp(p,q,.5), end=lerp(l,r,.5), w=distance(p,q), len=distance(o,end)
    const key=cell(o[0],o[2])
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++) {
      const candidates=stripes.get(key+2048*i+j)
      if(!candidates) continue
      for(const h of candidates) {
        const coords = off => {
          const x=paint[off]-o[0], z=paint[off+2]-o[2]
          return [.5+(x*(q[0]-p[0])+z*(q[2]-p[2]))/(w*w),
            (x*(end[0]-o[0])+z*(end[2]-o[2]))/(len*len)]
        }
        const [u,v]=coords(h)
        if(u<0 || u>1 || v<-.1 || v>1.1) continue
        const y=mix(mix(p[1],q[1],u),mix(l[1],r[1],u),v)
        const diff=Math.abs(paint[h+1]-y-.035)
        if(diff>.12) continue
        const values=[]
        let valid=true
        for(let off=h;off<h+9;off+=3) {
          const [s,t]=coords(off)
          if(s<-.01 || s>1.01 || t<-.12 || t>1.12) { valid=false; break }
          values.push(...up(lerp(lerp(a,b,s),lerp(d,c,s),t),.045))
        }
        if(valid && (!matches.has(h) || diff<matches.get(h).diff)) matches.set(h,{values,diff})
      }
    }
  }

  function writeRoad(k,a,b,c,d) {
    road.set([...a,...b,...c,...a,...c,...d],k)
    for(let j=k;j<k+18;j+=9) {
      const one=new T.Vector3().fromArray(road,j)
      const normal=new T.Vector3().fromArray(road,j+3).sub(one)
        .cross(new T.Vector3().fromArray(road,j+6).sub(one)).normalize().multiplyScalar(127).round()
      for(let off=j;off<j+9;off+=3) normal.toArray(normals,off)
    }
  }

  // A section shares its two edges with the next section, including at
  // curved joins. Sample across the entire carriageway, not just the verges.
  function grade(ranges,options={}) {
    const {loop=false,weight=()=>1, minimum=()=>-Infinity, run=.05, texture=false, stripe=false}=options
    const indices=[]
    for(const [first,end] of ranges) for(let i=first;i<end;i++) indices.push(i*18)
    const sections=indices.map(k=>[read(road,k),read(road,k+3)])
    sections.push([read(road,indices.at(-1)+15),read(road,indices.at(-1)+6)])
    const last=indices.length
    const mid=sections.map(([p,q])=>lerp(p,q,.5))
    let s=0
    const nodes=sections.map(([p,q],i)=>{
      const [x,,z]=mid[i], w=distance(p,q)
      if(i) s+=distance(mid[i-1],mid[i])
      const prev=mid[i-1]??(loop?mid[last-1]:mid[i])
      const next=mid[i+1]??(loop?mid[1]:mid[i])
      const scale=w/2/distance(prev,next)
      const dx=(prev[2]-next[2])*scale, dz=(next[0]-prev[0])*scale
      const a=[x-dx,p[1],z-dz], b=[x+dx,q[1],z+dz]
      let y=minimum(z,s)
      for(let j=0;j<=12;j++) y=Math.max(y,ground(mix(a[0],b[0],j/12),mix(a[2],b[2],j/12))+.105)
      return {a,b,y,s,w,z}
    })
    // Propagate the minimum profile both ways to limit abrupt changes of slope.
    for(const dir of [1,-1]) for(let i=dir===1?1:last-1;i>=0 && i<=last;i+=dir) {
      const n=nodes[i], m=nodes[i-dir]
      n.y=Math.max(n.y,m.y-run*Math.abs(m.s-n.s))
    }
    nodes.forEach((n,i)=>{
      const get=j=>nodes[Math.max(0,Math.min(last,j))].y
      const y=(get(i-2)+2*get(i-1)+3*n.y+2*get(i+1)+get(i+2))/9
      const h=options.level?.(n.z,n.s,s,y)??y
      const f=weight(n.z,n.s,s)
      n.a[1]=mix(n.a[1],h+.018,f)
      n.b[1]=mix(n.b[1],h-.018,f)
    })
    if(options.slip) for(const n of nodes) {
      const [,x,,w]=section(n.z)
      const t=smooth(2341,2360,n.z)*smooth(2626,2608,n.z)
      n.a=lerp(n.a,[x+options.slip*w,n.a[1],n.z],t)
    }
    // Share the actual joint across both lanes, even on skewed abutments.
    function joint(i,step,ends) {
      if(!ends) return
      // Ease the change of width into the adjoining section. A sudden
      // width change here also leaves a kink in the white shoulder lines.
      const start=nodes[i], delta=distance(...ends)-distance(start.a,start.b)
      start.a=ends[0]; start.b=ends[1]
      for(let j=i+step;j>0 && j<last;j+=step) {
        const n=nodes[j], w=distance(n.a,n.b)
        const t=smooth(10,0,Math.abs(n.s-start.s))*delta/(2*w)
        if(!t) break
        const {a,b}=n
        n.a=lerp(a,b,-t); n.b=lerp(b,a,-t)
      }
    }
    joint(0,1,options.entry)
    joint(last,-1,options.exit)
    if(loop) nodes[last]=nodes[0]
    indices.forEach((k,i)=>{
      const {a,b,s}=nodes[i], {a:d,b:c,s:t}=nodes[i+1]
      matchPaint(k,a,b,c,d)
      writeRoad(k,a,b,c,d)
      const skirt=loop ? .45 : Infinity
      if(options.slip) {
        const side=options.slip, left=v=>{
          const [,x,y,w]=section(v[2])
          return [x+w*side,y-.12,v[2]]
        }
        const base=left(a), end=left(d)
        face(walls,a,d,end,base)
        if(Math.min(a[1]-base[1],d[1]-end[1])>.68 && (a[2]<2454 || a[2]>2515)) {
          const outer=lerp(a,b,.046), outerEnd=lerp(d,c,.046)
          face(walls,a,d,up(d,.57),up(a,.57))
          face(walls,outer,outerEnd,up(outerEnd,.57),up(outer,.57))
          face(walls,up(a,.57),up(d,.57),up(outerEnd,.57),up(outer,.57))
        }
        if(a[2]<2460 || a[2]>2513) { edge(a,b,c,d); edge(b,a,d,c) }
      } else retain(a,d,skirt)
      retain(c,b,skirt)
      if(texture) pave(a,b,c,d,s,t)
      if(stripe) { edge(a,b,c,d); edge(b,a,d,c) }
    })
  }
  // Minde allé crosses two lower OSM ways. The bake omits their tunnel
  // segments, and drapes both of their 11 m wide approaches up the banks.
  // Give them a common centreline, with the slip roads on either side.
  // Each sample is [south, east, through-road elevation, half width].
  const profile=[
    [2340,-173.07,27.39,5.7],[2360,-173.55,27.35,4.0],[2380,-174.35,27.14,4.0],
    [2400,-175.2,26.65,4.0],[2440,-176.95,24.5,4.0],[2463,-178.45,23.54,4.1],
    [2475,-180.15,23.24,4.1],[2485,-181.8,23.14,4.1],[2495,-183.7,23.16,4.1],
    [2505,-185.98,23.34,4.2],[2527,-192.9,24.13,4.25],[2540,-197.25,24.9,4.35],
    [2556,-204.1,25.92,4.45],[2580,-215.1,27.38,4.45],[2600,-224,28.18,4.45],
    [2615,-231.06,28.24,4.6],[2626,-237.3,28.22,6],[2637,-241.3,28.08,6.4]
  ]
  function section(z) {
    let j=1
    while(j<profile.length-1 && z>profile[j][0]) j++
    const a=profile[j-1], b=profile[j]
    return lerp(a,b,(z-a[0])/(b[0]-a[0]))
  }
  const portalNorth=2464, portalSouth=2504
  // The trench cut is confined to the road reservation. Match the actual
  // height grid, so no terrain triangles pierce the approach in either lane.
  function cutMinde() {
    const {half,cell:grid,gridCount}=meta
    for(let j=Math.ceil((half+2361)/grid);j<=(half+2606)/grid;j++) {
      const z=j*grid-half, [,x,y,w]=section(z)
      for(let i=Math.ceil((half+x-w-2.4)/grid);i<=(half+x+w+2.4)/grid;i++) {
        const k=j*gridCount+i
        heights[k]=Math.min(heights[k],y-.2)
      }
    }
    // Retire only the verge paint belonging to the four replaced approaches.
    for(const [a,b] of [[59814,60506],[87108,87468],[100446,100466],[229046,229054]])
      for(let k=a*9;k<b*9;k+=9) {
        matches.delete(k)
        paint.copyWithin(k+3,k,k+3)
        paint.copyWithin(k+6,k,k+3)
      }
    // Reuse each carriageway's existing triangle budget, including the
    // missing 40 m under the circle. Contact and render share the vertices.
    function through(ranges,side) {
      const indices=[]
      for(const [a,b] of ranges) for(let i=a;i<b;i++) indices.push(18*i)
      const len=indices.length, start=side===1?2636.95:2340.11, end=side===1?2340.8:2625.46
      const row=i=>{
        const z=mix(start,end,i/len), [,x,y,w]=section(z)
        return [[x,y,z],[x+side*w,y,z]]
      }
      for(let i=0;i<len;i++) {
        const [a,b]=row(i),[d,c]=row(i+1)
        writeRoad(indices[i],a,b,c,d)
        pave(a,b,c,d,start-a[2],start-c[2])
        edge(b,a,d,c,.18)
        edge(a,b,c,d,.07,centre)
      }
    }
    through([[63539,63586],[192796,192798],[42759,42784],[42696,42759]],1)
    through([[42423,42487],[42675,42696],[75714,75719],[63496,63539]],-1)
    for(let z=portalNorth;z<portalSouth;z++) {
      const cap=v=>{
        const [,x,y,w]=section(v)
        return [[x-w,29.11,v],[x+w,29.11,v],[x-w,y-.15,v],[x+w,y-.15,v]]
      }
      const [a,b,e,f]=cap(z),[d,c,h,g]=cap(z+1)
      face(walls,a,b,c,d)
      face(walls,e,a,d,h); face(walls,b,f,g,c)
      // Return the lid into the embankment beneath the roundabout.
      face(walls,up(a,.52),up(b,.52),up(c,.52),up(d,.52))
      if(z===portalNorth) face(walls,a,b,up(b,.52),up(a,.52))
      if(z===portalSouth-1) face(walls,c,d,up(d,.52),up(c,.52))
    }
    // The original grass in the centre was part of the now-lowered terrain.
    const center=[-179.8,29.84,2484]
    for(let k=42305*18;k<42361*18;k+=18) {
      const a=read(road,k),b=read(road,k+15)
      island.push(...center,...a,...b)
    }
  }
  function lowerRoad(x,z,feet) {
    if(z<2359 || z>2612 || x<-240 || x>-160) return null
    const [,center,y,width]=section(z)
    if(Math.abs(x-center)>width+.01) return null
    if(feet<y+1.4) return y
    // A bike already on the roundabout must stay on its lid and grass island.
    return z>=portalNorth && z<=portalSouth ? 29.84 : null
  }

  // Minde allé roundabout and the two slip roads. Keep the lower through road separate.
  const circle=29.86
  grade([[42305,42361]],{loop:true,level:()=>circle})
  grade([[42389,42402]],{weight:(_,s,end)=>smooth(end,0,s),level:()=>circle})
  grade([[42826,42846]],{weight:(_,s,end)=>smooth(0,end,s),level:()=>circle})
  grade([[63453,63496],[192788,192796],[42575,42605]],{
    texture:true, slip:1, weight:(_,s)=>smooth(0,16,s), minimum:(_,s)=>28.08+.0048*s,
    level:(_,s,end,y)=>mix(y,circle,smooth(end-23,end-4,s))
  })
  function narrow(k) {
    const a=read(road,k), b=read(road,k+3)
    return [lerp(a,b,.225),lerp(a,b,.775)]
  }
  grade([[42487,42505],[75699,75714],[63411,63453]],{
    slip:-1,texture:true,weight:(_,s,end)=>smooth(end,end-18,s),
    level:(_,s,end,y)=>mix(circle,y,smooth(4,23,s))
  })
  grade([[42505,42575]],{
    slip:-1,texture:true,minimum:()=>27.35,
    level:(_,s,end,y)=>mix(y,circle,smooth(end-25,end-4,s))
  })
  grade([[42402,42423],[89685,89813],[191826,191929],[127874,127901],[41461,41588],[23517,23531]],{
    weight:z=>Math.max(smooth(2100,2155,z),smooth(1840,1790,z)*smooth(1560,1600,z)),
    minimum:z=>z>2200?27.4:-Infinity
  })
  grade([[42605,42675]],{
    slip:1,texture:true,minimum:()=>27.4,exit:narrow(42402*18),
    level:(_,s,end,y)=>mix(circle,y,smooth(3,23,s))
  })
  cutMinde()
  // Nygårdsbroen approaches. The authored bridge remains untouched.
  grade([[24639,24689],[25496,25533]],{
    weight:(_,s)=>smooth(0,24,s),level:(_,s,end,y)=>mix(y,10.32,smooth(end-18,end,s))
  })
  grade([[6218,6272]],{level:(_,s,end,y)=>mix(mix(7.38,y,smooth(0,10,s)),8.465,smooth(end-16,end,s))})

  // Nygårdstangen. Keep the concrete, kerbs and deck on one continuous grade.
  // A strip has eight foundation faces, two asphalt faces, then two rails of eight.
  const spans=[]
  function span(start,end,drop=0) {
    const strips=[]
    for(let i=start+8;i<end;i++) {
      if(colors[i*9]!==13 || colors[i*9-9]===13) continue
      const k=i*9
      if(drop) for(let j=k-8*9;j<k+18*9;j+=3)
        bridge[j+1]-=drop*smooth(51,0,bridge[j+2])
      const a=read(bridge,k),b=read(bridge,k+3),c=read(bridge,k+6),d=read(bridge,k+15)
      strips.push({k,a,b,c,d,mid:lerp(a,c,.5),width:distance(a,b)})
    }
    spans.push(strips)
  }
  span(0,686)
  span(58264,58872)
  span(80788,81432)
  span(76962,77788,.99)
  span(44258,45058,.95)
  // Skip rail sections buried within a second branch of the same fork.
  function inside(p,id) {
    return id<3 && spans.slice(0,3).some((branch,j)=>j!==id && branch.some(({mid,width})=>
      distance(p,mid)<width*.5+.22))
  }
  const contacts=bridge.slice()
  function collapse(array,k) {
    for(let i=k;i<k+72;i+=3) array.copyWithin(i,k,k+3)
  }
  spans.forEach((parts,id)=>{
    let s=0
    for(const {k,a,b,c,d,width} of parts) {
      const t=s+distance(a,d)
      pave(a,b,c,d,s,t,width>9?2:1,.018+id*.003)
      for(const [l,r,v,u,start] of [[a,b,c,d,k+18],[b,a,d,c,k+90]]) {
        collapse(contacts,start)
        if(inside(lerp(l,u,.5),id)) collapse(bridge,start)
        else edge(l,r,v,u)
      }
      s=t
    }
  })
  const entry=i=>[spans[i][0].a,spans[i][0].b]
  const exit=i=>[spans[i].at(-1).d,spans[i].at(-1).c]
  grade([[6416,6431]],{entry:exit(0),exit:entry(3),texture:true,stripe:true,level:(_,s,end)=>mix(10.06,9.84,smooth(end-7,end,s))})
  grade([[6431,6443]],{entry:exit(4),texture:true,stripe:true,level:(_,s,end)=>mix(9.93,10.02,s/end)})
  grade([[5298,5315]],{entry:exit(2),level:(_,s,end,y)=>mix(9.68,y,smooth(0,end,s))})
  grade([[6607,6637],[25546,25556],[27138,27171],[26317,26321],[26532,26540]],{
    weight:(_,s,end)=>smooth(end,end-14,s),
    // Fjøsangerveien crosses the narrower bus terminal access here.
    level:(z,s,end,y)=>y+.085*smooth(-194,-216,z)*smooth(-257,-237,z)
  })
  // Bring the ramp down over its length rather than leaving a step at the joint.
  grade([[7001,7086]],{
    entry:exit(3),exit:narrow(6607*18),texture:true,stripe:true,run:.066,
    minimum:(_,s)=>7.8-.048*s,
    level:(_,s,end,y)=>mix(7.8-.048*s,y,smooth(0,12,s))
  })
  grade([[7113,7149]],{
    exit:entry(4),texture:true,stripe:true,run:.065,minimum:z=>7.41+.054*(z+4.46),
    level:(_,s,end,y)=>mix(y,7.41-.054*(end-s),smooth(end-15,end,s))
  })
  for (const [k,{values}] of matches) paint.set(values,k)
  finish(surface,'ramper',asphalt())
  finish(walls,'støttemurer',{color:0x83817c,roughness:.93})
  finish(lines,'kantlinjer',{color:0xe1dfd3,roughness:.73})
  finish(centre,'midtlinje',{color:0xe6b740,roughness:.75})
  finish(island,'Minde allé',{color:0x73824f,roughness:.94})
  return {contacts,lowerRoad}
}
