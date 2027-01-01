// Approach barriers follow the graded alignment, with openings at the
// service roads. Positive offsets face the western shore on this stretch.
const waves = [[0,.467],[-.07,.509],[-.07,.585],[0,.627],
  [-.07,.668],[-.07,.744],[0,.786]]
const zinc = [0x626d71,0x939fa4,0xbfc4c5]
const mix = (a,b,t) => a+(b-a)*t

function alignment(r, startSpan, endSpan) {
  const {points,ys,normals} = r
  const dist = [0]
  for (let i=1;i<points.length;i++) {
    dist.push(dist[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  }
  const length = dist.at(-1)
  function at(s,side) {
    let i = 1
    while (i<dist.length-1 && dist[i]<s) i++
    const f = (s-dist[i-1])/(dist[i]-dist[i-1])
    const x = mix(points[i-1][0],points[i][0],f)
    const z = mix(points[i-1][1],points[i][1],f)
    const y = mix(ys[i-1],ys[i],f)
    const nx = side*mix(normals[i-1][0],normals[i][0],f)
    const nz = side*mix(normals[i-1][1],normals[i][1],f)
    const point = (u,h=0) => [x+u*nx,y+h,z+u*nz]
    // Klenevågen is wider than Duesundet. Return the wider rail to the
    // edge of the gravel shoulder over the first ten metres.
    const width = (r.halfWidths?mix(r.halfWidths[i-1],r.halfWidths[i],f):r.w/2)+.29+.49*Math.max(0,
      startSpan?.id===4 ? 1-s/10 : 0,
      endSpan?.id===4 ? 1-(length-s)/10 : 0)
    return {point,y,width,yaw:Math.atan2(-nz,nx),sun:(.41*nx-.36*nz)/.84}
  }
  return {at,length}
}

function railing(v, path, side, from, to) {
  const g = v.g, detail = g.near(90)
  const bays = Math.max(2,Math.round((to-from)/2))
  let prev, anchor, lastShadow
  for (let i=0;i<=bays;i++) {
    const s = mix(from,to,i/bays)
    const {point,width,yaw,y,sun} = path.at(s,side)
    // Lower and flare the unconnected end into the bank.
    const flare = Math.max(0,from>0 ? 1-(s-from)/9 : 0,
      to<path.length ? 1-(to-s)/9 : 0)
    const u = width+.53*flare, fall = .88*flare
    const profile = waves.map(([offset,h])=>point(u+offset,h-fall))
    if (prev) {
      for (let j=0;j<6;j++) {
        g.quad(prev[j],profile[j],profile[j+1],prev[j+1],zinc[j%3])
      }
    }
    prev = profile
    // Thin contact shade only where the projection reaches the pavement.
    if (side===1) {
      const lo = Math.min(3.049,u-.068+sun*(.77-fall))
      const hi = Math.min(3.049,u+sun*(.47-fall))
      const inner = point(lo,.009), outer = point(hi,.009)
      if (lastShadow) {
        const {a,b,open} = lastShadow
        if (open && lo<hi) detail.quad(a,inner,outer,b,0x424440)
        else if (open) detail.tri(a,inner,b,0x424440)
        else if (lo<hi) detail.tri(a,inner,outer,0x424440)
      }
      lastShadow = {a:inner,b:outer,open:lo<hi}
    }
    const [x,,z] = point(u+.08)
    const foot = Math.min(y-.14,v.height(x,z)-.09)
    const top = y+.765-fall
    if (top>foot+.1 && i>0 && i<bays) {
      g.box(x,(top+foot)/2,z,.164,top-foot,.10,0x969fa2,yaw)
      const fit = detail.local(x,y-fall,z,yaw)
      for (const h of [.555,.695]) {
        fit.quad([-.155,h-.016,-.016],[-.155,h+.016,-.016],
          [-.155,h+.016,.016],[-.155,h-.016,.016],0x5f6668)
      }
      if (i%8===3 && flare===0) {
        fit.box(0,.81,0,.10,.167,.112,0x424949)
        fit.box(0,.83,0,.06,.094,.118,0xd9dacf)
      }
    }
    if (anchor && (!(i%2) || i===bays)) {
      const dx = x-anchor.x, dz = z-anchor.z
      if (Math.max(top,anchor.top)>y+.26) {
        v.ctx.blocks.push({x:(x+anchor.x)/2,z:(z+anchor.z)/2,
          yaw:Math.atan2(dx,dz),w:.26,d:Math.hypot(dx,dz)+.08,
          bottom:Math.min(y,anchor.y)-.06,top:Math.max(top,anchor.top)+.02})
      }
      anchor = null
    }
    if (!anchor) anchor = {x,y,z,top}
  }
}

export function lanes(v) {
  const find = id => v.roads.find(r=>r.id===id)
  const a = alignment(find(23),null,find(6))
  const b = alignment(find(5),find(6),find(4))
  const c = alignment(find(25),find(4),null)
  // Fv570 along the outside of the quay bend and up to the rock cut.
  const bend=alignment(find(7)), approach=alignment(find(115))
  railing(v,bend,1,9,bend.length)
  railing(v,approach,1,0,approach.length)
  railing(v,a,1,0,47)
  railing(v,a,1,a.length-54,a.length)
  railing(v,a,-1,a.length-21,a.length)
  railing(v,b,1,0,b.length)
  railing(v,b,-1,0,b.length-41)
  railing(v,b,-1,b.length-26,b.length)
  for (const side of [-1,1]) railing(v,c,side,0,34)
}
