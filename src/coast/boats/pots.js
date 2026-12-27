// West-coast parlour pots. Local X runs from the bait chamber to the parlour.
// The hauler's line meets the four-point bridle at [0, .67, 0].
const loop = (n, at) => Array.from({length:n}, (_,i) => at(i * Math.PI * 2 / n))
const mix = (a,b,t) => a.map((v,i) => v + t*(b[i]-v))

// Clip individual twines against the panel edges and the circular escape port.
// The open lattice has no alpha surface and needs no sorting underwater.
function diamond(b, w, h, point, colors, port) {
  const pitch = .039
  const count = Math.round((w+h)/pitch)
  for (const dir of [-1,1]) {
    for (let i=1; i<count; i++) {
      const k = i*(w+h)/count-h
      const lo = Math.max(0,-k), hi = Math.min(h,w-k)
      const color = colors[(i*13+(dir+1))%colors.length]
      const path = t => point(t+k, dir>0?t:h-t)
      const span = (a,z) => {
        if (z-a>.001) b.line([path(a),path(z)],.00145,color,3)
      }
      if (port) {
        const [u,v,r] = port
        const x = u-k, y = dir>0?v:h-v
        const d = r*r*.5-(x-y)**2*.25
        if (d>0) {
          const t = (x+y)*.5, e = Math.sqrt(d)
          span(lo,Math.min(hi,t-e))
          span(Math.max(lo,t+e),hi)
          continue
        }
      }
      span(lo,hi)
    }
  }
}

// Tensioned nets between the rectangular frame and the three round throats.
function funnel(b, w, h, point, color, lip) {
  const n = 28
  const outer = [], inner = []
  for (let i=0;i<n;i++) {
    const edge = i*4/n, u = edge%1
    const [x,y] = [[1,2*u-1],[1-2*u,1],[-1,1-2*u],[2*u-1,-1]][Math.floor(edge)]
    const a = (edge-.5)*Math.PI*.5
    const start = point(x*w*.5,y*h*.5,0)
    const end = point(Math.cos(a)*.064, Math.sin(a)*.064,1)
    outer.push(start)
    inner.push(end)
    b.line([start,end],.00165,color,3)
  }
  for (let j=1;j<=5;j++) {
    const t = j/6
    const band = (i,offset) => mix(outer[i], inner[i],t+offset)
    for (let i=0;i<n;i++) {
      const next = (i+1)%n
      b.quad(band(i,-.006),band(i,.006),band(next,.006),band(next,-.006),color)
    }
  }
  b.line(inner,.0053,lip,5,true)
}

function escape(b,x,y,z) {
  const rim = loop(18,a => [x+.046*Math.cos(a),y+.046*Math.sin(a),z])
  b.line(rim,.0055,0xb68f5c,5,true)
  for (const s of [-1,1]) {
    b.box([x+s*.047,y,z],[.012,.022,.011],0x846546)
    b.box([x+s*.05,y,z],[.005,.009,.014],0xc4c5ac)
  }
}

// Small colonies on the weighted rails and silt caught against the skids.
function accretion(b,x,z,size,i) {
  const tint = [0x6f6852,0x514c37,0x61583d,0x706451][i%4]
  b.ball([x,.003,z],[size,.011,size*.48],tint,7,3,[0,i*.31,0])
  for (let j=0;j<3;j++) {
    const u = x+size*.45*Math.sin(j+i)
    const v = z+.006*Math.cos(j*3+i)
    const h = .024+.009*Math.sin(i*11+j*4)
    b.rod([u,.013,v],[u+.002,h,v],.006,j===2?0x928568:0xaaa084,5,.0032)
    b.tri([u,h+.0002,v-.003],[u,h+.0002,v+.002],[u+.004,h+.0002,v],0x514a3d)
  }
  if (i%3===0) {
    // Short olive blades ribboning away from the bottom rope.
    for (let leaf=0;leaf<4;leaf++) {
      const a = leaf*1.67+i, rise = .027+.015*Math.cos(a)
      const root = [x,.017,z]
      const mid = [x+.017*Math.cos(a),.015+rise*.58,z+.019*Math.sin(a)]
      const tip = [mid[0]+.019,.018+rise,mid[2]+.012*Math.sin(a)]
      const left = [mid[0]+.005*Math.sin(a),mid[1],mid[2]-.006*Math.cos(a)]
      const right = [2*mid[0]-left[0],mid[1]+.005,2*mid[2]-left[2]]
      b.tri(root,left,right,0x555334)
      b.tri(right,left,tip,leaf%2 ? 0x888351 : 0x737447)
    }
  }
}

function whipping(b, x, y, z, color) {
  const turns = Array.from({length:25},(_,i) => {
    const a = i*Math.PI/3
    return [x+(i-12)*.001, y+.0078*Math.sin(a), z+.0078*Math.cos(a)]
  })
  b.line(turns,.0032,color,4)
}

export function pots(b, variant=0) {
  const x = variant ? .404 : .484, z = variant ? .209 : .244
  const low = .014, top = variant ? .319 : .404
  const h = top-low, mid = (low+top)/2
  const frame = variant?0x383d39:0x2b3835
  const net = variant?[0xc27449,0xb06545,0xb96a43,0x9d5940]:[0x496458,0x516b5a,0x3d594d,0x486256]
  const cord = variant?0x58787a:0xbfa87b
  const lip = variant?0xbcb8a4:0x55777c
  const sides = [-1,1]

  // PVC jacketed perimeter rails, steel ballast, lashings and end doors.
  for (const y of [low,top]) b.rod([0,y,-z],[0,y,z],.006,frame,6)
  for (const s of sides) {
    const side = s*z
    b.line([[-x,low+.013,side],[-x+.013,low,side],
            [x-.013,low,side],[x,low+.013,side],
            [x,top-.013,side],[x-.013,top,side],
            [-x+.013,top,side],[-x,top-.013,side]],.007,frame,7,true)
    b.rod([0,low,side],[0,top,side],.006,frame,6)
    b.rod([-.93*x,.009,.76*side],[.93*x,.009,.76*side],.0105,0x494e48,7)
    for (const end of sides) {
      const xx = x*end
      b.rod([xx,low,side],[xx,low+.038,side],.0082,0x5b5543,6)
      b.rod([xx,top,side*.64],[xx,top,side*.77],.009,0x63756b,6)
      b.rod([xx*.94,top,side],[xx*.992,top,side],.0085,0x7d8a72,6)
      b.rod([xx*.95,low,side],[xx*.88,low,side],.0082,0x736849,6)
    }
    for (const y of [low,top]) b.rod([s*x,y,-z],[s*x,y,z],.006,frame,6)
    diamond(b,z*2,h,(u,v)=>[s*x,low+v,u-z],net)
    const r = .046, port = [.58*x,r+.01,r]
    diamond(b,x,h,(u,v)=>[u,low+v,side],net,port)
    escape(b,port[0],low+port[1],side)
    funnel(b,x,h,(u,v,t)=>[u-x/2,mid+v-.011*t,side*(1-.61*t)],net[1],lip)

    // Cotton lacing and the travel stops on the parlour door.
    const lacing = Array.from({length:11},(_,i)=>[x-.004+((i%2)*.012),low+.05+i*.019,side])
    b.line(lacing,.00165,0xc9c8a8,3)
    b.rod([x-.068,top,side],[x-.04,top,side],.009,cord,6)
  }
  diamond(b,x*2,z*2,(u,v)=>[u-x,top,v-z],net)
  diamond(b,x*2,z*2,(u,v)=>[u-x,low,v-z],net.map(c=>(c&0xfefefe)>>1))
  funnel(b,z*2,h,(u,v,t)=>[t*x*.39,mid+v-.018*t,u],net[2],lip)

  // A suspended bait canister, with a ribbed sleeve and screw cap.
  const can = -x*.5
  b.rod([can,top-.035,0],[can,top,0],.0035,cord,5)
  b.rod([can,top-.129,0],[can,top-.037,0],.030,0x63543c,10)
  for (let i=0;i<10;i++) {
    const a = i*Math.PI/5, u = can+.031*Math.sin(a), v = .031*Math.cos(a)
    b.line([[u,top-.128,v],[u,top-.037,v]],.0035,0xb78448,4)
  }
  for (const drop of [.13,.082,.037]) {
    b.rod([can,top-drop-.004,0],[can,top-drop+.004,0],.035,0x9c6d42,10)
  }
  // Pale ownership plate with ink marks.
  b.box([x*.60,top+.003,z-.037],[.125,.004,.048],0xb9b598)
  for (let j=0;j<10;j++) {
    const w = .011+.006*Math.sin(j*1.7)
    b.box([x*.60-.048+j*.0104,top+.0055,z-.036],[.0033,.001,w],0x505447)
  }

  for (const s of sides) {
    for (const e of sides) {
      const u = s*.72*x, v = e*z
      whipping(b,u,top,v,cord)
      b.line([[u,top,v],[u*.58,top+(.67-top)*.38,v*.59],[0,.67,0]],.0046,cord,6)
    }
  }
  b.rod([0,.653,0],[0,.672,0],.012,cord,8,.007)
  b.rod([0,.662,0],[0,.667,0],.012,0x434d48,8)
  for (let i=0;i<6;i++) {
    const u = x*[-.79,.84,.48,-.42,-.56,.71][i]
    accretion(b,u,i%2?z:-z,.032+.014*Math.cos(i*5),i)
  }
}
