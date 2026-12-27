import * as T from '../../../vendor/three/three.module.js'

// Cetorhinus maximus in the feeding posture. Measurements below are in
// thousandths of length, u running aft. The pharynx, lips, gill folds and
// caudal peduncle all share one continuous skin.
const {sin,cos,max,min,abs,PI,floor}=Math
const tau=2*PI
const clamp=x=>max(0,min(1,x))
const mix=(a,b,x)=>a.map((v,i)=>v+(b[i]-v)*x)
const tint=(a,x)=>a.map(v=>v*x)
const slate=[.077,.084,.082],flank=[.174,.168,.15],pearl=[.405,.395,.345]
const gum=[.534,.462,.367],raker=[.33,.259,.18],throat=[.023,.011,.012]
const black=[.005,.007,.008],crease=[.026,.021,.02]
function skin(u,y,z) {
  // Smoky brown marbling breaks up the lighter belt under the flanks.
  const curl=sin(.082*u-.12*z+.069*y)+.51*cos(.18*y-.099*u)
  const a=sin(.051*u+.097*z+curl)*cos(.16*y-.04*u+.53*curl)
  const b=sin(.128*y+.06*z+.037*u+1.5*a)
  const grain=sin(74.87*u+34.37*y-9.45*z)*cos(61.76*z+45.38*u)
  const body=mix(slate,flank,clamp(.56-y/100+.13*b))
  const pale=clamp((-y+6*a+4*b-30)/35)
  const spot=clamp((a-.57)*2.2)*clamp(.92+.8*b)
  return tint(mix(body,pearl,.8*pale+.23*spot),.99+.14*a+.14*b+.12*grain)
}

// Cubic interpolant through successive measured cross sections.
function sample(rows,i,t) {
  const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(rows.length-1,i+2)]
  return b.map((v,k)=>v+.5*t*((c[k]-a[k])+t*((2*a[k]-5*v+4*c[k]-d[k])+t*(3*(v-c[k])+d[k]-a[k]))))
}

export function build(id,level='high') {
  const lod=['low','medium','high','master'].indexOf(level)
  const size=7.6, scale=size/1000, pos=[],col=[],ix=[]
  const pick=(...values)=>values[lod]
  function add(u,y,z,rgb) {
    pos.push((500-u)*scale,y*scale,z*scale)
    col.push(...rgb)
    return col.length/3-1
  }
  const pole=(...args)=>[add(...args)]
  function join(first,last,flip=false) {
    const a=flip?last:first,b=flip?first:last
    for(let j=0;j<max(a.length,b.length);j++) {
      const x=a[j%a.length],y=b[j%b.length]
      if(b.length>1)ix.push(x,y,b[(j+1)%b.length])
      if(a.length>1)ix.push(x,b[(j+1)%b.length],a[(j+1)%a.length])
    }
  }
  const ring=(n,f)=>Array.from({length:n},(_,j)=>f(cos(j*tau/n),sin(j*tau/n),j))
  const n=pick(8,16,36,96)
  let rim=pole(268,-9,0,black)
  function section(f) {
    const next=ring(n,f)
    join(rim,next)
    rim=next
  }
  // A broad horseshoe. The jaw corners recede much farther than the chin.
  const lip=(c,s)=>23+19*(1-c)+59*s*s
  function arch(u,c,s,rise=0) {
    const h=clamp((u-127)/109)
    return [u-10*c*c,-14+h*6+(62-12*h+rise)*c,(60-11*h+rise)*s*(1-.09*c)]
  }
  if(lod) {
    section((c,s)=>add(249,-9+25*c,24*s,throat))
    for(let g=4;g>=0;g--) {
      const start=143+g*22
      for(const [delta,offset,value] of (lod===1?[[8,1,.16],[0,-2,.55]]:
        lod===2?[[10,0,.09],[1,-4,.65],[-2,-3,.38],[-5,0,.18]]:
        [[10,0,.09],[5,-1,.22],[1,-4,.65],[-2,-3,.38],[-5,0,.18]])) {
        section((c,s,j)=>{
          const strength=clamp((abs(s)-.16)*2.5)
          const band=value*strength*(.9+.1*cos(j*PI))*(1-.13*g)
          return add(...arch(start+delta,c,s,offset*strength),mix(throat,raker,band))
        })
      }
    }
  } else section((c,s)=>add(...arch(154,c,s),throat))
  // Concentric pale folds give way to the dark filtering chamber.
  if(lod)for(const t of (lod===1?[.4]:[.8,.6,.4,.2])) {
    section((c,s,j)=>{
      const u=lip(c,s)+5,pleat=sin(j*12*tau/n)*abs(c)
      const p=mix([u,-19+61*c,63*s*(1-.16*c)],arch(136,c,s),t)
      return add(...p,tint(mix(gum,throat,t**.65),.83+.1*pleat))
    })
  }
  section((c,s)=>add(lip(c,s)+5,-19+61*c,63*s*(1-.16*c),gum))
  if(lod) section((c,s)=>add(lip(c,s),-19+63*c,65*s*(1-.16*c),tint(gum,1.19)))
  if(lod>=2) section((c,s)=>add(lip(c,s)-1,-19+65*c,67*s*(1-.16*c),[.339,.269,.203]))
  // Roll the upper jaw out and forwards to make the short conical rostrum.
  const face=[
    [1,-18,68,69,19,.15],[2,-18,76,72,25,.14],
    [13,-15,83,73,22,.12],[21,-11,83,76,-28,.1]
  ]
  function cheek(row,c,s) {
    const [d,y,h,w,nose,taper]=row
    return [lip(c,s)+d-min(nose,23+d)*max(0,c)**5,y+h*c,w*s*(1-taper*c)]
  }
  const layers=pick(1,1,2,7)
  for(let i=0;i<face.length;i++) {
    if(!lod&&i!==1&&i!==3)continue
    for(let k=0;k<(i===3?1:layers);k++) {
      const row=k?sample(face,i,k/layers):face[i]
      section((c,s)=>{
        const p=cheek(row,c,s)
        return add(...p,skin(...p))
      })
    }
  }
  // Five nearly circumferential openings, with thick overlapping rims.
  const folds=pick([[0,1,.66]], [[-9,0,1],[-4,3,1.18],[1,-4,0],[4,-2,.32]],
    [[-10,0,.97],[-3,4,1.2],[0,3,.93],[1,-6,0],[4,-4,.07],[7,-1,.7]],
    [[-10,0,.98],[-7,2,1],[-5,3,1.12],[-3,4,1.23],[-1,4.4,1.07],[0,4,.79],[.6,2,.37],
     [.9,-2,.05],[1.2,-6,0],[2.5,-6,.04],[4,-4,.15],[5,-2,.45],[7,-1,.77],[9,-.3,.96]])
  for(let i=0;i<5;i++)for(const [d,offset,value] of folds) {
    section((c,s)=>{
      const f=clamp((abs(s)-.21-.024*i)*3.1)
      const u=145+22*i+d-(6+1.3*i)*c*c+3*c
      const y=-8+.9*i+(85+i+offset*f)*c
      const z=(79+i+offset*f)*s*(1-.058*c)
      const base=skin(u,y,z)
      return add(u,y,z,mix(base,mix(crease,base,value),f))
    })
  }
  // Long fusiform trunk, pinched ahead of a broad flattened caudal root.
  const body=[[251,-3,89,82],[298,-2,89,81],[364,1,85,77],[441,3,78,71],
    [505,3,69,63],[582,3,56,52],[658,2,43,40],[735,2,30,29],
    [785,1,22,23],[822,1,18,21],[845,2,19,20],[873,4,23,15]]
  for(let i=0;i<body.length;i++) {
    if(!lod&&![0,3,6,9,11].includes(i))continue
    const steps=i===body.length-1?1:pick(1,1,2,13)
    for(let k=0;k<steps;k++) {
      const [u,y0,h,w]=k?sample(body,i,k/steps):body[i]
      section((c,s)=>{
        const keel=max(0,1-abs(u-817)/(u<817?96:56))*abs(s)**14
        const y=y0+h*c,z=(w+11*keel)*s
        const line=clamp(1-abs(y-8-5*sin(u*.01))/2)
        return add(u,y,z,tint(skin(u,y,z),1-.14*line+.17*keel))
      })
    }
  }
  join(rim,pole(895,6,0,slate))

  // Cross sections of a foil: span, leading and trailing stations, half
  // thickness and displacement. The thickest part is ahead of mid-chord.
  function fin(rows,side=0,small=false) {
    const n=small?pick(3,6,10,24):pick(4,8,14,36)
    const steps=small?pick(1,1,2,6):pick(1,1,3,9)
    const flip=side?side>0:rows[1][0]<rows[0][0]
    const point=(span,u,h,offset,color)=>{
      const z=side?span*side:h, y=side?offset+h:span
      return add(u,y,z,color??skin(u,y,z))
    }
    const [base,lead,trail,,offset=0]=rows[0]
    let prev=[point(base,(lead+trail)/2,0,offset)]
    for(let i=0;i<rows.length-1;i++) {
      if(!lod) {
        const keep=small?[0,rows.length-2]:rows.length>8?[2,5,7,9,11]:[0,2,4]
        if(!keep.includes(i))continue
      }
      for(let k=0;k<steps;k++) {
        if(!i&&!k&&lead===trail)continue
        const [span,a,b,r,shift=0]=sample(rows,i,k/steps)
        const next=ring(n,(c,s)=>{
          const u=a+(b-a)*(.5-.5*c)
          const h=s*max(.1,r)*(.95+.37*c)
          const y=side?shift+h:span,z=side?side*span:h
          const top=side?clamp(.72+s):1
          const worn=.19*clamp(-c*5-3.8)
          const color=mix(mix(skin(u,y,z),slate,.6*top),pearl,worn)
          return point(span,u,h,shift,tint(color,.95+.07*sin(u*.37+span*.31)))
        })
        join(prev,next,flip)
        prev=next
      }
    }
    const [tip,a,b,,shift=0]=rows.at(-1)
    join(prev,[point(tip,(a+b)/2,0,shift)],flip)
  }
  fin([[-116,956,956,0],[-103,939,952,2],[-72,904,936,5],[-37,872,926,9],
    [-13,849,924,15],[6,832,923,17],[29,849,928,14],[64,881,944,10],
    [104,915,966,6],[133,951,985,4],[141,962,983,3],[148,974,993,2],[161,1000,1000,0]])
  fin([[67,364,519,12],[82,384,504,13],[102,410,494,10],[139,444,492,6],
    [168,474,498,3],[176,488,500,2],[179,496,496,0]])
  fin([[24,674,742,5],[37,693,731,4],[55,721,729,1],[58,728,728,0]],0,true)
  fin([[-18,716,773,4],[-27,725,762,3],[-44,750,758,1],[-46,756,756,0]],0,true)
  for(const side of [-1,1]) {
    fin([[50,242,390,14,-26],[85,260,379,13,-31],[121,285,369,10,-37],
      [163,323,383,7,-45],[202,365,404,4,-57],[225,397,415,2,-68],[231,412,412,0,-71]],side)
    fin([[17,554,650,8,-40],[42,570,642,6,-43],[67,601,641,4,-51],
      [82,628,648,2,-57],[87,645,645,0,-59]],side,true)
  }

  // Place each eyelid and nasal fold in the local tangent plane of the
  // cheek. An undercut and a narrow amber limbus frame the dark cornea.
  function socket(row,c,side,width,height,profile,segments) {
    const s=side*Math.sqrt(1-c*c)
    const p=new T.Vector3(...cheek(face[row],c,s))
    const forward=new T.Vector3(...cheek(face[row-1],c,s)).sub(p).normalize()
    const along=new T.Vector3(...cheek(face[row],c*cos(.001)-s*sin(.001),s*cos(.001)+c*sin(.001))).sub(p)
    const normal=forward.clone().cross(along).normalize()
    const across=forward.clone().cross(normal)
    function place(x,y,z,color) {
      const v=p.clone().addScaledVector(forward,x).addScaledVector(across,y).addScaledVector(normal,z)
      return add(v.x,v.y,v.z,color)
    }
    let prev=[place(0,0,profile[0][1],black)]
    for(const [radius,depth,color] of profile) {
      const next=ring(segments,(a,b)=>{
        const highlight=radius<.43&&a>.26&&a<.74&&b*side>.66
        return place(width*radius*a,height*radius*b,depth,highlight?pearl:color)
      })
      join(prev,next)
      prev=next
    }
    join(prev,[place(0,0,-6,slate)])
  }
  for(const side of [-1,1]) {
    if(!lod) {
      socket(3,.63,side,6.8,5.9,[[1,1,black]],4)
      continue
    }
    const iris=[.189,.129,.058]
    const eye=lod===1?[[.48,3.4,black],[.66,3,iris],[.85,2,crease],[1.42,-4,flank]]:
      [[.34,3.6,black],[.45,3.4,black],[.5,3.27,iris],[.64,3,[.087,.08,.05]],
       [.7,2.6,black],[.79,2,crease],[.96,2.3,flank],[1.13,1.3,slate],[1.54,-4,flank]]
    socket(3,.63,side,6.8,5.9,eye,pick(0,8,16,40))
    if(lod>=2) {
      const nare=[[.5,1.1,black],[.7,1.8,crease],[.98,2.4,flank],[1.35,-2,slate]]
      socket(2,.86,side,5.6,2.5,nare,pick(0,0,10,24))
    }
  }

  // The combs point into the mouth from each gill arch. Each filament is
  // rooted in the wall and narrows toward a free, slightly recurved tip.
  function bristle(start,end,r,color,bow) {
    const p=new T.Vector3(...start),q=new T.Vector3(...end)
    const axis=q.clone().sub(p).normalize()
    const cross=axis.clone().cross(new T.Vector3(0,1,0)).normalize()
    const wide=axis.clone().cross(cross)
    let prev=pole(...start,color)
    for(const t of (bow?[0,.52]:[0])) {
      const center=p.clone().lerp(q,t).addScaledVector(wide,bow*sin(t*PI))
      const next=ring(bow?4:3,(c,s)=>{
        const width=r*(1-.68*t)
        const v=center.clone().addScaledVector(cross,c*width).addScaledVector(wide,s*width)
        return add(v.x,v.y,v.z,tint(color,1+.65*t))
      })
      join(prev,next)
      prev=next
    }
    join(prev,pole(...end,tint(color,1.7)))
  }
  if(lod>=2)for(let g=0;g<5;g++)for(const side of [-1,1]) {
    const count=lod===3?64:28
    for(let j=0;j<count;j++) {
      const a=.4+(PI-.8)*(j+.5+.2*(g%2))/count
      const c=cos(a),s=sin(a)*side,u=144+22*g
      const reach=6+7*abs(s)+1.2*sin(53*a)
      const shade=tint(raker,(.67-.09*g)*(.92+.11*cos(j*14)))
      bristle(arch(u,c,s,-2),arch(u-13,c,s,-reach),lod===3?.81:.97,shade,lod===3?.74:0)
    }
  }
  // Pin-sized hooked teeth. The midline of the upper jaw is nearly bare.
  if(lod===3)for(let j=0;j<236;j++) {
    const a=tau*j/236,c=cos(a),s=sin(a)
    if(c>.95&&j%6)continue
    const u=lip(c,s)
    bristle([u+4,-19+62*c,64*s*(1-.16*c)],[u+5.6,-19+59.9*c,61.6*s*(1-.16*c)],.49,gum,0)
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geometry.setIndex(ix)
  // Long triangles closing the fin roots can overpower the small adjacent
  // facets. Give each face equal weight along the thin trailing edges.
  const normals=new Float32Array(pos.length)
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  for(let i=0;i<ix.length;i+=3) {
    a.fromArray(pos,3*ix[i])
    b.fromArray(pos,3*ix[i+1]).sub(a)
    c.fromArray(pos,3*ix[i+2]).sub(a)
    b.cross(c).normalize()
    for(let j=i;j<i+3;j++) {
      const k=3*ix[j]
      normals[k]+=b.x
      normals[k+1]+=b.y
      normals[k+2]+=b.z
    }
  }
  geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
  geometry.normalizeNormals()
  const root=new T.Group()
  root.userData.size=size
  root.name='Brugde · Cetorhinus maximus'
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.61}))
  mesh.name=id
  root.add(mesh)
  return root
}
