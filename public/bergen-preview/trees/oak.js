// Mature open-grown oak. Short internodes at old forks break up the long sweeps.
export function grow({branch, spray, random}) {
  const between = (a,b) => a + (b-a)*random()
  const turn = between(0, Math.PI*2)
  const offset = ([x,y,z], a, r, h, side=0) => [
    x+r*Math.cos(a)-side*Math.sin(a), y+h, z+r*Math.sin(a)+side*Math.cos(a)
  ]
  const mix = (p,q,t) => p.slice(0,3).map((v,i) => v+(q[i]-v)*t)
  const stem = [
    [0,-.38,0,.59], [0,.05,0,.52], [.02,.36,.01,.413],
    [.06,.87,.015,.352], [.075,1.65,-.035,.324], [.03,2.4,-.09,.317],
    [-.055,2.95,-.08,.333], [-.08,3.28,-.055,.352], [.04,3.7,.02,.289],
    [.22,4.16,.015,.275], [.235,4.67,-.12,.258], [.135,5.18,-.205,.223],
    [-.12,5.61,-.19,.204], [-.23,6.15,.02,.179], [-.18,6.61,.21,.161],
    [.01,7.07,.255,.135], [.14,7.49,.16,.109], [.1,7.97,.015,.089],
    [-.05,8.37,-.075,.065], [-.12,8.76,-.024,.049], [-.09,8.83,.01,.004]
  ]
  branch(stem,20,.92)

  // Buried ends and unequal fins merging gradually into the bole.
  for (let i=0; i<7; i++) {
    const a = turn+i*.898+between(-.21,.21)
    const reach = between(.76,1.42), w = between(.15,.229), bend = between(-.24,.24)
    const root = (d,h,r,s=0) => [...offset(stem[1],a,d,h,s),r]
    const path = [
      root(.18,between(.72,1.52),w*.54), root(.28,.47,w*.79),
      root(.39,.21,w), root(.54,.025,w*.95,bend*.24),
      root(.52+reach*.32,-.063,w*.69,bend), root(.53+reach*.54,-.109,w*.49,bend*.73),
      root(.66+reach*.65,-.31,.014,bend*.6)
    ]
    branch(path,9,.82)
    if (i%2) branch([path[3],root(.73,-.035,.092,-bend),root(1.03,-.16,.031,-bend*2)],6,.78)
  }

  function leaves(p, a, tilt, size) {
    const light = .59 + (p[1]-3)*.047 + Math.hypot(p[0],p[2])*.058
    const length = between(.71,1.16)*size
    const end = offset(p,a,length*Math.cos(tilt),length*Math.sin(tilt))
    spray(p.slice(0,3),end,length*between(.81,1.21),
      Math.min(1.35, light*between(.84,1.14)),between(-1.51,1.51))
  }

  // Old pruning wounds with a few epicormic shoots below the first fork.
  for (const i of [5,8,12]) {
    const a = turn+i*2.4, p = stem[i], q = offset(p,a,p[3]+.11,.19)
    branch([[...p.slice(0,3),.108],[...q,.078],[...offset(q,a,.044,.035),.004]],9,.78)
    const tip = offset(q,a,.16,.29)
    branch([[...q,.018],[...tip,.004]],4,.88)
    for (let k=0;k<4;k++) leaves(mix(q,tip,k/3),a+between(-1,1),between(.04,1.3),.39)
  }

  // Fork heights, radial reach and rise vary independently. The lower limbs
  // flatten under their weight and carry upright reiterations along their backs.
  const limbs = [
    [7,2.36,4.48,.181],[8,2.19,4.94,.166],[9,2.28,5.62,.152],
    [10,2.14,6.33,.138],[11,2.3,6.93,.133],[12,2.12,7.54,.123],
    [13,1.97,8.18,.117],[15,1.85,8.91,.103],[16,1.46,9.64,.088],
    [18,1.13,10.09,.074],[19,.54,10.53,.055]
  ]
  for (const [i,[index,reach,height,r]] of limbs.entries()) {
    const a = turn+i*2.4+between(-.25,.25)
    const base = stem[index].slice(0,3)
    const end = offset([0,0,0],a,reach+between(-.1,.1),height+between(-.14,.14))
    const crook = between(-.49,.49)
    const limb = [0,.13,.27,.39,.56,.72,.86,1].map((t,j) => {
      const swing = Math.sin(t*Math.PI)
      const p = offset(mix(base,end,t),a,-.12*swing,
        swing*(.25-i*.046+between(-.15,.15)), swing*(crook+between(-.16,.16)))
      return [...p,r*[1.03,.98,.89,.81,.7,.54,.36,.12][j]]
    })
    branch(limb,i<7?10:8,between(.85,1.01))
    const hand = random()<.5 ? -1 : 1
    for (let j=0;j<4;j++) {
      const start = limb[[2,4,5,7][j]]
      const heading = a+hand*[1.44,-1.12,.94,-.22][j]+between(-.29,.29)
      const upper = i>=8
      const length = [1.38,1.27,1.09,.59][j]*between(.83,1.13)
      const rise = (upper ? .38 : [.99,.55,.47,.26][j])+between(-.32,.39)
      const wood = [0,.19,.41,.59,.81,1].map((t,k) => [
        ...offset(start,heading,length*t,t*rise+(k&&k<5?between(-.12,.11):0),
          k?between(-.13,.13):0),
        r*[.46,.39,.31,.24][j]*(1-.88*t)
      ])
      branch(wood,6,between(.87,1.08))
      for (let k=0;k<5;k++) {
        const origin = wood[k+1]
        const dir = heading+hand*[1.8,-1.43,1.02,-.81,.13][k]+between(-.44,.44)
        const dist = between(.4,.88)
        const lift = between(-.34,.85)+(k===0?.37:0)
        const target = offset(origin,dir,dist,lift)
        // Leave room for the final leaf sprays along the crown shoulder.
        const radius = Math.hypot(target[0],target[2])
        const limit = 3.36-.16*Math.max(0,target[1]-8)**2+between(-.11,.14)
        if (radius>limit) {
          target[0] *= limit/radius
          target[2] *= limit/radius
        }
        target[1] = Math.min(target[1],11.16)
        const twig = [0,.33,.56,.8,1].map((t,n) => [
          ...offset(mix(origin,target,t),dir,0,n&&n<4?between(-.08,.03):0,
            n&&n<4?between(-.09,.09):0),
          (.012+r*.056)*(1-.86*t)
        ])
        branch(twig,4,1.02)
        for (let n=1;n<=4;n++) {
          const pitch = n===4 ? between(.28,1.34) : between(-.85,.94)
          leaves(twig[n],dir+[0,1.68,-1.37,.81,0][n]+between(-.6,.6),pitch,between(.83,1.06))
        }
        if (k!==0 && random()<.67) leaves(twig[3],dir-.68,between(.82,1.55),.84)
      }
    }
  }
}
