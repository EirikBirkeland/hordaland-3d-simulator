import {codUV,codMap} from './cod-pattern.js'
import * as T from '../../vendor/three/three.module.js'

export const ids = ['cod', 'saithe', 'pollack', 'haddock', 'whiting']

// Length, body depth, breadth, jaw advance, caudal notch, caudal spread,
// eye radius, barbel length and the local colours of the skin and fins.
const species = {
  cod:     [.81, 1,    1,    -.009, .007, .089, .0185,.054, '504d3c 9c844c cdbc8e f1eedf 685839 f5eed3 bd883c'],
  saithe:  [.79, .89,  .80,   .009, .052, .114, .017, 0,    '14333e 436d6a 82939c e2e6e1 364856 ecf2f2 b4a568'],
  pollack: [.66, .92,  .79,   .019, .032, .098, .022, 0,    '283d37 77724f b6a878 e4e3dd 656545 564936 ad8547'],
  haddock: [.52, .99,  .78,  -.013, .030, .106, .024, .017, '46444a 827e79 b8c1ca e4e9e9 4d6070 272427 bab193'],
  whiting: [.37, .80,  .695, -.009, .009, .080, .022, 0,    '342d32 756566 bdbab9 e9e6dd 525055 685045 bfa26c']
}

const V = (x,y,z) => new T.Vector3(x,y,z)
const C = s => new T.Color('#'+s)
const mix = (a,b,t) => a.clone().lerp(b,t)
const dim = (c,t) => c.clone().multiplyScalar(t)
const lerp = (a,b,t) => a+(b-a)*t
const sat = x => Math.min(1,Math.max(0,x))
const smooth = x => sat(x)**2*(3-2*sat(x))
const { PI, sin, cos, exp } = Math
const bump = t => exp(-t*t)

function noise(x,y) {
  const hash = (i,j) => {
    const a = sin(78.24*i + 11.79*j)*43758.545
    return a-Math.floor(a)
  }
  const i=Math.floor(x), j=Math.floor(y), u=smooth(x-i), v=smooth(y-j)
  return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)
}

// C1 interpolation along unevenly spaced section planes. Zero slope at extrema.
function section(curve,x) {
  let i=0
  while(i+2<curve.length && curve[i+1][0]<x) ++i
  const a=curve[i], b=curve[i+1], h=b[0]-a[0], t=sat((x-a[0])/h)
  function tangent(p,q,k) {return (q[k]-p[k])/(q[0]-p[0])}
  return a.slice(1).map((value,j)=>{
    const k=j+1, d=tangent(a,b,k)
    const left = i ? tangent(curve[i-1],a,k) : d
    const right = i+2<curve.length ? tangent(b,curve[i+2],k) : d
    const m = left*d>0 ? 2*left*d/(left+d) : 0
    const n = right*d>0 ? 2*right*d/(right+d) : 0
    return lerp(value,b[k],smooth(t))+h*t*(1-t)*((1-t)*m-t*n)
  })
}

// Station, crown, keel, half breadth. Coordinates in fractions of total length.
const sections = [
  [0, -.006,-.014,0], [.005,.006,-.025,.019], [.016,.014,-.037,.029],
  [.039,.023,-.048,.038], [.074,.039,-.058,.048], [.124,.062,-.069,.058],
  [.175,.078,-.080,.066], [.239,.091,-.088,.069], [.311,.097,-.096,.071],
  [.371,.098,-.098,.070], [.45,.091,-.093,.064], [.55,.076,-.076,.052],
  [.655,.057,-.052,.036], [.755,.039,-.033,.024], [.831,.027,-.022,.015],
  [.858,.026,-.022,.013], [.89,.030,-.027,.009], [.911,.015,-.012,.001]
]

function headShape(id,u) {
  const nape=bump((u-.181)/.106), orbit=bump((u-.095)/.062)
  const tip=bump(u/.047), chest=bump((u-.32)/.166)
  switch(id) {
    case 'cod': return [.002*nape-.002*orbit, -.007*chest, 1+.054*nape]
    case 'saithe': return [.005*orbit+.007*chest,.004*nape+.002*chest,1-.087*tip]
    case 'pollack': return [-.005*orbit+.005*tip,.005*nape-.006*tip,1-.082*orbit]
    case 'haddock': return [.015*nape+.006*orbit,.003*chest-.003*orbit,1+.078*orbit]
    case 'whiting': return [.007*nape+.004*orbit,.005*chest,1-.044*nape]
  }
}

export function build(id, detail='high') {
  if (detail === 'master' || detail === 'high') return closeGadoid(id,detail==='master')
  const [length,depth,breadth,jaw,notch,spread,eye,beard,palette]=species[id]
  const [back,olive,side,belly,fin,stripe,iris] = palette.split(' ').map(C)
  const cod=id==='cod', saithe=id==='saithe', pollack=id==='pollack'
  const haddock=id==='haddock', whiting=id==='whiting'
  const low=detail==='low'
  const n=(l,m)=>low ? l : m
  const dark=C('1a1915'), white=C('f6f4dd')
  const positions=[], colors=[], indices=[], uv=[]
  function point(p,c) {
    positions.push(p.x*length,p.y*length,p.z*length)
    colors.push(c.r,c.g,c.b)
    return positions.length/3-1
  }
  function quad(a,b,c,d,flip=false) {
    if (flip) indices.push(a,c,b,a,d,c)
    else indices.push(a,b,c,a,c,d)
  }
  function join(a,b,flip=false,loop=false,body=false) {
    for(let j=0;j<a.length-(loop ? 0 : 1);j++) {
      const k=(j+1)%a.length
      // At a closed end avoid placing a triangle entirely on the centre seam.
      if(body && !positions[3*a[j]+2] && !positions[3*b[k]+2]) quad(b[j],b[k],a[k],a[j],flip)
      else quad(a[j],b[j],b[k],a[k],flip)
    }
  }
  function profile(u) {
    let [hi,lo,w]=section(sections,u)
    const [crown,chin,width]=headShape(id,u)
    hi=hi*depth+crown+.005*bump((u-.109)/.054)
    lo=lo*depth+chin
    w*=breadth*width
    return {hi,lo,w}
  }
  function advance(u,y) {
    const lever = sat((y+.020)/.020)
    return (Math.abs(jaw)*(jaw>0 ? lever : 1-lever)+.003*bump((y+.010)/.0034))*smooth(1-u/.082)
  }
  function skin(u,y,s,extra=0) {
    const {hi,lo,w}=profile(u)
    const t=2*(y-lo)/(hi-lo)-1
    const width=w*sat(1-t*t)**(.45+.08*smooth((u-.3)/.5))
    return V(.5-u-advance(u,y),y,s*(width+extra))
  }
  function line(u) {
    if(saithe) return .009-.005*u
    const crest = pollack ? .037 : haddock ? .021 : cod ? .038 : .018
    return .004+crest*bump((u-.263)/(pollack ? .122 : .206))
  }
  function paint(u,y,t,s,i,j) {
    const upper=smooth((t+.24)*1.55), lower=smooth((-t-.13)*1.54)
    let c=mix(mix(side,olive,upper),back,smooth((t-.32)*1.64))
    c=mix(c,belly,lower)
    const gill=bump((u-.185)/.073)*bump((t+.36)/.35)
    c=mix(c,iris,.26*gill)
    const grain=sin(i*217.987+j*27.51+s*1.6)
    if(cod) {
      c.setScalar(1)
    } else {
      c=mix(c,olive,.19*noise(u*39,y*34)*upper)
      c=mix(c,side,.27*bump((t-.18)/.17))
      c=mix(c,belly,.18*bump((t+.35)/.11))
      if(haddock || whiting) {
        // The haddock thumbprint sits high, well distinct from the axillary mark of whiting.
        const mark=haddock ? bump((u-.292)/.022)*bump((y-.004)/.020)
                           :bump((u-.257)/.010)*bump((y+.004)/.013)
        c=mix(c,dark,.989*smooth(2.6*mark))
      }
    }
    return dim(c,1+grain*(.026+.091*(1-lower)))
  }

  // Reserve closely spaced, longitudinal rows in the hull for the sensory line.
  const stations = low ? [0,.027,.1,.192,.32,.45,.59,.714,.827,.871,.909]
           : [0,.011,.026,.052,.085,.12,.164,.202,.237,.27,.296,.33,.371,.419,.47,.532,.60,.67,.724,.78,.835,.869,.898]
  const rowCount=n(4,9)
  const seamIndices=new Map()
  for (const s of [-1,1]) {
    let prev
    for(let i=0;i<stations.length;i++) {
      const u=stations[i], {hi,lo}=profile(u)
      const tLine=Math.min(.40,Math.max(.04,(2*line(u)-hi-lo)/(hi-lo)))
      const gap=Math.min(.105,(haddock ? .006 : .0053)/(hi-lo))
      const lower=n(2,4)
      const angles=[]
      for(let j=0;j<lower;j++) angles.push(lerp(-PI/2,Math.asin(tLine-gap),j/lower))
      if (!low) angles.push(Math.asin(tLine-gap),Math.asin(tLine),Math.asin(tLine+gap))
      else angles.push(Math.asin(tLine))
      const over=rowCount+1-angles.length
      for(let j=1;j<=over;j++) angles.push(lerp(Math.asin(tLine+gap),PI/2,j/over))
      const row=angles.map((angle,j)=>{
        const isLine = j===lower+(low ? 0 : 1)
        const t=sin(angle)
        const y=lerp(lo,hi,(1+t)/2)
        const p=skin(u,y,s)
        const seam=j===0 || j===rowCount || i===0 || i===stations.length-1
        const key=i*(rowCount+1)+j
        if(seam && s>0) return seamIndices.get(key)
        if(seam) p.z=0
        let col=paint(u,y,t,s,i,j)
        if(cod) codUV(uv,u,t,tLine,s)
        else if(isLine) col=mix(col,stripe,smooth((u-.205)*26)*(low ? .27 : .98))
        col=mix(col,dim(fin,1.05),smooth((u-(cod ? .857 : .803))*12))
        const index=point(p,col)
        if(seam) seamIndices.set(key,index)
        return index
      })
      if(prev) join(prev,row,s>0,false,true)
      prev=row
    }
  }

  // Small conformal surface details. Distances are measured on the lateral projection.
  function trace(s,path,width,ink,offset) {
    let previous
    for(let i=0;i<path.length;i++) {
      const [u,y,k=1]=path[i], a=path[Math.max(i-1,0)], b=path[Math.min(path.length-1,i+1)]
      const du=b[0]-a[0], dy=b[1]-a[1], r=width*k/Math.hypot(du,dy)
      const row=[-1,1].map(t=>{
        const p=skin(Math.max(0,u+t*dy*r),y-t*du*r,s,offset)
        if(u<.022) {
          p.x+=.0016*smooth(1-u/.022)
          if(u===0) p.z=0
        }
        return point(p,ink)
      })
      if(previous) join(previous,row,s<0)
      previous=row
    }
  }

  for(const s of [-1,1]) {
    const eu=cod ? .108 : saithe ? .105 : haddock ? .102 : .101, ey=(cod ? .022 : .019)*depth
    const count=n(6,10)
    const eyeHeight=n(.004,.007)
    const lens=(u,y,h)=>skin(u,y,s,h)
    const rings = low ? [[.69,.004,dark],[1,.002,iris]]
            : [[.57,.006,dark],[.64,.0053,iris],[.92,.004,iris],[1.1,.002,back]]
    const pupil=point(lens(eu,ey,eyeHeight),C('030b12'))
    let prev
    for(const [r,h,c] of rings) {
      const row=[]
      for (let i=0;i<count;i++) {
        const a=i*PI*2/count
        const tint=r>.57 && r<1 ? .83-.37*sin(a)+.15*cos(a*7) : 1
        row.push(point(lens(eu-eye*r*cos(a),ey+eye*r*sin(a),h),dim(c,tint)))
      }
      if(prev) join(prev,row,s<0,true)
      else for(let j=0;j<count;j++) {
        const k=(j+1)%count
        indices.push(pupil,row[s>0 ? j : k],row[s>0 ? k : j])
      }
      prev=row
    }
    if(!low) {
      function disc(u,y,ru,ry,h,c) {
        const ring=[]
        for(let i=0;i<8;i++) {
          const a=PI*i/4
          ring.push(point(lens(u-ru*cos(a),y+ry*sin(a)*s,h),c))
        }
        for(let i=2;i<8;i++) indices.push(ring[0],ring[i-1],ring[i])
      }
      disc(eu-eye*.265,ey+eye*.28,eye*.15,eye*.115,eyeHeight+.001,dim(white,1.9))
      const seam=dim(fin,.52)
      const jawEnd=cod ? .14 : pollack ? .13 : haddock ? .095 : .108
      const mouth=[[0,-.010,.78],[.002,-.010],[.006,-.010],[.012,-.011],[.022,-.012],[.036,-.013],
                   [jawEnd*.47,-.015*depth-.006*(1-depth)],[jawEnd*.65,-.018*depth],[jawEnd*.8,-.024*depth],
                   [jawEnd*.93,-.029*depth,.93],[jawEnd,-.030*depth,.7],[jawEnd+.002,-.027*depth,.08]]
      trace(s,mouth,.0016,dim(fin,.45),.002)
      const flap=[[.203,.040,.18],[.217,.036,.48],[.226,.030,.68],[.234,.021],[.238,.010],[.240,.001],
                  [.24,-.008],[.237,-.019],[.229,-.033],[.219,-.042],[.208,-.049],[.195,-.055,.89],
                  [.178,-.060,.63],[.148,-.061,.1]]
      trace(s,flap.map(([u,y,k])=>[u,y*depth,k]),.0014,seam,.0013)
    }
  }

  if(beard && (!low || cod)) {
    const steps=n(2,4), count=n(3,5)
    let previous
    for(let i=0;i<=steps;i++) {
      const r=i/steps, w=(.0041-.0038*r)*(cod ? 1 : .69)
      const u=.034+beard*(.27*r+.48*r*r)
      const y=profile(.034).lo+.004-beard*(1.3*r-.37*r*r)
      const row=[]
      for(let j=0;j<count;j++) {
        const a=2*PI*j/count
        row.push(point(V(.5-u+w*cos(a),y-.64*r*w*cos(a),w*sin(a)),mix(belly,iris,.20+.16*r)))
      }
      if(previous) join(previous,row,true,true)
      previous=row
    }
  }

  // Loft the web along each ray, pinching the two surfaces together at the margin.
  function web(steps,normal,shape,color) {
    const radial=n(1,2)
    for(const face of [-1,1]) {
      let previous
      for(let i=0;i<=steps;i++) {
        const v=i/steps
        const {root,tip,curve=0,width=.0016}=shape(v)
        const row=[]
        for(let j=0;j<=radial;j++) {
          const t=j/radial, p=root.clone().lerp(tip,t)
          const thickness=j===radial || !i || i===steps ? 0 : width*(.90-.37*t)*(i%2 ? .78 : 1)
          p.z+=sin(t*PI)*curve+face*thickness
          row.push(point(p,color(v,t)))
        }
        if(previous) join(previous,row,face!==normal)
        previous=row
      }
    }
  }

  function median(above,start,end,height,apex,steps) {
    const sign=above ? 1 : -1
    const edge=u=>above ? profile(u).hi : profile(u).lo
    const leading=start+(end-start)*(haddock&&above&&start<.3 ? .43 : .31)
    const silhouette=[
      [0,start-.003,.024],[.09,lerp(start,leading,.55),.78],
      [.16,lerp(start,leading,.86),.976],[.22,leading,1],
      [.40,lerp(leading,apex,.33),.84],[.68,lerp(leading,apex,.81),.436],
      [.84,lerp(end,apex,.83),.289],[.93,apex,.19],[1,apex,.063]
    ]
    web(steps,-sign,v=>{
      const a=lerp(start,end,v)
      const [b,amp]=section(silhouette,v)
      const base=V(.5-a,edge(a)-sign*.004,0)
      const top=V(.5-b,edge(b)+sign*amp*height*(1+.029*sin(v*steps*PI*.93)),0)
      return {root:base,tip:top,curve:.0015*sin(v*PI)}
    },(v,t)=>{
      const light=above ? olive : side
      const shade=(haddock&&above&&start<.3) ? dim(fin,.59) : fin
      let c=mix(shade,light,(above ? .24 : .44)*bump((t-.54)/.38))
      if(cod && above) c=dim(c,.62+.9*noise(v*9,3*t))
      if(!above && cod) c=mix(c,belly,.18)
      if(t===0) c=mix(c,above ? back : belly,.42)
      return dim(c,(t===1 ? .72 : 1)*(v===0 ? .81 : 1))
    })
  }
  const first=whiting ? .26 : pollack ? .288 : haddock ? .237 : .273
  const gap=cod ? .031 : whiting ? .015 : .022
  median(true,first,.396,haddock ? .088 : cod ? .053 : .049,.410,n(4,8))
  median(true,.396+gap,.609,whiting ? .039 : .046,.624,n(4,9))
  median(true,.609+gap,.790,haddock ? .042 : .037,.812,n(4,8))
  median(false,cod ? .425 : haddock ? .390 : .295,cod ? .60 : .61,.037,.622,n(4,9))
  median(false,.61+gap,.787,.033,.811,n(4,8))

  // A broad, nearly squared tail in cod, deeply forked in saithe.
  web(n(6,12),1,v=>{
    const t=2*v-1, f=Math.abs(t)
    const u=.866+.009*(1-f)
    const round=.006*bump((f-.998)/.07)+.0012*cos(27*v*PI)
    const x=-.504+notch*(1-f**1.32)+round
    return {
      root:V(.5-u,.024*depth*t+.002,0),
      tip:V(x,spread*t+.002,0),width:.0039
    }
  },(v,t)=>{
    const outer=Math.abs(2*v-1)
    let c=mix(fin,olive,.39*bump((t-.51)/.43))
    if(cod) c=dim(c,1+t*(.86*noise(v*12,t*5)-.39))
    return dim(c,outer>.94 || t===1 ? .78 : 1)
  })

  for(const s of [-1,1]) {
    const pectoral=[[0,.268,.005],[.205,.356,-.002],[.386,.398,-.012],
                    [.546,.388,-.025],[.83,.331,-.047],[1,.284,-.043]]
    web(n(4,7),-1,v=>{
      const [u,y]=section(pectoral,v)
      const root=skin(.246+.015*v,depth*(.002-.039*v),s,-.0025)
      const tip=V(.5-u,depth*y,s*(breadth*.067+.004+.024*sin(PI*v)**.75))
      return {root,tip,curve:s*.004}
    },(v,t)=>{
      const tint=mix(fin,side,.25*t+.2*v)
      return whiting ? mix(tint,dark,bump((v-.255)/.32)*bump(t/.29)) : tint
    })

    const pelvic=[[0,.225,-.063],[.23,.308,-.113],[.452,.319,-.127],
                  [.71,.28,-.121],[1,.236,-.092]]
    web(n(3,5),-1,v=>{
      const [u,y]=section(pelvic,v)
      const root=skin(.203+.013*v,depth*(-.056-.011*v),s,-.002)
      const tip=V(.5-u,y*depth,s*breadth*(.047+.018*sin(PI*v)))
      return {root,tip,curve:s*.002,width:.00135}
    },(v,t)=>mix(side,belly,.63*t+.14*v))
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const group=new T.Group()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.08})
  if(cod) material.map=codMap(geometry,uv)
  group.add(new T.Mesh(geometry,material))
  group.name=id
  group.userData.size=length
  return group
}

// Close inspection model. Each hemi-section is one continuous surface from
// keel to crown. Densely spaced sections track the lips and eyelids forward,
// then follow staggered courses of cycloid scales along the trunk.
function closeGadoid(id,master) {
  const [length,depth,breadth,jaw,notch,span,eye,beard,palette] = species[id]
  const [back,olive,side,belly,fin,stripe,iris] = palette.split(' ').map(C)
  const cod=id==='cod', saithe=id==='saithe', pollack=id==='pollack'
  const haddock=id==='haddock', whiting=id==='whiting'
  const mouthEnd = cod ? .134 : pollack ? .119 : haddock ? .085 : whiting ? .107 : .111
  const eyeU = cod ? .109 : saithe ? .117 : haddock ? .094 : whiting ? .116 : .121
  const eyeY = (cod ? .016 : saithe ? .012 : pollack ? .009 : haddock ? .014 : .003)*depth
  const tau=PI*2, sq=x=>x*x
  const bone=C('e6d9bb'), black=C('111316'), silver=C('d3e2e6')
  const amber=C('a97644'), umber=C('55341f'), rye=C('d9ab69')
  const gum=C('8b6654'), crease=C('241716'), inner=C('160e11')
  const green=C('407566'), lead=C('143642')
  const pallor = cod ? bone : silver
  const points=[], colors=[], faces=[], uv=[]

  function vertex(p,c) {
    points.push(length*p.x,length*p.y,length*p.z)
    colors.push(sat(c.r),sat(c.g),sat(c.b))
    return points.length/3-1
  }
  function bridge(a,b,flip=false,loop=false,body=false) {
    for(let j=0;j<a.length-(loop ? 0 : 1);j++) {
      const k=(j+1)%a.length
      let x=a[j], y=b[j], z=b[k], w=a[k]
      if(body && !points[3*x+2] && !points[3*z+2]) [x,y,z,w]=[y,z,w,x]
      if(flip) faces.push(x,z,y,x,w,z)
      else faces.push(x,y,z,x,z,w)
    }
  }

  // Main section planes. Local adjustments below them shape the forehead,
  // posterior gill ridge and the tighter ventral profile of Pollachius.
  const curves=[
    [0,.004,-.022,0],[.001,.005,-.024,.009],[.006,.010,-.030,.021],
    [.016,.016,-.037,.030],[.038,.024,-.049,.039],[.071,.039,-.059,.049],
    [.108,.058,-.068,.057],[.136,.070,-.072,.061],[.173,.078,-.078,.066],
    [.212,.086,-.086,.070],[.271,.096,-.092,.073],[.343,.099,-.097,.072],
    [.405,.095,-.098,.068],[.486,.085,-.086,.061],[.573,.073,-.068,.049],
    [.642,.059,-.051,.037],[.726,.044,-.035,.026],[.798,.031,-.026,.017],
    [.844,.026,-.022,.014],[.867,.027,-.023,.012],[.882,.029,-.026,.010],
    [.896,.027,-.024,.007],[.913,.012,-.009,0]
  ]
  function profile(u) {
    let [hi,lo,w]=section(curves,u)
    const [crown,chin,width]=headShape(id,u)
    hi=hi*depth+crown+(saithe || pollack ? .005 : .002)*bump(u/.013)
    lo=lo*depth+chin
    w*=width
    return {hi,lo,w:w*breadth}
  }

  // Two nested plates, one shallow preopercular ridge and a free posterior edge.
  // Signed distance in the projected plane also controls their natural shading.
  function skull(u,y) {
    const e=Math.hypot((u-eyeU)/(eye*1.10),(y-eyeY)/eye)
    const flapY=(y+.006*depth)/(.056*depth)
    const flapX=(u-.153+.013*flapY+.006*bump((flapY+.68)/.25))/.091
    const flap=(Math.hypot(flapX,flapY)-1)*.075
    const cover=smooth((u-.144)/.047)*smooth((.048*depth-y)/.018)
    const arcY=(y+.002*depth)/(.043*depth)
    const arcX=(u-.134+.009*arcY)/.073
    const arc=(Math.hypot(arcX,arcY)-1)*.061
    const arch=smooth((u-.14)/.035)*smooth((.033*depth-y)/.018)
    const maxilla=y-jawHeight(u)+depth*(.013+.005*bump((u-mouthEnd)/.02)-.004*bump((u-.051)/.026))
    const pad=bump((u-.74*mouthEnd)/.042)
    const gash=bump((flap-.001)/.00185)*cover
    const rim=bump((flap+.0032)/.003)*cover
    const innerRidge=bump((arc+.002)/.003)*arch
    const fold=bump((arc-.001)/.0018)*arch
    const orbit=bump((e-1.18)/.21)
    const ridge=bump((y-eyeY-.013*depth-.27*(u-eyeU))/.007)*bump((u-eyeU)/.049)
    const lip=bump((maxilla+.001)/.0033)*pad
    const chin=bump((maxilla+.005)/.0017)*pad
    const temple=bump((u-.174)/.041)*bump((y-.017*depth)/.025)
    const cheek=bump((u-.165)/.038)*bump((y+.018*depth)/.026)
    const relief=.0018*rim-.0015*gash+.00096*innerRidge-.00036*fold+
      .00167*orbit+.0012*ridge+.0013*lip-.00058*chin+.0037*cheek-.0017*temple
    return {relief,gash,rim,innerRidge,fold,ridge,lip,chin,orbit}
  }
  function jawHeight(u) {
    const r=u/mouthEnd
    const gape=cod ? .018 : pollack ? .030 : saithe ? .021 : haddock ? .013 : .014
    const tip=pollack ? .0021 : saithe ? -.002 : haddock ? -.014 : -.010
    const bend=sat(.62*r+.38*smooth(r))
    return depth*(tip-gape*bend-.002*bump((r-.932)/.141))
  }
  function halfWidth(u,y,p) {
    const t=(2*y-p.hi-p.lo)/(p.hi-p.lo)
    return p.w*sat(1-t*t)**(.447+.092*smooth((u-.3)/.53))
  }

  // Signed tissue profile from lower chin to upper snout. The darkest
  // section lies behind both lip edges, including around the front seam.
  function surface(u,y,s,p=profile(u),head=null) {
    const t=(2*y-p.hi-p.lo)/(p.hi-p.lo)
    const open=smooth((mouthEnd+.005-u)/.021)
    const d=(y-jawHeight(u))/(.009*depth)
    const lip=bump((Math.abs(d)-.435)/.215)
    const notch=bump(d/.21)
    const exposed=smooth((d+.55)/1.10)
    const nose=bump(u/.037)
    const protrusion=Math.abs(jaw)*(jaw>0 ? exposed : 1-exposed)*nose*(.94+.12*Math.abs(d)*bump(d))
    const cap=(haddock ? .003 : .0058)*bump(u/.010)*t*t
    const anterior=bump(u/.009)
    const relief=(.0012*lip-.0017*notch-.00032*bump((Math.abs(d)-.88)/.24))*open
    const base=u>.222 && u<.303 ? .00153*bump((u-.254)/.010)*bump((y+.016*depth)/.015) : 0
    const sculpt=head ? head.relief*sat(1-t*t)+base : 0
    const z=halfWidth(u,y,p)+sculpt+relief*Math.sqrt(1-anterior*anterior)
    return V(.5-u-cap-protrusion+anterior*relief,y,s*z)
  }
  function lateral(u) {
    if(saithe) return .0082-.0041*u+.0005*sin(10*u)
    const crest=pollack ? .032 : haddock ? .026 : cod ? .037 : .018
    const length=pollack ? .149 : whiting ? .181 : .212
    return .003+crest*bump((u-(pollack ? .300 : .273))/length)
  }

  // Rust spots have a pale reticulated margin. Warp the field before
  // measuring it so neighbouring markings may run together on the back.
  function fleck(u,y,s) {
    const a=(u+.26*y)*43+6.6*s, b=(y-.27*u)*51+29
    const x=a+.19*sin(1.8*b)+.47*noise(a*1.1,b*1.2)
    const z=b+.16*sin(1.6*a)+.43*noise(a*.82+44,b*1.23)
    const blotch=.46*noise(x,z)+.31*noise(x*1.94+11,z*1.79)
                +.15*noise(a*.49,b*.48)+.08*noise(a*4.16,b*4.53)
    return smooth((blotch-.501)*(master ? 12 : 5.8))
  }

  // Place a single melanophore cluster within each irregular, oblique
  // cell. Its centre, radius and optical density vary independently.
  function mottles(u,y) {
    const x=(.78*u+.626*y)*92, v=(.78*y-.626*u)*102
    const i=Math.floor(x), j=Math.floor(v)
    const h=sin(i*7.87+j*39.173)*1911
    const k=sin(i*31.73+j*8.127)*3913
    const b=sin(i*12.21+j*73.11)*128.79
    const dx=x-i-.50-.27*sin(h), dy=v-j-.50-.26*cos(k)
    const r=.10+.154*(b-Math.floor(b))
    return Math.exp(-(dx*dx+dy*dy)/(r*r))*(.66+.32*sin(41*h+7*k))
  }

  const brassy=C('b59c6d'), pearl=C('d2d3d4'), opal=C('a2bac7')
  const wine=C('504049'), metal=C('b9988b'), charcoal=C('29202a')
  const freckle=C('162133'), bronze=C('714125'), moss=C('7a7961')
  const warmWhite=C('ede8d0'), steel=C('44515b')
  function skinColour(u,y,t,s,head,body=false) {
    const upper=smooth((t+.12)*1.65), lower=smooth((-t-.09)*1.56)
    const seamWeight=Math.max(smooth((Math.abs(t)-.77)/.22),smooth(1-u/.030))
    const z=s*Math.sqrt(sat(1-t*t))*.07*smooth(u/.023)
    // Cross-fade to an overhead projection along the crown and snout.
    const dust=lerp(noise(381*u,477*y+s*39),noise(341*u,399*z+190*y),seamWeight)-.5
    const shading=lerp(noise(13*u+12*s,19*y+31),noise(19*u,24*z+31),seamWeight)-.5
    let c=mix(mix(side,olive,upper),back,smooth((t-.305)*1.55))
    c=mix(c,belly,lower)
    const field=lerp(noise(67*u+17*s,91*y+2.1*s),noise(67*u,91*z+11*y),seamWeight)
    const grain=lerp(noise(212*u+57*s,263*y+6*s),noise(212*u,263*z+9*y),seamWeight)
    const band=y-lateral(u), arch=bump((t-.44)/.32)
    const upperDust=smooth((t+.035)*3.6)
    const pepper=master ? lerp(mottles(u+s*2.3,y),mottles(u,z+.11*y),seamWeight)
      : smooth((grain-.71+.09*dust)*5.1)*.51
    const headDust=bump((u-.100)/.097)*bump((t-.29)/.53)
    const sheen=(.54+.46*field)*bump((band+.007+.005*shading)/.017)
    if(cod) {
      // The bilateral pattern is carried in UV space. Vertex colour now
      // describes only local relief, tissue shading and the unwrapped eyelid.
      if(body)c.setScalar(1)
      else c=mix(c,umber,.43*headDust*pepper)
      c.multiplyScalar(.97+.15*shading+.12*dust)
    } else {
      if(saithe) {
        c=mix(c,green,.44*arch)
        c=mix(c,lead,.72*smooth((t-.55)*2.4))
        c=mix(c,brassy,arch*field*.30)
        c=mix(c,steel,.49*bump((band+.007)/.016))
        c=mix(c,silver,.29*bump((t+.37)/.18))
        c=mix(c,freckle,sat((1.35*pepper+.19*smooth((field-.79)*6))*upperDust))
      } else if(pollack) {
        c=mix(c,brassy,.50*arch)
        c=mix(c,amber,.32*bump((band+.003)/.018))
        c=mix(c,pearl,.46*bump((band+.043)/.027))
        c=mix(c,lead,.33*smooth((t-.53)*2.1))
        c=mix(c,umber,.84*pepper*upperDust)
      } else if(haddock) {
        // The shoulder blotch reaches the dark canal. Smaller broken
        // islands of brown show through silver along the back.
        const x=(u-.304-.13*y)/.018
        const h=(y-.011)/.0185
        const print=smooth(((master ? 1.24 : 1.38)-Math.hypot(x,h)+.20*(grain-.5)+.095*dust)*(master ? 3.4 : 2.5))
        c=mix(c,metal,.32*bump((t-.37)/.35))
        c=mix(c,moss,.42*smooth((shading+.14)*3.7)*arch)
        c=mix(c,silver,.24*bump((t+.24)/.3))
        c=mix(c,charcoal,.75*pepper*upperDust)
        c=mix(c,black,(.94+.052*grain)*print)
      } else {
        // Bronze-violet half bars are strongest above the shoulder stripe.
        const x=u*24+.29*sin(119*y+u*8)+.36*shading+grain*.15
        const bars=smooth((noise(x,14*y)-.39)*3.4)*smooth((u-.21)*12)
        c=mix(c,metal,.44*bump((band+.013)/.009))
        c=mix(c,wine,.45*upperDust)
        c=mix(c,charcoal,.68*bars*upperDust)
        c=mix(c,pearl,.27*upperDust*(1-bars)*field)
        c=mix(c,opal,.26*bump((t+.24)/.19))
        c=mix(c,black,.96*smooth((1.26-Math.hypot((u-.256)/.011,(y+.006)/.010)+.19*dust)*3))
      }
      const shine=(haddock ? .108 : whiting ? .42 : .24)*sheen
      c=mix(c,silver,shine*smooth((u-.19)/.071))
      c.multiplyScalar(1+.22*shading+.19*dust+.24*(grain-.5))
    }
    if(head) {
      const {gash,rim,innerRidge,fold,ridge,lip,chin,orbit}=head
      const pad=bump((u-.172)/.057)*bump((y+.016*depth)/.034)
      const plate=noise(32*u+39*s,64*y)
      const jawLight=bump((y-jawHeight(u)+.013)/.006)*bump((u-.067)/.058)
      c=mix(c,cod ? amber : pollack ? warmWhite : silver,(.16+.38*plate)*pad)
      if(!cod) {
        c=mix(c,opal,.33*pad*bump((plate-.68)/.132))
        c=mix(c,brassy,.34*pad*bump((plate-.30)/.162))
      }
      c=mix(c,pallor,sat(.12*rim+.065*innerRidge+.08*ridge+.14*lip+.25*jawLight))
      c=mix(c,steel,.51*gash)
      c.multiplyScalar(1-.21*fold-.16*chin-.105*orbit+.28*pad*dust)
      const d=(y-jawHeight(u))/(.009*depth)
      const weight=smooth((mouthEnd+.005-u)/.021)
      const lips=mix(olive,bone,d>0 ? .24 : .76)
      c=mix(c,lips,.54*bump((Math.abs(d)-.477)/.318)*weight)
      c=mix(c,gum,.32*bump((Math.abs(d)-.213)/.159)*weight)
      c=mix(c,inner,.83*smooth((.204-Math.abs(d))*8.3)*weight)
    }
    return c
  }

  const steps=master ? [[0,0],[24,.018],[96,.153],[160,.255],[560,.854],[588,.913]]
    : [[0,0],[4,.018],[16,.153],[26,.255],[75,.854],[79,.913]]
  const sections=master ? 588 : 79
  const around=master ? 128 : 22, lineRow=master ? 75 : 13
  const seam=new Map()
  for(const s of [-1,1]) {
    let previous
    for(let i=0;i<=sections;i++) {
      const [station]=section(steps,i)
      const row=[]
      const scales=smooth((station-.211)/.064)*smooth((.887-station)/.063)
      const fromHead=smooth((station-.15)/.074)
      for(let j=0;j<=around;j++) {
        const edge=i===0 || i===sections || !j || j===around
        const key=i*(around+1)+j
        if(edge && s===1) {
          row.push(seam.get(key))
          continue
        }
        const distance=j-lineRow
        const course=scales*smooth((Math.abs(distance)-3)/5)*smooth(Math.min(j,around-j)/7)
        const shift=master ? .00165*sin(PI*(j%4)/4)+.000165*sin(j*1.39) : .0014*sin(i*6.17+j*3.718)
        const u=station+shift*course
        const prof=profile(u)
        const {hi,lo}=prof, mid=(hi+lo)/2, half=(hi-lo)/2
        const angle=y=>Math.asin(Math.max(-.999,Math.min(.999,(y-mid)/half)))
        let a=(j/around-.5)*PI
        if(fromHead>0) {
          // Keep five rows on the lateral canal, with finer edging and
          // small pore openings. Its width diminishes on the caudal peduncle.
          const start=lateral(u)+.00031*sin(38*u)+.00009*sin(151*u)
          const width=(cod ? .0021 : whiting ? .00121 : .00150)*(master ? 1 : 1.35)*(1-.32*smooth((u-.57)/.31))
          const bot=angle(start-width), top=angle(start+width)
          if(distance< -2) a=lerp(-PI/2,bot,j/(lineRow-2))
          else if(distance>2) a=lerp(top,PI/2,(distance-2)/(around-lineRow-2))
          else a=angle(start+distance*width/2)
        }
        let y=mid+half*sin(a)
        // Concentrate two of the coarser rows just under the haddock's
        // lateral canal so the shoulder spot retains its oval outline.
        if(!master && haddock && (distance===-3 || distance===-4)) {
          const aim=distance===-3 ? .013 : -.001
          y=lerp(y,aim,bump((u-.304)/.041))
        }
        if(fromHead<1) {
          const gape=jawHeight(u), gap=Math.min(.0095*depth,.87*(hi-gape),.87*(gape-lo))
          const lower=angle(gape-gap), upper=angle(gape+gap)
          const center=master ? 48 : 8, radius=master ? 12 : 2
          let snout
          if(j<center-radius) snout=mid+half*sin(lerp(-PI/2,lower,j/(center-radius)))
          else if(j>center+radius) snout=mid+half*sin(lerp(upper,PI/2,(j-center-radius)/(around-center-radius)))
          else snout=gape+(j-center)*gap/radius
          y=lerp(snout,y,fromHead)
        }
        const t=(y-mid)/half
        const head=u<.286 ? skull(u,y) : null
        const p=surface(u,y,s,prof,head)
        let c=skinColour(u,y,t,s,head,true)
        if(cod)codUV(uv,u,t,(lateral(u)-mid)/half,s)
        if(course>0) {
          // Low angled myomeres change the reflection on the flank.
          const chevron=u+.009*Math.cos((t+.05)*5.23)+.0012*sin(35*u+6*t)
          const muscle=course*bump((t+.14)/.65)*sin(chevron*158+.8*sin(u*61))
          p.z+=s*.00031*muscle
          c.multiplyScalar(1+muscle*(cod ? .036 : .075))
        }
        if(master && course>0) {
          // A subtly undercut rear edge, brighter exposed arc and variable
          // guanine reflection for each overlapping row of cycloid scales.
          const arc=i+2*((j>>2)%2)
          const phase=arc%4
          const facet=(noise((arc>>2)+13*s,(j>>2)*3.61)-.5)
          const sheen=cod ? .84 : saithe ? 1.19 : 1
          const value=phase===0 ? -.154 : phase===3 ? .098 : .012
          const tone=course*sheen*(.151*facet+value)*(.52+.48*bump(t/.63))
          c.multiplyScalar(1+tone)
          c=mix(c,pallor,course*(.010+.047*sat(facet*2.5))*(phase===3 ? 1 : .16))
          const tile=(phase===0 ? -.000024 : phase===3 ? .000045 : .000012)
          const relief=course*(tile*(1+facet*.39)+.000029*facet)
          p.z+=s*relief*Math.sqrt(sat(1-t*t))
          p.y+=relief*t
        }
        if(Math.abs(distance)<=2 && u>.205) {
          const origin=saithe ? .223 : haddock || whiting ? .209 : .226
          const strength=smooth((u-origin)/.009)*smooth((.862-u)/.028)
          const border=Math.abs(distance)===2
          const pore=(master && i%5===0 && !distance)
          if(!cod){
            if(!border) c=mix(c,pore ? dim(stripe,.61) : stripe,strength*(distance ? .86 : 1))
            else c.multiplyScalar(1-.10*strength)
          }
          p.z+=s*strength*(pore ? -.000021 : border ? -.000055 : .000092)
        }
        c=mix(c,fin,smooth((u-(cod ? .857 : .836))/.069))
        if(edge) p.z=0
        const index=vertex(p,c)
        if(edge) seam.set(key,index)
        row.push(index)
      }
      if(previous) bridge(previous,row,s>0,false,true)
      previous=row
    }
  }

  // Rotational patches follow the skull's curvature. The annular iris has
  // radial stromal streaks, a darker limbus and an upper orbital fold.
  function patch(n, rings, s, sample) {
    const center=sample(0,0)
    let previous
    for(const r of rings) {
      const row=Array.from({length:n},(_,j)=>sample(r,j*tau/n))
      if(previous) bridge(previous,row,s<0,true)
      else for(let j=0;j<n;j++) {
        const k=(j+1)%n
        faces.push(center,row[s>0 ? j : k],row[s>0 ? k : j])
      }
      previous=row
    }
  }

  const pupilDark=C('03070a'), pupilBlue=C('233d49'), sky=C('c5ebff')
  for(const s of [-1,1]) {
    const projected=(u,y,h)=>surface(u,y,s,profile(u),skull(u,y)).add(V(0,0,s*h))
    const profileEye=projected(eyeU,eyeY,0)
    const slope=(projected(eyeU+.001,eyeY,0).z-projected(eyeU-.001,eyeY,0).z)*s/.002
    const tilt=(projected(eyeU,eyeY+.001,0).z-projected(eyeU,eyeY-.001,0).z)*s/.002
    function cornea(dx,dy,r) {
      const u=eyeU-dx*eye, y=eyeY+dy*eye
      const p=projected(u,y,0)
      const sphere=s*profileEye.z+eye*(tilt*dy-slope*dx+.50-.32*r*r)
      p.z=s*lerp(sphere,s*p.z+.0008,smooth((r-.82)/.39))
      return p
    }
    const rings=master ? [.084,.172,.27,.324,.36,.392,.418,.444,.467,.495,.52,.54,.567,.597,.615,.633,.655,.69,.74,
      .79,.83,.881,.914,.931,.95,.972,.985,1.014,1.039,1.08,1.12,1.183,1.237,1.34,1.44]
      : [.39,.597,.655,.79,.931,1.08,1.25]
    patch(master ? 120 : 18,rings,s,(r,a)=>{
      const dx=r*cos(a)*1.026, dy=r*sin(a)*.977*(r<.607 && (saithe || haddock) ? 1.048 : 1)
      const irisRadius=r+.009*cos(7*a)+.005*sin(26*a)
      const p=cornea(dx,dy,r)
      let c
      if(r<.607) {
        const reflect=.70*smooth((dy-.013)/.425)+.25*bump((dy-.295-.051*cos(6*dx))/.052)
        c=mix(pupilDark,pupilBlue,reflect)
        const caustic=bump((r-.516)/.037)*bump((cos(a)-.09)/.56)
        c=mix(c,sky,caustic*(dy>0 ? .082 : .032))
      } else if(r<.986) {
        const grain=.48*cos(44*a+5*r)+.33*sin(17*a+6*r)+.23*sin(8*a+10*r)+
          .41*(noise(dx*14,dy*14)-.5)
        const bright=bump((irisRadius-.633)/.029)
        const crescent=smooth((r-.746)*6.6)*smooth((.46-sin(a))*1.55)
        const ring=saithe ? green : pollack ? umber : haddock ? steel : whiting ? wine : amber
        c=mix(iris,ring,sat((r-.714)*4.3-.52*grain))
        c=mix(c,cod || pollack ? rye : bone,bright*.90)
        c=mix(c,cod ? bone : silver,(whiting || haddock ? .90 : .76)*crescent)
        c=mix(c,black,.39*smooth((r-.93)/.061))
        c.multiplyScalar(.89-.27*sin(a)+.24*grain)
      } else {
        const u=eyeU-dx*eye, y=eyeY+dy*eye
        const q=profile(u)
        const tint=skinColour(u,y,(2*y-q.hi-q.lo)/(q.hi-q.lo),s,skull(u,y))
        c=mix(mix(black,tint,.29),tint,smooth((r-.994)/.185))
        c=mix(c,iris,.16*bump((r-1.136)/.035))
        p.z+=s*.00085*bump((r-1.10)/.052)
        if(r>1.18) p.z-=s*.00157*smooth((r-1.18)/.26)
      }
      return vertex(p,c)
    })
    // Small asymmetric highlights above the corneal dome.
    for(const [cx,cy,radius] of [[.235,.341,.096],[-.322,-.238,.031]]) {
      patch(master ? 28 : 6,master ? [.25,.65,.91,1] : [.82],s,(r,a)=>{
        const dx=cx+radius*r*cos(a), dy=cy+radius*.756*r*sin(a)
        const p=cornea(dx,dy,Math.hypot(dx/1.026,dy/.977))
        p.z+=s*.000134
        return vertex(p,dim(sky,(cy>0 ? 1.19 : .61)*(1-.77*smooth((r-.6)/.4))))
      })
    }

    // Raised paired nares with a flattened dark inlet and a small valve.
    for(const [u0,y0,ru,ry] of [[.052,.007,.0031,.00185],[.064,.0104,.0044,.00244]]) {
      patch(master ? 32 : 6,master ? [.40,.57,.74,.85,1,1.26,1.52] : [.59,1.19],s,(r,a)=>{
        const u=u0-ru*r*cos(a), y=y0*depth+ry*r*(sin(a)-.187*cos(a))
        const h=.00048+.00154*bump((r-.87)/.238)*(1-.43*cos(a))
        const tint=mix(dim(olive,.28),olive,smooth((r-.46)/.44))
        return vertex(projected(u,y,h),mix(tint,side,.38*bump((r-1.18)/.29)))
      })
    }
    // The thin, raised posterior lip of the operculum is modelled on its
    // own contour to keep it continuous across the longitudinal skin rows.
    let coverPrev
    const coverN=master ? 142 : 17, breadthN=master ? 20 : 4
    for(let i=0;i<=coverN;i++) {
      const t=i/coverN, a=lerp(-1.476,1.231,t)
      const fade=smooth(t/.164)*smooth((1-t)/.166)
      const row=[]
      for(let j=0;j<=breadthN;j++) {
        const r=lerp(.874,1.101,j/breadthN)
        const u=.153+.091*r*cos(a)-.013*r*sin(a)-.006*bump((r*sin(a)+.68)/.25)
        const y=depth*(-.006+.056*r*sin(a))
        const head=skull(u,y), q=profile(u)
        const p=surface(u,y,s,q,head)
        const tSkin=(2*y-q.hi-q.lo)/(q.hi-q.lo)
        const shades=skinColour(u,y,tSkin,s,head)
        const lip=bump((r-.968)/.027)
        const cartilage=bump((r-.982)/.009)
        const gill=bump((r-1.004)/(master ? .014 : .034))
        const blend=smooth(j/(breadthN*.3))*smooth((breadthN-j)/(breadthN*.3))*fade
        p.z+=s*(blend*(.0017+.00026*lip+.00023*cartilage+.00045*gill)-.00056)
        let color=mix(shades,pallor,fade*(.135*lip+.16*cartilage))
        color=mix(color,crease,.42*gill*fade)
        color.multiplyScalar(1+.043*fade*lip*sin(a*81))
        row.push(vertex(p,color))
      }
      if(coverPrev) bridge(coverPrev,row,s<0)
      coverPrev=row
    }

    // Fine openings of the mandibular canal and the infraorbital arch.
    if(master) for(let k=0;k<17;k++) {
      const lower=k<8
      const t=lower ? k/7 : (k-8)/8
      const u=lower ? lerp(.041,.122,t) : lerp(.053,.162,t)
      const y=depth*(lower ? -.033-.016*t : .0008-.012*sin(t*PI)+.011*t)
      const radius=lower ? .00128 : .00086
      patch(12,[.35,.75,1,1.38],s,(r,a)=>{
        const p=projected(u+radius*r*cos(a),y-radius*.74*r*sin(a),.00031+.00022*bump((r-.94)/.19))
        return vertex(p,mix(dim(olive,.44),lower ? belly : side,smooth((r-.35)/.86)))
      })
    }
  }

  if(beard>0) {
    const steps=master ? cod ? 42 : 24 : 9, ringSize=master ? 24 : 7
    const anchor=surface(.034,profile(.034).lo,1)
    let previous
    for(let i=0;i<=steps;i++) {
      const t=i/steps
      const u=.5-anchor.x+beard*(.26*t+.53*t*t)
      const h=anchor.y+.006*(1-t)**3-beard*(1.33*t-.381*t*t)
      const incline=Math.atan2(.26+1.06*t,1.33-.762*t)
      const radius=(cod ? .00345 : .00212)*(.054+.946*(1-t)**.82)*(1+.36*bump(t/.15))
      const row=[]
      for(let j=0;j<ringSize;j++) {
        const a=tau*j/ringSize, r=radius*(1+.031*sin(i*.89+j*.25))
        const p=V(.5-u+r*cos(a)*cos(incline),h-r*cos(a)*sin(incline),r*sin(a)+.00076*t*t)
        const color=mix(belly,iris,.24*(1-t)+.11*noise(t*17,j*.3))
        row.push(vertex(p,dim(color,.92+.08*cos(a))))
      }
      if(previous) bridge(previous,row,true,true)
      previous=row
    }
    for(let i=1;i<previous.length-1;i++) faces.push(previous[0],previous[i],previous[i+1])
  }

  // Fin webs are continuous, pinched sheets. Supporting rays split distally,
  // giving both a shallow raised relief and a scalloped, lighter free margin.
  function fan(rays,steps,orientation,shape,tint,salt) {
    const samples=master ? 8 : 2
    const cols=rays*samples
    if(!master) steps=3
    for(const face of [-1,1]) {
      let previous
      for(let i=0;i<=cols;i++) {
        const v=i/cols
        const {root,tip,bow,width,curve=0}=shape(v)
        const row=[]
        const phase=(i%samples)/samples
        const scallop=.0041*(1-cos(phase*tau))+.004*sin(42*v+salt)*sin(73*v+salt)
        const raySeed=noise(5.8*Math.round(i/samples),salt)
        for(let j=0;j<=steps;j++) {
          const t=j/steps
          const split=master ? smooth((t-.54)/.42) : 0
          const dist=Math.min(phase,1-phase)
          const ridge=bump((dist-.219*split)/(.143-.027*split))
          const stretch=t*(1-scallop*smooth(Math.min(v,1-v)*28))
          const p=root.clone().lerp(tip,stretch)
          const offset=sin(t*PI)
          p.addScaledVector(bow,offset)
          const web=width*(.68+.32*sq(1-t))*(1-.86*t)
          const depth=web*(.65+.48*ridge*smooth(t*5))*(1+.23*raySeed*smooth(t*5))
          const edge=smooth(39*Math.min(v,1-v))*smooth((1-t)*10)
          p.z+=curve*offset+face*depth*edge
          let c=tint(v,t,p)
          const band=noise(v*47+salt,t*12)
          c.multiplyScalar(.93+.133*band+.163*t*(ridge-.5))
          c=mix(c,pallor,((.025+.096*raySeed)*ridge+.013*split)*smooth(t*5))
          c.multiplyScalar(1-.31*bump((t-.919)/.055))
          const fringe=haddock ? salt===1 || salt===4 || salt===5 || salt===8 ? .93 : .58
            : whiting && salt>=4 && salt!==6 ? .69 : cod && salt===8 ? .78 : .11
          const margin=smooth((t-.93)/.07)
          c=mix(c,pallor,fringe*margin*(master ? 1 : .32))
          if(salt===8) {
            const filament=bump((v-.17)/.066)
            c=mix(c,pallor,.72*filament)
            c.multiplyScalar(.69+.29*ridge+.18*filament)
          }
          if(salt===1 && haddock) c=mix(c,opal,.71*bump((v-.089)/.068))
          row.push(vertex(p,c))
        }
        if(previous) bridge(previous,row,face!==orientation)
        previous=row
      }
    }
  }

  function median(top,start,end,peak,height,last,rays,salt) {
    const sign=top ? 1 : -1
    const edge=u=>top ? profile(u).hi : profile(u).lo
    const first=salt===1
    const pointed=first && haddock
    const tall=pointed || first && whiting || saithe && salt===2
    const silhouette=pointed ? [
      [0,start+.006,.16],[.066,lerp(start,peak,.30),.425],
      [.134,lerp(start,peak,.69),.74],[.182,peak,1],
      [.225,peak-.004,.91],[.36,peak-.008,.72],[.57,peak-.004,.48],
      [.82,lerp(peak,last,.48),.22],[1,last,.032]
    ] : tall ? [
      [0,start+.004,.25],[.09,lerp(start,peak,.59),.70],
      [.19,peak-.005,.98],[.237,peak,1],[.43,lerp(peak,last,.35),.79],
      [.707,lerp(peak,last,.79),.46],[1,last,.033]
    ] : [
      [0,start+.004,.292],[.071,lerp(start,peak,.50),.792],
      [.136,lerp(start,peak,.78),.961],[.197,peak,1],
      [.274,lerp(peak,last,.13),.964],[.414,lerp(peak,last,.379),first ? .747 : .832],
      [.619,lerp(peak,last,.708),first ? .49 : .601],
      [.809,lerp(peak,last,.942),.365],[.917,last,.232],[1,last+.002,.073]
    ]
    fan(rays,15,-sign,v=>{
      const a=lerp(start,end,v)
      const [b,amp]=section(silhouette,v)
      const y=edge(b)+height*sign*amp
      return {
        root:V(.5-a,edge(a)-sign*.0038,0),
        tip:V(.5-b,y,.0033*sin(6*v+salt)*amp),
        bow:V(.0038*amp,sign*.0022*amp,0),width:.00152,curve:.0017*sin(PI*v)
      }
    },(v,t,p)=>{
      const shade=first && haddock ? mix(fin,green,.27) : fin
      let c=mix(shade,top ? olive : side,(top ? .23 : .43)*bump((t-.53)/.34))
      if(cod) {
        c=mix(c,top ? olive : bone,top ? .22 : .32)
        c=mix(c,top ? black : umber,(top ? .65 : .16)*fleck(2.18*(.5-p.x),p.y*1.93,salt))
      }
      const edge=smooth((t-.78)/.22)
      if(whiting && top) c=mix(c,moss,.41*bump((t-.64)/.24))
      c=mix(c,top ? back : belly,top ? .24*edge : .16*edge)
      c=mix(c,top ? back : belly,.64*smooth(1-3*t))
      return c
    },salt)
  }
  // First dorsal, then two shorter dorsal webs, two anal webs.
  const first=haddock ? .236 : pollack ? .308 : whiting ? .276 : saithe ? .287 : .287
  const peak=haddock ? .355 : pollack ? .369 : whiting ? .367 : saithe ? .349 : .338
  const height=haddock ? .104 : cod ? .067 : whiting ? .072 : saithe ? .064 : .073
  const gap=cod ? .035 : whiting ? .018 : .027
  median(true,first,.397,peak,height,.406,14,1)
  median(true,.397+gap,.610,saithe ? .519 : whiting ? .532 : .495,
    saithe ? .075 : whiting ? .052 : .056,.619,19,2)
  median(true,.61+gap,.788,.708,haddock ? .050 : saithe ? .045 : .040,.81,17,3)
  const anal=cod ? .441 : haddock ? .389 : whiting ? .308 : .336
  median(false,anal,.605,anal+(saithe ? .048 : .079),saithe ? .052 : whiting ? .024 : .036,.618,cod ? 19 : 24,4)
  median(false,.605+gap,.785,.695,saithe ? .045 : .035,.814,17,5)

  // Fork depth and distal curvature distinguish the tapered caudal peduncle
  // of saithe from the broad, slightly concave brush of the cod.
  fan(saithe ? 34 : 32,24,1,v=>{
    const t=2*v-1, f=Math.abs(t)
    const round=(saithe ? .004 : cod || whiting ? .011 : .008)*bump((f-1)/(cod || whiting ? .137 : .082))
    const end=-.502+notch*(1-f**(saithe ? 1.31 : 1.89))+round
    return {
      root:V(-.370+.013*f,.024*depth*t+.002,0),
      tip:V(end,span*t*(1+.037*t)+.001,.0029*sin(t*4)),
      bow:V(.0023*f,-.0032*t,0),width:.0054,curve:.0018*t
    }
  },(v,t,p)=>{
    const occlusion=bump((.5-v)/.34)
    let c=mix(fin,olive,.28*bump((t-.56)/.24))
    if(cod) {
      c=mix(c,rye,.13*occlusion)
      c=mix(c,umber,.61*fleck(.5-p.x,p.y,6))
    }
    c=mix(c,back,.47*smooth((t-.73)/.21))
    c=mix(c,side,.52*occlusion*smooth(1-t*2.2))
    c=mix(c,black,.32*bump((Math.abs(v-.5)-.20+.47*t)/.047)*smooth(1-2*t))
    return mix(c,fin,.88*smooth(1-t*2.9))
  },6)

  for(const s of [-1,1]) {
    // A single sweep angle across all rays prevents a folded top edge
    // when a pectoral is held low against the flank.
    const sweep=cod ? .14 : pollack ? .152 : saithe ? .135 : whiting ? .095 : .122
    const slope=cod ? -.023 : saithe ? .015 : pollack ? -.078 : whiting ? -.51 : -.276
    const openness=cod ? .89 : saithe ? .37 : whiting ? .52 : .55
    const pectoral=[[0,.12],[.14,.72],[.31,.97],[.399,1],[.54,.925],[.81,.56],[1,.12]]
    fan(17,19,-1,v=>{
      const [l]=section(pectoral,v)
      const a=.242+.015*v, h=depth*(.002-(saithe ? .024 : .036)*v)
      const u=a+sweep*l
      const y=h+(u-a)*(slope+(cod ? .20 : .038)*(.38-v))
      const root=surface(a,h,s,profile(a),skull(a,h))
      root.z-=s*.0024
      const flare=sin(PI*v)**.71
      const z=breadth*(.068+(.014+.023*openness)*flare+.003*sin(6*v))+.004
      return {
        root,tip:V(.5-u,y,s*z),bow:V(-.001,.00166*sin(PI*v),s*.0061),
        width:.00196,curve:s*.00139*sin(v*5)
      }
    },(v,t,p)=>{
      let c=mix(fin,side,.13*t+.28*v)
      if(whiting) c=mix(mix(c,bone,.68),black,bump((v-.261)/.36)*bump(t/.24))
      if(haddock) c=mix(c,silver,.56)
      if(pollack) c=mix(c,rye,.19)
      if(cod)c=mix(c,umber,.26+.19*fleck(.5-p.x,p.y,7*s))
      return dim(c,.78+.31*t)
    },7)

    // Lengthen the leading pelvic ray into a pale, swept filament.
    // The fin lies well forward of the anal web even in the flatter
    // swimming posture of Pollachius.
    const reach=cod ? .046 : saithe ? .057 : whiting ? .073 : haddock ? .050 : .069
    const drop=cod ? .075 : saithe ? .040 : whiting ? .073 : haddock ? .078 : .059
    const pelvic=[
      [0,.226,-.080],[.098,.213+.76*reach,-.071-.68*drop],
      [.167,.213+reach,-.071-drop],[.237,.212+.83*reach,-.071-.79*drop],
      [.46,.212+.57*reach,-.072-.74*drop],[.724,.212+.25*reach,-.071-.61*drop],
      [1,.209,-.084]
    ]
    fan(6,14,-1,v=>{
      const [u,y]=section(pelvic,v)
      const a=.215-.008*v, h=depth*(-.053-.017*v)
      const root=surface(a,h,s,profile(a),skull(a,h))
      root.z-=s*.0025
      return {
        root,tip:V(.5-u,y*depth,s*breadth*(.059+.012*sin(PI*v)-.013*v)),
        bow:V(.001,.0005,s*.0015),width:.00152
      }
    },(v,t)=>mix(cod ? iris : fin,belly,.27+.28*t+.11*v),8)
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const group=new T.Group()
  const material=new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:cod ? .43 : .38,metalness:saithe ? .14 : .075
  })
  if(cod) material.map=codMap(geometry,uv)
  const mesh=new T.Mesh(geometry,material)
  mesh.name=id+(master ? ' master' : ' high')
  group.add(mesh)
  group.name=id
  group.userData.size=length
  return group
}
