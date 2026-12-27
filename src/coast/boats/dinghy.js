// A clinker-profile aluminium tender. Each station describes the sheer line
// (z, half beam, y), keel y and the amount of flare at the stem.
const stations = [
  [-2.125,.009,.515, .045,.54],
  [-2.040,.129,.502,-.038,.43],
  [-1.885,.274,.480,-.088,.31],
  [-1.660,.442,.454,-.119,.20],
  [-1.390,.580,.427,-.135,.12],
  [-1.080,.678,.404,-.147,.07],
  [-.720,.750,.384,-.155,.04],
  [-.310,.797,.369,-.160,.01],
  [ .120,.815,.363,-.160,0],
  [ .540,.812,.362,-.155,0],
  [ .960,.792,.366,-.151,0],
  [1.390,.761,.375,-.146,0],
  [1.770,.723,.387,-.139,0],
  [2.125,.683,.397,-.130,0]
]
const alloy = 0xb2bcbe, bright = 0xd5dddb, steel = 0x8e9ca0, shade = 0x667478
const rubber = 0x233035, navy = 0x263e50, trim = 0x466375, ivory = 0xe1dfd0
const sides = [-1,1]

// Profile from keel to gunwale. Narrow steps form the shadow seams between lands.
const lands = [
  [0,0,0x485552], [.47,.082,0x56635f], [.70,.155,0x748184],
  [.79,.256,0x839294], [.832,.356,0x536569], [.847,.351,0xa0adb0],
  [.886,.51,0x657478], [.902,.507,0xb1bdbe], [.935,.67,0x718185],
  [.951,.667,0xb8c3c5], [.978,.81,0xe1dfd0], [.980,.826,navy],
  [.995,.944,0x597381], [.996,.956,alloy], [1,1]
]
function at(z) {
  const i = Math.max(1, stations.findIndex(s=>s[0]>=z))
  const a = stations[i-1], b = stations[i], f = (z-a[0])/(b[0]-a[0])
  return a.map((n,k)=>n+(b[k]-n)*f)
}
function rake(z,v) {
  return z+Math.max(0,-z-1.71)*.51*(1-v)
}
function point([z,w,h,k,flare], [u,v], side) {
  return [side*w*u*(1-flare*(1-v)),k+(h-k)*v,rake(z,v)]
}
function skin(b,side) {
  for (let i=1; i<lands.length; i++) {
    const a=lands[i-1], c=lands[i], pos=[], idx=[]
    stations.forEach((s,j)=>{
      pos.push(...point(s,a,side), ...point(s,c,side))
      if (j) {
        const n=j*2
        idx.push(n-2,n-1,n,n,n-1,n+1)
      }
    })
    b.mesh(pos,side<0?idx.reverse():idx,a[2])
  }
  const edge = stations.map(([z,w,h])=>[side*w,h,z])
  b.line(edge,.018,bright,8)
  b.line(stations.map(([z,w,h])=>[side*(w+.009),h-.018,z]),.009,rubber,6)
  // Thin set-in pinstripe and a small ochre reflector on the blue rubbing band.
  for(const z of [-1.22,1.67]){
    const marker=(d,h)=>{
      const p=point(at(z+d),[.978+(h-.81)*.123,h],side)
      p[0]+=side*.002
      return p
    }
    b.quad(marker(-.048,.852),marker(.048,.852),marker(.048,.904),marker(-.048,.904),0xc08e43)
  }
  for (const end of [stations[0],stations.at(-1)]) {
    const center=point(end,[0,.79],side)
    for (let i=1; i<lands.length; i++) {
      b.tri(center,point(end,lands[i-1],side),point(end,lands[i],side),alloy)
    }
    b.tri(center,point(end,lands.at(-1),side),[0,end[2],end[0]],alloy)
  }
  for (const [x,y,z] of [[.397,.486,-1.66],[.651,.428,1.97]]) {
    const p=side*x
    b.box([p,y-.039,z],[.085,.028,.145],steel,[0,z<0 ? side*.53 : -side*.11,0])
    b.rod([p,y-.028,z],[p,y+.018,z],.018,rubber,10)
    b.rod([p,y+.018,z],[p,y+.026,z],.031,bright,10)
  }
  // Pressed frame ribs and flush sockets for the oars.
  for(const z of [-1.19,-.71,.38,.92,1.84]){
    const path = [6,8,11,14].map(i=>{
      const p=point(at(z),lands[i],side)
      p[0]-=.024*side
      if(i===14) p[0]+=.013*side
      return p
    })
    b.line(path,.015,steel,6)
  }
  b.box([side*.78,.361,.38],[.067,.037,.122],alloy)
  b.rod([side*.776,.375,.38],[side*.776,.39,.38],.024,bright,10)
  b.rod([side*.776,.389,.38],[side*.776,.391,.38],.014,rubber,10)
}

function sole(b) {
  const y=.116
  // Intersect each station with the dry floor, just inside the skin.
  function edge(s) {
    const v=(y-s[3])/(s[2]-s[3])
    const i=lands.findIndex(c=>c[1]>=v)
    const [a,lo]=lands[i-1], [c,hi]=lands[i]
    const [x,,z]=point(s,[a+(c-a)*(v-lo)/(hi-lo),v],1)
    return [Math.max(.003,x-.004),z]
  }
  const widths=stations.map(edge)
  for (let i=1; i<stations.length; i++) {
    const p=(k,x)=>[x*widths[k][0],y,widths[k][1]]
    for (const side of sides) {
      for (const [a,c,col] of [[0,.73,0x8c9b9e],[.73,.94,0x849194],[.94,1,shade]]) {
        b.quad(p(i-1,a*side),p(i,a*side),p(i,c*side),p(i-1,c*side),col)
      }
    }
  }
  // Recessed ends and raised foot braces either side of the seat lockers.
  for(const [a,c,r] of [[-1.319,-.306,.481],[.048,1.157,.605],[1.569,2.124,.557]]){
    for (const d of [a,c]) {
      const dir=d===a?1:-1
      b.box([0,y+.001,d+dir*.042],[r*2,.003,.084],0x7b898b)
      b.box([0,y+.003,d+dir*.016],[r*2,.003,.032],0x606d70)
    }
    for (let j=-5;j<=5;j++){
      const start=a+.056+(a<0 ? .012*j*j : 0)
      b.box([.096*j,y+.004,(start+c-.055)/2],[.019,.009,c-.055-start],0xa1adb0)
    }
  }
  for (const z of [-.89,.73,1.81]){
    b.box([0,y+.017,z],[z<0?1.09:1.16,.019,.042],steel)
  }
}

function thwart(b,z,length,y,w) {
  const a=z-length/2, c=z+length/2
  const p=(d,h,side)=>{
    const [,width,,,flare]=at(d)
    return [side*(h>.2 ? .949-.33*flare : .836-.63*flare)*width,h,d]
  }
  for (const d of [a,c]) {
    b.quad(p(d,.115,-1),p(d,.115,1),p(d,y,1),p(d,y,-1),steel)
    const lip=(h,s)=>{
      const pos=p(d,h,s)
      pos[2]+=Math.sign(d-z)*.002
      return pos
    }
    b.quad(lip(.115,-1),lip(.115,1),lip(.14,1),lip(.14,-1),shade)
    b.rod(p(d,y,-1),p(d,y,1),.011,bright,6)
  }
  for (const s of sides) b.quad(p(a,.115,s),p(c,.115,s),p(c,y,s),p(a,y,s),steel)
  b.quad(p(a,y,-1),p(a,y,1),p(c,y,1),p(c,y,-1),alloy)
  b.box([0,y+.007,z],[w+.018,.014,length-.034],rubber)
  b.box([0,y+.017,z],[w,.015,length-.049],navy)
  for (let i=-2;i<=2;i++) b.box([0,y+.025,z+i*.046],[w-.078,.002,.008],0x324b5e)
  for (const s of sides) {
    b.box([s*w*.31,y+.018,a+.018],[.068,.015,.031],steel)
    b.rod([s*w*.31-.035,y+.026,a+.017],[s*w*.31+.035,y+.026,a+.017],.006,bright,6)
    for (const d of [a+.05,c-.05]) {
      const x=p(d,y,s)[0]-.025*s
      b.rod([x,y,d],[x,y+.004,d],.009,shade,6)
    }
  }
  b.box([0,y-.006,c-.005],[.058,.067,.024],rubber)
  b.box([0,y-.003,c+.008],[.035,.035,.007],alloy)
}

function oar(b,side) {
  // A pair of resting oars with collars and lightly cupped moulded blades.
  b.at([side*.423,.348,0],[0,-side*.038,0],()=>{
    b.rod([0,0,-1.107],[0,0,.922],.022,bright,10,.018)
    for(const [a,c,r,col] of [[-1.136,-.96,.024,rubber],[-.49,-.23,.026,trim],
        [-.27,-.244,.038,rubber],[.81,.963,.023,navy]]) {
      b.rod([0,0,a],[0,0,c],r,col,9)
    }
    const blade=[[.865,.023],[.944,.043],[1.116,.068],[1.351,.075],[1.392,.058]]
    for(const s of sides) {
      for(let i=1;i<blade.length;i++){
        const p=(k,t)=>[blade[k][1]*s*t,-.019+.017*t*t,blade[k][0]]
        for (const t of [0,.5]) {
          b.quad(p(i-1,t),p(i,t),p(i,t+.5),p(i-1,t+.5),navy)
        }
      }
    }
    b.rod([0,0,.916],[0,-.013,1.245],.022,trim,8,.006)
  })
}

function fender(b,z) {
  const [,w,y]=at(z), x=-w-.058
  b.line([[-w+.015,y-.04,z],[-w+.022,y+.014,z],[-w-.017,y+.023,z],[x,y-.04,z]],.006,ivory)
  b.rod([x,y-.069,z],[x,y-.029,z],.026,navy,8,.015)
  b.rod([x,y-.24,z],[x,y-.064,z],.053,ivory,10)
  for (const h of [-.24,-.064]) b.ball([x,y+h,z],[.053,.038,.053],ivory,10,6)
  b.rod([x,y-.297,z],[x,y-.272,z],.018,navy,8,.026)
}

// Lofts around the vertical axis. Rounded rectangular sections on the
// cowling, narrower elliptical sections for the lower leg and splash plate.
function loft(b,rows,power=1,n=16) {
  const ring=([y,x,z,d])=>Array.from({length:n},(_,i)=>{
    const phi=i*2*Math.PI/n
    const f=a=>Math.sign(a)*Math.abs(a)**power
    return [f(Math.cos(phi))*x,y,z+f(Math.sin(phi))*d]
  })
  for(let i=1;i<rows.length;i++){
    const a=ring(rows[i-1]), c=ring(rows[i]), pos=[], idx=[]
    for(let j=0;j<n;j++){
      const k=2*j, l=(k+2)%(2*n)
      pos.push(...a[j],...c[j])
      idx.push(k,k+1,l,l,k+1,l+1)
      if(i===1)b.tri(a[j],a[l/2],[0,rows[0][0],rows[0][2]],rows[0][4])
      if(i===rows.length-1)b.tri(c[j],c[l/2],[0,rows[i][0],rows[i][2]],rows[i-1][4])
    }
    b.mesh(pos,idx,rows[i-1][4])
  }
}

function outboard(b) {
  // Laminated transom pad, twin clamping screws and pivot.
  b.box([0,.323,2.119],[.414,.164,.047],0x796350)
  b.box([0,.339,2.144],[.311,.121,.015],rubber)
  for(const s of sides){
    b.box([s*.091,.405,2.146],[.045,.034,.152],shade)
    b.box([s*.091,.356,2.087],[.039,.107,.034],shade)
    b.rod([s*.091,.341,2.007],[s*.091,.341,2.1],.011,bright,7)
    b.rod([s*.091,.306,2.018],[s*.091,.376,2.018],.009,rubber,7)
    b.box([s*.091,.316,2.193],[.044,.189,.085],shade)
  }
  b.rod([-.119,.331,2.214],[.119,.331,2.214],.036,alloy,10)
  b.box([0,.283,2.223],[.121,.127,.146],0x404b53)
  loft(b,[
    [.393,.096,2.317,.113,rubber],[.446,.14,2.319,.186,0x39444d],
    [.489,.152,2.321,.21,0x171e24],[.501,.155,2.321,.21,0x35424c],
    [.554,.16,2.32,.217,0x52697a],[.57,.16,2.32,.217,0xa6b5ba],
    [.578,.16,2.32,.217,0x283741],[.636,.155,2.322,.21,0x34434d],
    [.678,.134,2.33,.187,0x47555f],[.699,.098,2.33,.149]
  ],.61,20)
  b.rod([0,.696,2.382],[0,.721,2.382],.044,rubber,12)
  b.rod([0,.719,2.382],[0,.735,2.382],.017,shade,8)
  b.box([0,.592,2.1],[.088,.038,.025],rubber)
  b.box([0,.595,2.078],[.069,.019,.024],0x973f31)
  for (let i=0;i<3;i++) b.box([0,.593+.014*i,2.532],[.113,.008,.012],0x141e24)
  for(const s of sides){
    // Air vents and narrow enamel flash on the cowling.
    b.box([s*.156,.606,2.351],[.006,.04,.092],rubber)
    for(let j=-1;j<=1;j++) b.box([s*.16,.606+j*.011,2.351],[.005,.004,.075],shade)
    b.box([s*.16,.56,2.311],[.004,.013,.143],0x933e32)
  }
  // Tiller and throttle grip.
  b.rod([-.105,.457,2.245],[-.22,.49,1.842],.032,shade,9,.021)
  b.rod([-.22,.49,1.842],[-.259,.501,1.69],.026,rubber,10)
  b.rod([-.219,.49,1.843],[-.222,.491,1.831],.028,0x9b4b32,10)
  loft(b,[
    [-.317,.027,2.341,.082,0x434e56],[-.235,.034,2.327,.096,0x33424c],
    [.097,.054,2.31,.086,0x48545d],[.327,.066,2.309,.099,0x36424e],
    [.412,.095,2.313,.12]
  ])
  loft(b,[[-.236,.082,2.37,.16,0x56616c],[-.224,.082,2.37,.16]])
  b.ball([0,-.34,2.327],[.041,.046,.16],0x414f5a,12,8)
  b.quad([0,-.35,2.29],[0,-.35,2.399],[0,-.493,2.421],[0,-.496,2.39],0x455460)
  b.rod([0,-.34,2.421],[0,-.34,2.537],.035,shade,10,.024)
  b.rod([0,-.34,2.537],[0,-.34,2.554],.018,alloy,7)
  for(let i=0;i<3;i++){
    b.at([0,-.34,2.495],[0,0,i*2*Math.PI/3],()=>{
      const sections=[[.019,.014,-.007],[.052,.031,0],[.085,.032,.009],[.106,.018,.015],[.11,.003,.018]]
      for(let k=1;k<sections.length;k++){
        const p=(j,s)=>{
          const [h,w,x]=sections[j]
          return [x+s*w,h,s*w*(.93-h*4)]
        }
        b.quad(p(k-1,-1),p(k-1,1),p(k,1),p(k,-1),0x869498)
      }
    })
  }
}

function gear(b) {
  const red = 0xb45133
  // Open plastic bailer in the footwell, with a moulded bridge handle.
  b.at([-.21,.124,.431],[0,-.4,0],()=>{
    b.box([0,.004,0],[.103,.008,.168],0x98432d)
    for (const s of sides) {
      b.box([s*.054,.044,0],[.007,.087,.18],red)
      b.box([0,.044,s*.087],[.11,.087,.006],red)
    }
    b.box([0,.091,-.041],[.117,.011,.025],0xd97646)
    b.box([0,.087,.089],[.117,.006,.008],0xd97646)
  })
  // Coiled spare painter with a tipped end.
  const turns=[]
  for (let i=0;i<=92;i++){
    const a=i*Math.PI/10, r=.047+i*.00077
    turns.push([.143+1.3*r*Math.cos(a),.131+.002*Math.sin(a*3),.428+r*Math.sin(a)])
  }
  turns.push([.055,.131,.561],[.118,.132,.596],[.224,.131,.608])
  b.line(turns,.007,0xc8ba91,5)
  b.rod(turns.at(-1),[.251,.133,.612],.008,navy,6)
}

function transom(b) {
  // Corner gussets, anode and drain on the stern.
  for (const s of sides) {
    b.quad([s*.54,.124,1.895],[s*.54,.124,2.119],[s*.54,.349,2.119],[s*.54,.189,1.895],alloy)
    b.box([s*.543,.124,2.005],[.037,.019,.226],steel)
    b.box([s*.543,.241,2.115],[.037,.226,.022],steel)
    for (const z of [1.932,2.057]) {
      b.rod([s*.548,.131,z],[s*.548,.141,z],.011,shade,6)
    }
    b.rod([s*.542,.17,2.094],[s*.542,.17,2.134],.01,shade,6)
    b.rod([s*.542,.305,2.094],[s*.542,.305,2.134],.01,shade,6)
  }
  b.box([.271,-.047,2.137],[.109,.043,.027],0x8a918b)
  b.rod([-.234,.125,2.123],[-.234,.125,2.135],.024,steel,12)
  b.rod([-.234,.125,2.129],[-.234,.125,2.136],.015,rubber,10)
}

export function dinghy(b) {
  sides.forEach(s=>skin(b,s))
  b.line(stations.map(([z,,,k])=>[0,k,rake(z,0)]),.021,0x5f6d69,8)
  b.rod([0,.045,rake(-2.125,0)],[0,.516,-2.125],.019,alloy)
  b.tri([0,.514,-2.125],[-.239,.479,-1.91],[.239,.479,-1.91],bright)
  b.rod([-.241,.479,-1.91],[.241,.479,-1.91],.012,alloy)
  b.rod([-.685,.397,2.125],[.685,.397,2.125],.018,bright)
  sole(b)
  thwart(b,-1.51,.382,.337,.616)
  thwart(b,-.129,.354,.303,1.279)
  thwart(b,1.363,.411,.303,1.211)
  sides.forEach(s=>oar(b,s))
  fender(b,-.917)
  fender(b,1.12)
  gear(b)
  transom(b)
  outboard(b)
}
