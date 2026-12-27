import * as T from '../../vendor/three/three.module.js'

export const ids = ['eel', 'conger', 'gurnard']

// Each section describes distance from the snout, height of the back,
// height of the underbelly, and half-width, in thousandths of body length.
const animals = {
  eel: {
    length: .72,
    sections: [[0,.2,-5.2,1.3], [2.8,2.4,-8.8,9.4], [8,5.8,-11.2,13.4],
      [21,10.4,-14,16.7], [40,15.2,-17.2,19.8], [59,19.8,-19,22.6],
      [85,23.4,-22,24.5], [126,24.6,-23,25], [152,25.4,-24,24.5],
      [235,28,-27,26], [342,30,-30,29], [450,31,-31,29],
      [585,29,-28,25], [710,26,-25,18.5], [832,21,-21,12],
      [910,16,-16,8], [965,8,-8,4.2], [988,1,-1,.8]],
    eye: [39,4.4,6.5], jaw: [62,-7.8,2.55], gill: 129,
    dorsal: 307, anal: 463, pectoral: [136,47,17,32],
    palette: ['423e2c','675839','877348','e8d9aa','2e2826','635339','ad9361','976a42']
  },
  conger: {
    length: 1.64,
    sections: [[0,-3,-10,1.2], [3,2,-13,11.6], [9,7.5,-17,18.6], [22,13,-22,25],
      [50,21,-28,32], [74,27,-33,36], [105,36,-39,40], [142,41,-41,42.5],
      [166,43,-40,42], [228,45,-45,44], [339,47,-47,43], [455,46,-46,40],
      [572,43,-42,32], [701,36,-35,23], [824,26,-25,14],
      [918,15,-14,7], [965,7,-6,3.5], [988,1,-1,.8]],
    eye: [52,5.2,10.4], jaw: [78,-18.5,4.2], gill: 155,
    dorsal: 232, anal: 437, pectoral: [161,68,24,35],
    palette: ['2e2d36','4a4650','68636a','dcdede','181a24','414250','798797','876e53']
  },
  gurnard: {
    length: .32,
    sections: [[0,-25,-42,4], [7,-19,-49,29], [21,-10,-55,43], [53,10,-65,56],
      [95,51,-73,67], [128,84,-77,73], [158,95,-79,76], [206,99,-83,80],
      [279,106,-86,82], [363,99,-86,77], [459,88,-78,65],
      [551,74,-67,53], [648,57,-50,40], [744,39,-34,27],
      [803,26,-23,19], [855,25,-22,12], [883,5,-4,3]],
    eye: [151,41,34], jaw: [124,-50,6.8], gill: 270,
    pectoral: [280,188,67,143],
    palette: ['61534e','725050','8c5345','f4e6d8','31252b','713f39','ca8670','514045']
  }
}

const { PI, sin, cos, sqrt, abs, max, min, exp, pow } = Math
const tau = 2*PI
const mix = (a,b,t) => a+(b-a)*t
const limit = t => min(1,max(0,t))
const bell = t => exp(-t*t)
const color = x => new T.Color('#'+x)
const blend = (a,b,t) => a.clone().lerp(b,limit(t))

// Cubic interpolation maintains a continuous sweep between the profile
// sections, with extra resolution at the muzzle and the tip of the tail.
function sampleSections(rows, divisions) {
  const result = []
  for (let i=0; i<rows.length-1; i++) {
    const p = rows[max(i-1,0)], a = rows[i], b = rows[i+1], q = rows[min(i+2,rows.length-1)]
    const span = b[0]-a[0]
    for (let j=0; j<divisions; j++) {
      const t = j/divisions
      result.push(a.map((v,k) => {
        const left = (b[k]-p[k])/(b[0]-p[0])
        const right = (q[k]-a[k])/(q[0]-a[0])
        return mix(v,b[k],t*t*(3-2*t)) + span*t*(1-t)*mix(left,-right,t)
      }))
    }
  }
  result.push(rows[rows.length-1])
  return result
}

export function build(id, detail = 'high') {
  const model = animals[id]
  if (!model) throw new RangeError('Unknown species '+id)
  const gurnard = id==='gurnard', conger = id==='conger', eel = id==='eel'
  const master = detail==='master'
  const high = master || detail==='high', low = detail==='low'
  const lod = (near,mid,far) => high ? near : low ? far : mid
  const [back,shoulder,side,belly,dark,fin,ray,iris] = model.palette.map(color)
  const ink = color('09111a'), ivory = color('fff3d8')
  const pos = [], rgb = [], indices = []
  const ringSize = master ? (gurnard ? 128 : 92) : lod(24,12,8)
  const rows = sampleSections(model.sections,master ? 22 : lod(4,2,1))
  const unit = model.length/1000
  const group = new T.Group()
  group.name = id
  group.userData.size = model.length

  // All surfaces use this local frame, including eyes, fin rays and
  // the raised lateral line. The same curve runs through the whole eel.
  function vertex([u,y,z,c]) {
    const t = u/1000
    if (!gurnard) {
      z += (conger ? 32 : 43) * sin(PI*t) * sin(2.7*PI*t-.58)
      y += (conger ? 5 : 8) * sin(PI*t) * cos(2.85*PI*t)
    }
    pos.push((500-u)*unit,y*unit,z*unit)
    rgb.push(c.r,c.g,c.b)
    return pos.length/3-1
  }

  function patch(n,m,point,flip=false,wrap=false) {
    let before
    for (let i=0; i<=n; i++) {
      const row = Array.from({length:wrap ? m : m+1}, (_,j) => vertex(point(i/n,j/m,i,j)))
      if (i) for (let j=0; j<m; j++) {
        const next = (j+1)%row.length
        const a = before[j], b = before[next], c = row[j], d = row[next]
        if (flip) indices.push(a,c,b, b,c,d)
        else indices.push(a,b,c, b,d,c)
      }
      before = row
    }
  }

  function disk(n,m,point,flip) {
    const center = vertex(point(0,0))
    let before
    for (let j=1; j<=m; j++) {
      const ring = Array.from({length:n}, (_,i) => vertex(point(i*tau/n,j)))
      for (let i=0; i<n; i++) {
        const k = (i+1)%n, a = before ? before[i] : center
        if (flip) indices.push(a,ring[k],ring[i])
        else indices.push(a,ring[i],ring[k])
        if (before) {
          if (flip) indices.push(a,before[k],ring[k])
          else indices.push(a,ring[k],before[k])
        }
      }
      before = ring
    }
  }

  function section(u) {
    let i=0, end=rows.length-1
    while (end-i>1) {
      const mid=(end+i)>>1
      if (rows[mid][0]<u) i=mid
      else end=mid
    }
    const a=rows[i], b=rows[i+1], t=limit((u-a[0])/(b[0]-a[0]))
    return [mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)]
  }

  // The gurnard's broad cheek plates flatten the sides of its skull.
  function cross(u,v) {
    const exponent = gurnard ? .5-.19*limit((360-u)/180) :
      .5-(eel ? .16 : .11)*bell(u/(eel ? 57 : 68))
    return pow(max(0,1-v*v),exponent)
  }
  function surface(u,y) {
    const [top,bottom,width] = section(u)
    const v = limit(abs(2*y-top-bottom)/(top-bottom))
    const step = tau/ringSize
    const a = min(ringSize/4-1,Math.floor(Math.asin(v)/step))*step
    const lo=sin(a), hi=sin(a+step)
    const z=width*mix(cross(u,lo),cross(u,hi),limit((v-lo)/(hi-lo)))
    return high ? z*shape(u,(2*y-top-bottom)/(top-bottom),y) : z
  }
  function shape(u,v,y) {
    // The orbit lies in a shallow depression behind the nasal bridge.
    const orbit=bell((u-model.eye[0])/model.eye[2])*bell((y-model.eye[1])/model.eye[2])
    const cheek=bell((u/model.gill-.7)/.23)*bell((v+.07)/.5)
    const jaw=bell((u/model.gill-.41)/.29)*bell((v+.65)/.24)
    const keel=bell((v-.25)/.09)*limit((u-250)/78)*limit((913-u)/120)
    if (gurnard) {
      const ridge=bell((u/277-.92+.32*(v-.18)**2)/.057)
      const helmet=bell((u-151)/48)*bell((y-75)/15)
      const socket=bell((u-130)/23)*bell((y-12)/25)
      const stria=bell((u-213)/64)*bell((v-.17)/.47)*cos(39*Math.atan2(y-12,u-115))
      return 1-.035*orbit+.077*cheek+.05*jaw+.049*ridge+.024*keel+
        .113*helmet+.048*socket+.005*stria
    }
    const gillFold=bell((u-model.gill*.77)/(conger ? 27 : 20))*bell((v+.62)/.25)
    const brow=bell((u-model.eye[0]-1)/model.eye[2])*bell((y-model.eye[1]-model.eye[2])/(eel ? 3 : 5))
    const chin=bell((u-19)/24)*bell((v+.62)/.26)
    const furrow=bell((v-.145)/.033)*limit((u-147)/40)*limit((915-u)/87)
    return 1-.024*orbit+.064*cheek+.035*jaw+.038*brow+.049*chin+.008*keel-
      .008*furrow+.012*gillFold*cos(45*v+(u-model.gill)*.21)
  }
  function seed(a,b) {
    let k=Math.imul(a,3266489917)^Math.imul(b,134775813)
    k=Math.imul(k^(k>>>15),2146121005)
    k=Math.imul(k^(k>>>16),2221713035)
    return ((k^(k>>>16))>>>0)/2147483648-1
  }
  function noise(x,y) {
    const a=Math.floor(x), b=Math.floor(y)
    x-=a
    y-=b
    const s=x*x*(3-2*x), t=y*y*(3-2*y)
    return mix(mix(seed(a,b),seed(a+1,b),s),mix(seed(a,b+1),seed(a+1,b+1),s),t)
  }
  const crown=color('afa389'), slate=color('35303a'), rust=color('ab5136')
  const charcoal=color('373635'), amber=color('a88348'), pewter=color('9d9fa3')
  const cheekTone=eel ? color('4f4e3f') : color('615458')
  function paint(u,v,z,y) {
    const a=u+16*z, b=y+21*z
    const m=noise(a/35,b/32), clouds=noise(a/14+m*.36,b/13)
    const dot=high ? noise(a/4.8+clouds*.18,b/3.8) : 0
    const pore=master ? noise(a/1.62,b/1.43) : 0
    const field=.42*m+.36*clouds+.17*dot+.14*pore
    const [x,h,r]=model.eye
    const level=v+field*(gurnard ? .22 : .12)
    const c=level<0 ? blend(side,belly,(-level-(gurnard ? .27 : eel ? .31 : .22))*1.86) :
      blend(side,shoulder,level*2.22).lerp(back,limit((level-.31)/.68))
    if (gurnard) {
      // Dark saddles cross the ridge of the back and break up at the
      // top of the lateral scutes. The largest lies below dorsal I.
      const w=u+23*m+9*dot+8*clouds+4*pore
      const bars=bell((w-358)/72)+bell((w-531)/56)+bell((w-691)/49)+bell((w-831)/38)
      const shade=limit((level-.06)*3.1)
      c.lerp(crown,shade*limit(.5+.3*v+.76*field))
      c.lerp(slate,shade*limit(1.28*bars+.12+.45*field))
      c.lerp(dark,limit(.42+field*.93)*limit((level+.34)*3))
      c.lerp(rust,limit(.39+.34*clouds+.1*dot)*bell((v+.24)/.31))
      c.lerp(slate,.72*bell((u-105)/109)*limit((level+.2)*2.4))
      c.lerp(crown,.3*bell((u-223)/53)*limit((level+.2)*2.4))
      const scutes=limit((u-265)/42)*limit((868-u)/53)*limit(5*(1-abs(v)))
      const row=(y-13*bell((u-360)/131))/8.7
      const phase=tau*(u/11.8+Math.floor(row)*.5+.73*(row-Math.floor(row)-.5)**2)
      c.multiplyScalar(1+.15*pore+.13*dot+.11*cos(phase)*scutes)
      c.lerp(ivory,scutes*limit((sin(phase)+dot*.52-.76)*.16))
      // Pale flecks in the dark ventrolateral band.
      c.lerp(crown,limit((dot+.7*pore-.36)*.72)*bell((v+.27)/.28))
    } else {
      const face=bell((u-x)/(conger ? 65 : 51))
      c.lerp(cheekTone,limit((level+.54)*2.1)*face*.81)
      c.lerp(charcoal,limit((v+.14)*1.63)*face*.69)
      if (eel) {
        const bronze=bell((level-.36)/.37)*limit((u-29)/74)
        c.lerp(amber,bronze*limit(.35+.55*field))
        c.lerp(charcoal,limit((v+.52)*3.5)*bell((v+.21)/.28)*.5)
      } else {
        c.lerp(pewter,limit(.19+.23*clouds+.14*dot)*bell((v+.31)/.46))
        c.lerp(cheekTone,limit(.25+.57*field)*bell((v-.21)/.28))
      }
      const gill=bell((u-model.gill*.77)/(conger ? 27 : 20))*bell((v+.62)/.25)
      c.multiplyScalar(1+.104*pore+.107*dot+.118*clouds+.111*field+
        gill*.12*cos(45*v+(u-model.gill)*.21))
      c.lerp(dark,limit(.07+field*.29)*limit(v+.48))
      c.lerp(dark,limit((u-812)/191)*.81)
      c.lerp(ray,.26*bell((v-.15)/.039)*limit((u-151)/43))
    }
    c.lerp(dark,(gurnard ? .51 : .26)*bell((u-x)/(r*1.55))*bell((y-h)/(r*1.52)))
    return c
  }
  function skin(u,y,sign) {
    const [a,b]=section(u), v=(2*y-a-b)/(a-b)
    return paint(u,v,sign*cross(u,v),y)
  }
  patch(rows.length-1,ringSize,(_,t,i)=>{
    const [u,top,bottom,width] = rows[i]
    const v=sin(t*tau), z=cross(u,v)*Math.sign(cos(t*tau))
    const y=mix(bottom,top,(v+1)/2)
    return [u,y,width*z*(high ? shape(u,v,y) : 1),paint(u,v,z,y)]
  },false,true)
  const last = (rows.length-1)*ringSize
  for (let j=1; j<ringSize-1; j++) indices.push(0,j+1,j,last,last+j,last+j+1)

  function rib(phase,r) {
    const crease=pow(.5+.5*cos(tau*phase),3.2)
    return mix(crease,.5+.5*cos(2*tau*phase),limit(2*r-1)*.34)
  }
  if (!gurnard) {
    // Continuous median fins share the terminal seam at the tail tip.
    const levels = master ? [0,.12,.26,.39,.56,.67,.75,.84,.92,1] : lod([0,.42,.72,.91,1],[0,.72,1],[0,1])
    for (const direction of [1,-1]) {
      const start = direction>0 ? model.dorsal : model.anal
      const rays=direction>0 ? (conger ? 213 : 235) : (conger ? 155 : 177)
      patch(master ? rays*5 : lod(62,34,13),levels.length-1,(t,_,i,j)=>{
        const u = mix(start,988,t)
        const [top,bottom] = section(u)
        const base = direction>0 ? top : bottom
        const r = levels[j]
        const depth = (conger ? 19 : 16)*(direction>0 ? 1 : .83)
        const height = depth*(.03+.97*pow(max(0,sin(PI*t)),.36))*(.85+.36*t)
        const aft = limit((u-958)/30)
        const v = mix(base*.81,base+direction*height,r)
        const y = v*(1-(conger ? aft**2 : aft**5))
        const ridge=master ? rib(t*rays,r) : i%2 ? .31 : .63
        const c = blend(fin,ray,ridge*.33)
        if (direction<0) c.lerp(belly,(1-r)*(conger ? .83 : .56))
        c.lerp(dark,limit((r-.61)*3.6)*(conger ? .96 : .5))
        if(eel) {
          c.lerp(dark,.77*limit((u-721)/229))
          c.lerp(pewter,limit((r-.93)*16)*(direction>0 ? .42 : .79))
        }
        const arc=sin(PI*r)*1.38*(1-aft)
        const z=direction*(ridge*.14+.66*sin(21*t)*r)*(1-aft)
        const notch=abs(sin(t*rays*PI))*(1-aft)
        c.multiplyScalar(.91+.14*ridge+.18*noise(u/12,5*r))
        return [u+r*(12-4.2*sin(PI*t))-arc,y-direction*.23*notch*r,z,c]
      },direction<0)
    }
  } else {
    // Short spiny first dorsal, followed by matched soft dorsal and anal fins.
    function web(start,end,dir,spiny) {
      const count = master ? (spiny ? 112 : 152) : spiny ? lod(16,16,8) : lod(38,20,8)
      const levels = master ? [0,.08,.16,.24,.32,.4,.48,.56,.64,.72,.8,.88,.92,.97,1] : spiny ? lod([0,.28,.57,.81,1],[0,.46,.78,1],[0,1]) :
        lod([0,.41,.85,1],[0,.74,1],[0,1])
      patch(count,levels.length-1,(t,_,i,j)=>{
        const r=levels[j]
        const u = mix(start,end,t)
        const [top,bottom] = section(u)
        const root = dir>0 ? top : bottom
        const arch = pow(max(0,sin(t*PI)),spiny ? .97 : .62)
        const height = spiny ? 109*(.69+.48*arch)*(1-.73*t*t) :
          (dir>0 ? 53 : 45)*(.41+.63*arch)*(1-.38*t)
        const phase=(spiny ? 8 : 19)*t
        const scallop=1-(spiny ? .067 : .033)*pow(abs(sin(PI*phase)),.69)
        const x = u+r*(spiny ? 46-6*t : 36)
        const y = root+dir*(height*scallop*r-8*(1-r))
        const ridge=master ? rib(phase,r) : i%2 ? .17 : .88
        const c=blend(fin,ray,.04+.44*ridge).lerp(dark,.21*r)
        c.multiplyScalar(.86+.17*noise(u/17,r*4))
        if (dir<0) c.lerp(belly,.5+.31*ridge)
        if (spiny) {
          const spot=bell((t-.58)/.173)*bell((r-.73)/.215)
          c.lerp(slate,.6*r)
          c.lerp(ink,limit(2.45*spot))
          c.lerp(ray,.15*ridge)
        }
        c.lerp(ivory,.37*limit((r-.94)*17))
        return [x-4*sin(PI*r),y,r*2.9*sin(11*t)+(spiny ? 2.2 : 1.2)*ridge,c]
      },dir<0)
    }
    web(252,421,1,true)
    web(453,773,1,false)
    web(469,774,-1,false)
    patch(master ? 136 : lod(26,16,8),master ? 14 : lod(3,2,1),(t,r,i)=>{
      const q = 2*t-1, phase=t*17, ridge=master ? rib(phase,r) : i%2 ? .1 : .71
      const c=blend(fin,ray,.13+.33*ridge).lerp(dark,.62*bell((r-.72)/.21))
      c.lerp(ivory,.29*limit((r-.89)*10))
      c.multiplyScalar(.88+.17*noise(t*19,r*4))
      const tail=988+12*pow(abs(q),1.5)-1.5*abs(sin(PI*phase))
      return [mix(835,tail,r),mix(q*19,q*72,r),3*sin(q*3.4)*r+ridge*1.24,c]
    },true)
  }

  const [eyeX,eyeY,radius] = model.eye
  const [lipX,lipY,lipWidth] = model.jaw
  const [baseX,span,height,reach] = model.pectoral
  for (const sign of [-1,1]) {
    const flip=sign<0

    // A compact paddle on Anguilla. On Conger the outer rays sweep
    // back to a low point. The gurnard opens its fan much further.
    const webTone=color(eel ? '6c6960' : conger ? '444452' : '603d39')
    const finEdge=color(eel ? 'a6a696' : conger ? '758195' : 'c0bec6')
    patch(master ? 132 : lod(22,12,5),master ? 15 : lod(4,2,1),(t,r,i)=>{
      const q=-cos(t*PI), curve=sin(t*PI)
      const u=baseX-q*(gurnard ? 7 : 2)
      const y=height*(.31*q-(gurnard ? .46 : .27))
      const blade=conger ? .55+.46*curve-.18*q-.08*abs(q+.32) :
        gurnard ? .62+.31*curve+.29*q : .56+.46*curve-.054*q
      const phase=(gurnard ? 11 : 16)*t
      const tipX=baseX+span*blade*(1-.016*abs(sin(PI*phase)))
      const tipY=height*(q-(gurnard ? .69 : conger ? .94 : .62)-.09*curve)
      const ridge=master ? rib(phase,r) : i%2 ? .16 : .83
      const z=surface(u,y)-2+reach*(r*(.65+.20*curve-(gurnard ? .29 : .12)*q)+.13*sin(PI*r))
      const c=blend(webTone,finEdge,(gurnard ? .74 : .29)*ridge)
      c.lerp(finEdge,limit((r-.95)*20)*(gurnard ? .92 : .39))
      c.lerp(gurnard ? ivory : side,limit((.33-r)*3.6)*.72)
      c.multiplyScalar(.88+.19*noise(31*t,4*r)+.08*curve)
      const bend=height*(.14*q-.073)*sin(PI*r)
      return [mix(u,tipX,r),mix(y,tipY,r)+bend,sign*(z+height*.021*ridge),c]
    },!flip)

    if (gurnard) {
      // Paired pelvic fins behind the pectoral bases.
      patch(master ? 48 : lod(10,6,3),master ? 9 : lod(2,2,1),(t,r,i)=>{
        const u=296+15*t+r*(82+46*sin(t*PI))
        const y=-69-r*(51-36*t+10*sin(t*PI))
        const z=sign*(21+r*(31+16*t))
        if (master) return [u,y+rib(t*6,r),z,blend(fin,belly,.22+.53*rib(t*6,r))]
        return [u,y,z,blend(fin,belly,i%2 ? .18 : .68)]
      },flip)

      // Three jointed sensory rays on each side, free of the membrane.
      for (let k=0; k<3; k++) {
        const foot = 232+67*k
        const root = 269+10*k
        const x = t => mix(root,foot,t*t*(3-2*t))+sin(PI*t)*(2+7*k)
        const y = t => -46-(103-5*k)*t+9*sin(PI*t)
        const z = t => 55+(76+7*k)*t+17*sin(PI*t)+k*3
        const tone = t => blend(fin,ivory,.41+.55*t)
        if (low) {
          patch(2,1,(t,r)=>[x(t)+(r-.5)*(11-7*t),y(t),sign*z(t),tone(t)],flip)
        } else {
          patch(master ? 33 : lod(6,4,2),master ? 14 : lod(5,3,3),(t,r)=>{
            if (master) {
              const joint=bell((t-.46)/.051)+.6*bell((t-.76)/.042)
              const rad=(6-4.43*t+joint+2.1*bell((t-.13)/.061))*(1-.89*pow(t,25))
              const c=tone(t).lerp(fin,.38*joint).lerp(side,.65*bell((t-.12)/.18))
              return [x(t)+rad*cos(tau*r),y(t),sign*(z(t)+rad*sin(tau*r)),c]
            }
            const rad = 5.8-4.4*t+.86*bell((t-.47)/.13)
            return [x(t)+rad*cos(tau*r), y(t), sign*(z(t)+rad*sin(tau*r)), tone(t)]
          },flip,true)
        }
      }
    }

    // The gill slit is a short vertical opening in both eels. In the
    // gurnard it follows the posterior edge of the bony cheek plate.
    if (!low) {
      const slit = master ? [[-1.65,.02,shoulder],[-1.25,.43,side],[-.76,.85,side],
        [-.51,1.1,belly],[-.34,.94,side],[-.21,.66,dark],[-.13,.26,ink],
        [.12,.1,ink],[.27,.12,dark],[.46,.06,shoulder],[.63,.01,shoulder]] :
        high ? [[-1,0,shoulder],[-.51,1,side],[-.31,.93,belly],
        [-.16,.5,dark],[.22,.12,ink],[.49,0,shoulder]] :
        [[-.66,.17,side],[-.24,.83,belly],[0,.2,ink],[.37,.1,dark]]
      patch(master ? 45 : lod(12,7,3),slit.length-1,(t,_,i,j)=>{
        const [offset,rise,c] = slit[j]
        const size = gurnard ? 8.8 : conger ? 4.2 : 2.8
        const curve = .08+.92*sin(PI*t)
        const u = model.gill - (gurnard ? 171 : 16)*(t-.61)**2 + size*curve*offset
        const [top,bottom] = section(u)
        const y = mix(bottom,top,gurnard ? .10+.65*t : .24+.39*t)
        if (master) {
          const v=(2*y-top-bottom)/(top-bottom)
          const local=paint(u,v,sign*sqrt(max(0,1-v*v)),y)
          local.lerp(c,limit((1.12-abs(offset))*curve*(gurnard ? .71 : .94)))
          return [u,y,sign*(surface(u,y)+.17+rise*size*.19*curve),local]
        }
        return [u,y,sign*(surface(u,y)+.87+rise*size*.19*curve),c]
      },!flip)

      if (gurnard) {
        // The enlarged scales are silver-edged, with the tips catching
        // more light than the pits between them.
        patch(master ? 448 : lod(112,30,10),master ? 8 : lod(2,1,1),(t,r,i)=>{
          const tip=master ? (i%8)/8 : (i%2)/2
          const spine=pow(sin(PI*tip),2.7), mid=sin(PI*r)
          const u=mix(267,857,t)+mid*mid*2.4
          const y=section(u)[0]*(.18+.21*(1-t))+(r-.5)*(11-5*t)+.9*sin(28*t)
          const rise=mid*(.14+1.39*spine)
          const c=skin(u,y,sign)
          const gap=noise(57*t,3*r+sign)
          const crest=(.56+.43*gap)*spine*mid
          c.lerp(pewter,limit(.046*mid+crest)).lerp(ivory,limit(.29*crest+.14*gap*mid))
          return [u,y,sign*(surface(u,y)+rise+(master ? .15 : .51)),c]
        },flip)

        // Irregular spots concentrated along the snout and upper
        // cheek, with a broken row below the scutes and fewer on top.
        const hash=i=>(seed(i,sign*37)+1)*.5
        for (let k=0; k<(master ? 118 : lod(58,17,0)); k++) {
          const q=hash(3*k), h=hash(3*k+1), size=1.22+hash(3*k+2)*2.82
          let u,y
          if (k%4===0) {
            u=mix(36,217,q)
            y=section(u)[0]-mix(7,38,h)
          } else if (k%4===1) {
            u=mix(184,782,q)
            y=section(u)[0]*mix(.16,.79,h)
          } else if (k%4===2) {
            u=mix(24,222,q)
            y=mix(-21,26,q)+17*(h-.5)
          } else {
            u=mix(234,785,q)
            y=section(u)[0]*mix(-.36,.29,h)
          }
          if (((u-eyeX)/42)**2+((y-eyeY)/43)**2<1) continue
          disk(master ? 12 : lod(5,4,3),master ? 3 : 1,(a,j)=>{
            const r=master ? j/3 : j
            const d=r*size*(1+.14*cos(4*a+k)+.16*cos(3*a-1.5*k))
            const x=u-d*cos(a), v=y+d*.88*sin(a)
            const local=skin(x,v,sign)
            local.lerp(ivory,(.53+.26*hash(k-200))*(1-(master ? .91 : .66)*r**3))
            return [x,v,sign*(surface(x,v)+(master ? .26 : .78)),local]
          },flip)
        }

        // A pointed opercular spur beneath the line of scales.
        disk(master ? 26 : lod(8,5,3),master ? 11 : 1,(a,r)=>{
          if (master) {
            const v=r/11
            const u=235+44*(1-v)
            const y=44+v*10*cos(a)+8*(1-v)
            const z=surface(u,y)+7*sin(a)*v+5*(1-v)-v*v*10.8
            return [u,y,sign*z,blend(crown,shoulder,v)]
          }
          const u=246+42*(1-r)
          const y=44+r*9*cos(a)+8*(1-r)
          return [u,y,sign*(surface(u,44)+8*sin(a)*r+7*(1-r)),r ? shoulder : ray]
        },flip)
      } else if (high) {
        // Pores follow the longitudinal sensory canal, just above midline.
        const total = conger ? 79 : 81
        for (let k=0; k<total; k++) {
          const u = mix(148,943,(k+.07*seed(k,4))/total)
          const center = section(u)[0]*(.143+.19*bell((u-144)/136)+.006*seed(k,sign))
          const size = (conger ? 1.13 : .82)*(1-.34*k/total+.1*seed(k,21))
          disk(master ? 11 : 4,master ? 4 : 1,(a,j)=>{
            const d=master ? j/4 : j
            const x=u-d*size*cos(a), y=center+d*.81*size*sin(a)
            const h=bell((d-.57)/.24)
            const c=skin(x,y,sign)
            c.lerp(ink,.52*(1-d)).lerp(ivory,(conger ? .39 : .26)*h)
            return [x,y,sign*(surface(x,y)+(master ? .09 : .41)+.11*h),c]
          },flip)
        }
      }
    }

    // The common eel's lower lip projects, while the conger's upper lip
    // overhangs the lower jaw. The seam follows the actual body sections.
    const stops = rows.filter(([u])=>u<lipX).map(row=>row[0])
    stops.push(lipX)
    // The folds fade around the corner of the mouth. Use a broad lower
    // pad, a narrow contact line, then a separate rolled upper margin.
    const lower=color(conger ? 'c4baba' : eel ? '938367' : 'c98a74')
    const upper=color(conger ? '757073' : eel ? '5d5747' : '9c5e4e')
    const lip = master ? [[-1,0],[-.84,.31],[-.66,.53],[-.46,.61],[-.31,.56],
      [-.17,.39],[-.086,.23],[-.04,.16],[.04,.16],[.09,.23],[.16,.37],[.32,.49],
      [.51,.46],[.74,.24],[1,0]] :
      high ? [[-1,0],[-.48,.56],[-.1,.24],[.1,.23],[.41,.46],[1,0]] :
      low ? [[-.28,.23],[.28,.24]] : [[-.81,.25],[-.13,.29],[.13,.28],[.81,.23]]
    patch(stops.length-1,lip.length-1,(_,v,i,j)=>{
      const u=stops[i], t=u/lipX
      const [offset,bulge]=lip[j]
      const front = eel ? -2.22 : conger ? -6.56 : -34.3
      const fold = eel ? .15*sin(16*t) : conger ? .82*sin(10*t)-.34*sin(22*t) : 1.4*sin(10*t)
      const line=mix(front,lipY,t)+sin(PI*t)*(fold+(gurnard ? .8 : conger ? .4 : -1.4))
      const pad=limit((1-t)*6)*(eel ? 1-.83*limit((u-31)/12) : 1)
      const y=line+lipWidth*offset*(.76+.89*sin(t*PI)-.43*t)*(.14+.86*pad)
      const overbite=bell((offset+(eel ? .47 : -.35))/.53)
      const rise=lipWidth*bulge*(.67-.24*t)*pad
      const x=u-(.17*lipWidth+rise*.76+lipWidth*.61*overbite)*(1-t)**5
      const z=i===0 ? 0 : surface(u,y)+rise+(master ? .09 : .52)-.47*(1-pad)
      const c=skin(u,y,sign)
      const margin=limit((1-abs(offset))*2.75)
      c.lerp(offset<0 ? lower : upper,margin*(.54+.28*noise(u*.4,v*4))*pad)
      c.lerp(ink,limit((master ? .156-abs(offset) : low ? .15 : .24-abs(offset))*9)*pad)
      return [x,y,sign*z,c]
    },flip)

    if (high && !gurnard) {
      // Small sensory pores below the orbit and around the lower jaw.
      for (const [u,y] of [[17,.75],[25,-1],[39,-3.6],[51,-3.1],[65,-2],[76,-.5],
        [28,-11.6],[43,-13],[56,-13.6],[71,-13],[86,-10]]) {
        const x=u*(conger ? 1.29 : 1)
        const h=y*(conger ? 1.46 : 1)-(conger ? 3 : 0)
        const size=(conger ? 1.19 : .76)
        disk(master ? 14 : 5,master ? 4 : 1,(a,r)=>{
          const d=master ? r/4 : r, u=x-size*d*cos(a), y=h+size*d*sin(a)
          const ridge=bell((d-.68)/.23)
          const c=skin(u,y,sign)
          c.lerp(ink,.71*(1-d)).lerp(belly,ridge*.18)
          return [u,y,sign*(surface(u,y)+(master ? .11 : .38)+ridge*.12),c]
        },flip)
      }
    }

    // Convex eye, dark outer rim and a fleck of light on the cornea.
    const eyeZ=surface(eyeX,eyeY)
    const dx=min(.39,(surface(eyeX+radius*.5,eyeY)-surface(eyeX-radius*.5,eyeY))/radius)
    const dy=max(-.43,(surface(eyeX,eyeY+radius*.5)-surface(eyeX,eyeY-radius*.5))/radius)
    const plane = (u,y)=>eyeZ+dx*(u-eyeX)+dy*(y-eyeY)
    const limbus=color(gurnard ? '343447' : eel ? '466268' : '999da1')
    const rimGold=color(gurnard ? 'dda453' : eel ? 'ce924a' : 'ab8a5c')
    const cornea=color('41678a'), pupil=color('040918')
    const rings = master ? [
      [0,.337,pupil],[.18,.33,pupil],[.32,.312,pupil],[.43,.299,pupil],
      [.51,.284,pupil],[.545,.272,pupil],[.559,.263,rimGold],[.579,.255,rimGold],
      [.596,.247,iris],[.64,.233,iris],[.697,.212,iris],[.733,.19,iris],
      [.79,.159,dark],[.813,.15,limbus],[.853,.127,limbus],[.887,.112,limbus],
      [.911,.108,shoulder],[.939,.119,side],[.988,.131,side],[1.06,.106,side],
      [1.14,.06,side],[1.23,.019,side],[1.33,-.021,back]] :
      high ? [[0,.34,pupil],[.51,.29,pupil],[.57,.26,rimGold],[.65,.23,iris],
        [.78,.19,iris],[.86,.14,limbus],[1.01,.14,side],[1.3,-.09,back]] :
      low ? [[0,.36,pupil],[.59,.27,pupil],[1,.08,iris]] :
        [[0,.32,pupil],[.51,.28,pupil],[.61,.24,rimGold],[.78,.19,iris],[.9,.13,limbus],[1.2,.01,side]]
    disk(master ? 88 : lod(19,11,6),rings.length-1,(a,j)=>{
      const [r,d,c] = rings[j]
      const inner=limit((.81-r)/.23)
      // Gurnards have an angled, slightly pointed anterior pupil.
      const corner=gurnard ? inner*pow(max(0,cos(a+.14)),10) : 0
      const u = eyeX-radius*(r*cos(a)*(1+.18*corner)+.031*inner)
      const y = eyeY+radius*r*(sin(a)*(gurnard ? .91-.235*inner : .96)+
        (gurnard ? -.13 : .033)*cos(a))
      const socket=limit((r-.52)*2.08)
      const z = mix(plane(u,y),surface(u,y),socket)+radius*d+(master ? .12 : .46)
      const pigment=c.clone()
      const line=noise(32*cos(a),32*sin(a))
      const waves=noise(12*cos(a)+5*r,12*sin(a)-r*4)
      if (r>.55 && r<.79) {
        pigment.lerp(dark,limit(.19+.19*waves+.08*cos(6*a)))
        pigment.multiplyScalar((.95+.3*line+.19*waves)*(1-.22*sin(a)))
      } else if (r<.55) {
        pigment.lerp(cornea,.23*bell((r*sin(a)-.23)/.15)*(1-.44*cos(a)))
      } else if (r>.90) {
        pigment.lerp(skin(u,y,sign),limit((r-.87)*7.8))
        pigment.multiplyScalar(1-.21*sin(a)+.18*waves)
      }
      return [u,y,sign*z,pigment]
    },flip)

    if (!low) {
      // A soft, narrow reflection follows the dome of the eye.
      disk(master ? 17 : 6,2,(a,j)=>{
        const r=j*.5, u=eyeX-radius*(.216+.111*r*cos(a))
        const y=eyeY+radius*(.21+.041*r*sin(a)+.029*r*cos(a))
        return [u,y,sign*(plane(u,y)+radius*.318+(master ? .26 : .72)),blend(ivory,cornea,.93*r)]
      },flip)
      if (gurnard) {
        if (master) {
          // The infraorbital plate curves around the rear of the jaw.
          // A fan of narrower ridges ties it into the opercular cover.
          function plate(ax,ay,bx,by,cx,cy,width,depth) {
            patch(36,8,(t,r)=>{
              const s=1-t, dx=(bx-ax)*s+(cx-bx)*t, dy=(by-ay)*s+(cy-by)*t
              const shift=width*(r-.5)/sqrt(dx*dx+dy*dy)
              const u=ax*s*s+2*bx*s*t+cx*t*t-dy*shift
              const y=ay*s*s+2*by*s*t+cy*t*t+dx*shift
              const [top,bottom]=section(u)
              const v=(2*y-top-bottom)/(top-bottom)
              const c=paint(u,v,sign*sqrt(max(0,1-v*v)),y)
              const crest=pow(sin(PI*r),2)*sin(PI*t)
              c.lerp(ray,.16*crest).lerp(dark,.14*bell((r-.81)/.14)*sin(PI*t))
              const bump=crest*(1+.087*sin(89*t))
              return [u,y,sign*(surface(u,y)+.16+depth*bump),c]
            },flip)
          }
          plate(29,-23,115,14,192,4,15,2.2)
          plate(114,-54,213,-12,198,32,13,2.1)
          plate(185,2,242,12,263,32,9,1.4)
          plate(184,1,230,-1,263,10,8,1.5)
          plate(181,-1,207,-18,252,-16,9,1.2)
          plate(172,-7,191,-29,235,-41,10,1.2)
          plate(181,72,212,79,245,71,9,2.1)
          // Anterior and posterior nares ahead of the eye.
          for (const [x,y,size] of [[74,7,3.2],[89,15,2.35]]) {
            disk(20,5,(a,j)=>{
              const r=j/5, u=x-size*r*cos(a), h=y+size*.76*r*sin(a)
              const crest=bell((r-.77)/.18)
              const c=blend(ink,shoulder,limit(r*1.5)).lerp(side,crest*.67)
              return [u,h,sign*(surface(u,h)+.24+.68*crest),c]
            },flip)
          }
        }
        // Hard ridges sweep back on either side of the sloping rostrum.
        patch(master ? 40 : lod(8,5,3),master ? 8 : 2,(t,r)=>{
          if (master) {
            const u=mix(16,126,t)
            const [a,b]=section(u)
            const y=a-14+8*r
            const v=(2*y-a-b)/(a-b)
            const c=paint(u,v,sign*sqrt(max(0,1-v*v)),y)
            const crest=sin(PI*r)*sin(PI*t)
            c.lerp(ray,.17*crest)
            return [u,y,sign*(surface(u,y)+.2+2.74*crest),c]
          }
          const u=mix(16,116,t)
          const y=section(u)[0]-11+4*r
          return [u,y,sign*(surface(u,y)+.65+2*sin(PI*r)),r===.5 ? blend(ray,shoulder,.44) : shoulder]
        },flip)
      } else {
        // Projecting anterior tubular nostrils, dark at the aperture.
        const root=conger ? 9.1 : 6.8
        const y=conger ? -2.3 : .48
        const z=surface(root,y)
        const size=conger ? 2.13 : 1.35
        const flare=[0,.36,.59,.73,.84,1,.90,.95,1.44]
        const extension=[.72,.76,.85,.96,1,.93,.72,.43,0]
        const rim=color(conger ? 'a79894' : '849799')
        disk(master ? 26 : lod(9,5,3),master ? 8 : 2,(a,j)=>{
          const n=master ? j : j===0 ? 0 : j===1 ? 5 : 8
          const r=flare[n]*(1+.08*cos(3*a)), t=extension[n]
          const c=blend(ink,rim,limit((n-1)/3))
          c.lerp(skin(root,y,sign),limit((n-4)*.27))
          const x=root-t*(conger ? 6.7 : 5.1)+r*size*.26*sin(a)
          const h=y+t*.48+r*size*cos(a)
          return [x,h,sign*(z-2.34-.85*t+r*size*sin(a)),c]
        },flip)
        if (high) {
          // Posterior openings lie just ahead of each orbit.
          const x=eyeX-1.95*radius, h=eyeY-radius*.17
          disk(master ? 18 : 6,master ? 5 : 1,(a,j)=>{
            const d=master ? j/5 : j
            const u=x-size*d*.7*cos(a), v=h+size*d*.49*sin(a)
            const c=skin(u,v,sign)
            c.lerp(ink,limit(1.33-1.69*d)).lerp(rim,.27*bell((d-.7)/.18))
            return [u,v,sign*(surface(u,v)+.17+.28*bell((d-.7)/.18)),c]
          },flip)
        }
      }
    }
  }

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material = new T.MeshStandardMaterial({
    vertexColors:true, side:T.DoubleSide, roughness:gurnard ? .54 : .39, metalness:.02
  })
  const mesh = new T.Mesh(geometry,material)
  mesh.name = id+' • '+detail
  group.add(mesh)
  return group
}
