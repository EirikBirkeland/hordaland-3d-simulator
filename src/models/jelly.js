import * as T from '../../vendor/three/three.module.js'

export const ids = ['moon-jelly', 'lions-mane']

const { sin, cos, PI, sqrt } = Math
const turn = 2 * PI
const color = hex => new T.Color(hex)
const mix = (a,b,k) => a.clone().lerp(b,k)
const noise = i => {
  const v = sin(49.19 * i + 13.8) * 7621.84
  return v - Math.floor(v)
}

// Project the canals through the bell by radial distance along its profile.
// This keeps them continuous across the lobes without extra geometry.
const maps = new Map()
function canals(lion) {
  if (maps.has(lion)) return maps.get(lion)
  const n = 512, data = new Uint8Array(n*n*4)
  let seed = 521
  for (let i=0; i<data.length; i+=4) {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0
    const grain = seed / 4294967296
    data[i] = 255
    data[i+1] = 241 + 14*grain
    data[i+2] = 237 + 18*grain
    data[i+3] = (lion ? 180 : 108) + 25*grain
  }
  function stroke(r0,r1,a0,offset,width,phase) {
    const count = Math.ceil((r1-r0)*n)
    for (let i=0; i<=count; i++) {
      const t = i/count, r = r0 + t*(r1-r0)
      const a = a0 + offset*t + sin(t*PI)*(.017*sin(t*6+phase) + .007*cos(t*17+phase))
      const x = n*(.5+.48*r*cos(a)), y = n*(.5+.48*r*sin(a))
      const w = width*(1.1-.5*t) + .65
      for (let j=Math.floor(y-w); j<=y+w; j++) {
        for (let k=Math.floor(x-w); k<=x+w; k++) {
          const f = Math.max(0,1-((k-x)**2+(j-y)**2)/(w*w))
          const p = (j*n+k)*4
          data[p+3] = Math.max(data[p+3],(lion ? 180 : 108) + f* (lion ? 74 : 142))
          data[p+2] = Math.min(data[p+2], 255-f*(lion ? 127 : 43))
        }
      }
    }
  }
  for (let k=0; k<16; k++) {
    const a = k*turn/16, fork = .37 + .1*noise(k)
    const w = lion ? 2.6 : 1.19
    if (k%2) stroke(.17,.956,a,0,w*.7,k)
    else {
      stroke(.17,fork,a,0,w,k)
      stroke(fork,.956,a,0,w*.72,k)
      for (const s of [-1,1]) {
        const end = (lion ? .69 : .549)+.076*noise(k+5*s)
        const off = s*(lion ? .106 : .173)
        stroke(fork,end,a,off,w*.76,k+s)
        for (const sign of [-1,1]) {
          if (lion) stroke(end,.956,a+off,sign*.042,w*.53,k+sign)
          else {
            const mid=.714+.056*noise(k+4*s+sign), delta=sign*.082
            stroke(end,mid,a+off,delta,w*.49,k+sign)
            for (const branch of [-1,1]) stroke(mid,.956,a+off+delta,branch*.041,w*.29,k+sign+branch)
          }
        }
      }
    }
  }
  // Aurelia has a distinct circumferential canal above the fringe.
  if (!lion) {
    for (let i=0; i<64; i++)
      stroke(.949,.983,turn*i/64,0,.63,i)
    for (let j=0; j<n; j++) for (let i=0; i<n; i++) {
      const r = sqrt((i-.5*n)**2+(j-.5*n)**2)/(.48*n)
      const band = 1 - Math.abs(r-.955)*105
      if (band>0) {
        const a = (j*n+i)*4+3
        data[a] = Math.max(data[a],123+band*132)
      }
    }
  }
  const map = new T.DataTexture(data,n,n,T.RGBAFormat)
  map.generateMipmaps = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.needsUpdate = true
  maps.set(lion,map)
  return map
}

// All modelling coordinates are in bell radii. Bake the scale into the
// vertices so that all layers deform together under a local-space swim.
class Layer {
  constructor(radius) {
    this.radius = radius
    this.xyz = []
    this.rgba = []
    this.uv = []
    this.faces = []
  }
  add(x,y,z,c,alpha,u=.5,v=.5) {
    this.xyz.push(x*this.radius, y*this.radius, z*this.radius)
    this.rgba.push(c.r,c.g,c.b,alpha)
    this.uv.push(u,v)
    return this.xyz.length/3 - 1
  }
  // Connect two successive lines of vertices, closing round cross sections.
  join(a,b,closed=false) {
    for (let i=0; i<a.length-(closed ? 0 : 1); i++) {
      const j = (i+1)%a.length
      this.faces.push(a[i],a[j],b[i], b[i],a[j],b[j])
    }
  }
  mesh(name,lion,shell=false,painted=false) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.rgba,4))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setIndex(this.faces)
    geo.computeVertexNormals()
    const material = new T.MeshStandardMaterial({
      vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide,
      map: shell && !painted ? canals(lion) : null,
      roughness: shell ? .32 : .58,
      emissive: lion ? 0x491c0c : 0x253754,
      emissiveIntensity: shell ? 1.05 : .72
    })
    material.forceSinglePass = !shell
    const mesh = new T.Mesh(geo,material)
    mesh.name = name
    return mesh
  }
}

// Keep all resolutions on the same silhouette, including tentacle roots.
function profile(lion,t,a,inside=false) {
  return section(lion,t,a,inside ? 1 : 0)
}

// The red pigment is concentrated under the crown. Pale amber transitions
// into almost clear, opalescent lobes well before the free margin.
const claret=color(0x8d1920), copper=color(0xc14524)
const apricot=color(0xfab969), opal=color(0xffefd8)
function lionDye(t,a) {
  const r=t+.044*sin(8*a-.22)*t+.028*cos(16*a+.22*sin(6*a))+.014*cos(9*a+11*t)
  return mix(claret,copper,smooth((r-.14)/.32))
    .lerp(apricot,smooth((r-.39)/.29)).lerp(opal,smooth((r-.555)/.29))
}

function bell(layer,lion,lod) {
  const n = [24,48,96][lod]
  const rings = [
    [.42,.77,1,-.69],
    [.23,.45,.63,.8,.93,1,-.83,-.5],
    [.13,.25,.39,.52,.65,.76,.85,.92,.964,1,-.939,-.8,-.62,-.36]
  ][lod]
  const crown = lion ? claret : color(0xa4c6f1)
  const flank = color(lion ? 0xce4421 : 0x8cbeeb)
  const margin = lion ? opal : color(0xb5caff)
  const stomach = color(lion ? 0x932724 : 0xd8adf4)
  const top = layer.add(...profile(lion,0,0),crown,lion ? .8 : .37)
  let prev
  for (const param of rings) {
    const t = Math.abs(param), inner = param<0
    const row = []
    for (let i=0; i<n; i++) {
      const a = i*turn/n
      const streak = .5+.5*cos(8*a+.2*sin(3*a))
      const c = lion ? lionDye(t,a) : inner ? mix(stomach,margin,t*t) : mix(crown,flank,t)
      c.lerp(margin,t**7 + (1-t**7)*(lion ? .033 : .14)*streak)
      c.multiplyScalar(.94 + .09*noise(i+param) + .065*sin(3*a)*t)
      const alpha = (inner ? (lion ? .41 : .128) : (lion ? .76 : .253))
        + (lion ? -.24*smooth((t-.4)/.48)+.095*t**7 : .545*t**7) + .044*streak
      row.push(layer.add(...profile(lion,t,a,inner),c,alpha,
        .5+.48*t*cos(a),.5+.48*t*sin(a)))
    }
    if (prev) layer.join(prev,row,true)
    else for (let i=0; i<n; i++) layer.faces.push(top,row[(i+1)%n],row[i])
    prev = row
  }
  const base = layer.add(...profile(lion,0,0,true),stomach,lion ? .65 : .27)
  for (let i=0; i<n; i++) layer.faces.push(base,prev[i],prev[(i+1)%n])
}

// The four horseshoes lie *in* the mesoglea, with their gaps facing in.
function horseshoes(layer,lod) {
  const n = [6,11,22][lod], sides = [2,4,6][lod]
  const plum = color(0xc168a6), blush = color(0xffc1da)
  for (let k=0; k<4; k++) {
    const a = k*PI/2
    let prev
    for (let i=0; i<=n; i++) {
      const t = i/n, b = 5.83*(t-.5), row = []
      const w = (.013+.012*sin(PI*t))*(1+.15*cos(11*b+k))
      for (let j=0; j<sides; j++) {
        const p = turn*j/sides
        const radial = .287 + (.17 + w*cos(p))*cos(b) + .006*sin(4*b+k)
        const side = (.151 + w*cos(p))*sin(b)+.005*sin(3*b+k)
        const y = .124 - .189*(radial*radial+side*side) + .82*w*sin(p)
        const c = mix(plum,blush,.46+.34*sin(p)+.13*cos(13*b+k))
        row.push(layer.add(radial*cos(a)-side*sin(a),y,radial*sin(a)+side*cos(a),c,.89))
      }
      if (prev) layer.join(prev,row,lod!==0)
      prev = row
    }
  }
}

// A corrugated sheet on each side of the oral groove. The ripples get
// larger towards the free edges. Shorter folds between the arms in Cyanea
// represent the hanging gonads.
function oralArms(layer,lion,lod) {
  const core = color(lion ? 0xbf4e26 : 0x92afd5)
  const middle = color(lion ? 0xffaf5d : 0xd4dff6)
  const border = color(lion ? 0xffdaa3 : 0xeafaff)
  for (let k=0; k<(lion && lod ? 8 : 4); k++) {
    const short = k>=4
    const a = k*PI/2 + (short ? 0 : PI/4)
    const rows = (short ? [0,6,26] : lion ? [5,11,57] : [4,9,34])[lod]
    const cols = (short ? [0,2,6] : [2,4,8])[lod]
    const length = (short ? .84 : lion ? 1.58 : .491)*(.83+.23*noise(k+7))
    const width = short ? .198 : lion ? .329 : .149
    let prev
    for (let i=0; i<=rows; i++) {
      const t = i/rows, row = []
      const h = t*length
      const axis = a + .133*sin(4*t+k) + (lion ? .33 : .05)*t
      const r = (short ? .29 : .075) + (lion ? .273*sin(2.3*t) : .69*t)
      const roll = .5*sin(8*t+3*k)+t*1.7
      const w = width * (.4+.71*sin(PI*t)**.6) * (1-(lion ? .26 : .84)*t**7)
      const x = r*cos(axis) - .106*h*h + .041*h*sin(6*t+k)
      const z = r*sin(axis) + .06*h*sin(5*t+k)
      for (let j=0; j<=cols; j++) {
        const u = 2*j/cols-1, edge = Math.abs(u)
        const b = t*Math.min(lion ? 32 : 26,1.51*rows)+k*2.3+u*2.1
        const pleat = (lion ? .27 : .34)*sin(b) + .091*cos(b*1.8+u)
        const fold = (.25*edge + pleat*edge*edge)*w
        const dir = axis+roll
        const c = mix(core,middle,.2+.7*edge+.1*pleat).lerp(border,.73*edge**4)
        c.multiplyScalar(.95+.21*pleat)
        row.push(layer.add(x-u*w*sin(dir)+fold*cos(dir),
          .038-h + w*edge*(.164*cos(b)+.66*t*t),
          z+u*w*cos(dir)+fold*sin(dir),c,(lion ? .61 : .467)-.213*edge-.1*t))
      }
      if (prev) layer.join(prev,row)
      prev = row
    }
  }
}

function fringe(layer,lion,lod) {
  const perGroup = (lion ? [2,4,11] : [4,8,22])[lod]
  const steps = (lion ? [5,12,29] : [1,3,5])[lod]
  const baseColor = color(lion ? 0xffd6a6 : 0xb7cdfe)
  const tipColor = color(lion ? 0xe3f5ff : 0xe3eaff)
  for (let g=0; g<8; g++) {
    const axis = (g+(lion ? 0 : .5))*PI/4
    for (let j=0; j<perGroup; j++) {
      const k = g*31+j, phase = turn*noise(k+12)
      const a = axis+( (j+.5)/perGroup-.5 )*(lion ? .43 : PI/4)
      const anchor = lion ? .477+.124*noise(k+65) : 1
      const [x,y,z] = profile(lion,anchor,a,true)
      const length = lion ? 1.68+6.07*noise(k+53) : .171+.194*noise(k+19)
      const width = (lion ? .009 : .0071)*[1.52,1.07,.71][lod]
      const tilt = a+phase
      const tint = mix(baseColor,tipColor,.72*noise(k+44))
      let prev
      for (let i=0; i<=steps; i++) {
        const t=i/steps, h=t*length
        const curl = .098*sin(2.18*h+axis)+.054*cos(3.61*h+phase)
        const sway = lion ? h*(.047*sin(1.37*h+axis)+.159*sin(phase)) + curl*Math.min(1,h)
          : t*(.18+.051*cos(phase)+.035*sin(5*t+phase))
        const drift = lion ? -.118*h-.024*h*h + .058*sin(h*1.8+.52*cos(axis))*h : -.021*t*t
        const px = x+sway*cos(a)+drift
        const pz = z+sway*sin(a)+(lion ? .087*h*sin(h*.74+axis) : .028*t*sin(phase))
        const angle = tilt+.63*sin(h*2+phase)
        const dx=width*cos(angle)*(1-.83*t), dz=width*sin(angle)*(1-.83*t)
        const c = mix(tint,tipColor,t*.72)
        const alpha = (.47+.19*noise(k+77))*(1-.68*t)
        const row = [layer.add(px-dx,y-h,pz-dz,c,alpha), layer.add(px+dx,y-h,pz+dz,c,alpha)]
        if (prev) layer.join(prev,row)
        prev = row
      }
    }
  }
}

export function build(id, detail='high') {
  if (!ids.includes(id)) throw new Error('Unknown jellyfish: '+id)
  const lion = id==='lions-mane'
  const lod = detail==='high' ? 2 : detail==='medium' ? 1 : 0
  const radius = lion ? .28 : .13
  const group = new T.Group()
  group.name = id
  group.userData.size = 2*radius
  if (detail==='master') return master(group,lion,radius)
  const dome = new Layer(radius), tissue = new Layer(radius)
  bell(dome,lion,lod)
  fringe(tissue,lion,lod)
  oralArms(tissue,lion,lod)
  if (!lion) horseshoes(tissue,lod)
  group.add(tissue.mesh('Tentacles and oral arms',lion),dome.mesh('Bell',lion,true))
  return group
}

// The inspection models are built in cross section. Canals, lips and
// tentacles have a finite diameter, so they read edge-on and from below.
const smooth = x => (x = T.MathUtils.clamp(x,0,1), x*x*(3-2*x))
const polar = (a,r,y,s=0) => [r*cos(a)-s*sin(a),y,r*sin(a)+s*cos(a)]

function tube(layer,steps,sides,sample,loop=false) {
  const path = []
  for (let i=0; i<=steps; i++) path.push(sample(i/steps))
  const axis = new T.Vector3(), side = new T.Vector3(), tangent = new T.Vector3()
  const p = new T.Vector3()
  let prev,first
  for (let i=0; i<=steps; i++) {
    const [center,r,c,alpha] = path[i]
    const before = path[i ? i-1 : loop ? steps-1 : 0][0]
    const after = path[i<steps ? i+1 : loop ? 1 : steps][0]
    tangent.fromArray(after).sub(p.fromArray(before)).normalize()
    if (!i) axis.set(...(Math.abs(tangent.y)>.89 ? [1,0,0] : [0,1,0]))
    // Carry the transverse axes along a curling strand without twisting.
    side.crossVectors(tangent,axis).normalize()
    axis.crossVectors(side,tangent)
    const row = []
    if (loop && i===steps) {
      const off = Math.round(Math.atan2(axis.dot(first.side),axis.dot(first.axis))*sides/turn)
      for (let j=0; j<sides; j++) row.push(first.row[(j+off+sides)%sides])
    } else {
      for (let j=0; j<sides; j++) {
        const a = turn*j/sides
        p.fromArray(center).addScaledVector(axis,r*cos(a)).addScaledVector(side,r*sin(a))
        row.push(layer.add(p.x,p.y,p.z,c,alpha))
      }
    }
    if (i) layer.join(prev,row,true)
    else if (loop) first={row,side:side.clone(),axis:axis.clone()}
    if (!loop && (i===0 || i===steps)) {
      const end = layer.add(...center,c,alpha)
      for (let j=0; j<sides; j++) {
        const k = (j+1)%sides
        if (i) layer.faces.push(row[j],row[k],end)
        else layer.faces.push(row[k],row[j],end)
      }
    }
    prev = row
  }
}

function membrane(layer,steps,across,sample,closed=false,poles=false) {
  let prev
  for (let i=0; i<=steps; i++) {
    const row = []
    const n=poles && (i===0 || i===steps) ? 1 : across+(closed?0:1)
    for (let j=0; j<n; j++) {
      const [pos,c,alpha] = sample(i/steps,j/across)
      row.push(layer.add(...pos,c,alpha))
    }
    if (prev?.length===1) {
      for (let j=0; j<across; j++) layer.faces.push(row[j],prev[0],row[(j+1)%across])
    } else if (prev && n===1) {
      for (let j=0; j<across; j++) layer.faces.push(prev[j],prev[(j+1)%across],row[0])
    } else if (prev) layer.join(prev,row,closed)
    prev = row
  }
}

// t follows the curvature from apex to margin. Depth 0 is the smooth
// outer surface, 1 the muscular inner surface. Intermediate depths seat
// the gastric structures within the mesoglea.
function section(lion,t,a,depth=0) {
  const major = (.5+.5*cos(8*a))**(lion ? 6 : 11)
  const minor = (.5-.5*cos(8*a))**10
  const notch = lion ? (.178+.021*sin(3*a))*major+.021*minor : .032*major+.009*minor
  const lobe = smooth((t-.55)/.41)
  const wave = .019*sin(3*a+.2)+.011*cos(5*a)+.007*sin(9*a)
  const ripple = .004*sin(17*a+1.3)+.002*sin(29*a+2.5*t)+.0012*cos(51*a)
  const lateral = sin(t*(lion ? 1.644 : 1.517))*(1+t*t*wave) + (ripple-notch)*lobe
  const r = lateral - depth*(lion ? .108 : .056)*sin(PI*t)
  const y = (lion ? .479 : .293)*cos(t*1.668) - (lion ? .167 : .067)
    + lobe*(notch*(lion ? .63 : .92) + wave*(lion ? 1.96 : .89) + 1.32*ripple)
    + t*t*(.013*cos(2*a) + .0028*cos(8*a+3*t))
    - depth*(lion ? .277 : .162)*(1-t*t)**1.24
  return polar(a,r,y)
}

function sculptBell(layer,lion) {
  const sectors = 256
  const outer = 27, inner = lion ? 70 : 27
  const center = lion ? claret : color(0xb5cef0), edge = lion ? opal : color(0xadbfff)
  const flesh = lion ? copper : color(0x79a5de), clear = color(0xc6e9ff)
  const top = layer.add(...section(lion,0,0),center,lion ? .563 : .104)
  let prev
  for (let i=1; i<outer+inner; i++) {
    const inside = i>outer
    // Concentrate samples in the coronal muscle folds of Cyanea.
    const fraction = (i-outer)/inner
    const t = inside ? 1-fraction*(.62+.38*fraction**5) : i/outer
    const row = []
    for (let j=0; j<sectors; j++) {
      const a = j*turn/sectors
      const ripple = sin(5*a+21*t)+.44*sin(13*a+36*t)+.24*cos(27*a-19*t)
      const septum = (.5+.5*cos(16*a+.2*ripple))**4
      const groove = (.5+.5*cos(14*turn*(t-.39)/.48+.95*sin(16*a)+.37*ripple))**2
      const panel = smooth((t-.38)/.12)*smooth((.89-t)/.11)
      const lip = smooth((t-.83)/.17)
      const c = lion ? lionDye(t,a) : mix(center,flesh,smooth(t*2.2))
      if (lion) {
        // The septa and muscle striations show through the unpigmented skirt.
        const rays = (.21*septum+.111*groove)*panel
        c.lerp(copper,(inside ? .62 : .28)*rays)
      } else c.lerp(clear,.124+.132*t)
      c.lerp(edge,.72*lip).multiplyScalar(.957+.024*ripple*t+.04*noise(j+421*i))
      const pos = section(lion,t,a,inside ? 1 : 0)
      if (lion && inside) pos[1] -= .0046*panel*groove*(1-septum)
      const alpha = (inside ? (lion ? .212 : .058) : (lion ? .566 : .105))
        + (lion ? .084 : .194)*lip + .011*ripple*t + .019*noise(j+381*i)
        + (lion ? .077*panel*groove-(inside ? .09 : .327)*smooth((t-.41)/.39) : .014*panel*septum)
      row.push(layer.add(...pos,c,alpha))
    }
    if (prev) layer.join(prev,row,true)
    else for (let j=0; j<sectors; j++) layer.faces.push(top,row[(j+1)%sectors],row[j])
    prev=row
  }
  const base = layer.add(...section(lion,0,0,1),flesh,lion ? .29 : .094)
  for (let j=0; j<sectors; j++) layer.faces.push(base,prev[j],prev[(j+1)%sectors])
}

function sensoryMargin(layer,lion) {
  const pearl = color(lion ? 0xffe6ad : 0xc1c8ff)
  const honey = color(lion ? 0xb36239 : 0xffd4a9)
  const mist = color(lion ? 0xf49148 : 0xcfb5ea)
  tube(layer,512,6,f=>{
    const a = turn*f
    return [section(lion,lion ? .993 : .981,a,.61),
      (lion ? .0043 : .0066)*(1+.1*sin(40*a)),pearl,lion ? .21 : .54]
  },true)
  // Eight sensory clubs, sheltered in individual clefts between lappets.
  for(let g=0;g<8;g++) {
    const a = (g+(lion ? .5 : 0))*PI/4
    const [x,y,z] = section(lion,.99,a,.62)
    const r = Math.hypot(x,z)
    tube(layer,12,7,t=>[polar(a,r+.019*t,y-.027*t),
      .0047+.0058*sin(t*t*PI)**2,mix(pearl,honey,smooth((t-.48)*3)),.72])
    for(const s of [-1,1]) membrane(layer,10,6,(t,v)=>{
      const u = 2*v-1
      return [polar(a,r-.008+.035*t,y+.006-.032*t+.006*u*u,
        s*(.014+.007*t+.009*u*(1-.81*t**4))),mix(mist,pearl,t),.38]
    })
  }
}

function moonCanals(layer) {
  const plum=color(0xb697cd), shell=color(0xbac8e0), pearl=color(0xc8d7ef)
  // Eight simple rays interleave with eight dendritic canals. Every tip
  // meets the same circumferential duct just above the tentacle roots.
  function duct(t0,t1,a0,offset,w,phase) {
    const end = t1===.981
    tube(layer,Math.ceil(6+(t1-t0)*38),5,f=>{
      const t=t0+(t1-t0)*f
      const bend = .018*sin(7*f+phase)+.006*sin(19*f+phase)+.003*sin(31*f+2*phase)
      const a = a0+offset*f + sin(PI*f)*bend
      const c = mix(plum,shell,.3+.59*t).lerp(pearl,t**3)
      const root = t0<.32 ? .22+.78*smooth(f*5) : 1
      const seat = t0<.32 ? .13*(1-smooth(6*f)) : 0
      return [section(false,t,a,.73-.12*t**4-seat),
        w*(1-.27*f+.12*sin(16*f+phase))*root,c,
        root*((end ? .141 : .188)+.048*sin(PI*f))]
    })
  }
  for (let k=0;k<16;k++) {
    const a=k*PI/8, split=.32+.052*noise(k+7)
    if (k%2) duct(.182,.981,a,0,.0031,k)
    else {
      duct(k%4 ? .078 : .298,split,a,0,.0053,k)
      duct(split,.981,a,0,.0031,k+13)
      // The branches fan across most of each sector, ending at the
      // circumferential canal. Vary successive forks on opposite sides.
      for(const s of [-1,1]) {
        const mid=.452+.097*noise(3*k+s)
        const off=s*(.161+.019*noise(5*k-s))
        duct(split,mid,a,off,.0032,k+s)
        for(const dir of [-1,1]) {
          const p=s*dir*(.073+.02*noise(8*k+4*s+dir))
          const end=.622+.158*noise(k+9*s+dir)
          duct(mid,end,a+off,p,.0027,k+s+dir)
          const separation=.031+.012*noise(k+3*s+dir)
          for(const d of [-1,1]) duct(end,.981,a+off+p,d*separation,.0022,k+s+dir+d)
        }
      }
    }
  }
}

function centralStomach(layer,lion) {
  const center=color(lion ? 0x721214 : 0xc48fbc)
  const walls=color(lion ? 0xc5471c : 0xe8c6ef)
  membrane(layer,22,80,(f,v)=>{
    const a=v*turn, p=(f-.5)*PI
    const ridge=.5+.5*cos(4*a)
    const r=cos(p)*(lion ? .253 : .13)*(1+.25*ridge+.036*sin(9*a))
    const y=(lion ? .134 : .101)+(lion ? .081 : .043)*sin(p)-.15*r*r
    const c=mix(center,walls,.22+.35*ridge+.19*sin(p)+.11*cos(8*a+p))
    return [polar(a,r,y),c,lion ? .163+.257*sin(p)**2 : .151]
  },true,true)
}

function moonStomach(layer) {
  const rose = color(0xffa6cf), berry = color(0xbd498d), pearl = color(0xffdfec)
  const wall = color(0xbbabe6)
  for (let k=0; k<4; k++) {
    const a = k*PI/2
    // A cup around each gonad; the free ends of the gonad turn inward.
    membrane(layer,18,48,(t,v)=>{
      const p = PI*(t-.5), angle=turn*v
      const u=.286+.231*cos(p)*cos(angle)
      const s=.187*cos(p)*sin(angle)
      return [polar(a,u,.121-.2*(u*u+s*s)+.059*sin(p),s),mix(wall,pearl,t),.093]
    },true,true)
    const coil=(t,p)=>{
      const b=(5.79+.12*sin(k))*(t-.5)
      const fluting=sin(17*b+k+.71*sin(7*b)+.33*sin(3*p))
      const width=(.011+.007*sin(t*PI))*(1+.19*fluting+.082*cos(29*b+p))
        *(.18+.82*smooth(24*Math.min(t,1-t)))
      const u=.287+(.172+width*cos(p))*cos(b)+.008*sin(3*b+k)+.004*cos(7*b)
      const s=(.148+width*cos(p))*sin(b)+.006*sin(4*b)+.007*cos(3*b+k)
      const y=.118-.195*(u*u+s*s)+.74*width*sin(p)+.004*cos(11*b+k)
      const c=mix(berry,rose,.51+.14*fluting+.23*sin(p)).lerp(pearl,.23*(.5+.5*sin(3*p+b)))
      return [polar(a,u,y,s),c,.82]
    }
    membrane(layer,128,16,(t,v)=>coil(t,turn*v),true)
    // Short convoluted gastric filaments lie along the inner walls.
    for(let j=0;j<47;j++) {
      const phase=turn*noise(j+121*k)
      const start=((j+noise(13*j+k))/47-.5)*4.98
      const length=.008+.023*noise(j+92*k+50)
      tube(layer,10,4,t=>{
        const f=.009*t*sin(9*t+phase)
        const b=start+t*.104*cos(6*t+phase)
        const u=.287+(.169-length*t+f)*cos(b)+.008*sin(3*b+k)+.004*cos(7*b)
        const s=(.145-length*t+f)*sin(b)+.006*sin(4*b)+.007*cos(3*b+k)
        return [polar(a,u,.114-.195*(u*u+s*s)+.012*t*cos(8*t+phase),s),
          .0025*(1-.78*t),mix(rose,pearl,t),.32]
      })
    }
  }
}

function lionPouches(layer) {
  const sienna=color(0x842313), amber=color(0xde6221), butter=color(0xffbb74)
  // Sixteen pigmented pouches separated by narrow, paler septa.
  for(let k=0;k<16;k++) {
    const a=(k+.5)*PI/8
    membrane(layer,36,18,(f,v)=>{
      const u=2*v-1
      const t=.101+f*(.669-.057*u*u+.039*sin(12*u+k)+.024*cos(3*k+7*f))
      const p=a+.184*u*(1-.56*f**6)+.013*sin(f*9+2*k)+.008*sin(19*f+4*u+k)
      const depth=.59+.044*sin(PI*f)*sin(4*p)
      const c=mix(sienna,amber,.24+.24*f+.09*cos(21*u+f*7))
      const alpha=(.55-.26*f)*smooth((1-Math.abs(u))*8)*smooth((1-f)*9)
      return [section(true,t,p,depth),c,.024+alpha]
    })
    for(let branch=-1;branch<=1;branch++) {
      const seed=k*3+branch+1
      const mid=.683+.073*noise(seed+106)
      const angle=a+branch*.084+.011*cos(seed*17)
      tube(layer,14,5,t=>{
        const p=angle+(.011*sin(9*t+k)-.045*branch)*(1-t)
        return [section(true,.52+t*(mid-.52),p,.59),
          (.013-.007*t)*(1+.15*sin(19*t+k)),mix(sienna,amber,t),.304]
      })
      for (const dir of [-1,1]) {
        const end=.878+.09*noise(26*seed+11*dir)
        tube(layer,13,5,t=>{
          const p=angle+t*dir*.044+.011*sin(PI*t)*sin(11*t+k+dir)
          return [section(true,mid+(end-mid)*t,p,.59),
            (.0056-.0045*t)*(1+.11*sin(11*t+seed)),mix(amber,butter,t),.29-.07*t]
        })
      }
    }
  }
}

function foldedArms(layer,lion) {
  const root=color(lion ? 0xb84c26 : 0x94a2c2), thick=color(lion ? 0xf5984e : 0xb2cdeb)
  const silk=color(lion ? 0xffbf74 : 0xdae6ff), tip=color(lion ? 0xffe7bc : 0xffecdd)
  const width=lion ? .347 : .144
  // Hollow, four-cornered mouth and the darker inner lip.
  membrane(layer,13,64,(t,v)=>{
    const a=v*turn
    const r=(lion ? .135 : .084)*(.77+.22*t-.21*t*cos(4*a))
    return [polar(a,r,.062-(lion ? .215 : .139)*t+.016*t*t*cos(4*a)),
      mix(root,thick,t),lion ? .73 : .51]
  },true)

  function leaf(k,t,u) {
    const short=k>=4, a=k*PI/2+(short ? 0 : PI/4)
    const h=t*(short ? .82 : lion ? 1.56 : .474)*(.838+.238*noise(k+7))
    const edge=Math.abs(u)
    const b=t*(short ? 49 : lion ? 61 : 29)+k*2.34+u*1.61+.91*sin(13*t+.43*k)
      + (lion ? 1.8*edge*sin(7*t+2.5*u+k)+.64*cos(31*t+5*u+2*k) : 0)
    const phase=2.13*b+.4*u+.97*cos(23*t+k)
    const pleat=(lion ? .172 : .305)*sin(b)+.062*cos(phase)+.019*sin(3.63*b+t)
    const shaft=(short ? .318 : lion ? .131 : .077)+(lion ? .251*sin(2.26*t) : (.675+.054*sin(k))*t)
    const axis=a+(lion ? .37 : .058)*t+.124*sin(5*t+k)*t
    const roll=.61*sin(8*t+2*k)*smooth(4*t)+1.18*t+.136*cos(k+3*t)
    const dir=axis+roll
    const w=(short ? .197 : width)*(.4+.69*sin(PI*t)**.62)*(1-(lion ? .239 : .91)*t**7)
    // The lips curl forwards at the free edge, meeting along a central furrow.
    const crease=.147*Math.exp(-u*u*53)
    const fold=w*(.24*edge+pleat*edge**2+.069*edge**6-crease)
    const span=w*u*(1+.09*edge*cos(b)+.028*edge*sin(phase)-.059*edge**5)
    const x=shaft*cos(axis)-span*sin(dir)+fold*cos(dir)-.119*h*h+.065*h*sin(6*t+k)
    const z=shaft*sin(axis)+span*cos(dir)+fold*sin(dir)+.053*h*sin(5*t+k)
    const y=(short ? .008 : .034)-h+w*edge*(.133*cos(b)+.046*sin(phase)+.38*t*t)
      + (lion ? .086*u*sin(6*t+k+2.1*u)*smooth(t*5) : .103*t**3)
    const c=mix(short ? root : thick,silk,.13+.68*edge+.094*pleat)
    c.lerp(root,crease*5.1).lerp(tip,.64*edge**7).multiplyScalar(.876+.109*sin(phase)+.11*pleat)
    return [[x,y,z],c,(lion ? .505 : .378)-.197*edge-.077*t]
  }
  for(let k=0;k<(lion ? 8 : 4);k++) {
    const short=k>=4
    const steps = short ? 144 : lion ? 188 : 116
    membrane(layer,steps,short ? 14 : 20,(t,v)=>leaf(k,t,2*v-1))
    if (short) continue
    for(const s of [-1,1]) {
      // Thickened inner lip and a translucent scalloped rim.
      tube(layer,steps,5,t=>[leaf(k,t,s*.154)[0],
        width*(.066-.05*t),mix(thick,silk,t),lion ? .39 : .183])
      tube(layer,steps,4,t=>[leaf(k,t,s)[0],
        width*(.014-.010*t)*(.89+.13*sin(72*t+k)),tip,lion ? .28 : .176])
      if (lion) {
        // Each broad lip doubles back into fine, crowded ruffles. Carry
        // the folds into the lower end so it has a ragged, blunt hem.
        for (let fold=0;fold<2;fold++) {
          const base=.558+.371*fold
          membrane(layer,steps,8,(t,v)=>{
            const phase=turn*(t*(16+3*fold)+.24*sin(t*19+k))+k*2+s
            const angle=phase+v*1.5+.23*sin(3*phase+v)
            const scale=.098*(.41+.74*sin(PI*t)**.38)*v
            const [x,y,z]=leaf(k,t,s*(base+.067*sin(21*t+2*k+s)))[0]
            const theta=k*PI/2+PI/4+.37*t+s*(.79+.42*fold)+.52*cos(19*t+fold)
            const dr=scale*(.72+.43*sin(angle)+.13*cos(2.7*angle))
            const ds=scale*(.67*cos(angle)+.23*sin(angle*2.23))
            const pos=[x+cos(theta)*dr-sin(theta)*ds,y-scale*(.67+.46*sin(angle*1.88)),
              z+sin(theta)*dr+cos(theta)*ds]
            return [pos,mix(thick,tip,.42+.34*v+.134*cos(angle)),.354-.089*v]
          })
        }
      } else {
        // About 2 mm in life, these short processes line the thin lips.
        for(let j=0;j<73;j++) {
          const f=(j+.27+.43*noise(k*87+j)) / 73
          const phase=turn*noise(j+s*17+k*43)
          const len=.007+.011*noise(j+13*s)
          const p=leaf(k,f,s)[0], q=leaf(k,f,s*.88)[0]
          const d=new T.Vector3().fromArray(p).sub(new T.Vector3().fromArray(q)).normalize()
          tube(layer,4,3,t=>[
            [p[0]+len*t*(d.x+.27*sin(5*t+phase)),p[1]+len*t*(d.y-.32*t),
              p[2]+len*t*(d.z+.24*cos(4*t+phase))],
            .0019*(1-.74*t),mix(silk,tip,t),.51])
        }
        // Flecks sit along both sides of the folded oral groove.
        const cream=color(0xffca8f)
        for (let j=0;j<156;j++) {
          const t=(j+.35)/164, u=s*(.09+.66*noise(j+44*k+s)*(1-.52*t))
          const [x,y,z]=leaf(k,t,u)[0]
          const size=(.0016+.0047*noise(j+55*s))*(1-.62*t*t)
          const shade=mix(cream,tip,noise(j+36*k))
          membrane(layer,3,4,(v,a)=>{
            const f=(v-.5)*PI, r=size*cos(f)
            return [[x+r*cos(a*turn),y+size*sin(f),z+r*sin(a*turn)],shade,.581]
          },true,true)
        }
      }
    }
    if (lion) {
      // A pleated curtain bridges the proximal half of adjacent oral arms.
      membrane(layer,78,18,(t,v)=>{
        const a=k*PI/2+PI/4+v*PI/2
        const p=leaf(k,t*.49,.62)[0], q=leaf((k+1)%4,t*.49,-.62)[0]
        const seam=sin(PI*v), wave=sin(27*t+14*v+2*k)+.39*sin(57*t-15*v)
        const overhang=seam*(.061+.091*wave)
        return [[p[0]*(1-v)+q[0]*v+overhang*cos(a),
          p[1]*(1-v)+q[1]*v+seam*(.079*t-.025*cos(12*v+9*t)),
          p[2]*(1-v)+q[2]*v+overhang*sin(a)],
          mix(root,silk,.32+.12*wave+.41*t**8),.48-.19*t]
      })
    }
  }
}

function moonFringe(layer) {
  const mauve=color(0xd6a2c6), clear=color(0xdfecff)
  for(let g=0;g<8;g++) for(let j=0;j<52;j++) {
    const k=52*g+j
    const a=g*PI/4+.017+(PI/4-.034)*(j+.39+.21*noise(k))/52
    const [x,y,z]=section(false,.981,a,.61)
    const phase=turn*noise(k+29), length=.187+.182*noise(k+77)+.037*cos(7*a)
    const w=.00131+.00112*noise(k+49)
    const tint=mix(mauve,clear,.43+.52*noise(k+132))
    tube(layer,14,4,t=>{
      const annulus=sin(t*PI*9+phase)
      const side=t*(.017*sin(22*a+2*t)+.009*cos(phase+5*t))
      const radial=t*(.191+.037*sin(6*a)+.039*cos(7*a)+.016*sin(4*t+phase))
      const h=length*t*(.59+.38*t-.17*t*t*cos(phase))
      return [[x+radial*cos(a)-side*sin(a)-.026*t*t,y-h,z+radial*sin(a)+side*cos(a)],
        w*(1+.15*annulus)*(1-.86*t),mix(tint,clear,t),.36-.257*t+.048*annulus]
    })
  }
}

function mane(layer) {
  const rust=color(0xdd884c), honey=color(0xffdaa6), silver=color(0xe1eff7)
  // Four nested rows form each of the eight crescent-shaped root fields.
  // The common current acts on each field first, then the strands fan out.
  for (let g=0;g<8;g++) for(let row=0;row<4;row++) for(let j=0;j<18;j++) {
    const k=g*72+row*18+j
    const axis=g*PI/4
    const u=(j+.36+.31*noise(k+71))/9-1
    const a=axis+u*(.133+.017*row)
    const anchor=.46+.038*row+.097*u*u+.008*noise(k+201)
    const [x,y,z]=section(true,anchor,a,1)
    const length=1.78+5.994*noise(k+53)**.83
    const phase=turn*noise(k+29), twist=turn*noise(k+41)
    const width=(.00135+.00164*noise(k+126))*(j%7===0 ? 1.38 : 1)
    const dye=mix(rust,honey,.18+.73*noise(k+75)).lerp(silver,.66*noise(k+61)**2)
    const loose=noise(k+198)**4, steps=16+Math.ceil((5.04+loose*6.2)*length)
    tube(layer,steps,3,t=>{
      const h=t*length
      const fan=smooth(h*.69)
      const wave=1.28*h+.46*cos(axis)
      // Taut filaments and loosely coiled slack ones coexist. A local eddy
      // can lift a slack tip back up across its neighbours.
      const eddy=4.89*h+phase+.653*sin(1.61*h+twist)
      const coil=loose*fan*(.103+.19*t)
      const helix=.066*fan*sin(3.61*h+axis+phase)
      const radial=fan*(.095*sin(2.18*h+axis)+.132*h*sin(phase)+.149*loose*h)+helix+coil*cos(eddy)
      const side=fan*(.051*cos(4.21*h+twist)+.074*h*sin(1.3*h+axis)+.069*h*sin(twist))
      const drift=-.093*h-.029*h*h+.078*h*sin(wave)+.059*h*sin(axis)
      const px=x+radial*cos(a)-side*sin(a)+drift
      const pz=z+radial*sin(a)+side*cos(a)+.05*h*sin(.98*h+axis)
      const c=mix(dye,silver,.21+.64*t+.078*cos(14*h+phase))
      const w=width*(1-.69*t+.09*cos(12*h+phase)+.33*Math.exp(-h*9))
      return [[px,y-h+coil*(1.06+sin(eddy)),pz],w,c,(.292+.13*noise(k+128))*(1-.61*t)]
    })
  }
}

function master(group,lion,radius) {
  const dome=new Layer(radius), organs=new Layer(radius), arms=new Layer(radius)
  sculptBell(dome,lion)
  sensoryMargin(organs,lion)
  centralStomach(organs,lion)
  if (lion) {
    lionPouches(organs)
    mane(arms)
  } else {
    moonCanals(organs)
    moonStomach(organs)
    moonFringe(arms)
  }
  foldedArms(arms,lion)
  group.add(arms.mesh('Tentacles, manubrium and folded oral arms',lion),
    organs.mesh(lion ? 'Gastrovascular pouches and lappets' : 'Gonads, gastric pouches and radial canals',lion),
    dome.mesh('Bell and subumbrella',lion,true,true))
  return group
}
