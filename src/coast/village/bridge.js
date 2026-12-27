// Hinge the cross sections at the original way nodes. The mitres meet
// precisely even at the outside of Duesundet's shallow curve.
function sections(points) {
  const spans = []
  let s = 0
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i-1]
    const dx = points[i][0] - x, dz = points[i][1] - z
    const d = Math.hypot(dx, dz)
    if (d < .01) continue
    const yaw = Math.atan2(dx, dz)
    const prev = spans.at(-1)
    const m = prev ? Math.tan((yaw - prev.yaw) / 2) : 0
    if (prev) prev.end = -m
    spans.push({x, z, d, s, yaw, start:m, end:0})
    s += d
  }
  return {spans, length:s}
}

// The vertical-clearance plate (N102) faces boats in each direction.
function clearance(g) {
  const black = 0x202223
  g.box(0, 0, 0, .89, .89, .055, 0x7a8383)
  function face(x, y, w, h, z, paint) {
    g.quad([x,y,z], [x+w,y,z], [x+w,y+h,z], [x,y+h,z], paint)
  }
  face(-.44, -.44, .88, .88, .029, 0xba3830)
  face(-.36, -.36, .72, .72, .032, 0xebece5)
  g.tri([-.206,.362,.036], [0,.145,.036], [.206,.362,.036], black)
  // Number four, optical centre slightly below the arrow.
  face(.045,-.282,.062,.361,.036,black)
  face(-.148,-.2,.302,.059,.037,black)
  g.quad([-.148,-.143,.036], [-.075,-.143,.036],
    [.053,.079,.036], [-.02,.079,.036], black)
}

function abutment(g, half, y, thickness, front) {
  // Local +Z points out into the passage. Stepped backwall, cap, inset
  // rubber bearings and a tidal stain at the foot of the poured wall.
  const seat = -thickness-.18
  const foot = -y-2.6
  const extension = front-1.13
  const offset = extension/2
  g.box(0,(foot+seat)/2,.08+offset, half*2+.04, seat-foot,2.1+extension,0x878783)
  g.box(0,(seat-.058)/2,-.455,half*2-.04,-seat-.058,.9,0x777773)
  g.box(0,seat-.15,.25+offset,half*2+.12,.3,2.06+extension,0x999893)
  g.box(0,.38-y,.095+offset,half*2+.051,.78,2.11+extension,0x61635b)
  g.box(0,-y-.645,.095+offset,half*2+.07,1.3,2.13+extension,0x444f48)
  for (const side of [-1,1]) {
    g.box(side*1.48,seat+.09,.78,.51,.18,.45,0x393e3f)
    g.box(side*1.48,seat+.025,.78,.58,.05,.53,0x676e70)
    g.box(side*(half-.25), (foot-.075)/2, .04+offset,.5,-foot-.075,2.29+extension,0x959590)
    // Finish the end return above the gravel shoulder.
    const outer=side*half, inner=side*(half-.42)
    g.quad([outer,-.30,0], [inner,-.30,0],
      [inner,.135,0], [outer,.135,0], 0x898a84)
    g.quad([outer,.135,0],[inner,.135,0],
      [inner+.045*side,.16,0],[outer-.025*side,.16,0],0x9c9d97)
    // Cast expansion joint with paired nosings just within the road line.
    g.near(90).box(0,.006,.132+side*.049,(half-.42)*2,.01,.023,0x888987)
  }
  g.near(210).box(0,.003,.132,(half-.42)*2,.006,.085,0x343639)
  const trim = g.near(90)
  for (let i=-3; i<=3; i++) {
    const h=.82+.53*Math.cos(i*6.8+1.4), x=i*.93
    const z=front+.006
    trim.quad([x,seat-.3,z], [x+.09,seat-.3,z],
      [x+.045,seat-.3-h,z], [x+.013,seat-.34-h,z], 0x787973)
  }
}

function railPost(g, x, z, side, reflector) {
  g.box(x,.605,z,.114,1.01,.10,0x969fa2)
  const fit = g.near(90)
  fit.box(x,.179,z,.224,.038,.24,0x7c8587)
  fit.box(x-side*.038,.625,z,.149,.18,.125,0x727b7d)
  fit.shadow(x,.161,z,.34,.43,.34)
  // Bolt heads on the two pressed folds of the crash barrier.
  for (const h of [.555,.695]) {
    const u=x-side*.18
    fit.quad([u,h-.015,z-.015],[u,h+.015,z-.015],
      [u,h+.015,z+.015],[u,h-.015,z+.015],0x61686b)
  }
  if (reflector) {
    const f = g.near(210)
    f.box(x,.897,z,.10,.142,.127,0x434b4e)
    f.box(x,.897,z,.055,.108,.13,0xd3d5cb)
  }
}

function edges(g, seg, length, u) {
  // End a dash cleanly on the mitre so the stripes follow the curve.
  const {s,d,start,end} = seg
  function point(x,t) {
    return [x,.022,t+x*(start+(end-start)*t/d)]
  }
  const ink = g.near(210)
  for (let i=0;i<s+d;i+=6) {
    const a=Math.max(i,s,.225)-s, b=Math.min(i+3,s+d,length-.225)-s
    if (b<=a) continue
    ink.quad(point(u-.0525,a),point(u-.0525,b),point(u+.0525,b),point(u+.0525,a),0xd3d2c5)
  }
}

// Project the sunward rail onto the asphalt. Only the two upper rails
// cast a visible stripe beyond the curb. Keep the penumbra light in fog.
function railShade(g, seg, rail) {
  const {d,start,end,yaw} = seg
  const c=Math.cos(yaw), sn=Math.sin(yaw)
  const u=(.41*c+.36*sn)/.84, t=(.41*sn-.36*c)/.84
  const shade = g.near(90)
  const sign = -Math.sign(u)
  for (const [du,height,width] of [[.145,.625,.27],[0,1.102,.14]]) {
    const x=sign*(rail-du)+u*height
    const a=Math.max(x*start,t*height)
    const b=d+Math.min(x*end,t*height)
    shade.shadow(x,.004,(a+b)/2,width,b-a,.16)
  }
}

function facadeSeams(g, side, half, seg) {
  const near = g.near(90)
  const x = side*(half+.004)
  for (let t=3.8;t<seg.d-.35;t+=4.25) {
    near.quad([x,.131,t],[x,.131,t+.015],[x,-.34,t+.015],[x,-.34,t],0x787c76)
    // Pale efflorescence near joints on the exposed curb.
    near.quad([x,.13,t+.02],[x,.13,t+.097],
      [x,-.21,t+.066],[x,-.26,t+.026],0xaeafa4)
  }
}

function sweep(v, road) {
  // Klenevågen has a single steel box spanning the entire bay (Statens
  // vegvesen, report 422, table 5-2). Its 7.5 m effective width includes
  // shoulders beyond the continuous 6.1 m strip of running pavement.
  const steel = road.id === 4
  const thickness = steel ? 1.93 : .99
  const half = steel ? 4.13 : 3.64
  const pavement = road.w/2
  const y = road.ys[0]
  const {spans, length} = sections(road.points)
  const bays = Math.round((length-.55)/1.88)
  for (const seg of spans) {
    const {x,z,d,s,yaw,start,end} = seg
    const g = v.g.local(x,y,z,yaw)
    const c = Math.cos(yaw), sn = Math.sin(yaw)
    const at = (u,t) => ({x:x+c*u+sn*t,z:z-sn*u+c*t,yaw})
    v.ctx.decks.push({...at(0,d/2),w:(half-.35)*2,d:d+.24,y,thickness})

    function strip(x0,h0,x1,h1,tint) {
      g.quad([x0,h0,x0*start],[x0,h0,d+x0*end],
        [x1,h1,d+x1*end],[x1,h1,x1*start],tint)
    }
    const track = pavement-.57
    strip(-track,0,track,0,0x585956)
    railShade(g,seg,half-.195)
    const keel = steel ? 1.77 : 2.23
    strip(keel,-thickness,-keel,-thickness,steel ? 0x394548 : 0x636665)
    for (const side of [-1,1]) {
      edges(g,seg,length,side*(pavement-.3))
      facadeSeams(g,side,half,seg)
      const band = (a,h,b,k,t) => strip(a*side,h,b*side,k,t)
      // Shoulder, runoff, chamfered curb and the shadow beneath the lip.
      band(track,0,pavement,0,0x535450)
      band(pavement,0,half-.48,0,0x535552)
      band(half-.48,0,half-.42,0,0x3f4442)
      band(half-.42,0,half-.40,.135,0x888a86)
      band(half-.4,.135,half-.375,.16,0xb1b1a8)
      band(half-.375,.16,half-.025,.16,0xa7a79e)
      band(half-.025,.16,half,.135,0xb8b8ac)
      band(half,.135,half,-.343,0x9fa099)
      band(half,-.343,half-.023,-.366,0x767870)
      band(half-.023,-.366,half-.42,-.366,0x656864)
      if (steel) {
        band(half-.42,-.366,2.43,-.505,0x595e5e)
        band(2.43,-.505,2.43,-.58,0x3b4549)
        band(2.43,-.58,1.71,-1.86,0x526065)
        band(1.71,-1.86,keel,-1.86,0x778080)
        band(keel,-1.86,keel,-thickness,0x464c50)
      } else {
        band(half-.42,-.366,2.57,-.448,0x666764)
        band(2.57,-.448,keel,-thickness,0x81817b)
      }
      const rail = half-.195
      v.ctx.blocks.push({...at(side*rail,d/2),w:.4,d:d+.17,bottom:y-.12,top:y+1.16})
      // Galvanised double-wave beam with continuous zinc handrail.
      const profile = [[0,.467],[-.07,.509],[-.07,.585],[0,.627],
        [-.07,.668],[-.07,.744],[0,.786]]
      const shades = [0x626d71,0x939fa4,0xbfc4c5]
      for (let j=1;j<profile.length;j++) {
        const [a,h] = profile[j-1], [b,k] = profile[j]
        band(rail-.105+a,h,rail-.105+b,k,shades[(j-1)%3])
      }
      const dx=side*rail, a=dx*start, b=d+dx*end
      g.box(dx,1.102,(a+b)/2,.125,.097,b-a+.012,0xa0aaac)
      g.box(dx,.322,(a+b)/2,.057,.063,b-a+.008,0x808b8e)
      for (let i=0;i<=bays;i++) {
        const t=.275+(length-.55)*i/bays-s
        if (t>=0 && t<d) railPost(g,dx,t,side,i%4===0 || i===bays)
      }
      const mid=length/2-s
      if (!steel && mid>=0 && mid<d) {
        clearance(g.local(side*(half+.033),-.085,mid,side*Math.PI/2))
      }
    }
    for (const t of [0,d]) {
      if ((t===0 && seg!==spans[0]) || (t===d && seg!==spans.at(-1))) continue
      // Wrap the retaining wall around the bank as far as the tidal zone.
      const inward = t===0 ? 1 : -1
      let front=1.13
      while (front<4) {
        const p=at(0,t+inward*front)
        if (v.height(p.x,p.z)<.7) break
        front+=.15
      }
      abutment(g.local(0,0,t,t===0 ? 0 : Math.PI),half,y,thickness,front)
      v.ctx.blocks.push({...at(0,t+inward*(front-.97)/2),w:2*half,d:front+1.12,
        bottom:-2.6,top:y-.075})
    }
  }
}

export function bridge(v) {
  for (const road of v.roads) if (road.id===4 || road.id===6) sweep(v,road)
}
