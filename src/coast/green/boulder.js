const tau = 2 * Math.PI
const mix = (a,b,t) => a.map((x,i) => x + (b[i]-x)*t)
const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a]
const unit = a => {
  const length = Math.hypot(...a)
  return a.map(x => x/length)
}
const levels = [null, null, [-.55,.59], [-.67,.1,.78], null, [-.74,-.19,.27,.66,.89]]

// Shells sit in the tangent plane of an actual facet, clustered along joints.
function colony(g,r,a,b,c,kind) {
  const u = unit(b.map((x,i) => x-a[i]))
  const normal = unit(cross(u,c.map((x,i) => x-a[i])))
  const v = cross(normal,u)
  const angle = r()*tau
  const barnacle = kind===0, mussel = kind===1
  for (let k=0; k<3; k++) {
    const t = .24+.12*r()
    const p = mix(mix(a,b,.2+.28*k+.06*r()),c,k===1 ? .54 : t)
    const radius = (barnacle ? .012 : mussel ? .031 : .023)*(.78+.42*r())
    const yaw = angle+.97*r()
    const co = Math.cos(yaw), si = Math.sin(yaw)
    const pt = (x,y,z) => p.map((q,j) => q+radius*((x*co-y*si)*u[j]+(x*si+y*co)*v[j]+z*normal[j]))
    if (barnacle) {
      const rim = g.tint(0xc2b896,.84+.25*r())
      const foot = [], top = []
      for (let i=0;i<4;i++) {
        const s = Math.sin(i*tau/4), d = Math.cos(i*tau/4)
        foot.push(pt(d,s,-.09))
        top.push(pt(d*.47+.09,s*.43,.65+.25*r()))
      }
      for (let i=0;i<4;i++) {
        const j = (i+1)%4
        g.quad(foot[i],foot[j],top[j],top[i],0x605c4c,0x807964,rim,rim)
      }
      g.quad(...top,0x454034)
    } else {
      const ridge = mussel ? pt(.15,.06,.48) : pt(-.24,0,.64)
      const rim = []
      for (let i=0;i<6;i++) {
        const x = Math.cos(i*tau/6), y = Math.sin(i*tau/6)
        rim.push(pt(x,y*(mussel ? .51+.24*x : .87),-.05))
      }
      for (let i=0;i<6;i++) {
        const edge = mussel ? 0x131922 : g.tint(0x77705a,.6+.5*r())
        const glint = mussel ? (i===1 ? 0x728294 : 0x30394b) : 0xc2b69a
        g.tri(rim[i],rim[(i+1)%6],ridge,edge,edge,glint)
      }
    }
  }
}

// Quartz seams cross each pair of triangles at their shared diagonal.
function vein(g,r,rings,offset,origin) {
  const seam = (a,b,t,w) => [t-w,t+w].map(k => mix(origin,mix(a,b,k),1.003))
  let pair
  for (let i=0;i<rings.length;i++) {
    const a=rings[i][offset], b=rings[i][offset+1]
    const t=.24+.09*i+.14*r()
    const next=seam(a,b,t,.004+.027*r())
    if (pair) {
      const mid=seam(rings[i-1][offset],b,t,.009+.012*r())
      const shade=g.tint(0x99978c,.67+i*.07)
      g.quad(pair[0],mid[0],mid[1],pair[1],shade)
      g.quad(mid[0],next[0],next[1],mid[1],shade)
    }
    pair=next
  }
}

export function boulder(g,seed,lod) {
  const r = g.rng(seed)
  const base = g.mix(0x56554d,0x4c5559,r())
  const left = r()<.5 ? -1 : 1
  const h=.415+.057*r(), depth=.34+.07*r()
  const shift=left*(.07+.12*r()), shoulder=.204+.08*r()
  if (lod===2) {
    // One closed hull, with the shoulder of the second stone kept in silhouette.
    const a=[-.638,.107,0], b=[.676,.014,shift]
    const lo=[[-.12,.087-h,0],[-.267,.198,depth],[-.153,.087+h,0],[-.326,.112,-depth]]
    const hi=[[.335,-.203,shift],[.329,.038,.29+shift],[.292,shoulder+.088,shift],[.285,.076,-.30+shift]]
    const colors=[0x242728,g.tint(base,.86),g.tint(base,1.23),g.tint(base,.91)]
    for (let i=0;i<4;i++) {
      const j=(i+1)%4
      const c=colors[i], d=colors[j]
      g.tri(a,lo[i],lo[j],base,c,d)
      g.quad(lo[i],hi[i],hi[j],lo[j],c,c,d,d)
      g.tri(b,hi[j],hi[i],base,d,c)
    }
    return
  }
  const stone = (center,scale,sides,rows,index) => {
    const rand=g.rng(seed+67*index)
    const phase=rand()*tau, slant=rand()*.32-.16
    const p=2.12+.58*rand()
    const color=g.tint(base,.89+.22*rand())
    function sample(y,a) {
      const d=(1-Math.abs(y)**p)**(1/p)
      const rho=d*(1+.073*Math.sin(3*a+phase+y*.6)+.046*Math.cos(2*a-phase)+.056*(rand()-.5))
      const h=y+d*(.067*Math.sin(a+phase)+.071*(rand()-.5))
      const pos=[
        center[0]+scale[0]*(Math.cos(a)*rho+slant*y),
        center[1]+scale[1]*h,
        center[2]+scale[2]*(Math.sin(a)*rho+.1*y)
      ]
      const fleck=Math.sin(pos[0]*25+pos[1]*11-pos[2]*30+phase)
      const wet=g.mix(0x232927,color,Math.min(1,.72+.49*h))
      const tone=g.tint(wet,.92+.23*rand()+.17*fleck+.18*h)
      return [pos, tone]
    }
    const [bottom,shadow]=sample(-1,0), [top,crest]=sample(1,0)
    const rings=levels[rows].map((y,j)=>Array.from({length:sides},(_,i)=>
      sample(y,(tau*(i+.07*Math.sin(j*1.7)+.11*rand()))/sides+phase)))
    for (let i=0;i<sides;i++) {
      const j=(i+1)%sides
      let [a,ca]=rings[0][i], [b,cb]=rings[0][j]
      g.tri(bottom,a,b,shadow,ca,cb)
      for (let k=1;k<rows;k++) {
        const [c,cc]=rings[k][i], [d,cd]=rings[k][j]
        g.quad(a,c,d,b,ca,cc,cd,cb)
        a=c; b=d; ca=cc; cb=cd
      }
      g.tri(top,b,a,crest,cb,ca)
    }
    if (index!==0 || lod!==0) return
    const surface=rings.map(layer=>layer.map(vertex=>vertex[0]))
    vein(g,rand,surface,Math.floor(rand()*(sides-1)),center)
    const start=Math.floor(rand()*sides)
    for (let k=0;k<5;k++) {
      const i=(start+2*k)%sides, j=(i+1)%sides
      const row=k===4 ? 2 : 1
      colony(g,rand,surface[row][i],surface[row+1][i],surface[row+1][j],k%3)
    }
  }
  stone([-.123,.087,0],[.511,h,depth],lod===0 ? 10 : 7,lod===0 ? 5 : 3,0)
  stone([.403,.02,shift],[.278,shoulder,.248],lod===0 ? 7 : 5,lod===0 ? 3 : 2,1)
  if (lod===1) return
  stone([.234,.01,-left*.323],[.17,.147,.131],5,2,2)
  stone([-.345,-.013,left*.345],[.149,.129,.116],5,2,3)
}
