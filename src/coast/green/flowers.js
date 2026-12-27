// The three successive model seeds give pink thrift, yarrow and yellow hawkbit.
export function flowers(g, seed, lod) {
  const thrift = seed % 3 === 2, yellow = seed % 3 === 1
  const count = thrift ? 5 : yellow ? 4 : 3
  const layout = g.rng(seed), r = g.rng(seed + 8371)
  const root = 0x353920, stalk = thrift ? 0x788048 : 0x788051
  const radial = ([x,y,z], angle, d, h) =>
    [x + Math.cos(angle)*d, y+h, z + Math.sin(angle)*d]
  const along = (p, q, t) => p.map((v,i) => v + (q[i]-v)*t)

  function stem(a, b, angle) {
    const w = lod ? .0046 : .00145
    for (let i=0; i<(lod ? 1 : 2); i++, angle+=Math.PI/2) {
      const l = radial(a,angle,-w,0), h = radial(a,angle,w,0)
      if (lod) g.tri(l,h,b,root,root,stalk)
      else g.quad(l,h,radial(b,angle,.001,0),radial(b,angle,-.001,0),root,root,stalk,stalk)
    }
  }

  // The uneven pink domes have dark papery bracts below the florets.
  function pink(p, a, radius, petal) {
    const n = lod ? 4 : 6, crown = radial(p,a,.001,radius*1.68)
    const rim = []
    for (let i=0; i<n; i++) {
      rim.push(radial(p,a+i*2*Math.PI/n,radius*(lod ? 1.21 : .86+.26*r()),radius*(.65+.38*r())))
    }
    for (let i=0; i<n; i++) {
      const b = rim[i], c = rim[(i+1)%n], light = g.mix(petal,0xf5d1d6,r()*.6)
      g.tri(crown,c,b,light,petal,g.tint(petal,.8))
      g.tri(p,b,c,0x75603e,g.tint(petal,.68),petal)
      if (lod) continue
      if (i%3) {
        const tip = radial(p,a+(i+.5)*Math.PI/3,radius*1.13,radius*(1.1+.32*r()))
        g.tri(along(b,crown,.45),c,tip,petal,petal,light)
      }
    }
    return crown
  }

  // Turn the heads towards the light at different angles. Carry the
  // tilt and shallow cup of the yellow rays into the distant model.
  function hawkbit(p, a, radius) {
    const n = lod ? 4 : 9, rim = []
    const crown = radial(p,a,.003,.012)
    const slope = .004+.007*Math.sin(2*a)
    const lift = angle => .006+slope*Math.sin(angle-a)
    for (let i=0; i<n; i++) {
      const angle = a+i*2*Math.PI/n
      const reach = radius*(lod ? 2.28 : 1.54+.36*r())
      rim.push(radial(crown,angle,reach,lift(angle)+(lod ? .002 : 0)))
    }
    for (let i=0; i<n; i++) {
      const b = rim[i], c = rim[(i+1)%n]
      g.tri(crown,c,b,0xd68c15,0xffe45e,0xf9bf24)
      if (lod) continue
      const angle = a+(i+.5)*2*Math.PI/n
      const ray = radial(crown,angle,radius*(2+.24*r()),lift(angle)+.003*r())
      g.tri(along(crown,b,.48),ray,b,0xf3aa13,0xffed75,0xffcd24)
      if (i%3===0) g.tri(p,along(crown,b,.55),along(crown,c,.55),stalk,0xaf912d,0xa38123)
    }
    return crown
  }

  // Shallow, branching corymbs with buttery centres and off-white rays.
  function yarrow(p, a) {
    const clusters = lod ? 1 : 5
    const crown = radial(p,a,0,.026)
    for (let i=0; i<clusters; i++) {
      const angle = a+i*Math.PI/2
      const c = i ? radial(p,angle,.016+.005*r(),.018+.006*r()) : crown
      const size = lod ? .032 : .011+.005*r()
      if (!lod) g.tri(radial(p,angle+1.57,.0015,0),radial(p,angle+1.57,-.0015,0),c,stalk,stalk,0xb6ae79)
      const rim = []
      for (let j=0; j<4; j++) {
        rim.push(radial(c,angle+j*Math.PI/2,size*(.84+.31*r()),-(lod ? .011 : .003+.005*r())))
      }
      for (let j=0; j<4; j++) g.tri(c,rim[(j+1)%4],rim[j],0xe0cb95,0xf1eee2,g.mix(0xbbb6a0,0xf3e9dd,r()))
    }
    return crown
  }

  for (let i=0; i<count; i++) {
    const a = layout()*Math.PI*2, x = (i/(count-1)-.5)*.246
    const base = [x+.026*(layout()-.5),-.035,(layout()-.5)*.13]
    const height = (i===1 ? .245+.009*layout() : .15+.083*layout()) + (thrift ? -.01 : yellow ? 0 : .033)
    const top = radial([base[0]*1.16+.017,height,base[2]],a,.023+layout()*.035,0)
    const size = .010+.0045*layout(), petal = g.mix(0xb65273,0xe8a5b0,layout())
    const crown = thrift ? pink(top,a,size,petal) : yellow ? hawkbit(top,a,size) : yarrow(top,a)
    stem(base,lod ? crown : top,a)
    const leaves = lod ? 2 : (thrift ? 7 : 3)
    const blades = g.rng(seed + 911 + i)
    for (let j=0; j<leaves; j++) {
      const angle = a+j*2.4+blades()*.45, side = angle+Math.PI/2
      const leaf = g.mix(0x536739,0x929051,blades()*.78)
      const p = along(base,top,thrift ? blades()*.08 : .10+(lod ? .4 : .2)*j)
      const tip = radial(p,angle,.045+.065*blades(),.065+.061*blades())
      const w = lod ? (thrift ? .023 : .017) : thrift ? .006 : .004
      g.tri(radial(p,side,-w,0),radial(p,side,w,0),tip,root,root,leaf)
      if (lod || thrift) continue
      for (const s of [-1,1]) {
        for (const t of [.22,.49]) {
          const point = radial(along(p,tip,t+.32),side,s*(.022-.022*t),.002)
          g.tri(along(p,tip,t),along(p,tip,t+.23),point,0x475831,leaf,g.tint(leaf,1.14))
        }
      }
    }
  }
}
