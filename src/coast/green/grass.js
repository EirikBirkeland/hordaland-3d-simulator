// Fresh bent grass and paler, seed-bearing fescue. A pair of neighbouring
// leaves resolves to one broader blade at distance. Keep the root, main
// tip and direction of each pair, including the lean into the wind.
export function grass(g, seed, lod) {
  const r = g.rng(seed)
  const dry = !(seed & 1)
  const phase = r()*Math.PI*2
  const wind = .055 + .04*r()
  const root = dry ? 0x746937 : 0x50612c
  const blade = dry ? 0x9e9b52 : 0x789649
  const light = dry ? 0xc7b872 : 0xa3bd63
  const straw = dry ? 0xdac486 : 0xb7b669
  const edge = ([x,y,z], a, w) => [x-w*Math.sin(a),y,z+w*Math.cos(a)]

  // A few tall culms end in narrow panicles above the leaf canopy.
  for (let i=0; i<(dry ? 4 : 2); i++) {
    const a = phase + i*2.4 + .6*r()
    const x = .054*Math.cos(a), z = .054*Math.sin(a)
    const h = .416+.068*r()-.022*i
    const base = [x,-.046,z], ear = [x*2.7+wind*1.58,h,z*2.4]
    const joint = [x*2.29+wind,h-.087,z*2.08]
    const mid = [(joint[0]+ear[0])*.5,h-.044,z*2.24]
    if (lod) {
      g.tri(edge(base,a,.009),edge(base,a,-.009),ear,root,blade,straw)
      continue
    }
    g.quad(edge(base,a,.0019),edge(base,a,-.0019),edge(joint,a,-.0014),
      edge(joint,a,.0014),root,blade,light,light)
    g.quad(joint,edge(mid,a,-.005),ear,edge(mid,a,.005),blade,straw,0xebd59c,light)
    for (const s of [-1,1]) {
      const plume = edge([mid[0]+.008,mid[1]+.02+.008*s,mid[2]],a,.016*s)
      g.tri(joint,plume,edge(mid,a,.005*s),blade,straw,light)
    }
  }

  // Outer leaves bend well before the tip. Shorter new shoots fill in
  // at their feet, hiding the bare centres of widely splayed tussocks.
  for (let i=0; i<16; i++) {
    const a = phase + i*2.39996 + .49*r()
    const x = Math.cos(a), z = Math.sin(a)
    const outer = i%3 !== 1
    const d = outer ? .089+.067*r() : .013+.067*r()
    const reach = outer ? .248+.123*r() : .093+.067*r()
    const h = outer ? .134+.155*r() : .246+.124*r()
    const width = .008+.004*r()
    const facing = a+.92*(r()-.5)
    const body = g.tint(blade,.85+.29*r())
    const tip = g.mix(light,straw,.63*r())
    const base = [d*x,-.057,d*z]
    const end = [reach*x+wind,h,reach*z]
    if (lod) {
      const w = width*(outer ? 2.86 : 2.76)
      g.tri(edge(base,facing,w),edge(base,facing,-w),end,
        root,g.mix(root,body,.72),g.mix(tip,body,.35))
      continue
    }
    const leaf = g.rng(seed+803+i)
    for (let j=0; j<2; j++) {
      const b = j ? edge(base,a,.035) : base
      const e = j ? edge([end[0],h*(.6+.43*leaf()),end[2]],a,.046+leaf()*.073) : end
      const w = j ? width*.82 : width
      const p = edge(b,facing,w), q = edge(b,facing,-w)
      const lit = j ? g.tint(body,1.08) : body
      if (!outer && j) {
        g.tri(p,q,e,root,body,tip)
        continue
      }
      const t = outer ? .34+.11*leaf() : .52
      const bend = [b[0]+t*(e[0]-b[0]),e[1]*(outer ? .72+.23*leaf() : .58),b[2]+t*(e[2]-b[2])]
      const u = edge(bend,a,w*.62), v = edge(bend,a,-w*.62)
      g.quad(p,q,v,u,root,root,lit,body)
      g.tri(u,v,e,body,lit,tip)
    }
    if (outer) {
      const e = [reach*x+.046,.064+.09*leaf(),reach*z]
      g.tri(edge(base,a,.012),edge(base,a,-.012),e,root,body,light)
    }
  }
}
