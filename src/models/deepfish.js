import * as T from '../../vendor/three/three.module.js'

export const ids = ['tusk', 'ling', 'wolffish', 'redfish']

// Cross sections run from the upper lip to the peduncle, in thousandths
// of total length. Columns are station, back, belly, half breadth.
const shapes = {
  tusk: {
    length: .74,
    body: [[0,-8,-12,2],[5,4,-22,19],[18,21,-34,36],[47,37,-49,52],
      [84,50,-59,63],[140,70,-71,75],[202,76,-82,76],[291,83,-89,72],
      [385,86,-84,65],[492,77,-73,55],[595,64,-58,42],[715,48,-42,29],
      [800,36,-32,18],[880,27,-26,12],[907,23,-21,8],[925,5,-4,2]],
    // back, shoulder, side, underside, markings, fin base, webbing, outer ray, iris
    palette: ['696044','93835a','baa777','ebe4d4','564935','7e7353','ae9e73','302f35','b5ae76'],
    eye: [88,16,20], mouth: [132,-31,7.4], gill: 235, pectoral: [239,132,46,78],
    dorsal: [[254,906,42]], anal: [480,904,36], tail: [874,68,82], pelvic: [175,92,39],
    barbel: 39
  },
  ling: {
    length: 1.25,
    body: [[0,1,-3,2],[5,8,-9,11],[16,14,-18,23],[29,18,-25,29],
      [57,24,-32,38],[104,33,-40,42],[165,43,-49,45],[235,46,-51,45],
      [337,53,-52,43],[455,50,-48,38],[573,43,-40,31],[731,32,-29,19],
      [840,22,-20,11],[882,18,-18,9],[906,18,-17,7],[926,3,-3,1]],
    palette: ['544530','8a6e44','8d825e','e4e5e1','3a3529','6c614b','968055','42382f','c4944e'],
    eye: [73,8,14.7], mouth: [83,-22,4.7], gill: 179, pectoral: [183,90,26,52],
    dorsal: [[186,281,39],[290,851,35]], anal: [454,851,29], tail: [886,53,51], pelvic: [137,41,64],
    barbel: 35
  },
  wolffish: {
    length: .93,
    body: [[0,-11,-27,3],[4,8,-47,32],[15,23,-65,53],[35,43,-76,68],
      [65,69,-81,79],[122,92,-88,87],[178,99,-95,86],[252,101,-98,80],
      [335,91,-91,70],[450,81,-76,54],[601,67,-57,40],[744,47,-41,28],
      [858,29,-24,16],[896,22,-19,10],[915,18,-17,7],[934,4,-3,1]],
    palette: ['434959','7e8697','9ba4ae','cccbc1','262d3b','414856','77869b','374253','8c8554'],
    eye: [71,26,17], mouth: [111,-54,15.5], gill: 216, pectoral: [223,122,81,116],
    dorsal: [[159,886,66]], anal: [488,876,35], tail: [898,46,64]
  },
  redfish: {
    length: .48,
    body: [[0,-17,-23,2],[8,-6,-38,18],[20,8,-54,30],[47,30,-76,42],[72,49,-95,54],
      [107,75,-105,65],[162,87,-122,77],[220,125,-131,82],[310,146,-145,90],
      [408,142,-151,89],[509,128,-136,78],[617,104,-109,58],[702,74,-72,40],
      [759,55,-50,27],[802,44,-40,20],[840,44,-41,17],[877,7,-5,3]],
    palette: ['a23723','da4a2b','f6874c','f9ddc8','862b22','ae3221','ee5b33','d95738','e69a59'],
    eye: [129,25,46], mouth: [119,-90,12], gill: 312, pectoral: [326,222,66,88],
    dorsal: [[260,556,74],[556,744,81]], anal: [596,751,75], tail: [820,91,16], pelvic: [338,125,70]
  }
}

const { sin, cos, PI, sqrt, abs, max, min, pow } = Math
const mix = (a,b,r) => a + (b-a)*r
const clamp = x => max(0,min(1,x))
const bell = x => Math.exp(-x*x)
const tint = (a,b,r) => a.clone().lerp(b,clamp(r))
const color = hex => new T.Color('#'+hex)

// Hermite interpolation with local slopes keeps the cheek and the caudal
// peduncle rounded even where the section stations are tightly spaced.
function profile(rows, x) {
  let i = 0
  while (i < rows.length-2 && x > rows[i+1][0]) ++i
  const a = rows[max(0,i-1)], b = rows[i], c = rows[i+1], d = rows[min(rows.length-1,i+2)]
  const h = c[0]-b[0], t = clamp((x-b[0])/h)
  const coord = k => mix(b[k], c[k], t*t*(3-2*t)) +
    t*(1-t)*h*((1-t)*(c[k]-a[k])/(c[0]-a[0]) - t*(d[k]-b[k])/(d[0]-b[0]))
  return [coord(1),coord(2),coord(3)]
}

export function build(id, detail = 'high') {
  const s = shapes[id]
  if (!s) throw new RangeError('Unknown deepwater fish '+id)
  const tusk = id==='tusk', ling = id==='ling', wolf = id==='wolffish', red = id==='redfish'
  const master = detail==='master'
  const high = master || detail==='high', low = detail==='low'
  const lod = (near,middle,far) => high ? near : low ? far : middle
  const [back,shoulder,flank,belly,mark,base,web,edge,iris] = s.palette.map(color)
  const azure=color('89bdd0'), pearl=color('c6d9df'), umber=color('473028')
  const ink = color('101319'), bone = color('f8edd2'), mouth = color(wolf ? '361e21' : '462822')
  const group = new T.Group()
  group.name = id
  group.userData.size = s.length
  const verts = [], colors = [], index = [], canines = []
  const scale = s.length/1000

  // Local points are [station towards tail, height, signed flank offset].
  function vertex([u,y,z,c]) {
    verts.push((500-u)*scale, y*scale, z*scale)
    colors.push(c.r,c.g,c.b)
    return verts.length/3-1
  }
  function grid(n,m,point,reverse=false,wrap=false) {
    let last = []
    for (let i=0;i<=n;i++) {
      const row = []
      for (let j=0;j<(wrap ? m : m+1);j++) row.push(vertex(point(i/n,j/m,i,j)))
      if (i) for (let j=0;j<m;j++) {
        const k=(j+1)%row.length
        const a=last[j], b=last[k], c=row[j], d=row[k]
        if (reverse) index.push(a,c,b,b,c,d)
        else index.push(a,b,c,b,d,c)
      }
      last = row
    }
  }
  // Fan topology, sharing the centre and closing the seam of each ring.
  function disc(n,m,point,reverse) {
    const centre = vertex(point(0,0,0,0))
    let prev
    for (let j=1;j<=m;j++) {
      const ring=Array.from({length : n},(_,i)=>vertex(point(i/n,j/m,i,j)))
      for (let i=0;i<n;i++) {
        const k=(i+1)%n
        const a=j===1 ? centre : prev[i], b=ring[i], c=ring[k]
        if (reverse) index.push(a,c,b)
        else index.push(a,b,c)
        if (j>1) {
          if (reverse) index.push(a,prev[k],c)
          else index.push(a,c,prev[k])
        }
      }
      prev=ring
    }
  }

  const end = s.body[s.body.length-1][0]
  const sections = master ? 322 : lod(78,30,13), around = master ? 128 : lod(24,12,8)
  const lowStations = [0,11,39,78,131,190,275,375,508,635,735,805,868,end]
  const stations = Array.from({length : sections+1}, (_,i) => {
    const t = i/sections
    const u = low ? lowStations[i] :
      master ? end*(.36*t + .64*(.5-.5*cos(PI*t))) : end*(.14*t + .86*(.5-.5*cos(PI*t)))
    return [u,...profile(s.body,u)]
  })
  function hull(u) {
    let i=0, upper=sections
    while (upper-i>1) {
      const mid=(upper+i)>>1
      if (stations[mid][0]<u) i=mid
      else upper=mid
    }
    const a=stations[i], b=stations[i+1], t=clamp((u-a[0])/(b[0]-a[0]))
    return [mix(a[1],b[1],t), mix(a[2],b[2],t), mix(a[3],b[3],t)]
  }
  // Match the actual polygonal cross section, so eye sockets, gills and
  // markings hug the fish even on the coarsest model.
  function skin(u,y) {
    const [top,bot,w] = hull(u)
    const v=clamp(abs(2*y-top-bot)/(top-bot))
    const step=2*PI/around, a=Math.floor(Math.asin(v)/step)*step
    const width=w*mix(cos(a),cos(a+step),clamp((v-sin(a))/(sin(a+step)-sin(a))))
    return high ? width*relief(u,(2*y-top-bot)/(top-bot),y) : width
  }
  // Low-frequency pigment fields and fine stippling share a coordinate
  // system in millimetres of a one-metre specimen, independent of its pose.
  function grainAt(i,j) {
    let n=Math.imul(i,1517)^Math.imul(j,3266489917)
    n=Math.imul(n^(n>>>16),2146121005)
    n=Math.imul(n^(n>>>15),2221713035)
    return ((n^(n>>>16))>>>0)/2147483648-1
  }
  function field(x,y) {
    const i=Math.floor(x), j=Math.floor(y)
    x-=i
    y-=j
    const s=x*x*(3-2*x), t=y*y*(3-2*y)
    return mix(mix(grainAt(i,j),grainAt(i+1,j),s),
      mix(grainAt(i,j+1),grainAt(i+1,j+1),s),t)
  }
  function relief(u,v,y) {
    const x=u/s.gill
    const cheek=bell((x-.66)/.28)*bell((v+.14)/.45)
    const throat=bell((x-.39)/.38)*bell((v+.65)/.22)
    const operculum=bell((x-.91+.34*(v-.11)**2)/.08)*bell((v+.08)/.66)
    const orbit=bell((u-s.eye[0])/s.eye[2])*bell((y-s.eye[1])/s.eye[2])
    const taper=clamp((u-s.gill)/60)*clamp((870-u)/90)
    const myotome=sin(u*.108+3.4*abs(v-.13)+sin(v*4))*.005*taper
    // A ridge over the orbit, deep masseter and folds below the jaw hinge.
    const [ex,ey,er]=s.eye
    const brow=bell((u-ex)/er)*bell((y-ey-er*.91)/(er*.55))
    const fold=sin(46*(v+.5)-u*.063)*bell((x-.84)/.23)*bell((v+.6)/.24)
    const furrow=bell((x-.54+.26*v)/.038)*bell((v+.25)/.29)
    let surface=cheek*(wolf ? .14 : .063)+.064*throat+.054*operculum-.052*orbit+myotome
    surface+=brow*(wolf ? .092 : .055)+fold*(wolf ? .035 : .013)-.033*furrow
    if (master) {
      surface+=field(u*.26,y*.38)*(wolf ? .008 : .003)
      if (red) surface+=.003*taper*cos(scutePhase(u,y))
    }
    return 1+surface
  }
  function scutePhase(u,y) {
    const row=(y-17*bell((u-351)/210))/11.3
    const f=row-Math.floor(row)-.5
    return 2*PI*(u/13.6+.5*Math.floor(row)+.88*f*f)
  }
  const stripe = (u,v) => {
    const phase = u*.084 + .32*sin(u*.029) + .23*sin(3*v+u*.027) + v*.39
    return clamp((sin(phase)-.22)*2.7)*clamp((u-170)/95)*clamp((v+.84)*4)
  }
  function paint(u,v,w,y) {
    const a=u+11*w, b=y+22*w
    const coarse=field(a/53,b/39)
    const cloudy=field(a/19+coarse,b/16+coarse*.46)
    const fleck=field(a/8+cloudy*.41,b/6)
    const pore=field(a/2.2,b/2.5)
    const m=.47*coarse+.42*cloudy+.29*fleck+.13*pore
    const level=v+m*.11
    const c=level>=0 ? tint(flank,shoulder,level*2.35).lerp(back,clamp((level-.32)*1.5)) :
      tint(flank,belly,(-level-.08)*1.56)
    const gate=clamp((v+.65)*1.6)
    if (wolf) {
      // Irregular bars deepen across the back and fade below the flank.
      const mask=stripe(u+(master ? 3*cloudy+3*fleck+4*pore : 2*cloudy),v+.09*m)
      const saddle=clamp((v-.38)*3)
      // The dark bars fork into a dappled band below the dorsal.
      const broken=stripe(u+23*saddle,v)*saddle
      c.lerp(mark,max(mask,broken*.59)*clamp(.86+(master ? .44 : .09)*pore+.17*fleck-.2*saddle))
      c.lerp(back,clamp(.69*m+.27*pore+.14)*(.46+.54*gate))
      c.lerp(pearl,clamp(.64*fleck+.29*pore+.2*cloudy-.34)*(.32+.68*saddle)*clamp((u-84)/96))
      c.lerp(mark,clamp(.67*pore+.51*fleck-.45)*clamp((232-u)/90))
      const a=Math.atan2(y-s.eye[1],u-s.eye[0])
      const d=Math.hypot(y-s.eye[1],u-s.eye[0])
      c.lerp(mark,bell((d-22)/20)*(.27+.21*cos(11*a+cloudy)))
    } else if (red) {
      const patch=bell((u-264+7*m)/28)*bell((v-.34+.06*cloudy)/.21)
      c.lerp(umber,patch*.91)
      c.lerp(iris,.13*bell((v-.05)/.28)*(.88+cloudy*.58))
      c.lerp(back,clamp(.11+m*.72+.18*sin(u*.048))*gate)
      c.lerp(shoulder,.55*bell((u-105)/127)*bell((v+.59)/.38))
      // Offset scale rows curve upward just behind the pectoral girdle.
      const phase=scutePhase(u,y)+.18*cloudy
      const scutes=master ? clamp((u-s.gill)/44)*clamp((845-u)/49)*clamp((1-abs(v))*4) : 0
      c.multiplyScalar(1+scutes*(.16*cos(phase)+.047*cos(phase*2)))
      c.lerp(bone,scutes*clamp((sin(phase)-.53)*.31)*(.48+.45*fleck))
    } else if (ling) {
      // A tawny horizontal ribbon cuts across broken blue-grey chevrons.
      const wave=sin(.166*a+1.46*sin(a*.03)+1.21*coarse+.53*v)
      const arch=v-.29+.09*wave-.19*cloudy+.073*fleck
      const blue=bell(arch/.13)+.74*bell((arch-.43+.16*coarse)/.11)+.6*bell((arch+.77)/.15)
      const cross=clamp((wave+.44*cloudy+.34*fleck-.73)*2.8)
      c.lerp(umber,clamp(.56*bell((v+.09)/.24)+.44*m))
      c.lerp(azure,clamp((.44*blue+.41*cross)*(.81-.47*m))*gate*clamp((u-10)/95))
      c.lerp(shoulder,clamp(m*.61)*gate)
    } else {
      // Tusk has very soft marbling with short, darker flank dashes.
      const dashes=field(a*.12+v*1.8,v*3)
      c.lerp(mark,clamp(.14+.66*m+.1*dashes)*gate)
      c.lerp(mark,clamp((dashes+.17*fleck-.42)*1.76)*bell((v-.27)/.25)*clamp((u-268)/120))
      c.lerp(pearl,clamp(.15-.36*m)*(.27+.73*bell((u-164)/78)))
      c.lerp(iris,gate*clamp((pore+.6*fleck-.76)*.46))
    }
    const socket=bell((u-s.eye[0])/(s.eye[2]*1.54))*bell((y-s.eye[1])/(s.eye[2]*1.38))
    c.lerp(mark,socket*.43)
    const plate=bell((u/s.gill-.98+.3*(v-.07)**2)/.06)
    c.multiplyScalar(1-.19*plate+.077*fleck+.093*pore+.04*cloudy)
    return c
  }
  function skinColor(u,v,w) {
    const gradient = v>0 ? tint(flank,shoulder,v*2.2).lerp(back,clamp((v-.45)*1.82)) :
      tint(flank,belly,-v*1.48)
    const noise = sin(u*2.114 + 37*v + 17*w)*sin(u*.76 + 41*w)
    const grain = sin(u*.104+v*5 + sin(v*8))*sin(11*v-u*.046+sin(7*w))
    const saddle = .5 + .5*sin(.052*u + 2.5*v + sin(u*.024))
    const gate = clamp((v+.66)*1.6)
    if (wolf) gradient.lerp(mark,.91*stripe(u,v))
    else if (red) {
      gradient.lerp(umber,.8*bell((u-264)/38)*bell((v-.34)/.26))
      gradient.lerp(iris,.24*bell((v-.08)/.28)*(.7+grain*.3))
    } else {
      gradient.lerp(mark,gate*clamp(.11+.23*saddle+grain*.66+noise*.22))
      gradient.lerp(belly,gate*clamp(-grain*.33-.10+noise*.12))
    }
    return gradient.multiplyScalar(1 + noise*.14 + grain*.035)
  }
  grid(sections,around,(_,t,i) => {
    const [u,top,bot,w] = stations[i]
    const v=sin(t*PI*2), z=cos(t*PI*2)
    const y=mix(bot,top,(1+v)/2)
    if (high) return [u,y,w*z*relief(u,v,y),paint(u,v,z,y)]
    return [u,y,w*z,skinColor(u,v,z)]
  },false,true)
  // Close the narrow lip and tail ends.
  for (let j=1;j<around-1;j++) {
    const t = sections*around
    index.push(0,j+1,j,t,t+j,t+j+1)
  }

  // Raised rays fold the membrane between them. Soft rays branch near
  // their tips. The web darkens under the pale fringe of the cod relatives.
  const levels=[0,.10,.19,.32,.46,.60,.72,.77,.83,.89,.93,.955,.98,1]
  function rib(phase,r) {
    const split=clamp((r-.53)*2.95)
    return mix(pow(.5+.5*cos(2*PI*phase),3),.5+.5*cos(4*PI*phase),split*.43)
  }
  function membrane(t,r,ridge,spot,band) {
    const mottling=field(t*43,r*5)
    const c=tint(base,web,.28+.61*r+.17*mottling)
    c.lerp(mark,band*.78)
    c.lerp(flank,.21*ridge*(1-r*.54))
    c.multiplyScalar(.73+.43*ridge+.1*mottling)
    if (tusk || ling) {
      if (ling) c.lerp(azure,clamp(.32+.44*mottling-.26*cos(4*PI*r+2*mottling))*(1-.62*ridge))
      c.lerp(edge,clamp((r-(tusk ? .73 : .81))*12)*(tusk ? .94 : .56))
      c.lerp(ink,spot)
      c.lerp(ling ? pearl : bone,clamp((r-.944)*20)*.92)
    } else {
      c.lerp(edge,clamp((r-.72)*2.2))
      if (wolf) {
        const thread=field(t*225,r*16)
        c.lerp(mark,.67*(1-ridge)*clamp(.36+.5*r+.45*mottling))
        c.lerp(pearl,ridge*clamp(.2+.33*r+.51*mottling+.28*thread))
      }
      if (red) c.lerp(iris,clamp((r-.65)*1.1)*ridge)
    }
    return c
  }
  const webSteps = lod([0,.52,.77,.935,1],[0,.86,1],[0,1])
  function finColor(r,i,spot=0,band=0) {
    const c = tint(base,web,.35+.7*r).lerp(mark,band*.8)
    c.multiplyScalar(i%2 ? .8 : 1.14)
    if (tusk || ling) {
      if (r>=1) return tint(c,bone,low ? .32 : .95)
      if (r>=.75) c.lerp(edge,tusk ? .97 : .5)
      c.lerp(ink,spot)
    } else c.lerp(edge,clamp((r-.68)*2))
    return c
  }
  // Dorsal and anal fins, with pitched rays and a dark submarginal band.
  function median([start,stop,height], dir, first) {
    const short = stop-start<330
    const spines = red && first && dir>0
    const rays = red ? (spines ? 15 : dir>0 ? 15 : 10) :
      wolf ? (dir>0 ? 73 : 46) : tusk ? (dir>0 ? 103 : 74) : short ? 14 : dir>0 ? 64 : 60
    const count = master ? rays*(spines ? 12 : 6) : spines ? lod(30,30,14) : short ? lod(28,14,6) : lod(84,38,12)
    const steps = master ? levels : red ? lod([0,.56,.9,1],[0,.7,1],[0,1]) : webSteps
    grid(count,steps.length-1,(t,_,i,j) => {
      const r=steps[j], u=mix(start,stop,t)
      const [a,b]=hull(u), root=dir>0 ? a : b
      const swell=pow(max(0,sin(PI*t)),short ? .57 : .20)
      const silhouette = spines ? (.33+.55*pow(max(0,sin(PI*t)),.55)+.21*sin(PI*t*2)+.11*cos(12*t)) :
        red ? .21+.78*swell*(1-.27*t) :
        wolf && dir>0 ? .16+.94*swell*(1-.67*t*t) :
        ling ? .16+.89*swell*(1-.21*t+.14*sin(t*PI*1.4)) :
        .17+.85*swell*(1+.052*sin(t*19))
      const ripple=wolf ? sin(PI*r)*(.19*sin(PI*4*r+t*31)+.21*field(t*39,r*2)) : 0
      const ridge=master ? rib(t*rays+ripple,r) : i%2 ? .08 : .82
      const notch=abs(sin(PI*t*rays))
      const ray = master ? 1-(spines ? .35*pow(notch,.53) : red ? .096*notch : ling ? .065*notch : .035*notch) :
        (i%2 ? spines ? .72 : red ? .93 : .97 : 1)
      let x = u + r*(red ? (spines ? 29+14*t : 28+27*t) :
        wolf ? 25+21*swell-11*t : (ling ? 18 : 29)*(1-.38*t))
      let y = root+dir*(height*silhouette*r*ray-(1-r)*height*.2)
      // The last rays of the tusk meet the caudal membrane.
      if (tusk && t>.92) {
        const blend = (t-.92)/.08
        x = mix(x,881+42*r,blend*.72)
        y = mix(y,dir*(22+44*r),blend)
      }
      const spot=ling ? clamp(1.53*bell((t-(short ? .755 : .965))/(short ? .14 : .031))*bell((r-.53)/.29))*(dir>0 ? 1 : .42) : 0
      if (master || high && !red) {
        const c=membrane(t,r,ridge,spot,wolf ? stripe(u,1)*(.95-.68*r) : 0)
        if (ling && dir<0) c.lerp(azure,.38*(1-r))
        if (spines) {
          c.lerp(iris,.58*ridge*(.48+r*.52))
          c.lerp(bone,.57*ridge*clamp((r-.81)*6))
          x+=ridge*r**3*5
        }
        const bow=sin(PI*r)*height*.069
        const depth=height*(.015+.016*(1-r))*ridge
        return [x-bow,y,depth+1.8*r*sin(t*13),c]
      }
      const c=finColor(r,i,spot,wolf ? stripe(u,1)*(.94-r*.64) : 0)
      if (spines && !(i%2)) c.lerp(iris,.23+r*.42)
      return [x,y,1.8*r*sin(13*t),c]
    },dir<0)
  }
  s.dorsal.forEach((fin,i) => median(fin,1,i===0))
  median(s.anal,-1,false)

  // A broad round tail for tusk, a short almost square tail for redfish.
  const [tailStart,span,roundness] = s.tail
  const tailSteps = master ? levels : lod([0,.45,.79,.94,1],[0,.86,1],[0,1])
  const [hi,lo] = hull(tailStart)
  grid(master ? 144 : lod(24,18,8),tailSteps.length-1,(t,_,i,j) => {
    const q=master ? sin((t-.5)*PI) : t*2-1, r=tailSteps[j]
    const curve=1-sqrt(max(0,1-q*q))
    const tip=(red ? 1004 : 1000)-roundness*curve-(i%2 ? 2 : 0) - (red ? 17*(1-q*q) : 0)
    const root=mix(lo,hi,(q+1)*.5)*.91
    const y=mix(root,q*span,r) - q*span*(tusk ? -.033 : red ? .12 : .22)*sin(PI*r)
    if (master) {
      const phase=18*(q+1)/2, ridge=rib(phase,r)
      const distal=tip+(i%2 ? 2 : 0)-(red ? 5 : 1.8)*abs(sin(phase*PI))+
        (red ? 4*field(q*11,1)-3*q : 0)
      const z=r*(2.4*sin(q*4)+.92*ridge)
      const c=membrane(t,r,ridge,ling ? bell((r-.81)/.14)*.46 : 0,0)
      if (ling) c.lerp(umber,bell(q/.22)*.49*(1-r))
      return [mix(tailStart,distal,r),y,z,c]
    }
    return [mix(tailStart,tip,r),y,sin(q*4)*r*2,
      finColor(r,i,ling ? bell((r-.8)/.24)*.6 : 0)]
  },true)

  const [ex,ey,er]=s.eye
  const [lipEnd,jawY,lip]=s.mouth
  const nose = (s.body[0][1]+s.body[0][2])*.5
  const jaw = t => mix(nose,jawY,pow(t,wolf ? .92 : red ? .87 : 1.27)) +
    (wolf ? 5 : red ? .6 : 2)*sin(t*PI) - (tusk ? 3.8 : 1.6)*sin(t*PI*2)
  for (const side of [-1,1]) {
    const reverse = side<0
    const [pu,length,height,reach]=s.pectoral
    const rows=master ? levels : lod([0,.41,.90,1],[0,.73,1],[0,1])
    // The leading edge is swept aft. Fold the softer rays down and out.
    grid(master ? 128 : lod(20,12,5),rows.length-1,(t,_,i,j) => {
      const q=-cos(t*PI), r=rows[j], arc=sin(t*PI)
      const uy=height*(.41*q-.19)
      const ux=pu-12*q
      const v=height*(q-(red ? .47 : wolf ? .83 : .67)+(red ? .37 : .12)*arc)
      const cut=master ? (red ? .04 : .012)*abs(sin(16*PI*t)) : i%2 ? .018 : 0
      const x=pu+length*((red ? .54 : .39)+(red ? .44 : .58)*arc+(red ? .14 : .19)*q)*(1-cut)
      const z=skin(ux,uy) - 3 + reach*(r*(.51+.27*arc-.2*q)+.15*sin(r*PI))
      const c=tint(base,web,.17+.83*r)
      if (master) {
        const ridge=rib(16*t,r)
        const flex=reach*.058*sin(r*PI)*(.6-t)
        c.lerp(flank,.29*ridge)
        c.multiplyScalar(.79+.44*ridge+.11*field(t*31,r*4))
        if (tusk) c.lerp(edge,clamp((r-.85)*8.2)).lerp(pearl,.51*bell(t/.11)*(1-r))
        if (wolf) c.lerp(back,.07+.49*r*r*r).lerp(pearl,.26*ridge)
        if (red) c.lerp(shoulder,.24).lerp(bone,.18*ridge*pow(r,3))
        if (ling) c.lerp(azure,.36-.31*r)
        const curve=red ? 8*sin(PI*r)*q : 0
        return [mix(ux,x,r),mix(uy,v,r)+flex+curve,side*(z+(height*.019*ridge-1)*r),c]
      }
      if (tusk && r>.88) c.lerp(edge,r===1 ? .94 : .78)
      if (wolf) c.lerp(back,.1+.65*pow(r,4))
      if (red) c.lerp(flank,r*.4)
      return [mix(ux,x,r),mix(uy,v,r),side*z,c.multiplyScalar(i%2 ? .72 : 1.16)]
    },!reverse)

    if (s.pelvic) {
      const [u,len,depth]=s.pelvic
      const y=hull(u)[1]
      grid(master ? 48 : lod(10,6,3),master ? 10 : lod(2,2,1),(t,r,i) => {
        const ray = red ? .61+.39*sin(PI*t) : ling ? .64+.32*t :
          .87-.39*t+.16*bell(t/.074)
        const x = u+(red ? 22 : 9)*t+r*len*ray
        // The ling's first two pelvic rays extend free of the webbing.
        const finger=ling && high ? .19*(bell(t/.044)+bell((t-.17)/.043)) : 0
        const drop=red ? .43+.56*(1-t)+.53*sin(PI*t) :
          ling ? .79-.34*t+finger : .48+.44*(1-t)+.23*sin(PI*t)
        const v = y*.85-r*depth*drop - sin(r*PI)*5
        const z = hull(u)[2]*(.32+r*(.53+.19*t))
        const c=tint(red ? base : flank,red ? web : belly,r)
        if (ling) c.lerp(azure,.6).lerp(bone,clamp(finger*5*r*r))
        if (master) {
          const ridge=rib(6*t,r)
          return [x,v+ridge*.8,side*z,c.multiplyScalar(.72+.39*ridge)]
        }
        return [x,v,side*z,c.multiplyScalar(i%2 ? .79 : 1.13)]
      },reverse)
    }

    if (!low) {
      // A traced lateral line just above the midline.
      if (!wolf) {
        const path = stations.filter(([u])=>u>=s.gill-6 && u<s.tail[0]+20)
        grid(path.length-1,master ? 6 : high ? 2 : 1,(_,r,i)=>{
          const u=path[i][0]
          const y=hull(u)[0]*(.105+.21*bell((u-s.gill)/215))+(r-.5)*(red ? 4 : 2.6)
          if (high) {
            const height=bell((r-.5)/.29)
            const c=paint(u,y/hull(u)[0],side,y)
            c.lerp(r>.5 ? mark : belly,height*((ling ? .12 : .25)+.09*cos(.46*u)))
            return [u,y,side*(skin(u,y)+(master ? .09 : .48)+.32*height),c]
          }
          return [u,y,side*(skin(u,y)+.72),tint(flank,belly,r*.65)]
        },reverse)
      }

      // Curved opercular opening with a raised, lighter rim in front.
      const slit = master ? [[-2.63,0,flank],[-1.8,.79,flank],[-1.1,2.1,flank],
        [-.76,3.24,belly],[-.49,3.8,flank],[-.33,3.48,base],[-.24,2.24,mark],
        [-.06,1.17,ink],[.18,.94,mark],[.41,.65,back],[.83,.06,shoulder]] : high ? [[-1,0,flank],[-.36,3,belly],[-.09,2,base],[.14,1,mark],[.65,.6,back]] :
        [[-.8,1,flank],[-.12,2,belly],[.32,.8,mark]]
      grid(master ? 64 : lod(21,9,4),slit.length-1,(t,_,i,j)=>{
        const [off,depth,c]=slit[j]
        const size = ling ? 7 : red ? 17 : 12
        const u=s.gill*(1-.25*pow((t-.6)*2,2)) + off*size*(.04+sin(PI*t))
        const [top,bottom]=hull(u)
        const y=mix(bottom,top,.11+.68*t)
        if (high) {
          const v=(2*y-top-bottom)/(top-bottom)
          const base=paint(u,v,side*sqrt(max(0,1-v*v)),y)
          const strength=bell((off+.07)/.71)*(master ? .72 : .51)*pow(max(0,sin(PI*t)),.45)
          const z=skin(u,y)+(master ? .2 : .73)+depth*sin(PI*t)
          return [u,y,side*z,base.lerp(c,strength)]
        }
        return [u,y,side*(skin(u,y)+1.5+depth*sin(PI*t)),c]
      },!reverse)

      // Narrow throat folds sweep up into the back edge of the operculum.
      if (high) for (let fold=0;fold<(wolf ? 4 : 2);fold++){
        grid(master ? 42 : 14,master ? 7 : 3,(t,r)=>{
          const u=mix(.51,.95,t)*s.gill+fold*1.7
          const [a,b]=hull(u)
          const level=-.59-.15*sin(t*PI)+.18*t*t-.06*fold+(r-.5)*.057
          const y=mix(b,a,(level+1)/2)
          const c=paint(u,level,side*sqrt(1-level*level),y)
          const env=sin(PI*t)
          c.lerp(r<.48 ? mark : belly,(r<.48 ? .32 : .26)*env*sin(PI*r))
          return [u,y,side*(skin(u,y)+(master ? .13 : .65)+env*(wolf ? 1.36 : .82)*sin(PI*r)),c]
        },reverse)
      }

      // A naris sits in front of each eye.
      const nt=ex-er*1.83, ny=ey*.48
      disc(master ? 26 : lod(8,5,3),master ? 5 : 1,(a,r) => {
        const u=nt-er*.155*r*cos(a*2*PI)
        const y=ny+er*.095*r*sin(a*2*PI)
        if (master) {
          const d=bell((r-.78)/.25)
          const c=tint(ink,flank,d*.82)
          return [u,y,side*(skin(u,y)+.24+er*.094*d),c]
        }
        return [u,y,side*(skin(u,y)+1.2),r ? mark : ink]
      },reverse)
    }

    if (high) {
      // Small irregular flecks catch light along the upper flanks.
      const hash = n => {
        const f = sin(n*431.173+side*47.4+s.length*164.2)*4519.233
        return f-Math.floor(f)
      }
      // Tusk speckling is concentrated along the line, while the
      // wolffish's denser stippling carries onto the face.
      const count = master ? (wolf ? 1200 : red ? 850 : ling ? 545 : 655) :
        wolf ? 20 : red ? 32 : 52
      for (let k=0; k<count; k++) {
        const u = mix(master ? 24 : s.gill+18,818,hash(k*4))
        const v = mix(tusk ? -.16 : -.46,tusk ? .67 : .86,hash(k*4+1))
        const [a,b] = hull(u)
        const y = mix(b,a,(v+1)*.5)
        const radius = min(3.2,(a-b)*.028)*(.45+.84*hash(k*4+2))
        const dark=hash(k*4+3)<(wolf ? .64 : .42)
        if (master) {
          if (Math.hypot(u-ex,y-ey)<1.21*er || u<lipEnd && y<jaw(u/lipEnd)+lip*1.5) continue
          const pigment=dark ? (red ? base : mark) : (ling ? azure : bone)
          const local=paint(u,v,side*sqrt(1-v*v),y)
          const strength=wolf ? .46 : ling ? .31 : .24
          const slant=.51*field(u/31,y/13)
          disc(5,1,(t,r)=>{
            const dy=radius*(wolf ? .36 : .29)*r*sin(PI*2*t)
            const x=u-radius*(ling ? .29 : .52)*r*cos(PI*2*t)+slant*dy
            const z=skin(x,y+dy)+.21+.12*(1-r)
            return [x,y+dy,side*z,tint(local,pigment,strength*(1-.93*r))]
          },reverse)
          continue
        }
        const c=dark ? mark : tint(flank,belly,.55)
        grid(1,1,(t,r) => {
          const x=u+radius*(2*t-1+.53*r)
          const h=y+radius*(r-.5+cos(k*3.12)*.32*t)
          return [x,h,side*(skin(x,h)+.58),tint(c,paint(u,v,side*sqrt(1-v*v),y),.84+r*.15)]
        },reverse)
      }

      // An arc curving down the cheek from the rear of the eye socket.
      grid(master ? 42 : 12,master ? 8 : 3,(t,r) => {
        const u=mix(lipEnd,ex+er*1.25,t)+s.gill*(red ? .12 : .07)*sin(PI*t)+er*.45*(r-.5)
        const y=mix(jawY-3,ey,t*.82)
        const z=skin(u,y)+(master ? .3 : .68)+sin(r*PI)*sin(t*PI)*.68
        const [a,b]=hull(u), v=(2*y-a-b)/(a-b)
        const local=paint(u,v,side*sqrt(max(0,1-v*v)),y)
        local.lerp(belly,.14*bell((r-.25)/.18)*sin(PI*t))
        local.lerp(mark,.22*bell((r-.68)/.24)*sin(PI*t))
        return [u,y,side*z,local]
      },!reverse)
    }

    // The lip edges meet at the front of the snout.
    const lips = master ? [[-1.65,-.04,belly],[-1.4,.13,belly],[-1.27,.29,belly],[-.98,.54,flank],
      [-.77,.69,flank],[-.62,.64,flank],[-.46,.46,mouth],[-.39,.32,mouth],
      [-.25,.18,mouth],[-.09,.15,ink],[.16,.19,ink],[.29,.38,mouth],
      [.38,.60,shoulder],[.58,.67,flank],[.74,.56,shoulder],[.94,.32,shoulder],
      [1.02,.15,mark],[1.13,.12,shoulder],[1.34,-.03,flank]] :
      high ? [[-1.22,0,belly],[-.67,.59,flank],[-.38,.38,mouth],
      [.24,.29,ink],[.52,.53,shoulder],[.92,0,flank]] :
      low ? [[-.56,0,mouth],[.5,0,ink]] : [[-.98,.11,belly],[-.48,.3,mouth],[.22,.22,ink],[.9,0,shoulder]]
    const lipStops = high ? Array.from({length:master ? 91 : 19},(_,i)=>lipEnd*(i/(master ? 91 : 19))**1.14) :
      stations.filter(([u])=>u<lipEnd).map(a=>a[0])
    lipStops.push(lipEnd)
    grid(lipStops.length-1,lips.length-1,(_,v,i,j)=>{
      const u=lipStops[i], t=u/lipEnd, [offset,d,c]=lips[j]
      if (high) {
        const corner=1-.81*clamp((t-.92)/.08)**2
        const taper=(wolf ? 1.19-.87*t*t : red ? 1.13-.67*t*t : 1.3-.98*t)*corner
        const wobble=.025*lip*field(u*.25,v*6)
        const lower=offset<0
        const fullness=bell((offset+(lower ? .84 : -.58))/.4)
        const mouthGap=wolf ? 1-.54*clamp(t*2) : 1
        const y=jaw(t)+offset*lip*taper*(1-(1-mouthGap)*bell(offset/.63))+wobble
        // Move the upper and lower edges back over the rounded snout.
        // At the centre seam they meet the back and belly tangentially.
        let front=0
        if (u<lipEnd*.64) {
          let lo=0, hi=lipEnd
          for (let k=0;k<15;k++) {
            const mid=(lo+hi)/2
            const [a,b]=hull(mid)
            if (a<y || b>y) lo=mid
            else hi=mid
          }
          front=(Math.hypot(u,lo)-u)*clamp((.64-t)*6)
        }
        const width=skin(u+front,y)
        const volume=wolf ? 1.24 : red ? 1.3 : 1
        const flutes=field(u*.43,v*4)
        const lipRise=lip*(d+.038*flutes*fullness)*volume*(1-.65*t)*corner
        const z=i===0 ? 0 : width+.29+lipRise*clamp(u/9)
        const pout=red && lower ? 9*bell((offset+.73)/.52) :
          wolf && lower ? 3*fullness : ling && !lower ? 2*fullness : 0
        const x=u+front-(.35+lipRise*.65+pout)*bell(u/(red ? 16 : 10))
        const [a,b]=hull(u+front)
        const e=(2*y-a-b)/(a-b)
        const local=paint(u+front,e,side*sqrt(max(0,1-e*e)),y)
        const tintWeight=clamp((1.36-abs(offset))*1.23)*corner
        const paintLip=tint(local,c,tintWeight)
        if (red) paintLip.lerp(base,.83*fullness).lerp(shoulder,.22*tintWeight).lerp(ink,.78*bell(offset/.2))
        if (wolf) {
          const fold=bell((offset-.96)/.13)+.82*bell((offset+1.26)/.14)
          paintLip.lerp(mark,.63*fold).lerp(belly,.4*fullness)
          paintLip.lerp(umber,.22*bell(offset/.42))
        }
        if (abs(offset)>.38) paintLip.lerp(mouth,.16*bell((offset+.65)/.59))
        paintLip.multiplyScalar(1+flutes*fullness*(wolf ? .27 : .14))
        return [x,y,side*z,paintLip]
      }
      const y=jaw(t)+offset*lip*(1.45-.98*t)
      const z=i===0 ? 0 : (low ? hull(u)[2]+1.6 : skin(u,y)+1.12+lip*d)
      return [u-(i===0 ? (low ? 1.7 : .7) : 0), y, side*z,c]
    },reverse)

    // The redfish has a thick, angular maxilla rising up under the orbit.
    if (red && high) {
      grid(master ? 56 : 16,master ? 14 : 5,(t,r)=>{
        const u=13+110*t+9*r*t
        const f=.038+.962*sin(PI*t)**.47
        const y=jaw(min(1,u/lipEnd))+(5+f*(3+21*r+7*r*t))
        const depth=f*(.9+7*sin(PI*r)**.64)
        const c=tint(base,flank,.29+.16*cos(PI*(r-.63))+.17*field(u/4,y/5))
        c.lerp(mark,.63*bell((r-.87)/.1))
        return [u,y,side*(skin(u,y)+depth),c]
      },reverse)
    }

    if (wolf && !low) {
      // Canines protrude past the lower lip in the front of the jaws.
      const teeth = [[6,14,-1],[16,13,-1],[26,10,-1],[9,9,1]]
      if (high) teeth.push([-1.6,14,-1,6],[-.6,16,-1,18],[.8,8,1,12],[1,10,1,24])
      for (const [u,h,dir,position] of teeth) {
        const first=verts.length/3
        const startY=jaw(max(0,u/lipEnd))-dir*(master ? 7.6 : 6)
        const z=position ?? skin(u,startY)+(master ? 6.4 : 5.5)
        grid(master ? 10 : 1,master ? 14 : lod(6,4,3),(r,a)=>{
          if (master) {
            const rad=(3.5+.6*sin(3*u))*pow(1-r,.68)+.26
            const bend=2.1*sin(PI*r)
            const x=u+rad*cos(2*PI*a)+r*(position ? -1.17 : 1.74)-(position ? bend*.64 : .06)
            const v=z+rad*sin(2*PI*a)+2.2*r+(position ? 0 : bend)
            const tooth=tint(color('765737'),bone,clamp(1.06*r+.16))
            return [x,startY+dir*(h*r-1.36),side*v,tooth]
          }
          const rad=mix(3.25,.37,r)
          return [u+rad*cos(a*2*PI)+r*(position ? -2 : 1.6), startY+dir*h*r, side*(z+rad*sin(a*2*PI)+r*3),
            tint(color('bd9b6d'),bone,r)]
        },dir*side>0,true)
        // The tips overlap the opposite lip. Record the jaw each tooth
        // grows from while its direction and vertex range are known.
        canines.push({first,end:verts.length/3,lower:dir>0})
      }
    }

    const orbit=tint(shoulder,mark,.72), rim=tint(iris,bone,.26)
    // A convex eye with a dark limbal ring, amber iris and domed pupil.
    const centerZ=skin(ex,ey)
    const gradientU=min(.36,(skin(ex+er*.42,ey)-skin(ex-er*.42,ey))/(er*.84))
    const gradientY=max(-.33,(skin(ex,ey+er*.42)-skin(ex,ey-er*.42))/(er*.84))
    const eyeZ=(u,y)=>centerZ+gradientU*(u-ex)+gradientY*(y-ey)
    const rings=master ? [
      [0,.408,ink],[.21,.395,ink],[.39,.373,ink],[.5,.338,ink],[.525,.326,ink],
      [.542,.32,rim],[.575,.309,iris],[.62,.291,iris],[.67,.27,rim],[.72,.245,iris],
      [.765,.218,iris],[.797,.204,orbit],[.82,.188,ink],[.865,.153,orbit],
      [.899,.123,orbit],[.923,.131,shoulder],[.982,.149,flank],[1.04,.136,flank],
      [1.092,.108,shoulder],[1.156,.059,shoulder],[1.236,-.042,shoulder]
    ] : high ? [
      [0,.39,ink],[.51,.33,ink],[.57,.29,rim],[.74,.24,iris],
      [.84,.18,ink],[.96,.15,orbit],[1.09,.16,flank],[1.24,-.07,shoulder]
    ] : low ? [[0,.38,ink],[.61,.29,ink],[1,.09,iris]] :
      [[0,.39,ink],[.54,.31,ink],[.63,.29,iris],[.82,.22,iris],[.93,.16,ink],[1.14,.02,flank]]
    disc(master ? 104 : lod(26,12,6),rings.length-1,(t,_,i,j)=>{
      const [radius,d,c]=rings[j], a=t*PI*2
      const u=ex-er*(cos(a)*radius+.052*(1-radius))
      // The pupil sits low within the iris and is partly shaded by the brow.
      const lid=clamp((radius-.81)*3.3)*max(0,sin(a))
      const y=ey+er*(sin(a)*radius*(.93-.05*lid)-(red ? .14 : .086)*(1-radius))
      const z=mix(eyeZ(u,y),skin(u,y),clamp((radius-.61)*2.19))+er*(d+.052*lid*bell((radius-1)/.14))+.48
      if (high) {
        const pigment=c.clone()
        if (radius>.53 && radius<.79) {
          const striation=field(31*cos(a),31*sin(a))
          const threads=field(13*cos(a)+radius*5,12*sin(a)+radius*6)
          pigment.lerp(orbit,clamp(.32+.31*threads+.093*cos(5*a)))
          pigment.lerp(ink,clamp((radius-.64)*4.4)*(wolf ? .79 : .5))
          pigment.multiplyScalar((.81+.44*striation+.16*threads)*(1-.49*sin(a)))
        } else if (radius<=.53) {
          pigment.lerp(color('3c6376'),.36*bell((radius*sin(a)-.28)/.22))
          pigment.multiplyScalar(.74+.4*radius)
        } else if (radius>.89) {
          const [top,bot]=hull(u), level=(2*y-top-bot)/(top-bot)
          pigment.lerp(paint(u,level,side*sqrt(max(0,1-level*level)),y),clamp((radius-.89)*4))
          const falloff=clamp((1.2-radius)*5)
          pigment.multiplyScalar(1+falloff*(.2*field(13*cos(a),13*sin(a))-.32*sin(a)))
        }
        return [u,y,side*z,pigment]
      }
      const irisRay = radius>.54 && radius<.84 ? .79+.19*cos(7*a)+.19*cos(3*a) : 1
      return [u,y,side*z,c.clone().multiplyScalar(irisRay*(1-.25*sin(a)))]
    },reverse)
    if (!low) {
      disc(master ? 28 : lod(8,5,3),master ? 3 : 1,(t,r)=>{
        const u=ex-er*(.24+.09*cos(t*PI*2)*r)
        const y=ey+er*(.18+.049*sin(t*PI*2)*r)
        return [u,y,side*(eyeZ(u,y)+er*.38+1.4),r ? pearl : bone]
      },reverse)
    }

    if (master) {
      // Smaller reflection opposite the main corneal highlight.
      disc(14,1,(t,r)=>{
        const u=ex+er*(.18+.037*cos(t*PI*2)*r)
        const y=ey+er*(.16+.032*sin(t*PI*2)*r)
        return [u,y,side*(eyeZ(u,y)+er*.39+1.27),azure]
      },reverse)
      // Pores along the upper jaw and around the orbit.
      for (let i=0;i<13;i++) {
        const over=i<6
        const t=(over ? .2+i*.106 : .25+(i-6)*.111)+.026*sin(i*14.7)
        const x=lipEnd*t
        const h=jaw(t)+(over ? 1.6 : -1.9)*lip+.19*lip*sin(i*43.7)
        const size=(wolf ? 1.36 : ling ? .68 : .85)*(.93+.27*sin(19*i))
        if (h<hull(x)[1]+size || h>hull(x)[0]-size) continue
        disc(12,3,(angle,r)=>{
          const u=x-size*r*cos(angle*2*PI), y=h+size*r*sin(angle*2*PI)
          const base=tint(mark,flank,clamp(.32+r*.66)).lerp(belly,clamp((r-.36)*1.4))
          return [u,y,side*(skin(u,y)+size*(.16+.36*bell((r-.64)/.21))),base]
        },reverse)
      }
    }
    if (master && red) {
      // The preopercular spines emerge from a continuous bony rim.
      grid(64,13,(t,r)=>{
        const k=4.65*t-.68
        const u=276-6*k*k+29*(r-.52)
        const y=35-35*k
        const [top,bottom]=hull(u)
        const v=(2*y-top-bottom)/(top-bottom)
        const c=paint(u,v,side*sqrt(max(0,1-v*v)),y)
        const crest=sin(PI*t)*sin(PI*r)
        c.lerp(iris,.19*crest*bell((r-.33)/.28))
        c.lerp(mark,.37*crest*bell((r-.75)/.22))
        return [u,y,side*(skin(u,y)+.16+2.08*crest),c]
      },reverse)
    }
    if (red && !low) {
      // Bony points along the preopercle.
      for (let k=0;k<4;k++) {
        const u=276-6*k*k, y=35-35*k
        const z=skin(u,y)+1
        disc(master ? 20 : 5,master ? 9 : 1,(t,r)=>{
          const rad=(11-k)*(master ? pow(r,.77) : r)
          if (high) {
            const x=u+(1-r)*(18-k*1.9)
            const h=y+rad*cos(t*2*PI)-(1-r)*(3+3*k)
            const v=skin(x,h)+rad*sin(t*2*PI)*.63+4.9*(1-r)-3*r
            const c=tint(shoulder,flank,r*.34).lerp(bone,.18*(1-r)**3)
            return [x,h,side*v,c]
          }
          return [u+(1-r)*25, y+rad*cos(t*PI*2)-(1-r)*10,side*(z+rad*sin(t*PI*2)+(1-r)*3),r ? tint(shoulder,flank,.6) : flank]
        },reverse)
      }
    }
  }
  if (s.barbel) {
    const u=ling ? 17 : 25, y=hull(u)[1]+3
    grid(master ? 36 : lod(7,5,3),master ? 16 : lod(7,5,3),(t,r)=>{
      // Bend the whisker toward the snout with a soft, tapering tip.
      const theta=2*PI*r
      const rad=(ling ? 2.1 : 2.48)*(1-.62*t)*(1-.85*pow(t,24))
      const bend=ling ? .91 : .49
      const a=bend*1.6*(1-t)-.27*t
      const x=u+s.barbel*(-bend*(1-(1-t)**2)+.14*t*t)
      const h=y-s.barbel*(t*(1-.54*bend)+.45*bend*t*t)
      return [x+rad*cos(theta)*cos(a),h-rad*cos(theta)*sin(a),
        rad*sin(theta)+1.77*sin(PI*t),tint(ling ? azure : flank,belly,.54+.36*t+.08*cos(4*theta))]
    },false,true)
  }

  const geom=new T.BufferGeometry()
  if (canines.length) geom.userData.canines=canines
  geom.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geom.setIndex(index)
  geom.computeVertexNormals()
  const material = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .52, metalness: .035, side: T.DoubleSide
  })
  const mesh=new T.Mesh(geom,material)
  mesh.name=id+' • '+detail
  group.add(mesh)
  return group
}
