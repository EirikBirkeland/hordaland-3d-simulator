import * as T from '../../../vendor/three/three.module.js'

const {PI, cos, sin, sqrt, exp} = Math
const tau = 2 * PI
const vec = (x,y,z) => new T.Vector3(x,y,z)
const shift = (p,d,k) => p.clone().addScaledVector(d,k)
const dye = (a,b,t) => new T.Color(a).lerp(new T.Color(b),T.MathUtils.clamp(t,0,1))
const noise = x => {
  const n = sin(31.517*x + 4.8)*35791.919
  return n-Math.floor(n)
}

// The small end faces of a tentacle or blade share vertices with much
// longer side walls. Weight the normals by corner angle to keep the lip round.
function normals(positions,indices) {
  const result = new Float32Array(positions.length)
  const a = vec(), ab = vec(), ac = vec(), normal = vec()
  function add(i,weight) {
    result[i] += normal.x*weight
    result[i+1] += normal.y*weight
    result[i+2] += normal.z*weight
  }
  for (let i=0;i<indices.length;i+=3) {
    const u = 3*indices[i], v = 3*indices[i+1], w = 3*indices[i+2]
    a.fromArray(positions,u)
    ab.fromArray(positions,v).sub(a)
    ac.fromArray(positions,w).sub(a)
    const area = normal.crossVectors(ab,ac).length()
    normal.normalize()
    const dot = ab.dot(ac)
    const alpha = Math.atan2(area,dot), beta = Math.atan2(area,ab.lengthSq()-dot)
    add(u,alpha)
    add(v,beta)
    add(w,PI-alpha-beta)
  }
  for (let i=0;i<result.length;i+=3) a.fromArray(result,i).normalize().toArray(result,i)
  return new T.BufferAttribute(result,3)
}

// Distances in mm along the rachis, including its terminal hook.
// The slight twist carries both lateral rows and the dorsal pores around the bend.
function frame(t) {
  const angle = Math.max(0,t-.846)*9.6
  const bend = 228/9.6
  const center = vec(2.6*(1-cos(PI*t)),228*Math.min(t,.846)+bend*sin(angle),
    -8*t*t+bend*(1-cos(angle)))
  const up = vec(.036*sin(PI*t),cos(angle),sin(angle)-.07*t).normalize()
  const side = vec(1,0,0).addScaledVector(up,-up.x).normalize()
  side.applyAxisAngle(up,.21*sin(5.7*t)-.13)
  const back = side.clone().cross(up)
  const radius = (7.3 + 3.1*exp(-((t-.037)**2)/.004) - 2.4*t)*(1-.83*t**12)
  return {center,up,side,back,radius}
}

export function build(id,level='high') {
  const lod = {low:0,medium:1,high:2,master:3}[level] ?? 2
  const positions = [], colors = [], indices = []
  function vertex(p,c) {
    colors.push(c.r,c.g,c.b)
    return positions.push(p.x*.001,p.y*.001,p.z*.001)/3-1
  }

  // Rows run counterclockwise looking down the axis from the distal end.
  function ring(prev,n,sample) {
    const row = Array.from({length:n},(_,i)=>sample(tau*i/n,i))
    if (prev) for (let i=0;i<n;i++) {
      const j = (i+1)%n
      indices.push(prev[i],prev[j],row[i],row[i],prev[j],row[j])
    }
    return row
  }
  function cap(row,p,c,base=false) {
    const pole = vertex(p,c)
    for (let i=0;i<row.length;i++) {
      const a = row[i], b = row[(i+1)%row.length]
      if (base) indices.push(b,a,pole)
      else indices.push(a,b,pole)
    }
  }

  // Pale swollen peduncle, longitudinal fibres and carmine sclerites.
  const sections = [10,27,46,90][lod], spokes = [5,8,14,28][lod]
  let stem
  for (let j=0;j<=sections;j++) {
    // Concentrate the distant mesh's last three segments in the hook.
    const t = lod ? j/sections : j<=7 ? j*.12 : .84+.16*(j-7)/3
    const {center,side,back,radius} = frame(t)
    stem = ring(stem,spokes,(a,k)=>{
      const fluting = sin(8*a+2*t) + .43*sin(12*a-4*t)
      const grain = noise(103*j+k)
      const r = radius*(.995+.023*fluting+.015*grain)
      const p = shift(center,side,r*cos(a)).addScaledVector(back,-r*sin(a)*.92)
      const c = dye(0xecd5b4,0xc33c55,(t-.038)*6)
      c.lerp(new T.Color(0xff9580),.3*sin(a)**4+.12*grain)
      return vertex(p,c.multiplyScalar(.86+.093*fluting+.09*grain))
    })
    if (j===0) cap(stem,center,new T.Color(0xaa7967),true)
  }
  const tip = frame(1)
  cap(stem,shift(tip.center,tip.up,.75),new T.Color(0xffba96))

  // Rotational sections of a feeding polyp, water intake or tentacle.
  // Each section specifies axial distance, radius, and colour in sRGB.
  function bud(start,axis,profile,n,end,bow,phase=0) {
    const u = vec().crossVectors(axis,Math.abs(axis.y)<.9 ? vec(0,1,0) : vec(0,0,1)).normalize()
    const v = axis.clone().cross(u)
    let row
    for (const [h,r,c] of profile) {
      const center = shift(start,axis,h)
      if (bow) center.addScaledVector(bow,h*h)
      row = ring(row,n,a=>{
        const p = shift(center,u,r*cos(a+phase)).addScaledVector(v,r*sin(a+phase))
        return vertex(p,new T.Color(c))
      })
      if (h===profile[0][0]) cap(row,start,new T.Color(profile[0][2]),true)
    }
    const apex = shift(start,axis,end[0])
    if (bow) apex.addScaledVector(bow,end[0]*end[0])
    cap(row,apex,new T.Color(end[1]))
  }

  // Small siphonozooids form staggered bands down the back of the stalk.
  if (lod===3) for (let j=0;j<60;j++) {
    for (let k=-2;k<=2;k++) {
      const seed = j*5+k
      const f = frame(.164+.758*(j+.35*noise(seed))/60)
      const a = .245*k + .095*sin(j*2.8)+.024*noise(seed+9)
      const axis = f.back.clone().multiplyScalar(cos(a)).addScaledVector(f.side,sin(a))
      const p = shift(f.center,axis,f.radius*.855)
      bud(p,axis,[[.28,.6,0xcb4959],[.71,.4,0xffb390]],5,[.59,0x87243f])
    }
  }

  function polyp(p,axis,up,seed) {
    const size = .83+.44*noise(seed)
    const start = shift(p,axis,-.95)
    if (lod===1) {
      bud(start,axis,[[1.7,1.48,0xffc5a4]],3,[4.7,0xfff7e7])
      return
    }
    const open = noise(seed+71)>.27
    if (lod===2) {
      bud(start,axis,[[.9,1.24,0xea6557],[2.87*size,1.04,open?0xfff2df:0xf9997b]],
        3, [size*(open?5.3:3.95),0xfffcea])
      return
    }
    const reach = size*(open?3.89:2.24)
    bud(start,axis,[[.55,.95,0xb8374e],[1.29*size,.82,0xfb8c68],
      [.78*reach,.51,0xffcead],[reach,.68,0xfff3dc]],6,[reach-.24,0xcd715e])
    if (!open) return
    // Eight tentacles curl away from the oral disc, in different stages of extension.
    const disc = shift(start,axis,reach-.19)
    const x = axis.clone().cross(up).normalize(), y = axis.clone().cross(x)
    for (let k=0;k<8;k++) {
      const a = tau*k/8+seed
      const radial = x.clone().multiplyScalar(cos(a)).addScaledVector(y,sin(a))
      const root = shift(disc,radial,.34)
      const dir = shift(radial,axis,.74+.51*noise(seed+4*k)).normalize()
      const length = size*(1.7+.58*noise(2*seed+k))
      const bend = axis.clone().multiplyScalar(-.146+.066*sin(5*a))
      bud(root,dir,[[.28,.216,0xffddbd],[length*.63,.149,0xfff4df]],
        3,[length,0xfffff6],bend,a)
    }
  }

  // Each blade is a shallow fan of fused polyps with a scalloped outer margin.
  // Stitch the two surfaces directly at the rim so it retains its curved outline.
  function seal(row,base) {
    const n = row.length/2
    const face = (a,b,c)=> base ? indices.push(c,b,a) : indices.push(a,b,c)
    for (let i=0;i<n;i++) {
      if (i>0) face(row[i],row[i+1],row[2*n-i])
      if (i<n-1) face(row[i+1],row[2*n-i-1],row[(2*n-i)%(2*n)])
    }
  }

  const pairs = lod===0 ? 18 : 24
  for (let j=0;j<pairs*2;j++) {
    const g = (j+.5)/(pairs*2)
    const f = frame(.145+.817*g)
    const sign = j%2 ? -1 : 1
    const outward = f.side.multiplyScalar(sign), across = f.back.multiplyScalar(sign)
    const fullness = .26+.74*sin(PI*g)**.55
    const len = (23.5+noise(j)*2.7)*fullness
    const width = 10.7*fullness
    const slope = .34+.27*g+.082*noise(j+31)+.044*sin(j*.56)
    const cant = .135*sin(j*1.9)+.32*sign
    const count = Math.round([0,4,10,14][lod]*fullness)
    function blade(u,v,h=0) {
      const ripple = .22*u*u*cos((v+1)*PI*count)
      const length = u*len*(1-.24*v*v+.086*v)+ripple
      const rise = length*slope+(1.24+.6*sin(j))*sin(PI*u)+v*cant*width*u+h
      const p = shift(f.center,outward,(lod ? .62 : .36)*f.radius+length)
      p.addScaledVector(across,v*(.37*f.radius*(1-u)+width*u)+sign*.13*len*u*u)
      return p.addScaledVector(f.up,rise)
    }
    if (!lod) {
      const row = ring(null,4,a=>vertex(blade(.58,sin(a),cos(a)*3.3),
        dye(0xb93c50,0xf68370,.52+.44*cos(a))))
      cap(row,blade(0,0),new T.Color(0x92203c),true)
      cap(row,blade(1.13,0),new T.Color(0xffdac5))
      continue
    }
    const spans = [0,3,6,12][lod], steps = [0,2,3,5][lod]
    let row
    for (let s=0;s<=steps;s++) {
      const u = s/steps
      row = ring(row,2*spans,(_,i)=>{
        const v = 1-2*Math.abs(1-i/spans)
        const ridge = cos(PI*(1+v)*(spans/2)+.5*sin(j))
        const grain = noise(j*991+s*37+i)
        const half = (2.63-1.51*u)*sqrt(1-v*v)*(.96+.15*u*ridge)
        const p = blade(u,v,i<spans?half:-half)
        const c = dye(0x821637,0xf65654,.08+.72*u+.18*grain)
        c.lerp(new T.Color(0xffb57b),(.13+.12*ridge)*u+.13*grain**7)
        return vertex(p,c.multiplyScalar((i<spans?1:.76)*(.9+.17*noise(j))))
      })
      if (!s) seal(row,true)
    }
    seal(row,false)
    for (let i=0;i<count;i++) {
      const seed = 100*j+i
      const v = 2*(i+.42+.16*noise(seed+18))/count-1
      const axis = shift(outward,across,.8*v-.11)
        .addScaledVector(f.up,slope+.51*sin(2.45*i+j)).normalize()
      // Interpolate on the actual edge, including when distant blades
      // have only a few segments to approximate the arched lip.
      const k = (v+1)*spans/2, a = Math.floor(k)
      const rim = blade(1,2*a/spans-1).lerp(blade(1,2*(a+1)/spans-1),k-a)
      polyp(rim,axis,f.up,seed)
    }
  }

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.setAttribute('normal',normals(positions,indices))
  const material = new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.55})
  const mesh = new T.Mesh(geometry,material)
  mesh.name = 'Rachis, polyp leaves and feeding crowns'
  const group = new T.Group()
  group.name = 'Phosphorescent sea pen · Pennatula phosphorea'
  group.userData.size = .22
  group.add(mesh)
  return group
}
