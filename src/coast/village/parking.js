// Duesund parking aisle and lot. The kerb layout and furniture are inferred.
// The crossfall follows the rock cut and drains towards the western entrance.
export function parking(v) {
  const {g, ctx} = v, mid = g.near(210), close = g.near(90)
  const [west, east] = v.source[117].points
  const outline = v.source[118].points
  const base = v.roadY(...west) + .076
  // Along the northern edge the rock cut rises faster than the aisle.
  const slope = Math.max(.052, Math.min(.06, (v.roadY(...east) + .076 - base)/(east[0]-west[0])))
  const height = (x,z) => base + (x-west[0])*slope - (z-west[1])*.016
  const p = (x,z,h=0) => [x,height(x,z)+h,z]
  function strip(frame,x0,z0,x1,z1,w,h,c) {
    const factor = w*.5/Math.hypot(x1-x0,z1-z0)
    const a = (z1-z0)*factor, b = (x0-x1)*factor
    frame.quad(p(x0+a,z0+b,h),p(x0-a,z0-b,h),p(x1-a,z1-b,h),p(x1+a,z1+b,h),c)
  }

  for (let i=1;i<outline.length;i++) {
    const [a,b] = outline[i-1], [x,z] = outline[i]
    g.tri(p(379,124.9),p(x,z),p(a,b),0x595c5e)
    g.quad(p(a,b),p(x,z),p(x,z,-.44),p(a,b,-.44),0x525452)
    // Short granite lengths leave expansion seams and a dark rendered toe.
    const n = Math.ceil(Math.hypot(x-a,z-b)/1.34)
    for (let j=0;j<n;j++) {
      const u = (j+.009)/n, f = (j+.991)/n
      const x0=a+(x-a)*u, z0=b+(z-b)*u, x1=a+(x-a)*f, z1=b+(z-b)*f
      if (i===7 && z0>122 && z1<128) continue
      const dx=x1-x0, dz=z1-z0, length=Math.hypot(dx,dz)
      const h = i===1 ? .36 : .14
      const yaw = Math.atan2(-dz,dx), pitch = Math.atan2(height(x1,z1)-height(x0,z0),length)
      const mx=(x0+x1)*.5, mz=(z0+z1)*.5
      mid.box(mx,height(mx,mz)+h-.235,mz,length,.47,.23,
        [0x949692,0x8d8f8a,0x9b9d98,0x97968f][(j+i)%4],yaw,0,pitch)
      strip(mid,x0,z0,x1,z1,.42,.009,0x424547)
    }
  }
  // Three rectangular walking patches follow the two clipped corners.
  for (const [l,r,a,b] of [[367.1,394.7,116.6,126.4],[367,390.2,126.4,129.4],[369.4,388.7,129.4,133.95]]) {
    const x=(l+r)*.5,z=(a+b)*.5
    ctx.decks.push({x,z,w:r-l,d:b-a,yaw:0,y:height(x,z),height})
  }
  // Bridge the short lip between the access road and the sloped forecourt.
  const road = v.roadY(366,124.9)+.014
  g.quad([366,road,123.32],[366,road,126.48],p(367.3,126.48,.01),p(367.3,123.32,.01),0x535658)
  ctx.decks.push({x:366.65,z:124.9,w:1.3,d:3.16,yaw:0,y:road,
    height:(x,z)=>road+(height(367.3,z)+.01-road)*(x-366)/1.3})
  const chalk = 0xc9c9be
  for (const [x,z0,z1,n] of [[368,117.12,122.18,10],[370.16,128.19,133.27,7]]) {
    for (let i=0;i<=n;i++) {
      const u=x+2.56*i
      strip(mid,u,z0,u,z1,.09,.016,i%4===1 ? 0xb4b5ad : chalk)
      strip(mid,u-.14,z1,u+.14,z1,.09,.017,0xbebfb5)
    }
  }
  v.parking = [[1,0,0],[4,0,1],[8,0,0],[1,1,1],[5,1,0]].map(([bay,row,reverse])=>{
    const x = (row?370.16:368)+2.56*(bay+.5)
    const z = row?130.68:119.65
    return {x,y:height(x,z),z,yaw:reverse*Math.PI,height}
  })

  // Grated trench drain at the low end of the paved aisle.
  strip(mid,367.59,122.01,367.59,127.86,.25,.014,0x373c3b)
  for (let i=0;i<73;i++) {
    const z=122.05+.08*i
    strip(close,367.487,z,367.693,z,.039,.021,0x777972)
  }

  // Blue parking plate faces the arriving traffic.
  const sign = g.local(...p(367.34,121.4),-Math.PI*.5)
  sign.rod([0,-.25,0],[0,2.42,0],.036,0x939997)
  sign.box(0,2.18,.046,.603,.603,.036,0x9da09e)
  const plate=sign.near(210)
  plate.box(0,2.18,.068,.596,.596,.012,0xf0f0e8)
  plate.box(0,2.18,.078,.55,.55,.01,0x235488)
  for (const [x,y,w,h] of [[-.09,0,.066,.357],[.007,.146,.154,.065],[.007,-.009,.154,.065],[.087,.069,.065,.147]]) {
    plate.box(x,2.18+y,.087,w,h,.006,0xf2f1e8)
  }
  // Galvanised standards and shallow LED heads, daylight only.
  function lamp(x,z,dir) {
    const y=height(x,z), f=g.local(x,y,z,dir)
    ctx.blocks.push({x,z,w:.28,d:.28,yaw:0,bottom:y,top:y+5.52})
    f.rod([0,-.3,0],[0,.25,0],.176,0x737775,10)
    f.rod([0,.25,0],[0,1.26,0],.087,0x7b8281,8)
    f.rod([0,1.26,0],[0,5.39,0],.061,0x989e9d,8)
    f.rod([0,5.34,0],[0,5.54,.64],.036,0x8c918f)
    f.box(0,5.54,.84,.28,.108,.64,0x656d71)
    const detail = f.near(90)
    detail.box(0,5.48,.914,.215,.024,.436,0xd8dcda)
    detail.box(0,.803,.08,.083,.286,.016,0x646a6a)
    detail.box(0,.809,.092,.066,.241,.013,0x8e9592)
    f.shadow(0,.023,0,.55,.5,.52)
    if (dir>0) strip(mid,x,z,x+2.62,z-2.3,.118,.012,0x45494a)
  }
  lamp(369.72,133.49,Math.PI)
  lamp(394.13,118.03,-Math.PI*.35)
}
