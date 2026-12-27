import * as T from '../../vendor/three/three.module.js'

export const ids = ['herring', 'mackerel', 'salmon', 'sea-trout']

// Stations are fractions of forked fish length measured back from the snout.
// Each section records the dorsal and ventral outlines and the half breadth.
const stocks = {
  herring: {
    length: .315, eye: [.086,.023,.021], gill: .202, jaw: .084,
    skin: ['eae9e0','d6dadd','a3b6bc','cbdae0','f2f6ef','c4d3ca','4a6677','132737'],
    fins: ['364e54','819598','20353e'], iris: 'd9e3dc',
    sections: [
      [0,.023,.014,.003],[.012,.032,-.001,.012],[.042,.049,-.028,.023],
      [.095,.063,-.051,.034],[.17,.074,-.069,.043],[.26,.081,-.083,.046],
      [.36,.085,-.087,.047],[.46,.081,-.084,.045],[.57,.068,-.069,.039],
      [.68,.048,-.049,.029],[.755,.032,-.031,.018],[.808,.022,-.022,.011],
      [.849,.021,-.021,.008],[.89,.004,-.004,.002]
    ]
  },
  mackerel: {
    length: .405, eye: [.093,.015,.019], gill: .202, jaw: .109,
    skin: ['fbf7e9','e0e7ed','a5b5ce','d7e6ed','a2c4cc','49a49a','338e83','113c47'],
    fins: ['324e53','829a96','203344'], iris: 'd9e8db',
    sections: [
      [0,.006,-.004,.003],[.026,.026,-.014,.015],[.061,.046,-.034,.029],
      [.11,.063,-.051,.042],[.18,.075,-.065,.053],[.265,.083,-.077,.06],
      [.35,.085,-.078,.061],[.45,.078,-.072,.056],[.55,.065,-.058,.046],
      [.65,.046,-.039,.033],[.74,.026,-.02,.019],[.814,.014,-.011,.011],
      [.846,.014,-.012,.01],[.888,.002,-.001,.002]
    ]
  },
  salmon: {
    length: .845, eye: [.087,.009,.0115], gill: .191, jaw: .104,
    skin: ['f3e8db','e4e4e1','93a9bd','cadde0','91b1b8','447576','28545a','19363d'],
    fins: ['34484d','79878c','1f3242'], iris: 'b79a6b',
    sections: [
      [0,.006,-.018,.007],[.009,.017,-.028,.017],[.042,.033,-.046,.031],
      [.09,.051,-.062,.042],[.165,.074,-.078,.055],[.26,.09,-.085,.062],
      [.36,.096,-.088,.064],[.46,.091,-.081,.059],[.575,.072,-.066,.049],
      [.684,.05,-.05,.036],[.75,.035,-.037,.023],[.815,.027,-.027,.014],
      [.865,.033,-.034,.012],[.92,.005,-.005,.002]
    ]
  },
  'sea-trout': {
    length: .545, eye: [.076,.011,.014], gill: .199, jaw: .132,
    skin: ['f6efdf','e3e6e6','bac5bf','d9e0ce','adc08d','8c9b48','627634','304538'],
    fins: ['434e50','8399a1','243440'], iris: 'e1b551',
    sections: [
      [0,.008,-.019,.006],[.015,.025,-.033,.019],[.052,.042,-.05,.032],
      [.101,.059,-.063,.046],[.185,.081,-.077,.056],[.263,.095,-.088,.065],
      [.36,.099,-.089,.068],[.455,.095,-.085,.064],[.558,.083,-.073,.053],
      [.67,.062,-.056,.04],[.754,.046,-.042,.028],[.82,.037,-.036,.02],
      [.87,.04,-.04,.016],[.93,.008,-.008,.003]
    ]
  }
}
const mix = (a,b,t) => a+(b-a)*t
const blend = (a,b,t) => a.map((v,i) => mix(v,b[i],t))
const clamp = x => Math.max(0,Math.min(1,x))
const rgb = hex => new T.Color('#'+hex)
const v3 = (x,y,z) => new T.Vector3(x,y,z)

// Separate the short oblique gape in the two schooling fish from the
// salmonid's arched upper jaw. t runs from the tip to the mouth corner.
function gape(id,t) {
  if (id==='herring') return .0185-.037*t-.0038*Math.sin(Math.PI*t)
  if (id==='mackerel') return .001-.026*t+.0019*Math.sin(2*Math.PI*t)
  return (id==='sea-trout' ? -.0055-.026*t : -.006-.022*t)+.010*Math.sin(Math.PI*t)
}

// The cut end of the loft sits between the two lips. Roll it inward around
// the slit and over the crown of the snout, using the same bend for overlays.
function snout(u,y,z,id) {
  const salmonid=id==='salmon' || id==='sea-trout'
  const r=salmonid ? .012 : .005, q=(y-gape(id,0))/r
  const tip=clamp(1-u/(salmonid ? .033 : .018))**2
  const bite=id==='herring' ? .45 : salmonid ? -.21 : 0
  return u+tip*r*(.29*Math.exp(-15*q*q)+.32*Math.min(1.24,q*q)
    +bite*(2*clamp((q+1)*.5)-1)+.25*Math.min(1.1,(z/r)**2))
}

export function build(id, detail='high') {
  const species = stocks[id]
  if (!species) throw new Error('Unknown pelagic fish '+id)
  if (detail==='master') return buildMaster(id,species)
  const { length, sections, eye, jaw, gill } = species
  const herring = id==='herring', mackerel = id==='mackerel', trout = id==='sea-trout'
  const salmonid = trout || id==='salmon'
  const high = detail==='high', low = detail==='low'
  const budget = (a,b,c) => low ? a : high ? c : b
  const group = new T.Group()
  group.name = id
  group.userData.size = length
  let seed = 1357 + ids.indexOf(id)
  const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296
  let positions=[], normals=[], colors=[], indices=[]
  // Work in body lengths. A positive longitudinal coordinate runs aft.
  const vertex = (x,y,z,c,n) => {
    const i=positions.length/3
    if (x<.033) x=snout(x,y,z,id)
    positions.push((.5-x)*length,y*length,z*length)
    colors.push(clamp(c.r),clamp(c.g),clamp(c.b))
    normals.push(n.x,n.y,n.z)
    return i
  }
  function triangle(a,b,c,side) {
    // Both flanks are drawn in the same local coordinates.
    const xa=positions[3*a], ya=positions[3*a+1]
    const area=(positions[3*b]-xa)*(positions[3*c+1]-ya)-(positions[3*c]-xa)*(positions[3*b+1]-ya)
    if (area*side<0) indices.push(a,c,b)
    else indices.push(a,b,c)
  }
  function quad(a,b,c,d,side) {
    triangle(a,b,c,side)
    triangle(a,c,d,side)
  }
  function finish(name, roughness, metalness) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geometry.setIndex(indices)
    const mat = new T.MeshStandardMaterial({vertexColors:true, roughness, metalness, side:T.DoubleSide})
    const mesh = new T.Mesh(geometry,mat)
    mesh.name = name
    group.add(mesh)
    positions=[]; normals=[]; colors=[]; indices=[]
  }

  // The body and the painted markings share the same piecewise linear skin.
  const rings=[]
  for (let i=0; i<sections.length; i++) {
    if (low && [1,3,5,8,10].includes(i)) continue
    const r = sections[i]
    rings.push(r)
    if (high && i>0 && i<sections.length-2) {
      // Cubic Hermite midpoint, accounting for the shorter intervals near the lips.
      const prev=sections[i-1], next=sections[i+1], end=sections[i+2]
      rings.push(r.map((v,j) => mix(v,next[j],.5)+(next[0]-r[0])*.125*
        ((next[j]-prev[j])/(next[0]-prev[0])-(end[j]-v)/(end[0]-r[0]))))
    }
  }
  const count = budget(4,8,18)
  const samples = Array.from({length:count+1},(_,i) => -Math.cos(i*Math.PI/count))
  const palette = species.skin.map(rgb)
  const heights = [-1,-.68,-.32,-.055,.18,.46,herring ? .84 : .78,1]
  function stripColor(q,u) {
    let i=1
    while (i<heights.length-1 && q>heights[i]) i++
    const shade=palette[i-1].clone().lerp(palette[i],clamp((q-heights[i-1])/(heights[i]-heights[i-1])))
    if (u<gill) {
      const cap=clamp((q+(salmonid ? .41 : .01))*2.35)
      shade.lerp(rgb(trout ? '64773c' : herring ? '25373c' : '163644'),cap*.59)
      if (u>gill*.65 && q<.2) shade.lerp(rgb('f8dcc3'),.1)
      if (u===0) shade.lerp(rgb('1b1516'),.95*clamp(1.32-Math.abs(q)*4.6))
    }
    if (u>.71) {
      shade.multiplyScalar(1-.34*clamp((u-.71)/.15))
      shade.lerp(rgb(species.fins[0]),.93*clamp((u-.78)/.106))
    }
    return shade
  }
  function station(u) {
    let i=0
    while (i<rings.length-2 && rings[i+1][0]<u) i++
    const a=rings[i], b=rings[i+1]
    const t=clamp((u-a[0])/(b[0]-a[0]))
    return {i,t,r:blend(a,b,t)}
  }
  const center = r => (r[1]+r[2])*.5
  const height = r => (r[1]-r[2])*.5
  const breadth = (r,q) => r[3]*Math.sqrt(Math.max(0,1-q*q))
  function point(r,q) {
    return [.5-r[0], center(r)+height(r)*q, breadth(r,q)]
  }
  const grid = rings.map((r,i) => samples.map(q => {
    const before=point(rings[Math.max(0,i-1)],q), after=point(rings[Math.min(rings.length-1,i+1)],q)
    const axial = v3(...before).sub(v3(...after))
    const radial = v3(0,height(r)*Math.sqrt(Math.max(0,1-q*q)), -r[3]*q)
    const n=axial.cross(radial).normalize()
    return { n, p:point(r,q), c:stripColor(q,r[0]) }
  }))
  for (const s of [-1,1]) {
    const start=positions.length/3
    for (let i=0;i<rings.length;i++) {
      for (let j=0;j<=count;j++) {
        const {n,p,c}=grid[i][j]
        const a=vertex(rings[i][0],p[1],s*p[2],c,v3(n.x,n.y,s*n.z))
        if (i && j) quad(a-count-2,a-1,a,a-count-1,s)
      }
    }
    // A transverse fold continues the dark mouth around the nose.
    const b=start+(rings.length-1)*(count+1)
    for (let j=2;j<=count;j++) {
      if (s>0) indices.push(b,b+j-1,b+j)
      else indices.push(b,b+j,b+j-1)
    }
    if (s>0) for (let j=0;j<count;j++) {
      if (j<count-1) indices.push(j,j+1,start+j+1)
      if (j) indices.push(j,start+j+1,start+j)
    }
  }
  // Barycentric placement keeps even tiny dots on the faceted skin at each LOD.
  function skin(u,y,s) {
    const {i,t,r}=station(u)
    const q=Math.max(-1,Math.min(1,(y-center(r))/height(r)))
    let j=0
    while (j<count-1 && samples[j+1]<q) j++
    const a=grid[i][j], b=grid[i+1][j], c=grid[i+1][j+1], d=grid[i][j+1]
    const across = clamp((q-samples[j])/(samples[j+1]-samples[j]))
    const h0=height(rings[i]), h1=height(rings[i+1])
    const rise = across*height(r)
    const wc=Math.min(t,rise/h1), wd=(rise-wc*h1)/h0
    const wa=1-t-wd, wb=t-wc
    const z=wa*a.p[2]+wb*b.p[2]+wc*c.p[2]+wd*d.p[2]
    const n=a.n.clone().multiplyScalar(wa).addScaledVector(b.n,wb).addScaledVector(c.n,wc).addScaledVector(d.n,wd).normalize()
    n.z*=s
    return { z:z*s,n }
  }
  const lift=budget(.002,.0014,.0008)
  function paint(u,y,s,color,extra=0,dy=0) {
    const {z,n}=skin(u,y,s)
    return vertex(u,y+dy,z+s*(lift+extra),color,n)
  }
  function curved(path,subdivisions=budget(1,2,4)) {
    const points=path.map(([x,y,w=1])=>v3(x,y,w))
    const curve=new T.CatmullRomCurve3(points,false,'catmullrom',.38)
    return curve.getPoints((path.length-1)*subdivisions).map(p=>p.toArray())
  }
  function line(path,s,c,width,extra=0) {
    let last
    for (let i=0; i<path.length; i++) {
      const a=path[Math.max(i-1,0)], b=path[Math.min(i+1,path.length-1)]
      const [u,y,w=1]=path[i], dx=b[0]-a[0], dy=b[1]-a[1]
      const scale=w*width/Math.hypot(dx,dy)
      const p=paint(u-dy*scale,y+dx*scale,s,c,extra)
      paint(u+dy*scale,y-dx*scale,s,c,extra)
      if (i) quad(last,last+1,p+1,p,s)
      last=p
    }
  }
  const mark = rgb(trout ? '24271a' : '17262c')
  const pearl = rgb('f9fcf1')
  const dark = rgb('152735')
  const rowY=(u,q) => {
    const {r}=station(u)
    return center(r)+height(r)*q
  }
  const stripeSeed=seed
  let nearLip
  for (const s of [-1,1]) {
    if (mackerel) {
      // Wavy bars narrow as they approach the lateral line.
      seed=stripeSeed
      const bars=budget(10,20,25), steps=budget(2,6,15)
      for (let i=0;i<bars;i++) {
        const start=.213+.58*(i+.22*random())/bars
        const wave=random()*3
        const end=.17+random()*.19
        let branch, last
        for (let j=0;j<=steps;j++) {
          const t=j/steps
          // Follow the same angular stations as the trunk at the crest.
          const q=low ? [1,Math.SQRT1_2,end][j] : high
            ? (j<=12 ? Math.cos(j*Math.PI/36) : mix(.5,end,(j-12)/3))
            : (j<=4 ? Math.cos(j*Math.PI/16) : j===5 ? samples[5] : end)
          const u=start+.013*t+.005*Math.sin(t*8+wave)+.002*Math.sin(t*16+wave)
          const width=(low ? .009 : .0047)*(j===steps ? .12 : .64+.57*random())
          const color=dark.clone().multiplyScalar(.9+.6*t)
          let a
          if (!j) {
            a=vertex(u-width,rowY(u-width,1)+lift*.45,0,color,v3(0,1,0))
            vertex(u+width,rowY(u+width,1)+lift*.45,0,color,v3(0,1,0))
          } else {
            const liftBar=lift*q*.45
            a=paint(u-width,rowY(u-width,q),s,color,0,liftBar)
            paint(u+width,rowY(u+width,q),s,color,0,liftBar)
          }
          if (j) quad(last,last+1,a+1,a,s)
          if (j===6) branch=u
          last=a
        }
        if (high && i%3===0) {
          const u=branch
          line([[u,rowY(u,.72)],[u+.012,rowY(u+.012,.57)],[u+.014,rowY(u+.014,.41),.1]],s,dark,.0035,.0002)
        }
      }
    }
    if (salmonid) {
      // Sea trout carry many round spots below the line and on the gill cover.
      // Atlantic salmon have sparser, angular markings on the upper flank.
      const num=trout ? budget(12,42,142) : budget(6,24,55)
      for (let i=0;i<num;i++) {
        const u=.114+((i+random())/num)*.681
        const {r}=station(u)
        const q=trout ? -.39+1.31*random() : .12+.78*random()
        const y=center(r)+height(r)*q
        const radius=Math.min(height(r)*.106,(low ? .007 : .0024)+.00285*random())
        const ry=radius*(trout ? 1.16 : .93)
        const points=budget(4,5,trout ? 7 : 8)
        const pts=[]
        const rim=trout && high && random()<.21
        for (let k=0;k<points;k++) {
          const a=(k+.5)*Math.PI*2/points
          const notch=(!trout && high && k%2===1) ? .66 : .87+.23*random()
          const dx=radius*notch*Math.cos(a), dy=ry*notch*Math.sin(a)
          pts.push(paint(u+dx,y+dy,s,mark,.00035))
          if (rim) paint(u+1.26*dx,y+1.26*dy,s,rgb('ede1ad'))
        }
        for (let k=2;k<points;k++) triangle(pts[0],pts[k-1],pts[k],s)
        if (rim) for (let k=0;k<points;k++) {
          const a=pts[k], b=pts[(k+1)%points]
          quad(a,a+1,b+1,b,s)
        }
      }
    }
    if (!low) {
      const path=[]
      for (const r of rings) if (r[0]>=gill-.015 && r[0]<.84)
        path.push([r[0],center(r)+height(r)*(.035+.08*Math.cos(7*r[0]-1.1))])
      if (!herring) {
        line(path,s,rgb(trout?'8b937c':'8095a3'),.00076,.00042)
        if (high) line(path.map(([x,y])=>[x,y-.0016]),s,pearl,.0006,.00042)
      }
      // Sparse individual flashes of guanine on the silver flanks.
      const scaleCount=herring ? budget(0,88,424) : budget(0,30,256)
      for (let i=0;i<scaleCount;i++) {
        const u=.217+random()*.55
        const q=-.77+random()*(herring ? 1.61 : mackerel ? .88 : 1.46)
        const y=rowY(u,q), r=station(u).r
        const w=height(r)*(.014+random()*.025)
        const shine=stripColor(q,u).multiplyScalar(.63+random()*.82)
        const a=paint(u-w,y,s,shine)
        paint(u+w*.33,y+w*.67,s,shine)
        paint(u+w,y+w*.29,s,shine)
        triangle(a,a+1,a+2,s)
        if (high) {
          paint(u+w*.32,y-w*.4,s,shine)
          triangle(a,a+2,a+3,s)
        }
      }
    }
    const cheek=curved([[gill-.041,rowY(gill-.041,.75),.25],[gill-.014,rowY(gill-.014,.48)],
      [gill,rowY(gill,.07)],[gill-.002,rowY(gill,-.32)],[gill-.023,rowY(gill-.023,-.66)],
      [gill-.07,rowY(gill-.07,-.89),.15]])
    line(cheek,s,rgb('364549'),.00167,.00055)
    if (!low) {
      line(cheek.map(([x,y,w])=>[x-.006,y,w]),s,pearl,.0026,.00035)
      if (high) {
        line(cheek.map(([x,y,w])=>[x-.026,y*.84,w]),s,rgb('657d80'),.001,.00035)
        line(cheek.map(([x,y,w])=>[x-.029,y*.84,w]),s,rgb('aabcc0'),.0014,.00035)
        for (let i=0;i<2;i++)
          line(curved([[.75*jaw,rowY(.75*jaw,-.63-i*.07),.25],[gill-.085,rowY(gill-.085,-.74-i*.07)],[gill-.049,rowY(gill-.049,-.7-i*.07),.2]]),s,rgb('adb6b2'),.001,.00035)
      }
    }
    const mouth=curved([0,.28,.54,.79,1].map(t=>[jaw*t,gape(id,t),mix(salmonid?1.7:1,.31,t)]),high ? 4 : 2)
    const firstLip=positions.length/3
    line(mouth,s,dark,salmonid ? .00258 : .00147,.001)
    if (s<0) nearLip=firstLip
    else {
      // Extend the mouth around the tip with a shallow curved strip. Keep
      // the ends coincident with the outlines already on either side.
      const n=budget(2,4,7)
      let last=nearLip
      for (let k=1;k<=n;k++) {
        const v=2*k/n-1, front=k===n ? firstLip : positions.length/3
        if (k<n) for (let j=0;j<2;j++) {
          const a=3*(firstLip+j)
          positions.push(positions[a]+(1-v*v)*.00152*length,positions[a+1],positions[a+2]*v)
          colors.push(dark.r,dark.g,dark.b)
          normals.push(...v3(1,0,v*.54).normalize().toArray())
        }
        indices.push(last,front+1,last+1,last,front,front+1)
        last=front
      }
    }
    if (!low) {
      line(mouth.slice(1).map(([u,y,w])=>[u,y-.0045*w,w]),s,rgb('e4d9d1'),.0018,.001)
      if (high && salmonid) {
        line(mouth.slice(2).map(([u,y],i)=>[u,y+.005,.45+i*.052]),s,rgb('a5adaa'),.005,.0015)
        line(mouth.slice(3).map(([u,y],i)=>[u,y+.001-.00015*i]),s,pearl,.0012,.0019)
      }
      const u=eye[0]*.49, y=rowY(u,.48)
      line([[u-.003,y],[u+.003,y+.001]],s,dark,.0019)
    }
  }
  finish('Countershading and scale markings',.36,.21)

  // Concentric cornea and iris rings follow the slope of the cheek.
  const [ex,ey,er]=eye, pupil=rgb('060f19'), iris=rgb(species.iris)
  const segments=budget(6,10,24)
  for (const s of [-1,1]) {
    const centerEye=paint(ex,ey,s,pupil,er*.4)
    const layers = low ? [[.5,pupil],[1,iris]] :
      [[.57,pupil],[.62,iris],[.8,iris],[1,dark]]
    for (let ring=0;ring<layers.length;ring++) {
      const [r,c]=layers[ring], start=positions.length/3
      for (let j=0;j<segments;j++) {
        const a=j*Math.PI*2/segments
        const x=r*Math.cos(a), y=r*Math.sin(a)
        const u=ex+x*er, h=ey+y*er
        const {z,n}=skin(u,h,s)
        n.add(v3(-.69*x,.69*y,0)).normalize()
        const shade=c.clone().multiplyScalar(.82-.37*y+.24*Math.cos(8*a+ring))
        vertex(u,h,z+s*(lift+er*(.4-.36*r*r)),shade,n)
        const b=start+j, next=start+(j+1)%segments
        if (!ring) {
          if (s===1) indices.push(centerEye,next,b)
          else indices.push(centerEye,b,next)
        }
      }
      if (ring) for (let j=0;j<segments;j++) {
        const a=start+j,b=start+(j+1)%segments
        quad(a-segments,b-segments,b,a,s)
      }
    }
    if (!low) {
      const u=ex-.23*er, y=ey+.27*er
      const a=paint(u-.12*er,y,s,pearl,er*.46)
      paint(u,y+.08*er,s,pearl,er*.46)
      paint(u+.12*er,y,s,pearl,er*.46)
      paint(u,y-.08*er,s,pearl,er*.46)
      quad(a,a+1,a+2,a+3,s)
    }
  }
  finish('Eyes',.16,.09)

  // Thin curved fins. Ray roots and trailing edges are given separately
  // to let the caudal fork, swept pectorals and upright fins fan differently.
  const [base,web,edge]=species.fins.map(rgb)
  function fin(root,outline,s=1,kind='median',rayCount=budget(1,2,3)) {
    const sub=rayCount, rows=low || kind==='finlet' ? 1 : high ? 5 : 2
    const span=(outline.length-1)*sub
    const paired=kind==='paired'
    // Paired fins form a shallow cambered sheet tilted away from the flank.
    const [u0,y0,z0]=root[0], [ut,yt,zt]=outline[2]
    const camber=high ? .005 : 0
    const slope=paired ? (zt-z0-.27*(yt-y0))/(ut-u0) : 0
    const curvedEdge=!low && (kind==='median' || kind==='paired')
      ? new T.CatmullRomCurve3(outline.map(p=>v3(...p)), false, 'catmullrom', .29) : null
    for (let j=0;j<=span;j++) {
      const i=Math.min(outline.length-2,Math.floor(j/sub))
      const t=j/span, p=curvedEdge ? curvedEdge.getPoint(t).toArray() : blend(outline[i],outline[i+1],j/sub-i)
      const a=blend(root[0],root[1],t)
      const ray=j%2===0 || j===span
      for (let k=0;k<=rows;k++) {
        const f=k/rows, [u,y,z]=blend(a,p,f)
        const arc=Math.sin(Math.PI*f)
        const h=kind==='caudal' ? .0025 : .0015
        const color=base.clone().lerp(web,Math.min(1,f*1.5))
        if (f===1) color.lerp(edge,kind==='paired' ? .54 : .8)
        if (kind==='caudal') color.lerp(edge,.1+.65*Math.abs(t-.5))
        if (kind==='paired' && y>-.096) color.lerp(edge,mackerel ? .38 : .25)
        if (trout && kind==='median' && y>.106)
          color.lerp(mark,.73*clamp((Math.sin(t*34+1.2)*Math.sin(f*19+3*t)-.52)*3))
        if (t<.25 || (kind==='caudal' && t>.75)) color.lerp(edge,.42)
        if (j===0 || j===span) color.lerp(edge,.55)
        color.multiplyScalar(ray ? .61 : 1.18)
        const angle=paired ? Math.PI*(u-u0)/(ut-u0) : 0
        const n=paired
          ? v3(slope+camber*Math.PI*Math.cos(angle)/(ut-u0),-.27,s).normalize()
          : v3(-h*21*Math.cos(Math.PI*f),0,s).normalize()
        const out=paired ? z0+(u-u0)*slope+.27*(y-y0)+camber*Math.sin(angle) : z+arc*h
        const b=vertex(u,y,s*out,color,n)
        if (j && k) quad(b-rows-2,b-1,b,b-rows-1,s)
      }
    }
  }
  // The deeper forks on the two shoaling species leave a very narrow wrist.
  const tailHeight = mackerel ? .098 : herring ? .094 : .108
  const notch = mackerel ? .898 : herring ? .91 : trout ? .981 : .95
  const wrist = mackerel ? .012 : herring ? .019 : trout ? .034 : .026
  const a=.837
  const top=[1,tailHeight,0], middle=[notch,0,0], bottom=[.995,-tailHeight*.975,0]
  const rim=[[a,wrist,0],[.904,tailHeight*(salmonid ? .68 : .58),0],top,
    [mix(1,notch,.61),tailHeight*.54,0],middle,
    [mix(.995,notch,.61),-tailHeight*.54,0],bottom,[.901,-tailHeight*(salmonid ? .67 : .58),0],[a,-wrist,0]]
  const tailRoot=[[.819,wrist*.74,0],[.819,-wrist*.74,0]]
  fin(tailRoot, low ? [rim[0],top,middle,bottom,rim[8]] : rim,1,'caudal',budget(1,2,5))
  function median(x0,x1,up,outline,kind='median') {
    const y0=rowY(x0,up*.84), y1=rowY(x1,up*.84)
    fin([[x0,y0,0],[x1,y1,0]],outline.map(([x,y])=>[x,y*up,0]),1,kind,kind==='finlet' ? 1 : budget(1,2,3))
  }
  if (mackerel) {
    median(.265,.414,1,[[.265,.082],[.341,.125],[.36,.11],[.405,.086],[.433,.08]])
    median(.551,.644,1,[[.551,.062],[.607,.093],[.636,.064],[.667,.053]])
    median(.577,.655,-1,[[.577,.052],[.63,.077],[.649,.055],[.669,.039]])
    // Small independent finlets continue both second dorsal and anal fins.
    const n=5
    for (let j=0;j<n;j++) for (const s of [-1,1]) {
      const x=.664+.147*j/n, y=s*rowY(x,s)
      median(x,x+.02,s,[[x,y*.98],[x+.026,y+.011],[x+.018,y-.003]],'finlet')
    }
  } else if (herring) {
    median(.391,.522,1,[[.391,.083],[.466,.136],[.49,.126],[.522,.105],[.551,.085]])
    median(.601,.743,-1,[[.601,.06],[.651,.08],[.683,.057],[.766,.037]])
  } else {
    const offset=trout ? .004 : 0
    median(.354,.485,1,[[.354,.094+offset],[.421,trout ? .143 : .156],[.447,trout ? .14 : .153],
      [.491,.113+offset],[.526,.097+offset]])
    median(.621,.731,-1,[[.621,.057+offset],[.658,.117+offset],[.693,.1+offset],[.746,.052+offset]])
    // Fleshy adipose fin just forward of the tail.
    median(.719,.76,1,[[.719,.039+offset],[.746,.063+offset],[.775,.068+offset],
      [.769,.052+offset],[.76,.034+offset]])
  }
  for (const s of [-1,1]) {
    const u=gill+.011, y=rowY(u,mackerel ? .24 : salmonid ? -.39 : -.47)
    const z=Math.abs(skin(u,y,1).z)
    const sweep=salmonid ? .122 : herring ? .139 : .11
    const drop=salmonid ? .052 : herring ? .029 : -.006
    const tip=[u+sweep,y-drop,z+(mackerel ? .026 : .044)]
    const pectoral=[[u+.004,y+.004,z+.001],[u+sweep*.58,y-drop*.36,z+.048],tip,
      [u+sweep*.8,y-drop-.008,z+.036],[u+.032,y-.033,z+.01],[u+.017,y-.018,z+.004]]
    fin([[u,y+.008,z-.004],[u+.014,y-.017,z-.005]],
      low ? [pectoral[0],pectoral[1],tip,pectoral[4]] : pectoral,s,'paired')
    const v=mackerel ? .337 : herring ? .521 : .498
    const bottom=rowY(v,-1)
    const d=herring || mackerel ? .024 : .038
    const pelvic=[[v,bottom+.008,.016],[v+.064,bottom-d*.82,.045],
      [v+.092,bottom-d,.049],[v+.084,bottom-.012,.034],[v+.038,bottom+.011,.018]]
    fin([[v,bottom+.016,.012],[v+.034,bottom+.019,.012]],pelvic,s,'paired',budget(1,1,3))
  }
  finish('Fins and rays',.51,.06)
  return group
}

// The inspection model shares the station measurements with the three swimming
// models. Its surface is built in total-length units and converted to metres
// once, so that an individual scale, fin ray or jaw can be measured directly.
function buildMaster(id,species) {
  const {length,sections,eye,gill,jaw}=species
  const herring=id==='herring', mackerel=id==='mackerel', trout=id==='sea-trout'
  const salmonid=trout || id==='salmon'
  const {sin,cos,PI,abs,exp,sqrt,pow}=Math
  const tau=2*PI
  const smooth=(a,b,x)=>{
    const f=clamp((x-a)/(b-a))
    return f*f*(3-2*f)
  }
  let seed=7123+ids.indexOf(id)*1321
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const P=[], C=[], I=[]
  function put(u,y,z,c) {
    if (u<.033) u=snout(u,y,z,id)
    const i=P.length/3
    P.push((.5-u)*length,y*length,z*length)
    C.push(clamp(c.r),clamp(c.g),clamp(c.b))
    return i
  }
  function face(a,b,c,s) {
    const i=3*a,j=3*b,k=3*c
    const det=(P[j]-P[i])*(P[k+1]-P[i+1])-(P[j+1]-P[i+1])*(P[k]-P[i])
    if (s*det<0) I.push(a,c,b)
    else I.push(a,b,c)
  }
  function panel(a,b,c,d,s) {
    face(a,b,c,s)
    face(a,c,d,s)
  }
  function cell(k,stride,s) {
    panel(k-stride-1,k-stride,k,k-1,s)
  }

  // A steep patch may roll through vertical. Keep the parametric winding
  // along these folds, where a projected face can point either way.
  function foldedCell(k,stride,s) {
    const a=k-stride-1,b=k-stride,c=k,d=k-1
    if (s>0) I.push(a,b,c,a,c,d)
    else I.push(a,c,b,a,d,c)
  }

  // Shape-preserving Hermite loft. Keeping a zero derivative at a local
  // extremum prevents a swollen tail wrist or a ridge across the nape.
  const slopes=sections.map((r,i)=>r.map((v,k)=>{
    const a=sections[i-1], b=sections[i+1]
    if (!a) return (b[k]-v)/(b[0]-r[0])
    if (!b) return (v-a[k])/(r[0]-a[0])
    const f=(v-a[k])/(r[0]-a[0]), g=(b[k]-v)/(b[0]-r[0])
    return f*g<=0 ? 0 : 2*f*g/(f+g)
  }))
  function section(u) {
    let i=0
    while (i<sections.length-2 && u>sections[i+1][0]) i++
    const a=sections[i], b=sections[i+1], d=b[0]-a[0]
    const t=clamp((u-a[0])/d), t2=t*t, f=t2*(3-2*t)
    const l=d*t*(1-t)*(1-t), r=-d*t2*(1-t)
    const sample=k=>mix(a[k],b[k],f)+l*slopes[i][k]+r*slopes[i+1][k]
    const top=sample(1), bottom=sample(2)
    return {u,y:(top+bottom)*.5,h:(top-bottom)*.5,z:sample(3)}
  }
  const fall=x=>exp(-x*x)
  const flankWidth=(p,q)=>{
    const {u,h,y,z}=p
    let round=1+.045*q-.042*q*q
    if (herring) round-=.115*smooth(.52,.98,-q)
    if (u<gill) {
      const [ex,ey,r]=eye
      const orbital=Math.hypot(u-ex,y+q*h-ey)/r
      round+=.026*fall((orbital-1.17)*4)-.038*fall(orbital*.93)
      // The jaw bone stands out above a groove that bends up toward the gill.
      const t=clamp(u/gill)
      const cheek=fall((q+.77-.23*sin(t*PI))/.092)
      round-=.048*cheek*sin(PI*t)
      round+=.043*sin(t*PI)*fall((q+.79)/.153)
      round-=.089*fall((y+q*h-gape(id,clamp(u/jaw)))/.003)*smooth(jaw,.005,u)
    } else if (!herring) {
      round-=.009*fall((q-lineQ(u))/.052)*smooth(gill,gill+.043,u)
    }
    return z*sqrt(Math.max(0,1-q*q))*round
  }
  function skin(u,y,s,d,c) {
    const p=section(u), q=(y-p.y)/p.h
    return put(u,y,s*(flankWidth(p,q)+d),c)
  }
  function skinAt(u,q,s,d,c) {
    const p=section(u)
    return put(u,p.y+(p.h+d)*q,s*(flankWidth(p,q)+d*sqrt(Math.max(0,1-q*q))),c)
  }
  function level(u,q) {
    const p=section(u)
    return p.y+p.h*q
  }
  const lineQ=u=>mackerel ? .113+.153*cos(5.6*u-1.38) : .02+.055*cos(7*u-1.2)+.011*sin(17*u)
  const ink=rgb('15222c'), silver=rgb('e6f4f1'), gold=rgb('d5b873')
  const opal=rgb('8bb4ba'), slate=rgb('405065')
  const brown=rgb('664333'), chalk=rgb('fffdf0')
  const palette=species.skin.map(rgb)
  const heights=[-1,-.67,-.31,-.07,.18,herring ? .57 : .47,herring ? .84 : .75,1]
  const finColors=species.fins.map(rgb)
  const headCap=rgb(trout ? '4e6325' : mackerel ? '133842' : herring ? '283532' : '223e45')
  const nacre=rgb('d5cadc'), bronze=rgb('a9975e'), green=rgb('729b77')

  // Melanin patterns live in skin coordinates. Pigment continues across the
  // edges of the scales and the skin underneath them, including the back.
  const markings=[[],[]]
  const spots=[Array.from({length:101},()=>[]),Array.from({length:101},()=>[])]
  if (salmonid) for (const buckets of spots) {
    const pieces=trout ? 214 : 77
    const sideDots=markings[spots.indexOf(buckets)]
    for (let i=0;i<pieces*4 && sideDots.length<pieces;i++) {
      const u=(trout ? .091 : .111)+rand()*(trout ? .744 : .666)
      const q=trout ? (rand()<.33 ? -.48+rand()*.62 : .08+rand()*.867)
        : (rand()<.033 ? -.2 : .12)+rand()*.81
      const a=(.0019+(trout ? .0035 : .0032)*rand())*(u>.7 ? .68 : 1)
      const p=section(u)
      const b=a*(trout ? 1.05+.38*rand() : .73+.48*rand())/p.h
      if (q+b>.986 || sideDots.some(d=>((d.u-u)/(d.a+a))**2+((d.q-q)/(d.b+b))**2<1.27)) continue
      const dot={u,q,a,b,r:rand()*tau,halo:trout && rand()>.2,
        lobes:trout ? .011 : .085+.088*rand(),pigment:trout ? rgb('191e15') : rgb('12212a')}
      sideDots.push(dot)
      for (let j=Math.floor((u-a*1.8)*100);j<=Math.floor((u+a*1.8)*100);j++)
        buckets[j].push(dot)
    }
  }
  function edge(dot,angle) {
    const v=angle+dot.r
    return 1+.049*sin(3*v)+.047*sin(7*v)-dot.lobes*cos(4*v)+.031*sin(11*v+.3)
  }
  function pigment(u,q,s) {
    const ripple=sin(37*u+3*q)*.023+sin(67*u-8*q)*.017+.012*sin(172*u+20*q)
    const v=Math.max(-1,Math.min(1,q+ripple))
    let j=1
    while (j<7 && v>heights[j]) j++
    const c=palette[j-1].clone().lerp(palette[j],smooth(heights[j-1],heights[j],v))
    // Different pitches of broken reflection in the shoulder and flank.
    const iridescence=sin(32*u+8*q+sin(91*u))+sin(57*u-13*q+.9*sin(12*q))
    c.lerp(iridescence>0 ? green : nacre,abs(iridescence)*.081*fall((q+.02)/.59))
    if (u<gill+.005) {
      const f=smooth(gill+.005,gill-.058,u)
      const mottle=sin(222*u+14*q)*sin(163*u-22*q)+.45*sin(388*u+8*q+.73*sin(34*q))
      const cap=smooth(salmonid ? -.42 : -.15,herring ? .69 : .35,q+.07*mottle)
      c.lerp(headCap,(.31+.63*cap)*f)
      c.lerp(gold,.105*f*fall((q+.32)*3))
      c.lerp(silver,.33*f*smooth(-.45,-.88,q))
      c.lerp(ink,.47*smooth(.034,.002,u))
      c.lerp(ink,smooth(.006,0,u)*fall(q/.28))
      const fleck=sin(917*u+42*q+sin(119*q))*cos(641*u-82*q+2.3*iridescence)
      c.multiplyScalar(1+f*(.14*mottle+.103*fleck+.25*sin(9*q+69*u+.9*sin(77*u))))
    }
    if (herring) {
      c.lerp(ink,.57*smooth(.77,.98,q+.017*sin(64*u)))
      c.lerp(bronze,.16*fall((v-.62)/.135)*(.5+.5*sin(36*u)))
      c.lerp(nacre,.2*fall((v+.54)/.27))
    }
    if (mackerel && q>.035) {
      const a=Math.acos(Math.min(q,1)), t=u-.208
      const phase=41*t-.34*a+.171*sin(7*a+24*u)+.082*sin(13*a-44*u)+.17*sin(34*u)
      const stripe=Math.abs(phase-Math.round(phase))
      const cut=.24+.068*sin(81*u)+.061*sin(226*u)
      const fade=smooth(.176,.231,u)*smooth(.819,.758,u)*smooth(cut-.048,cut+.032,q)
      const w=(.134+.047*cos(16*a+59*u)+.032*sin(103*u))*smooth(cut-.1,cut+.22,q)
      const fork=abs(phase-Math.round(phase)-.49*clamp((.855-q)/.54))
      const k=Math.max(smooth(w+.089,w-.045,stripe),
        smooth(.126,.049,fork)*smooth(.32,.91,sin(54*u))*smooth(.29,.5,q))
      c.lerp(gold,.188*smooth(.26,.68,q)*(.5+.5*sin(63*u+2*a)))
      c.lerp(green,.19*fall((v-.4)/.15))
      c.lerp(ink,k*fade*.984)
    }
    if (salmonid) for (const dot of spots[s>0 ? 0 : 1][Math.floor(u*100)]) {
      const x=(u-dot.u)/dot.a, y=(q-dot.q)/dot.b
      if (abs(y)>1.65 || abs(x)>1.65) continue
      const d=Math.hypot(x,y)*edge(dot,Math.atan2(y,x))
      if (dot.halo) c.lerp(chalk,.195*smooth(1.64,1.07,d))
      c.lerp(dot.pigment,.995*smooth(u<gill ? 1.42 : 1.14,u<gill ? .55 : .77,d))
    }
    const muscle=sin(101*u+4*q+1.65*sin(3*q))*.019+sin(219*u-31*q)*.008
    c.multiplyScalar(.974+muscle+.022*sin(17*u+7*q))
    if (u>.715) {
      const root=smooth(trout ? .828 : .774,.9,u)
      c.lerp(finColors[0],.98*root)
      c.multiplyScalar(1+root*(.09+.072*sin(35*q+.51*sin(79*u))))
    }
    return c
  }

  const end=sections[sections.length-1][0]
  const seams=[], snoutEdges=[]
  for (const s of [1,-1]) {
    // A closed trunk with shared ventral and dorsal seams.
    const first=[], last=[]
    let prev
    const stations=320
    for (let i=0;i<=stations;i++) {
      const u=i<132 ? gill*i/132 : mix(gill,end,(i-132)/(stations-132)), row=[]
      for (let j=0;j<=64;j++) {
        const q=-cos(PI*j/64)
        const seam=j===0 || j===64
        const slot=2*i+(j===64 ? 1 : 0)
        const k=seam && s<0 ? seams[slot] : skinAt(u,q,s,0,pigment(u,q,s))
        if (seam && s>0) seams[slot]=k
        if (i===0) first.push(k)
        if (i===stations) last.push(k)
        row.push(k)
        if (i && j) panel(prev[j-1],prev[j],k,row[j-1],s)
      }
      prev=row
    }
    snoutEdges.push(first)
    for (let j=2;j<last.length;j++) {
      if (s<0) I.push(last[0],last[j],last[j-1])
      else I.push(last[0],last[j-1],last[j])
    }

    // Staggered rows of cycloid scales. Each tile has a curved rear margin,
    // a raised posterior lip, and a silver-blue or warm reflecting facet.
    // The mackerel's exceptionally small scales sit flatter against the skin.
    const rows=herring ? 24 : mackerel ? 40 : 36
    const columns=herring ? 57 : mackerel ? 113 : 103
    const da=2.935/rows
    const rise=herring ? .00026 : mackerel ? .000088 : .000178
    for (let j=0;j<rows;j++) {
      const a=-1.47+(j+.5)*da
      const vGill=clamp((.82-sin(a+.04*cos(a)))/1.68)
      const origin=gill-.048+.049*pow(sin(PI*vGill),.72)-.025*vGill**4
      const pitch=(.846-origin)/columns
      for (let i=0;i<columns;i++) {
        const start=origin+(i+.5*(j%2))*pitch
        const jitter=(rand()-.5)*.055
        const reflection=.72+.5*rand()
        const warm=rand()>.54
        const tint=warm ? gold : opal
        const contrast=(mackerel ? .51 : herring ? .83 : .91)*(.71+.49*rand())
        const glint=rand()**7*(herring ? .92 : mackerel ? .32 : .56)
        for (let r=0;r<=6;r++) {
          const v=r/3-1
          const angle=a+da*(v*.505+jitter)
          const bow=(herring ? .261 : .35)*(1-v*v)
          for (let k=0;k<=3;k++) {
            const f=[0,.55,.88,1][k]
            const u=start+pitch*(f+bow)
            // Rows follow the lateral line and gently fan out behind the gill.
            const q=sin(angle+.073*cos(7*u-1.2)*cos(angle))
            const color=pigment(u,q,s)
            const patina=(reflection-1)+.077*(1-v*v)+.034*v
            const light=(k===0 ? -.24 : k===3 ? -.18 : k===2 ? .076 : -.015)
            color.lerp(tint,.043*contrast*(1-v*v))
            color.multiplyScalar(1+contrast*(patina+light))
            if (k===2) color.lerp(silver,glint*(1-v*v)*fall((q-.11)/.62))
            const lift=rise*(.12+[0,.63,.94,.41][k]*(1-.3*v*v))*(reflection+.16)
            const b=skinAt(u,q,s,lift,color)
            if (r && k) foldedCell(b,4,-s)
          }
        }
      }
    }
  }

  // Close the rounded muzzle with transverse rows, sharing both ends of
  // each row with the trunk. The recess continues through the median plane.
  const tip=section(0)
  let capRow
  for (let j=0;j<=64;j++) {
    const q=-cos(PI*j/64), y=tip.y+tip.h*q
    const row=[]
    for (let k=0;k<=20;k++) {
      const v=k/10-1
      row.push(j===0 || j===64 || k===20 ? snoutEdges[0][j] : k===0 ? snoutEdges[1][j]
        : put(0,y,v*flankWidth(tip,q),pigment(0,q,1)))
      if (j && k) {
        if (j>1) I.push(capRow[k-1],row[k-1],capRow[k])
        if (j<64) I.push(capRow[k],row[k-1],row[k])
      }
    }
    capRow=row
  }

  // The diffuse edge of a salmonid spot is carried by the scales. Lay in
  // its central irregular ink patch with a sharper, pigment-rich boundary.
  for (const s of [1,-1]) for (const dot of markings[s>0 ? 0 : 1]) {
    if (dot.q>.91) continue
    function centerMark(u,q,c) {
      if (dot.u>gill+.009) return skinAt(u,q,s,.00032,c)
      const {t,f,depth}=operculum(u,q)
      return skinAt(u,q,s,.00029+(t>=0 && t<=1 && f>0 && f<.919 ? depth : 0),c)
    }
    const n=24
    const center=centerMark(dot.u,dot.q,dot.pigment)
    for (let i=0;i<n;i++) {
      const a=tau*i/n
      const shape=.8/edge(dot,a)
      const u=dot.u+dot.a*shape*cos(a), q=dot.q+dot.b*shape*sin(a)
      centerMark(u,q,dot.pigment.clone().lerp(pigment(u,q,s),.21))
    }
    for (let i=0;i<n;i++) face(center,center+1+i,center+1+(i+1)%n,s)
  }

  // Map a point back to the gill plate so pigment also wraps over its ridges.
  function operculum(u,q) {
    const t=(.82-q)/1.68
    const round=pow(Math.max(0,sin(PI*t)),.72)
    const rear=gill-.044+.049*round-.025*t**4
    const f=clamp((u-rear)/(.004+.055*round)+.9)
    const ridge=fall((f-.26+.073*cos(t*8))/.059)
    const plate=sin(16*t+3*f)*sin(23*t-6*f)
    const depth=.00011+.0043*round*pow(f,.82)+round*(.0012*plate-.00058*ridge)*f
    return {t,f,ridge,plate,depth}
  }
  // Conformal circular patches for sensory pores, nostrils, and the eyes.
  // Radius and depth are separate: a recessed pupil sits under a convex cornea.
  function medallion(u,y,rx,ry,s,n,rings,shade) {
    const center=skin(u,y,s,rings[0][1],rings[0][2])
    let last
    for (let k=1;k<rings.length;k++) {
      const [radius,depth,color]=rings[k], start=P.length/3
      for (let j=0;j<n;j++) {
        const a=tau*j/n
        const c=shade ? shade(color,radius,a,k) : color
        skin(u+rx*radius*cos(a),y+ry*radius*sin(a),s,depth,c)
      }
      for (let j=0;j<n;j++) {
        const next=(j+1)%n
        if (k===1) face(center,start+j,start+next,s)
        else panel(last+j,last+next,start+next,start+j,s)
      }
      last=start
    }
  }
  const pore=[[0,.00038,ink],[.65,.00031,ink],[.89,.00044,slate],[1,.00028,opal]]
  const pupil=rgb('050b12'), iris=rgb(species.iris), lipPink=rgb('ddb7b2')
  const [ex,ey,er]=eye
  const frontLip=[]
  for (const s of [1,-1]) {
    const [rim,flash]=[rgb('5e6665'),rgb('f9fff7')]
    const eyeProfile=[
      [0,.442,pupil],[.16,.436,pupil],[.32,.409,pupil],
      [.49,.36,pupil],[.569,.31,pupil],[.581,.305,rim],
      [.594,.295,iris],[.62,.276,bronze],[.649,.264,iris],
      [.74,.199,iris],[.816,.126,iris],[.884,.089,opal],
      [.92,.065,rim],[.965,.044,ink],[.994,.038,ink],
      [1.03,.069,rim],[1.09,.104,opal],[1.145,.082,opal],[1.31,0,slate]
    ].map(([r,d,c])=>[r,d*er+.00018,c])
    medallion(ex,ey,er,er*.966,s,144,eyeProfile,(base,r,a,k)=>{
      const c=base.clone(), h=sin(a)
      if (r<.58) return c.lerp(slate,.159*smooth(.15,.53,r)*smooth(.0,.56,h))
      if (r>1) {
        const u=ex+r*er*cos(a), p=section(u)
        const q=(ey+er*.966*r*h-p.y)/p.h
        return c.lerp(pigment(u,q,s),smooth(1,1.31,r)).multiplyScalar(.74-.21*h+.14*cos(6*a))
      }
      const fiber=sin(48*a+.6*cos(8*a))*.13+sin(31*a+2.4*r)*.092+.14*(rand()-.5)
      if (k>=6 && k<=11) {
        c.lerp(gold,.15+.135*sin(12*a))
        c.lerp(slate,.51*smooth(.0,.82,h))
        c.lerp(headCap,.73*fall(h/.41)*smooth(.62,.85,r))
        c.multiplyScalar(.83-.19*h+fiber+.34*sin(3*a+.4)+.14*cos(7*a))
      }
      return c
    })
    // A short broken glint leaves most of the cornea dark.
    for (const [u,y,w,h,d] of [[-.203,.34,.119,.04,.411],[-.052,.36,.035,.022,.412]]) {
      medallion(ex+u*er,ey+y*er,w*er,h*er,s,22,
        [[0,d*er+.00031,flash],[.68,d*er+.00029,flash],[1,d*er+.00027,opal]])
    }
    const naris=ex*.51
    const nostril=[[0,.00045,pupil],[.46,.00052,pupil],[.78,.00099,ink],
      [.92,.00115,opal],[1.22,.00008,rim]]
    medallion(naris,level(naris,.46),.00291,.00224,s,28,nostril)
    medallion(naris-.006,level(naris-.006,.51),.00137,.00104,s,20,nostril)
    for (let j=0;j<9;j++) {
      const a=PI*(.18+.7*j/8)
      medallion(ex+1.57*er*cos(a),ey-1.31*er*sin(a),.00051,.00045,s,9,pore)
    }

    // The maxilla curves back underneath the orbit. A recessed mouth slit
    // separates the silvery upper lip and warmer, rolled lower lip.
    const lips=[
      [-1,.01,opal],[-.86,.26,silver],[-.69,.47,silver],[-.47,.63,lipPink],
      [-.32,.38,brown],[-.23,.21,ink],[-.085,.12,pupil],[.1,.12,pupil],
      [.205,.28,ink],[.31,.51,rim],[.43,.59,silver],[.67,.47,opal],[1,.015,slate]
    ]
    const rimRow=[]
    frontLip.push(rimRow)
    for (let i=0;i<=90;i++) {
      const t=i/90, u=jaw*t, y=gape(id,t)
      const width=Math.min(salmonid ? .0105-.0068*smooth(.21,.77,t) : .0046,section(u).h*.84)
      for (let j=0;j<lips.length;j++) {
        const [offset,relief,color]=lips[j]
        const l=width*offset*(1-.86*smooth(.79,1,t))
        const tone=color.clone()
        if (!salmonid) tone.lerp(headCap,.42)
        else if (offset>.26) tone.lerp(headCap,.39+.12*sin(7*t))
        if (offset>-.3 && offset<.26) tone.lerp(brown,salmonid ? .15 : .24)
        if (offset<-.4) tone.lerp(silver,.5*smooth(.11,.68,t))
        if (j===0 || j===lips.length-1) {
          const p=section(u)
          tone.lerp(pigment(u,(y+l-p.y)/p.h,s),.93)
        }
        const b=skin(u,y+l,s,.00015+width*.39*relief,tone)
        if (!i) rimRow.push(b)
        if (i && j) cell(b,lips.length,s)
      }
    }

    // A flattened, rounded maxillary blade drops behind the mouth corner.
    // Its lower edge is bone white on salmon and darker on herring.
    const maxilla=salmonid ? .009 : .0054
    for (let i=0;i<=66;i++) {
      const t=i/66, u=jaw*mix(.18,1.087,t)
      const radius=maxilla*(.29+.71*smooth(.32,.88,t))*sqrt(Math.max(.002,1-smooth(.89,1,t)))
      const mid=gape(id,u/jaw)+maxilla*(salmonid ? .77 : .9)
      for (let j=0;j<=14;j++) {
        const v=j/7-1
        const y=mid+radius*v
        const c=salmonid ? silver.clone().lerp(slate,.61+.18*v) : opal.clone().lerp(slate,.62)
        c.lerp(silver,.86*fall((v+.71)*4.8)).lerp(ink,.44*fall((v-.77)*5))
        const fade=smooth(0,.32,t)*smooth(1,.96,t)*smooth(1,.78,abs(v))
        const p=section(u)
        const tone=pigment(u,(y-p.y)/p.h,s).lerp(c,fade)
        const b=skin(u,y,s,.00014+radius*(.48-.22*v)*(1-v*v)*smooth(.01,.22,t),tone)
        if (i && j) cell(b,15,s)
      }
    }

    // Narrow branchiostegal ridges turn from below the jaw into the throat.
    for (let j=0;j<(salmonid ? 4 : 3);j++) {
      for (let i=0;i<=48;i++) {
        const t=i/48
        const u=mix(.69*jaw+.004*j,gill-.051+.011*j,t)
        const q=-.62-.065*j-.153*sin(t*2.38)+.103*t*t
        for (let k=0;k<=6;k++) {
          const f=k/6, height=q+.057*(f-.5)
          const c=pigment(u,height,s).lerp(f>.52 ? slate : silver,.58*sin(PI*t)*sin(PI*f))
          const b=skinAt(u,height,s,.00009+.00073*sin(PI*f)*sin(PI*t),c)
          if (i && k) cell(b,7,s)
        }
      }
    }

    // The gill cover is a separate curved plate with a pale, thin edge
    // and a shadowed slit. Anterior striations radiate toward the lower edge.
    const groove=rgb('242931'), slit=rgb('39262a')
    for (let i=0;i<=92;i++) {
      const t=i/92, q=.82-1.68*t
      const round=pow(Math.max(0,sin(PI*t)),.72)
      const rear=gill-.044+.049*round-.025*t*t*t*t
      const width=.004+.055*round
      const resolution=52
      for (let k=0;k<=resolution;k++) {
        const f=k/resolution, strip=f*26
        const u=rear+width*(f-.9)
        const color=pigment(u,q,s)
        const stria=.5+.5*cos(106*t+6*f+3*cos(t*16))
        const {ridge,plate,depth:relief}=operculum(u,q)
        const strength=round*smooth(0,.18,f)
        color.lerp(t<.48 ? opal : gold,.087*strength*(1+.27*stria))
        color.multiplyScalar(1+strength*(.144*stria+.27*plate+.29*fall((f-.71)*7)-.44*ridge))
        let depth=relief
        if (strip>=22 && strip<23) color.lerp(silver,.56*round)
        if (strip>=23 && strip<24) color.lerp(silver,.85*round)
        if (strip>=24 && strip<25) { color.lerp(groove,.99*round); depth*=.42 }
        if (strip>=25 && strip<26) { color.lerp(slit,.96*round); depth*=.25 }
        if (strip===26) { color.multiplyScalar(.79); depth=.00068 }
        const b=skinAt(u,q,s,depth,color)
        if (i && k) foldedCell(b,resolution+1,s)
      }
    }
    // A fine row of sensory pores follows the preopercle.
    for (let i=0;i<15;i++) {
      const t=.16+.72*i/14, q=.82-1.68*t
      const r=pow(sin(PI*t),.72)
      const u=gill-.044+.049*r-.025*t**4-.68*(.004+.055*r)
      medallion(u,level(u,q),.00052,.00044,s,8,
        [[0,.0023,slate],[.62,.00225,slate],[1,.00215,opal]])
    }

    // The herring's trunk lacks the pore-bearing lateral line. The other
    // species have a canal with a narrow light-reflecting ventral border.
    if (!herring) {
      const canal=[[0,silver],[.32,opal],[.54,slate],[.82,slate],[1,opal]]
      for (let i=0;i<=339;i++) {
        const u=mix(gill+.006,.818,i/339), q=lineQ(u)
        const p=section(u), w=(mackerel ? .0019 : .0022)*(1-.56*smooth(.58,.82,u))
        for (let k=0;k<canal.length;k++) {
          const [f,c]=canal[k]
          const tint=pigment(u,q,s).lerp(c,.39+.23*cos(i*tau/3)**4)
          const b=skinAt(u,q+(f-.5)*w/p.h,s,.00037+.000092*sin(f*PI),tint)
          if (i && k) cell(b,5,s)
        }
      }
    }

    if (mackerel) {
      // Paired low lateral keels at the narrow base of the caudal fin.
      for (const up of [1,-1]) for (let i=0;i<=25;i++) for (let k=0;k<=5;k++) {
        const t=i/25, h=k/5, u=.764+.097*t
        const q=up*(.16+.24*t)+.16*(h-.5)*(.14+.86*sin(t*PI))
        const crest=sin(t*PI)*sin(PI*h)
        const c=pigment(u,q,s).lerp(finColors[0].clone().lerp(opal,h*.54),.81*sqrt(crest))
        const b=skinAt(u,q,s,.00021+.0022*crest,c)
        if (i && k) foldedCell(b,6,s)
      }
    }
  }
  // Join the upper and lower lip ridges across the snout, following the
  // recess and keeping the vertical bridge below the outer profile.
  let lipRow
  for (let j=0;j<frontLip[0].length;j++) {
    const rim=frontLip[0][j], y=P[3*rim+1]/length, z=P[3*rim+2]/length
    const tone=new T.Color().fromArray(C,3*rim)
    const row=[]
    for (let k=0;k<=24;k++) {
      const v=k/12-1
      const lift=(.00025+.00084*(fall((j-3)*.74)+fall((j-10)*.74)))*(1-v*v)
      const i=k===0 ? frontLip[1][j] : k===24 ? rim : put(-lift,y,v*z,tone)
      row.push(i)
      if (j && k) I.push(lipRow[k-1],row[k-1],lipRow[k],lipRow[k],row[k-1],i)
    }
    lipRow=row
  }
  if (herring) {
    // Small keeled ventral scutes under the abdomen.
    for (let i=0;i<32;i++) {
      const u=.233+i*.0118
      for (const s of [1,-1]) for (let j=0;j<=5;j++) for (let k=0;k<=4;k++) {
        const t=j/5, a=k*.041
        const b=skinAt(u+.0119*t-.0047*sin(PI*k/8),-cos(a),s,
          .00018+.00122*t*(1-k/4),silver.clone().multiplyScalar(.88+.115*t))
        if (j && k) foldedCell(b,5,s)
      }
    }
  }

  // A fin is a thin closed volume, with corrugated soft rays that fork
  // distally. Each surface is sampled in ray number and distance from base.
  const [finBase,membrane,finTip]=finColors
  function fan(kind,rays,surface) {
    const fatty=kind==='adipose', tiny=kind==='finlet'
    const cols=tiny ? rays*5 : rays*8, rows=tiny ? 7 : 19
    const border=[], contour=[]
    for (let j=0;j<=cols;j++) contour.push(j*(rows+1))
    for (let k=1;k<=rows;k++) contour.push(cols*(rows+1)+k)
    for (let j=cols-1;j>=0;j--) contour.push(j*(rows+1)+rows)
    for (let k=rows-1;k>0;k--) contour.push(k)
    for (const s of [1,-1]) {
      const start=P.length/3
      border.push(contour.map(k=>start+k))
      for (let j=0;j<=cols;j++) {
        const t=j/cols, phase=t*rays
        const edgeDistance=Math.min(t,1-t)
        const scallop=.5-.5*cos(tau*phase)
        for (let k=0;k<=rows;k++) {
          const f=k/rows, cleft=smooth(.44,.91,f)
          const branch=.29*cleft
          const branch1=pow(.5+.5*cos((phase-branch)*tau),3)
          const branch2=pow(.5+.5*cos((phase+branch)*tau),3)
          const ray=fatty ? 0 : Math.max(branch1,branch2)
          const backbone=exp(-((t*rays)**2)*2)
          const segment=.73+.27*cos(tau*f*13+sin(6*t))
          const wave=.024*sin(t*48+2)+.018*sin(t*69+4)
          const wear=.0028*sin(t*91)+.003*sin(t*213+1)
          const scalloped=f*(1-(fatty ? 0 : .014*scallop+.48*wear)*smooth(.62,1,f))
          const [u,y,z]=surface(t,scalloped)
          const thickness=fatty ? .00024+.004*sin(t*PI)*sin(PI*f) :
            (tiny ? .5 : 1)*(.00013+(.00053*ray+.00091*backbone)*(1-.82*f)
              +.00135*(1-f)**2)
          const light=(.27+.67*sin(PI*f))*(1-.46*backbone)
          const c=finBase.clone().lerp(membrane,light).lerp(finTip,.66*smooth(.79,1,f))
          if (kind==='tail') {
            c.lerp(finTip,.61-.51*smooth(.01,.28,edgeDistance))
            c.lerp(opal,.11*fall((f-.42)/.24))
            c.multiplyScalar(.84+.18*sin(16*t+2*f)+.055*cos(6*phase+8*f))
          }
          if (kind==='pectoral') c.lerp(trout ? headCap : finTip,.32+.18*(1-f))
          if (kind==='dorsal' && mackerel) c.lerp(ink,.59*exp(-((t-.12)**2)*31))
          if (kind==='pelvic' && salmonid) c.lerp(chalk,.48*backbone)
          if (kind==='anal' && salmonid) c.lerp(chalk,.23*(1-f)+.24*backbone)
          if (fatty) c.lerp(finBase,.61).lerp(trout ? headCap : ink,.56*smooth(.53,.99,f))
          if (trout && kind==='dorsal') {
            const dot=sin(27*t+.37*sin(15*f))*sin(19*f+.56*sin(11*t))
            c.lerp(headCap,.29).lerp(ink,.86*smooth(.51,.92,dot))
          }
          if (id==='salmon' && kind==='dorsal') {
            c.lerp(ink,.5*smooth(.38,.99,f)+.24*fall((t-.31)*4))
          }
          c.multiplyScalar(.945+wave-.45*ray*segment+.084*cleft-.17*backbone)
          c.lerp(chalk,.08*ray*smooth(.08,.46,f)*(1-f))
          const point=put(u,y,z+s*thickness,c)
          if (j && k) cell(point,rows+1,s)
        }
      }
    }
    // Seal the perimeter independently to leave the broad surface normals smooth.
    const [front,back]=border
    let orientation=0
    for (let i=0;i<front.length;i++) {
      const a=3*front[i], b=3*front[(i+1)%front.length]
      orientation+=P[a]*P[b+1]-P[a+1]*P[b]
    }
    function wallVertex(index) {
      const j=index*3,k=P.length/3
      P.push(P[j],P[j+1],P[j+2])
      C.push(C[j],C[j+1],C[j+2])
      return k
    }
    for (let i=0;i<front.length;i++) {
      const j=(i+1)%front.length
      const a=wallVertex(front[i]),b=wallVertex(front[j])
      const c=wallVertex(back[j]),d=wallVertex(back[i])
      if (orientation>0) I.push(b,a,d,b,d,c)
      else I.push(a,b,d,b,c,d)
    }
  }

  const fork=trout ? .977 : mackerel ? .898 : herring ? .91 : .949
  const half=salmonid ? .108 : mackerel ? .098 : .094
  const wrist=trout ? .036 : herring ? .019 : mackerel ? .012 : .027
  fan('tail',20,(t,f)=>{
    const v=t*2-1, d=abs(v)
    const x=fork+(1-fork)*pow(d,trout ? 2 : salmonid ? 1.81 : 1.43)
    const y=v*half*(.982+.017*v)+.0012*sin(7*v)
    const u=mix(.827,x-.003*(1-v)*.5*d,f)
    const arch=(salmonid ? .008 : -.003)*v*sin(PI*f)-.008*v*d**4*sin(tau*f)
    return [u,mix(wrist*v*.76,y,f)+arch,.003*sin(PI*f)*sin(3.8*v+f)]
  })

  // Median fins: individual rays rise from the curving dorsal or ventral
  // outline rather than a straight chord. The rear rays trail back.
  function median(kind,rays,x0,x1,up,reach,front,back,curve) {
    fan(kind,rays,(t,f)=>{
      const u=mix(x0,x1,t)
      const swept=reach*(.83+.17*cos(PI*t))+curve*sin(PI*t)
      const h=mix(front,back,t)+front*(.081*sin(PI*t*1.7)-.053*sin(PI*t*3.3))
      const root=level(u,up*.956)
      const y=level(u,up)+up*h
      return [u+swept*f, mix(root,y,f)+up*.003*sin(PI*f)*sin(PI*t),.002*sin(PI*f)*sin(PI*t)]
    })
  }
  if (mackerel) {
    median('dorsal',12,.267,.403,1,.074,.043,.004,.004)
    median('dorsal',11,.552,.638,1,.052,.029,.003,.001)
    median('anal',11,.574,.646,-1,.052,.026,.003,.001)
    for (const up of [1,-1]) for (let i=0;i<5;i++) {
      const x=.668+.0302*i
      fan('finlet',3,(t,f)=>{
        const u=x+.015*t, tip=x+.024-.003*t
        const rise=(.008-.0006*i)*(1-.88*t)
        return [mix(u,tip,f),mix(level(u,up*.904),level(u,up)+up*rise,f)+up*.0017*sin(f*PI),0]
      })
    }
  } else if (herring) {
    median('dorsal',17,.391,.511,1,.075,.053,.008,.002)
    median('anal',18,.599,.736,-1,.052,.019,.004,.006)
  } else {
    median('dorsal',13,.354,.482,1,.068,trout ? .041 : .061,.009,.004)
    median('anal',11,.612,.717,-1,.052,trout ? .041 : .05,.009,.003)
    fan('adipose',5,(t,f)=>{
      const u=.716+.044*t
      return [u+(.008+.015*t)*f-.003*t*sin(PI*f),
        level(u,.937)+(.004+(trout ? .019 : .024)*sin(PI*t*.88))*f,0]
    })
  }

  for (const side of [1,-1]) {
    const p=gill+.007
    const sweep=salmonid ? .123 : herring ? .139 : .11
    const drop=salmonid ? .049 : herring ? .026 : -.006
    fan('pectoral',mackerel ? 18 : 15,(t,f)=>{
      const origin=mackerel ? .31 : herring ? -.41 : -.32
      const u=p+.013*t, q=origin-(mackerel ? .29 : .246)*t
      const y=level(u,q), z=flankWidth(section(u),q)-.0023
      const tipU=p+sweep*(1-.65*t+.064*sin(PI*t))
      const tipY=level(p,origin-.04)-drop*(1-.46*t)-(salmonid ? .029 : .021)*t-.015*sin(PI*t)
      const z1=z+(mackerel ? .026 : .043)-.014*t
      return [mix(u,tipU,f),mix(y,tipY,f)+.004*sin(PI*f),
        side*(mix(z,z1,f)+.01*sin(PI*f))]
    })
    const v=mackerel ? .334 : herring ? .516 : .498
    fan('pelvic',9,(t,f)=>{
      const u=v+.033*t, y=level(u,-.823)
      const tipU=v+.077+.021*t+.009*sin(PI*t)
      const tipY=level(v,-1)-(salmonid ? .038 : .024)+.024*t-.006*sin(PI*t)
      return [mix(u,tipU,f),mix(y,tipY,f),side*(mix(.012+.004*t,.049-.014*t,f)+.006*sin(PI*f))]
    })
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(P,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(C,3))
  geometry.setIndex(I)
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  const material=new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.344,metalness:.225
  })
  const model=new T.Group()
  model.userData.size=length
  model.name=id
  const mesh=new T.Mesh(geometry,material)
  mesh.name=id+' • master'
  model.add(mesh)
  return model
}
