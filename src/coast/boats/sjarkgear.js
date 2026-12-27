// Aft working deck. Coordinates follow the sheer and bitts in sjarkhull.
const deck = .68, steel = 0xb3bebc, gunmetal = 0x526063, rubber = 0x292e30
const { PI, sin, cos } = Math

function footprint(b, x, z, w, d) {
  // Darkest along the seam, fading out on the green-grey deck paint.
  for (const [pad, lift, color] of [[.044,.001,0x818e89],[.019,.002,0x687570],[.006,.003,0x4e5b57]]) {
    const a = w/2+pad, c = d/2+pad, y = deck+lift
    b.quad([x-a,y,z-c],[x-a,y,z+c],[x+a,y,z+c],[x+a,y,z-c],color)
  }
}

function rails(b) {
  // Open bay over the starboard gunwale for the rubber hauler.
  const stern = [[1.57,1.035,2],[1.52,1.05,3],[1.43,1.12,4],
    [1.38,1.14,4.25],[1.25,1.15,4.42],[.8,1.15,4.48]]
  const edge = [...stern,[0,1.15,4.525],...stern.map(([x,y,z])=>[-x,y,z]).reverse(),[-1.6,1.045,1],[-1.6,1.09,0]]
  const head = [[1.6,1.09,0],[1.6,1.045,1]]
  for (const points of [head,edge]) {
    for (const [height, radius] of [[1.65,.018],[1.36,.0115]]) {
      b.line(points.map(([x,,z])=>[x,height,z]),radius,steel,7)
    }
    for (const [x,y,z] of points) {
      if ([0,4.25,4.42].includes(z)) continue
      b.rod([x,y-.01,z],[x,1.65,z],.016,steel,7)
      b.rod([x,y-.01,z],[x,y+.022,z],.044,gunmetal,8,.036)
      if (x>0 && z<=2) b.ball([x,1.65,z],[.021,.021,.021],steel,8,4)
    }
  }
}

function hauler(b) {
  // Column, slew ring and two pivot cheeks.
  const z = 1.5
  footprint(b,1.28,z,.26,.38)
  b.box([1.28,.705,z],[.26,.05,.38],gunmetal)
  b.rod([1.28,.73,z],[1.28,1.23,z],.105,steel,12,.084)
  b.rod([1.28,1.19,z],[1.28,1.25,z],.14,gunmetal,12)
  b.rod([1.28,1.25,z],[1.28,1.28,z],.14,steel,12)
  b.box([1.28,1.29,z],[.24,.04,.59],steel)
  const paint = 0x306079
  for (const side of [-1,1]) {
    const s = z+side*.278
    b.box([1.29,1.39,s],[.185,.21,.036],paint)
    b.box([1.34,1.485,s],[.89,.142,.038],steel,[0,0,.167])
    b.box([1.055,1.61,s],[.12,.39,.034],steel,[0,0,-.36])
    b.rod([1.28,1.36,s],[1.28,1.36,s+side*.038],.044,gunmetal,8)
    // Fairlead rollers immediately outside the driving roller.
    b.rod([1.73,1.55,s],[1.845,1.21,s],.022,steel,8)
    b.rod([1.75,1.49,s],[1.83,1.254,s],.043,rubber,9)
    b.rod([1.751,1.49,s],[1.727,1.768,s],.022,steel,7)
    b.rod([1.727,1.768,s],[1.54,1.768,s],.022,steel,7)
    b.rod([1.54,1.768,s],[1.54,1.556,s],.022,steel,7)
    b.box([1.34,.741,z+side*.14],[.03,.022,.03],steel)
    b.box([1.22,.741,z+side*.14],[.03,.022,.03],steel)
  }
  b.rod([1.845,1.21,z-.29],[1.845,1.21,z+.29],.026,steel,9)
  b.rod([1.845,1.21,z-.23],[1.845,1.21,z+.23],.044,gunmetal,9)

  // Rubber drive rollers, bright wear rings, hydraulic end caps and hubs.
  for (const [x,y,r] of [[1.67,1.59,.138],[.997,1.451,.134],[1.102,1.695,.124]]) {
    b.rod([x,y,z-.255],[x,y,z+.255],r,rubber,16)
    for (const t of [-.131,0,.131]) {
      b.rod([x,y,z+t-.004],[x,y,z+t+.004],r+.001,0x555c59,16)
    }
    for (const side of [-1,1]) {
      b.rod([x,y,z+side*.25],[x,y,z+side*.271],r+.006,steel,14)
      b.rod([x,y,z+side*.271],[x,y,z+side*.313],r*.62,paint,10)
      b.rod([x,y,z+side*.313],[x,y,z+side*.333],r*.38,gunmetal,10)
      b.rod([x,y,z+side*.333],[x,y,z+side*.35],.021,steel,6)
    }
  }
  // Short hydraulic valve lever with rubber grip. The flexible hoses
  // terminate at fittings below, leaving the doorway unobstructed.
  b.box([1.28,1.483,1.177],[.137,.076,.088],paint)
  b.box([1.28,1.49,1.091],[.163,.101,.118],gunmetal)
  b.rod([1.25,1.49,1.06],[1.18,1.675,1.04],.012,steel)
  b.ball([1.18,1.675,1.04],[.033,.039,.033],0xb8432a,8,5)
  for (const dx of [-.039,.039]) {
    b.line([[1.28+dx,1.48,1.09],[1.25+dx,1.32,1.023],[1.21+dx,1.13,1.04],
      [1.21+dx,1.01,1.129],[1.25+dx,.945,1.27],[1.28+dx,.913,1.44]],.014,rubber,6)
    b.rod([1.28+dx,1.444,1.09],[1.27+dx,1.406,1.075],.023,0xb09567,6)
  }
  b.line([[1.28,1.49,1.11],[1.39,1.45,1.057],[1.54,1.46,1.079],
    [1.64,1.51,1.11],[1.67,1.587,1.16]],.015,rubber,6)
  b.line([[1.219,1.488,1.105],[1.142,1.424,1.081],[1.046,1.431,1.082],
    [.999,1.454,1.172]],.015,rubber,6)
  // Hydraulic cylinder pressing the upper roller against the lower.
  b.rod([1.103,1.697,1.821],[1.386,1.47,1.821],.017,steel,8)
  b.rod([1.206,1.615,1.821],[1.371,1.482,1.821],.034,paint,10)
  b.rod([1.386,1.47,1.79],[1.386,1.47,1.855],.033,gunmetal,8)
  b.line([[1.356,1.478,1.824],[1.409,1.409,1.811],[1.428,1.307,1.753],
    [1.399,1.283,1.649]],.011,rubber,6)
  b.box([1.491,1.509,1.798],[.105,.071,.005],0xd1a23b,[0,0,.167])
  for (const x of [1.459,1.488,1.517]) {
    b.box([x,1.509+.168*(x-1.491),1.802],[.013,.051,.003],rubber,[0,0,-.325])
  }
}

function hold(b) {
  footprint(b,0,2.078,.936,1.225)
  b.box([0,.707,2.078],[.936,.054,1.225],gunmetal)
  b.box([0,.744,2.078],[.9,.037,1.19],steel)
  b.box([0,.764,2.078],[.84,.006,1.13],0x7b918b)
  for (const z of [1.69,2.48]) {
    b.box([-.388,.77,z],[.084,.007,.107],gunmetal)
    b.box([-.388,.776,z],[.017,.009,.088],steel)
    b.rod([.451,.748,z-.077],[.451,.748,z+.077],.023,steel,8)
  }
  for (let k=-4; k<=4; k++) b.box([k*.074,.768,2.078],[.019,.003,1.064],0x839c94)
}

function fishBox(b, x, h, z, color, rim) {
  // Moulded fish box with open handholds, return lips and stiffening webs.
  const base = deck+h
  b.box([x,base+.013,z],[.592,.026,.401],color)
  b.box([x,base+.027,z],[.547,.005,.354],0x365568)
  for (const side of [-1,1]) {
    b.box([x,base+.113,z+side*.187],[.56,.184,.021],color)
    b.box([x,base+.21,z+side*.193],[.61,.026,.031],rim)
    b.box([x+side*.28,base+.084,z],[.022,.135,.389],color)
    b.box([x+side*.288,base+.21,z],[.032,.026,.365],rim)
    for (const end of [-1,1]) {
      b.box([x+side*.28,base+.175,z+end*.127],[.022,.05,.123],color)
      b.box([x+side*.294,base+.111,z+end*.16],[.016,.176,.022],rim)
    }
    for (const dx of [-.244,-.15,.15,.244])
      b.box([x+dx,base+.111,z+side*.2],[.014,.176,.012],rim)
  }
}

function stowage(b) {
  for (const z of [.66,1.103]) footprint(b,-.933,z,.597,.404)
  fishBox(b,-.933,0,.66,0x24536e,0x417a94)
  fishBox(b,-.93,.221,.66,0x32677c,0x47879a)
  fishBox(b,-.933,0,1.103,0x356879,0x508da1)
  b.at([-.903,0,1.571],[0,-.082,0],()=>{
    footprint(b,0,0,.597,.404)
    fishBox(b,0,0,0,0x294f6b,0x386b89)
  })

  // Hand-laid oval coils in a crate.
  for (let i=0; i<9; i++) {
    const points = []
    for (let j=0; j<14; j++) {
      const a = j*PI/7
      points.push([-.93+(.193+.013*sin(i))*cos(a)+.008*sin(a*3+i),
        .954+.02*i+.013*sin(2*a+.41*i), .66+(.123+.01*cos(i))*sin(a)])
    }
    b.line(points,.012,i%2 ? 0xb59360 : 0xc9ac79,5,true)
  }
  // Spare marker floats.
  for (const [x,z,y] of [[-.82,1.1,.836],[-1.072,1.11,.836],[-.947,1.119,1.056]]) {
    b.ball([x,y,z],[.128,.127,.128],0xda5f30,10,7)
    b.rod([x,y+.099,z],[x,y+.157,z],.061,0x2c4653,8,.028)
  }
}

function warpingDrum(b) {
  const x=-1.069, z=2.456
  footprint(b,x,z,.445,.498)
  b.box([x,.702,z],[.445,.044,.498],gunmetal)
  for (const [h,l,r,t,c] of [
    [.723,.82,.182,.15,steel],[.82,1.102,.15,.144,0x486776],
    [1.102,1.144,.175,.175,gunmetal],[1.144,1.183,.192,.192,steel],
    [1.183,1.243,.178,.118,steel],[1.243,1.346,.118,.118,gunmetal],
    [1.346,1.411,.117,.178,steel],[1.411,1.43,.178,.178,steel],
    [1.43,1.445,.122,.122,gunmetal],[1.445,1.469,.053,.053,steel],
  ]) b.rod([x,h,z],[x,l,z],r,c,14,t)
  for (const side of [-1,1]) {
    for (const dir of [-1,1]) {
      const a=x+.179*side, c=z+.207*dir
      b.rod([a,.724,c],[a,.737,c],.019,steel,6)
    }
  }
  b.box([x+.15,.96,z],[.057,.135,.124],gunmetal)
  b.rod([x+.178,.96,z],[x+.198,.96,z],.043,0xdba637,10)
  b.rod([x+.198,.96,z],[x+.223,.96,z],.027,0x963b33,10)
}

// A net pound across the transom keeps the center of the working deck free.
// Each corner of the diamond mesh follows the folds of the stowed net.
function netBin(b) {
  const z0=3.64, fibreglass=0xc1c7ba, lip=0xd9dacb
  footprint(b,0,z0,2.186,1.004)
  b.box([0,.719,z0],[2.186,.078,1.004],gunmetal)
  for (const side of [-1,1]) {
    b.box([0,.99,z0+side*.48],[2.14,.505,.039],fibreglass)
    b.box([0,1.236,z0+side*.48],[2.2,.047,.059],lip)
    b.box([side*1.069,.99,z0],[.04,.505,1.0],fibreglass)
    b.box([side*1.069,1.236,z0],[.062,.047,.92],lip)
    for (const x of [-1.045,-.516,.516,1.045]) {
      b.box([x,.993,z0+side*.505],[.046,.502,.021],0xacb4ac)
      b.box([x,1.159,z0+side*.517],[.025,.025,.007],gunmetal)
    }
  }

  const netHeight = (x,z) => {
    const r=z-z0
    return 1.34-.101*x*x-.512*r*r+.05*sin(22*r+3*x)+.043*cos(13*x-4*r)+.021*sin(19*x+17*r)
  }
  // Batch the thousands of small facets before handing them to the builder.
  const batches = new Map()
  function facet(color,a,c,d,e) {
    if (!batches.has(color)) batches.set(color,{xyz:[],indices:[]})
    const {xyz,indices}=batches.get(color)
    const n=xyz.length/3
    xyz.push(...a,...c,...d)
    indices.push(n,n+1,n+2)
    if (e) {
      xyz.push(...e)
      indices.push(n,n+2,n+3)
    }
  }
  const point=(x,z)=>[x,netHeight(x,z),z]
  const thread=(a,c)=>{
    // Narrow ribbons on the four triangles of each diamond.
    const [x,y,z]=a, [u,v,w]=c
    const dx=(z-w)*.079, dz=(u-x)*.079
    facet(0x4b8475,[x+dx,y+.006,z+dz],[u+dx,v+.006,w+dz],
      [u-dx,v+.006,w-dz],[x-dx,y+.006,z-dz])
  }
  const nx=24, nz=11
  const yarn=[0x26594e,0x286052,0x2a6257,0x30665b]
  const p=(i,j)=>point((i/nx-.5)*2.107,z0+(j/nz-.5)*.933)
  for (let i=0;i<nx;i++) {
    for (let j=0;j<nz;j++) {
      const corners=[p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j)]
      const center=p(i+.5,j+.5)
      for (let k=0;k<4;k++) {
        const a=corners[k], c=corners[(k+1)%4]
        facet(yarn[(i+j+k)%4],a,c,center)
        thread(a,center)
        if ((k===0 && !i)||(k===1 && j===nz-1)||(k===2 && i===nx-1)||(k===3 && !j)) {
          facet(0x19483e,a,[a[0],.749,a[2]],[c[0],.749,c[2]],c)
        }
      }
    }
  }
  for (const [color,{xyz,indices}] of batches) b.mesh(xyz,indices,color)

  // Polypropylene headline looping across the pile, with corks threaded
  // lengthwise. Both ends disappear into the folds.
  const linePoint=t=>{
    const x=.966*cos(t), z=z0+.307*sin(t)+.04*sin(3*t)
    return [x,netHeight(x,z)+.018,z]
  }
  const rope=[[.77,1.17,z0]]
  for (let i=0;i<=72;i++) rope.push(linePoint(i*PI/36))
  rope.push([.87,1.11,z0-.04])
  b.line(rope,.013,0xc1af85,5)
  for (let i=0;i<12;i++) {
    const angle=(i+.29)*PI/6
    const [x,y,z]=linePoint(angle)
    const [a,h,c]=linePoint(angle-.028), [u,v,w]=linePoint(angle+.028)
    const yaw=Math.atan2(u-a,w-c), pitch=Math.atan2(h-v,Math.hypot(u-a,w-c))
    b.at([x,y,z],[0,yaw,0],()=>{
      b.ball([0,0,0],[.041,.041,.081],i%3 ? 0xcf7a31 : 0xe0bb73,8,5,[pitch,0,0])
    })
  }

  // The larger marker buoy is nestled into a trough in the net. A short
  // doubled line passes through its reinforced moulded eye.
  b.at([-.438,1.436,z0],[0,0,.933],()=>{
    b.ball([0,0,0],[.172,.186,.172],0xdc5425,16,10)
    b.rod([0,.116,0],[0,.182,0],.134,0xdc5425,16,.09)
    b.rod([0,.181,0],[0,.217,0],.091,0x293e51,14,.063)
    b.ball([0,.223,0],[.064,.068,.045],0x263a4c,12,7)
    b.rod([0,.239,-.045],[0,.239,.045],.021,0x191f26,10)
    b.rod([0,.239,-.067],[0,.239,.067],.013,0xbfae86,7)
  })
  for (const side of [-1,1]) {
    b.line([[-.63,1.578,z0+.065*side],[-.665,1.563,z0+.082*side],
      [-.701,1.51,z0+.067*side],[-.727,1.425,z0+.044*side],
      [-.701,1.21,z0+.025*side],[-.634,1.107,z0+.021*side]],.013,0xbfae86,6)
  }
}

export function sjarkgear(b) {
  rails(b)
  hauler(b)
  hold(b)
  warpingDrum(b)
  stowage(b)
  netBin(b)
}
