// Blade coordinates run from the petiole along the curved central vein.
// Secondary veins meet the lobes, teeth or shallow undulations of the margin.
function blade(ctx, random, species, light, width) {
  const oak = species === 'oak', birch = species === 'birch'
  const count = oak ? 5 : birch ? 9 : 7
  const bend = (random()-.5)*23
  const spine = x => bend*x*x/3600
  const color = value => {
    const c = Math.round(light*value)
    return `rgb(${c},${c-2},${Math.round(c*.855)})`
  }
  const veins = []
  ctx.beginPath()
  ctx.moveTo(0,0)
  for (const side of [1,-1]) {
    const phase = random()*.46
    const edge = []
    const n = count*(birch ? 4 : 8)
    for (let i=1; i<n; i++) {
      const t = i/n, x = t*60
      const u = t*count+phase
      const f = u-Math.floor(u)
      const wave = Math.cos(2*Math.PI*u)
      let r
      if (oak) {
        r = Math.pow(Math.sin(Math.PI*t),.45)*(.74+.58*t)
          *(.98-.36*Math.pow((1-wave)/2,1.6))
      } else if (birch) {
        r = Math.pow(Math.sin(Math.PI*Math.pow(t,.53)),.91)
          *(1-.14*f-(i%2)*.05)
      } else {
        r = Math.pow(Math.sin(Math.PI*t),.76)*(1.12-.23*t)*(.98+.028*wave)
      }
      const y = spine(x)+side*width*r*(.96+random()*.08)
      edge.push([x,y])
      if (f < count/n && t>.08) veins.push([x,y,side])
    }
    if (side<0) edge.reverse()
    for (const [x,y] of edge) ctx.lineTo(x,y)
    ctx.lineTo(side>0 ? 60 : 0,side>0 ? bend : 0)
  }
  ctx.closePath()
  const gradient = ctx.createLinearGradient(0,-width,0,width)
  gradient.addColorStop(0,color(.99))
  gradient.addColorStop(.25,color(1.09))
  gradient.addColorStop(.49,color(1.01))
  gradient.addColorStop(.52,color(.86))
  gradient.addColorStop(.86,color(.97))
  gradient.addColorStop(1,color(1.02))
  ctx.fillStyle=gradient
  ctx.fill()
  ctx.strokeStyle='rgba(72,65,40,.39)'
  ctx.lineWidth=.65
  ctx.stroke()
  ctx.clip()
  ctx.beginPath()
  for (const [x,y,side] of veins) {
    const from = x*.76
    ctx.moveTo(from,spine(from))
    ctx.quadraticCurveTo(x*.95,spine(x)+side*width*.34,x,y)
  }
  ctx.strokeStyle='rgba(255,253,209,.44)'
  ctx.lineWidth=.68
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(0,0)
  ctx.quadraticCurveTo(30,0,60,bend)
  ctx.strokeStyle=color(1.16)
  ctx.lineWidth=1.05
  ctx.stroke()
}

function plume(ctx, random, species, variant) {
  const range = (a,b) => a+random()*(b-a)
  const birch = species==='birch', oak = species==='oak'
  const leaves=[]
  function leaf([x,y], angle, depth) {
    const length = range(.8,1.24)*(oak ? 72 : birch ? 55 : 63)
    const width = (oak ? 17 : birch ? 24 : 20)*range(.57,1.12)
    const dx=Math.cos(angle), dy=Math.sin(angle)
    // Keep the tip and its possible deflection inside this tile.
    const scale=Math.min(length/60,
      (dx>0 ? 497-x : x-3)/(69*Math.abs(dx)+20*Math.abs(dy)),
      (dy>0 ? 497-y : y-3)/(69*Math.abs(dy)+20*Math.abs(dx)))
    leaves.push({x,y,angle,scale,width,depth,light:range(175,222)+depth*19})
  }

  function shoot(start,end,thickness,n,main=false) {
    const dx=end[0]-start[0], dy=end[1]-start[1]
    const angle=Math.atan2(dy,dx)
    const bow=range(-.12,.12)+(birch && !main ? -.1*Math.sign(dx) : 0)
    const nodes=[start]
    const depth=range(0,.65)
    let side=random()<.5 ? 1 : -1
    for(let i=1;i<=n;i++) {
      const t=i/n, shift=Math.sin(Math.PI*t)*bow
      const p=[start[0]+dx*t-dy*shift+range(-3,3),start[1]+dy*t+dx*shift+range(-3,3)]
      const prev=nodes[i-1]
      ctx.lineWidth=thickness*(1-.77*t)
      ctx.strokeStyle=i<n*.6 ? '#675442' : '#93815c'
      ctx.beginPath()
      ctx.moveTo(...prev)
      ctx.lineTo(...p)
      ctx.stroke()
      nodes.push(p)
      side=-side
      leaf(p,angle+side*range(.48,1.79),depth+random()*.42)
    }
    if(!main) {
      leaf(nodes[n],angle+range(-.32,.32),depth+.4)
      leaf(nodes[n],angle-side*range(.6,1.24),depth+.32)
      if(oak || birch) leaf(nodes[n-1],angle+side*range(.24,.84),depth+.45)
    }
    return nodes
  }

  ctx.lineCap='round'
  const trunk=shoot([250,495],[250+range(-45,45),65],6,14,true)
  leaf(trunk[14],-Math.PI/2,.9)
  for(let i=0;i<11;i++) {
    const side=(i+variant)%2 ? -1 : 1
    const reach=range(158,200)-(i>7 ? (i-7)*23 : 0)
    const y=389-i*31+range(-24,24)
    const arm=shoot(trunk[i+2],[250+side*reach,y],3.4,6)
    for(let j=0;j<2;j++) {
      const node=arm[2+j*2]
      const sign=(i%2===j ? 1 : -1)
      const x=Math.max(54,Math.min(446,node[0]+side*range(22,83)))
      const tipY=Math.max(57,Math.min(438,node[1]+sign*range(43,91)))
      shoot(node,[x,tipY],1.9,birch ? 4 : 3)
    }
  }
  leaves.sort((a,b)=>a.depth-b.depth)
  for(const l of leaves) {
    ctx.save()
    ctx.translate(l.x,l.y)
    ctx.rotate(l.angle)
    ctx.scale(l.scale,l.scale)
    ctx.strokeStyle='#a49465'
    ctx.lineWidth=1.35
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.lineTo(9,0)
    ctx.stroke()
    ctx.translate(8,0)
    blade(ctx,random,species,l.light,l.width)
    ctx.restore()
  }
}

export function paint(ctx,size,random,species) {
  const tile=size/2
  for(let i=0;i<4;i++) {
    ctx.save()
    ctx.translate((i%2)*tile,Math.floor(i/2)*tile)
    ctx.scale(tile/500,tile/500)
    ctx.beginPath()
    ctx.rect(3,3,494,494)
    ctx.clip()
    plume(ctx,random,species,i)
    ctx.restore()
  }
}
