import * as T from '../../vendor/three/three.module.js'

export const ids = ['minke', 'porpoise', 'orca', 'harbour-seal']

// Transverse sections in thousandths of adult length. Each record gives
// distance from snout, back, belly, half breadth and the edge of the bib.
const sections = {
  minke: [
    [0,1,-3,2,-1],[5,6,-10,9,0],[16,9,-16,16,-1],[40,13,-22,24,-3],
    [75,16,-32,33,-5],[113,22,-40,43,-8],[150,32,-48,53,-12],
    [181,47,-53,60,-16],[198,54,-56,63,-18],[217,57,-59,66,-20],
    [245,64,-63,69,-23],[280,70,-67,72,-29],[325,74,-71,74,-35],
    [375,75,-73,75,-40],[434,73,-72,73,-41],[502,68,-66,66,-42],
    [562,62,-56,56,-36],[627,55,-44,44,-29],[676,50,-36,34,-23],
    [711,46,-31,29,-19],[747,42,-26,24,-16],[789,36,-21,18,-14],
    [831,30,-17,13,-13],[875,23,-13,10,-11],[901,18,-11,11,-9],
    [923,11,-9,15,-7],[938,5,-6,13,-5],[944,0,-3,2,-2]
  ],
  orca: [
    [0,-3,-9,5,-6],[4,5,-18,17,-6],[10,16,-26,27,-6],[25,39,-37,40,-8],
    [45,55,-45,51,-9],[76,67,-52,61,-10],[110,74,-60,70,-10],
    [148,79,-68,77,-10],[180,82,-74,82,-15],[210,85,-78,85,-30],
    [239,89,-85,87,-56],[272,93,-90,90,-74],[313,97,-95,93,-86],
    [370,99,-99,94,-89],[429,98,-99,93,-89],[475,95,-96,90,-86],
    [531,90,-89,82,-72],[580,82,-78,74,-61],[617,75,-65,63,-52],
    [657,68,-53,53,-33],[693,61,-42,43,-25],[732,54,-33,34,-22],
    [783,45,-23,24,-19],[835,36,-18,17,-16],[881,25,-14,14,-13],
    [910,17,-11,16,-10],[934,9,-8,24,-7],[949,0,-3,3,-2]
  ],
  porpoise: [
    [0,4,-7,6,-3],[7,15,-15,16,-3],[17,21,-23,23,-3],[29,32,-29,30,-4],
    [50,43,-38,39,-7],[78,54,-47,49,-13],[115,64,-57,58,-18],
    [164,73,-66,66,-25],[205,79,-72,71,-34],[240,84,-83,79,-40],
    [284,89,-89,84,-38],[340,93,-94,87,-36],[398,93,-94,87,-33],
    [462,89,-90,83,-29],[529,83,-84,77,-26],[585,74,-76,69,-22],
    [639,65,-63,57,-20],[703,53,-46,43,-20],[758,43,-35,30,-18],
    [812,34,-27,21,-18],[856,27,-20,15,-15],[893,20,-16,14,-13],
    [916,15,-12,17,-10],[935,8,-8,21,-7],[946,0,-3,2,-2]
  ],
  'harbour-seal': [
    [0,18,7,9,11],[5,28,0,22,10],[13,33,-7,30,9],[24,37,-15,35,8],
    [35,44,-20,39,8],[43,55,-23,41,7],[57,69,-28,46,6],[73,77,-32,50,5],
    [91,81,-35,54,4],[111,81,-37,56,3],[129,78,-40,57,2],[151,71,-43,55,0],
    [173,69,-49,59,-2],[202,71,-55,65,-4],[244,76,-66,74,-6],[288,81,-77,82,-9],
    [338,86,-85,88,-12],[402,93,-92,95,-16],[473,94,-95,96,-22],
    [540,92,-92,92,-23],[610,86,-84,87,-22],[670,77,-70,75,-20],
    [727,60,-54,61,-17],[768,44,-43,51,-15],[803,30,-31,42,-12],
    [835,18,-20,30,-8],[854,9,-11,17,-6],[870,0,-3,3,-2]
  ]
}

const {sin, cos, PI, exp, acos, floor} = Math
const sat = t => Math.max(0, Math.min(t,1))
const mix = (a,b,t) => a+(b-a)*t
const bell = x => exp(-x*x)
const rgb = hex => new T.Color(hex)
const v = (x,y,z) => new T.Vector3(x,y,z)
const hash = (a,b) => {const r = sin(171*a + 43*b)*43758.54; return r-floor(r)}
const ease = t => sat(t)**2*(3-2*sat(t))
function noise(x,y){
  const i=floor(x), j=floor(y), f=ease(x-i), g=ease(y-j)
  return 2*mix(
    mix(hash(i,j),hash(i+1,j),f),
    mix(hash(i,j+1),hash(i+1,j+1),f),g
  )-1
}

// The workshop models use extra control sections for the lips, chin,
// melon, and the sweep of the seal's short muzzle into its forehead.
function portraitSections(id){
  const profile=sections[id]
  switch(id){
    case 'porpoise': return [
      [0,-3.9,-4.4,.42,-4.1],[.6,1,-8,6,-4],[2,4,-11,10.5,-4],
      [5,5.5,-15,16.7,-4],[9,7.3,-18.4,21.4,-4.3],[14,12.4,-22.4,25,-4.7],
      [23,25,-28,30.4,-5.3],[38,40,-35.7,37,-6.3],[57,51,-42,44,-8.6],
      [78,58,-49,51,-12],[96,62,-55,56,-15],[126,68,-62,63,-21],
      ...profile.filter(p=>p[0]>126)
    ]
    case 'harbour-seal': return [
      [0,14,13,.8,13.5],[1,23,10,9,13],[3,26,4,17,12],
      [6,29,-3.5,23,10],[11,31,-8.5,29,9],[17,34,-12.7,34,8],
      [27,37,-17.2,38.4,7],[35,45,-20,40,7],[46,59,-23,42.4,6],
      ...profile.filter(p=>p[0]>46)
    ]
    case 'orca': return [
      [0,-5,-6,.7,-5.5],[.6,-.5,-10,7,-5],[2,4,-14,12,-5],
      [4,5,-18,17,-5.5],...profile.slice(2)
    ]
    default: return [[0,.25,-.6,.5,-.1],[1,1.7,-4.1,3.4,0],[4,4.7,-9,7.4,0],[10,7.2,-14,12,0],[23,9.8,-18,17.2,-1],...profile.slice(3)]
  }
}

// Hermite interpolation used for curved anatomical outlines. Limit the
// derivative to keep a thin fluke tip and avoid crossing its two edges.
function loft(path,steps){
  const samples=[]
  const tangent=(a,b,c)=>{
    const d=b-a,e=c-b
    return d*e<=0 ? 0 : 2*d*e/(d+e)
  }
  for(let i=0;i<path.length-1;i++){
    const b=path[i], c=path[i+1], a=path[i-1], d=path[i+2]
    for(let s=0;s<steps;s++){
      const t=s/steps
      samples.push(b.map((x,k)=>{
        const y=c[k], p=a?tangent(a[k],x,y):y-x, q=d?tangent(x,y,d[k]):y-x
        return mix(x,y,ease(t))+t*(1-t)*((1-t)*p-t*q)
      }))
    }
  }
  samples.push(path[path.length-1])
  return samples
}

export function build(id, detail='high') {
  if(!ids.includes(id)) throw new RangeError('Unknown mammal '+id)
  const minke = id==='minke', seal = id==='harbour-seal', orca = id==='orca'
  const master=detail==='master', porpoise=id==='porpoise'
  const size = minke ? 8.1 : orca ? 6.8 : seal ? 1.58 : 1.54
  const high = detail==='high', low = detail==='low'
  const budget = (l,m,h) => low ? l : high ? h : m
  const pts = [], colors = [], triangles = [], joins=[]
  function put(p,c){
    pts.push(p.x,p.y,p.z)
    colors.push(sat(c.r),sat(c.g),sat(c.b))
    return pts.length/3-1
  }
  function bridge(a,b){
    if(!a) return
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length
      triangles.push(a[j],b[j],b[k],a[j],b[k],a[k])
    }
  }
  function cap(row,reverse){
    for(let i=2; i<row.length;i++)
      triangles.push(row[0],row[i-Number(!reverse)],row[i-Number(reverse)])
  }

  const midnight = rgb(0x0b1116), bone = rgb(0xe8e7d8), frost = rgb(0xc7d4d3)
  const back = rgb(minke?0x242a33:orca?0x10151d:seal?0x4b4541:0x232831)
  const flank = rgb(minke?0x7f8c95:orca?0x1d222a:seal?0x9b907c:0x878e91)
  const belly = rgb(orca?0xf5f4e6:seal?0xc8bda4:0xe1e4dd)
  const [eyeU,eyeY,eyeR] = minke?[217,-6,3.75]:orca?[122,1.3,4.4]:
    seal?[46,36,10.8]:[97,4.9,6.3]
  const [rootU,rootY]=minke?[286,-27]:orca?[242,-43]:seal?[302,-28]:[224,-36]
  const sable=rgb(0x4a4543), sand=rgb(0xc2b296), shale=rgb(0x322e2b)
  const pewter=rgb(0x818586), slate=rgb(0x49545e)

  function fur(u,y,t,side){
    const a=t*PI
    const size=(master?8:13)+(master?10:14)*ease((u-55)/180)
    const x=(u-50)/size, z=a*side*((master?4.5:2.8)+.47*ease((u-120)/164))
    const i=x+.27*noise(u/14,side*15*t), j=z+.28*noise(u/24,side*19*t)
    const fleck=noise(.28*u,t*96*side), grain=hash(u*5,side*a)-.5
    let d=3, seed=0
    for(let p=floor(i)-1;p<=floor(i)+1;p++) for(let q=floor(j)-1;q<=floor(j)+1;q++){
      const k=hash(p+12,q+6)
      const dist=Math.hypot((i-p-hash(p,q))*1.1,j-q-hash(q,p+9))/(.19+.41*k)
      if(dist<d){d=dist;seed=k}
    }
    // Dark wet crown, a lighter-speckled nape and a broken seam of
    // dark brown flecks along the flanks. Only a few have a pale rim.
    const mask=ease((u-38)/68)*(.97-.39*ease((t-.61)/.36))
    const pale=seed>.81&&t<.37
    const spot=ease((1.19-d+.34*fleck+.22*grain)/.68)
    const halo=bell((d-1.05+.19*fleck)/.24)
    const c=sable.clone().lerp(flank,ease(.04+t*1.37)).lerp(sand,.77*ease((t-.42)*2.1))
    c.lerp(pale?shale:sand,.28*mask*halo)
      .lerp(pale?sand:shale,.88*mask*spot)
      .lerp(sable,.78*ease((151-u)/106))
      .lerp(flank,.61*bell((u-51)/45)*bell((y-13)/15))
      .lerp(shale,.89*bell((u-eyeU)/25)*bell((y-eyeY)/15))
    const tear=bell((u-64)/21)*bell((y-22-.16*(u-58))/4.7)
    const crease=bell((u-148-14*cos(a)-5*sin(3*a))/4.7)
    return c.multiplyScalar(1-.35*tear-.41*crease+.18*fleck+.34*grain+.19*noise(u/29,t*23*side))
  }

  // Follow the orca's separate white patches with the cross-section grid.
  // A pair of curves for each patch keeps both margins crisp at grazing angles.
  function eyeMark(u,side){
    const q=(u-182-side*1.3)/51
    const center=23+.16*(u-181)+side*.72+1.6*bell((q+.39)/.46)
    const height=Math.sqrt(Math.max(.002,1-q*q))*(17.5-2.2*q-.8*side)
    return [center,height,Math.abs(q)]
  }
  function flankMark(u,side){
    const q=(u-685-side*1.2)/88
    const center=-22+37*q+10*(1-q*q)+side*.8
    const height=Math.sqrt(Math.max(.002,1-q*q))*(24.7+5.5*q)
    return [center,height,Math.abs(q)]
  }
  function bibLine(u,y){
    if(!orca) return y
    // A small black indentation under the eye, then a high white cheek.
    return y+4.8*bell((u-153)/34)-1.85*bell((u-111)/7)+2.7*bell((u-603)/35)
  }

  function hide(u,y,a,side,waterline,pleat){
    const t=a/PI
    if(seal) return fur(u,y,t,side)
    const cloud=noise(u/39,side*a*3.7), mottling=noise(u/15,side*a*11)
    const fine=hash(u*4,side*a)-.5
    const nearRoot=bell((u-rootU)/50)*bell((y-rootY)/19)
    const eyeShadow=bell((u-eyeU)/(eyeR*2.35))*bell((y-eyeY)/(eyeR*1.5))
    const drift=1.2*cloud+.36*mottling
    const pale=belly.clone().lerp(frost,.5*ease((.94-t)*2.8))
    let color
    if(porpoise){
      // The dark cape descends onto the tail stock. A smoky line runs
      // from the mouth, through the eye and into each flipper insertion.
      const cap=.29+.293*ease((u-280)/223)+.102*ease((u-593)/258)
      const sideBand=ease((t-cap+.037*cloud+.024*mottling+.017*fine)/.11)
      const blaze=ease((waterline-y+7+drift)/20)
      const stripeY=1-.267*(u-86)-.00029*(u-132)**2
      const stripe=bell((y-stripeY)/(2.8+3*ease((u-115)/75)))*ease((u-70)/30)*ease((252-u)/34)
      const mask=bell((y-3+.058*(u-95))/12)*bell((u-89)/36)
      const chin=bell((y+7)/15)*ease((16-u+drift)/13)
      const muzzle=bell((y+6.1+.02*u)/5.5)*ease((85-u)/26)
      color=back.clone().lerp(pewter,.85*sideBand).lerp(pale,blaze)
      color.lerp(slate,.34*bell((u-550)/188)*bell((t-.37)/.11))
        .lerp(back,sat(.78*stripe+.68*mask+.76*nearRoot+.67*muzzle+chin))
        .lerp(midnight,.7*chin)
    } else if(minke){
      const blaze=bell((u-364+258*t+7*cloud)/51)*bell((t-.28)/.23)
      const sweep=bell((t-.49+.142*sin((u-411)/111)+.013*cloud)/.083)*bell((u-582)/205)
      const lip=waterline-y
      const jaw=ease((232-u)/56)
      const rail=ease((lip-3)/5)*ease((12+.056*u-lip)/6)*jaw
      color=back.clone().lerp(flank,sat(.71*blaze+.82*sweep+.47*ease((t-.25)/.39)))
      color.lerp(slate,.58*rail).lerp(pale,ease((lip+2+drift-jaw*(11+.037*u))/7))
      color.lerp(midnight,.34*bell((lip+4.7)/2.6)*jaw)
      color.multiplyScalar(1-.23*pleat)
    } else {
      const arc=bell((t-.193)/.094)
      const front=515+37*arc+side*3
      const rear=687-303*t+12*arc+side*4
      const saddle=master
        ?ease((u-front+drift*3)/25)*ease((rear-u+3*drift)/30)*ease((.398-t)/.102)
        :ease((u-494-25*arc)/65)*ease((698-290*t-u)/55)*ease((.402-t)/.146)
      const [cy,ey,ex]=eyeMark(u,side), [py,ph,px]=flankMark(u,side)
      const patch=(master?ease((1.007-ex)*65):ease((.99-ex)*15))*ease((ey+.65-Math.abs(y-cy)) / 1.35)
      const prong=ease((1.006-px)*92)*ease((ph+1-Math.abs(y-py)) / 2)
      const bib=ease((bibLine(u,waterline)-y+1.19+.19*drift)/2.38)*ease((839-u)/86)
      color=back.clone().lerp(flank,.52*t).lerp(pewter,.97*saddle)
      color.lerp(pale,Math.max(patch,prong,bib))
    }
    color.lerp(midnight,.45*eyeShadow)
    // Fine, healed parallel abrasions left on the flanks.
    const scratch=(x,h,width,slope)=>{
      const q=y-h-slope*(u-x)-.002*(u-x)**2
      return bell((u-x)/width)*(bell(q/1.13)+.8*bell((q-4.6)/1.24)+.49*bell((q+5)/1.03))
    }
    const scuffs=porpoise ? (side>0?scratch(391,24,21,-.44):scratch(574,17,32,.26)) :
      minke ? (side>0?scratch(276,7,17,-.34)+scratch(703,6,28,.19):scratch(517,14,32,-.86)) :
      (side>0?scratch(388,22,30,-.56)+scratch(672,7,21,.32):scratch(536,16,26,.35)+scratch(740,6,17,-.45))
    color.lerp(pewter,.083*scuffs)
    return color.multiplyScalar(1+.052*cloud+.047*mottling+.061*fine-.12*nearRoot)
  }
  function skin(u,y,a,side,ventral){
    const t=a/PI
    if(seal){
      // Irregular flecks and ocelli, smaller on the head and washed out below.
      const scale = u<158 ? 13 : 21
      const i=u/scale, j=a*(u<158?46:74)/scale
      let d=2, shade=1
      for(let x=floor(i)-1;x<=floor(i)+1;x++) for(let z=floor(j)-1;z<=floor(j)+1;z++){
        const r=hash(x,z*side+19)
        const q=Math.hypot(i-x-hash(x+5,z), j-z-hash(x,z+8))/(.19+.30*r)
        if(q<d){d=q; shade=r}
      }
      const base=back.clone().lerp(flank,sat((t-.06)*1.5)).lerp(belly,sat((t-.43)*2.4))
      base.lerp(rgb(0xcdbda2),sat((65-u)/34)*sat((t-.28)*3))
      base.lerp(rgb(0x403b33),.75*bell((u-55)/24)*bell((y-34)/19))
      const spots=sat((1-d)*3)*sat(1.65-t*1.7)*sat((u-70)/100)
      return base.lerp(shade>.68?bone:midnight,spots*(shade>.68?.57:.83))
        .multiplyScalar(.77+.4*hash(u,side*a))
    }
    if(orca){
      // Pale saddle with a swept-back inner edge.
      const saddle=sat(1.45-((u-615+85*t)/86)**2-((t-.22)/.15)**2)
      return ventral ? belly : back.clone().lerp(flank,t).lerp(rgb(0x97a5aa),saddle*.79)
    }
    if(ventral) return belly.clone().lerp(frost,sat((.88-t)*3))
    let g = sat((t-.18)*1.9)
    if(minke){
      const chevron = bell((u-350+230*t)/59) * bell((t-.3)/.21)
      const swash = bell((t-.48+.14*sin((u-390)/131))/.091) * bell((u-577)/195)
      g = sat(.52*g+.72*chevron+.86*swash-.25*bell((u-238)/82))
    } else {
      g = sat(g + .45*bell((u-475)/220)*bell((t-.42)/.12)
        -.65*bell((y+1+.21*(u-110))/8)*bell((u-187)/105))
    }
    return back.clone().lerp(flank,g).multiplyScalar(.95+.1*hash(u,a*side))
  }

  const close=master||high
  let stations = close ? portraitSections(id) : sections[id]
  if(low) stations=stations.filter((s,i)=>!i||i%2===1||i===stations.length-1)
  else if(high || seal || master) {
    stations=stations.flatMap((s,i,A)=>{
      if(!i) return [s]
      const prev=A[i-1]
      const gap=s[0]<80 ? (seal?.87:1.45) : s[0]<255 ? (orca?1.86:2.72) : s[0]<790 ? (seal?2.69:orca?3.86:4.42) : 5.3
      const marked=orca&&(s[0]>104&&prev[0]<248||s[0]>567&&prev[0]<780)
      const n=Math.ceil((s[0]-prev[0])/(master?gap:budget(100,70,seal?12:marked?8:24)))
      // Smooth between unevenly spaced stations, with the gradient
      // limited to zero at peaks to avoid overshooting the silhouette.
      return Array.from({length:n},(_,k)=>s.map((x,j)=>{
        if(k===n-1) return x
        const run=s[0]-prev[0], t=(k+1)/n
        const slope=(x-prev[j])/run
        const grad=(a,b)=>{
          if(!a||!b) return slope
          const other=(b[j]-a[j])/(b[0]-a[0])
          return slope*other<=0 ? 0 : 2*slope*other/(slope+other)
        }
        return mix(prev[j],x,t*t*(3-2*t))+
          run*t*(1-t)*((1-t)*grad(A[i-2],prev)-t*grad(s,A[i+1]))
      }))
    })
  }
  // The last neckward ring of the muzzle is the same ellipse as the
  // first skull section. Displacing its interior along X gives one
  // continuous nose, philtrum, lips, chin and pair of whisker pads.
  const muzzleTop=37, muzzleBase=-17.2, muzzleWidth=38.4
  const muzzleMid=(muzzleTop+muzzleBase)/2, muzzleHeight=(muzzleTop-muzzleBase)/2
  if(seal&&close) {
    const count=master?61:17
    const snout=Array.from({length:count},(_,j)=>{
      const a=(j+.08)/(count+.08)*PI/2
      return [27*(1-cos(a)),muzzleMid+muzzleHeight*sin(a),
        muzzleMid-muzzleHeight*sin(a),muzzleWidth*sin(a),muzzleMid]
    })
    stations=[...snout,...stations.filter(row=>row[0]>=27)]
  }
  function muzzle(y,z){
    const q=Math.abs(z)
    const r2=((y-muzzleMid)/muzzleHeight)**2+(z/muzzleWidth)**2
    const wrap=ease((1.003-r2)*3.5)
    const lip=y+2.5+6.7*ease((q-4)/21)-2.4*ease((q-24)/9)
    const cut=bell(lip/(master?1.16:1.74))*ease((35-q)/9)
    const pad=bell((q-15.6)/13.5)*bell((y-6)/11)
    const noseY=y-21.4+2.7*(q/14)**2
    const nose=bell((noseY/8.37)**2+(q/16.4)**2)
    const groove=bell(z/1.07)*ease((y+3)/8)*ease((17-y)/5)
    const t=(y-20.4)/5.6
    const slit=(q-(7.3+3.24*t-.5*t*t))/((master?3.02:3.72)+.84*Math.max(-1,t))
    const aperture=slit*slit+t*t
    const rim=bell((aperture-1.6)/1.14)
    const nostril=ease((1.36-aperture)*1.6)
    const x=473+27*Math.sqrt(Math.max(0,1-r2))+
      wrap*(4.73*pad+5.42*nose+1.1*rim-3.94*nostril-1.02*groove-
        1.55*cut+1.44*bell((lip+4)/3.8)+.12*noise(z*1.1,y*1.3))
    const c=sable.clone().lerp(flank,.92*pad)
      .lerp(midnight,.79*nose+.19*bell(z/8))
      .lerp(midnight,Math.max(nostril,.87*cut,.58*groove))
      .multiplyScalar(.92+.26*noise(z*2.2,y*1.7)+.23*noise(z*.49,y*.48)+.11*rim)
    return [x,c,wrap]
  }
  const half = master ? (minke?162:orca?106:seal?129:86) : budget(4,9,seal||orca?24:18)
  const edge = master&&minke ? 62 : Math.round(half*.64)
  const rings=[]
  let last
  for(const [u,top,base,w,waterline] of stations){
    const mid=(top+base)/2, r=(top-base)/2
    const angleFor=h=>acos(2*sat((h-base)/(top-base))-1)
    const boundary=angleFor(bibLine(u,waterline))
    const row=[], ring=[]
    for(let j=0;j<2*half;j++){
      const k=Math.min(j,half*2-j), side=j>half?-1:1
      let a=k*PI/half
      const transition=low?.13:orca?.016:minke?.075:.24
      if(master&&minke) a=k<edge ? boundary*k/edge : mix(boundary,PI,(k-edge)/(half-edge))
      else if(close&&orca){
        const face=u<340
        const [cy,radius]=face?eyeMark(Math.max(129,Math.min(235,u)),side)
          :flankMark(Math.max(595,Math.min(775,u)),side)
        const weight=face?ease((u-77)/50)*ease((288-u)/50)
          :ease((u-495)/94)*ease((856-u)/78)
        const band=face?.87:1.27
        const hi=Math.min(boundary-.06,angleFor(cy-radius-band))
        const lo=Math.min(hi-.02,angleFor(cy+radius+band))
        const start=Math.round(half*(face?.28:.42)), end=Math.round(half*(face?.46:.58))
        const finish=half-Math.round(half*.176)
        // Below the patches, sweep two rows parallel to the belly line.
        const line=boundary
        const margin=Math.min((line-hi)/3,.015)
        const trace=k<start?lo*k/start:k<end?mix(lo,hi,(k-start)/(end-start))
          :k<finish?mix(hi,line-margin,(k-end)/(finish-1-end))
          :mix(line+margin,PI,(k-finish)/(half-finish))
        const baseRow=k<finish ? (boundary-.015)*k/(finish-1)
          :mix(boundary+.015,PI,(k-finish)/(half-finish))
        a=mix(baseRow,trace,weight)
      }
      else if(!seal&&!master&&!porpoise) a=k<edge ? (boundary-transition)*k/(edge-1)
                                      : mix(boundary,PI,(k-edge)/(half-edge))
      let y=mid+r*cos(a)
      let z=w*sin(a), pleat=0
      if(close){
        const crown=bell(a/.32), chin=bell((PI-a)/.33)
        const orbit=bell((u-eyeU)/(eyeR*1.6))*bell((y-eyeY)/(eyeR*1.28))
        const wrist=bell((u-rootU)/54)*bell((y-rootY)/22)
        const socket=bell((u-rootU-24)/31)*bell((y-rootY+13)/9)
        const cheek=bell((u-eyeU+15)/33)*bell((y-eyeY+11)/11)
        const neck=bell((u-246)/107)*bell((a-.98)/.37)
        const taper=ease(u/23)*ease((933-u)/74)
        const variation=noise(u/16,side*a*7)
        let relief=2.7*wrist-1.56*socket-1.35*orbit+.96*cheek+
          .38*neck+.104*variation+.235*noise(u/38,side*a*4)
        if(seal){
          relief+=2.6*bell((u-27)/13)*bell((y-7)/13)-2.3*orbit
          const collar=u-148-14*cos(a)-5*sin(3*a)
          const tuck=2.48*bell(collar/5.15)-1.08*bell((collar-9)/8)
          relief+=.47*bell((u-178)/75)*sin((u-13*a)/5.2)+.41*(hash(u,a*side)-.5)-tuck
          y+=2*crown*bell((u-70)/47)-tuck*cos(a)
          relief-=2.4*bell((u-45)/19)*bell((y-37)/15)
          relief-=3.27*bell((u-37)/12)*bell((y-28)/9)
        } else {
          // Raised spinal keel and a laterally compressed tail stock.
          const stock=bell((u-811)/90)
          y+=stock*(crown*2.4-chin*1.58)+.84*bell((u-612)/147)*crown
          relief-=stock*(1.3*bell((a-.72)/.33)+1.15*bell((a-2.45)/.39))
          if(minke){
            const ridge=bell((u-110)/95)*ease(u/26)
            y+=5.36*ridge*bell(a/.113)-1.5*ridge*bell((a-.38)/.26)
            y+=3.7*bell((u-183)/14)*bell(a/.35)
            relief+=2.13*bell((u-90)/64)*bell((a-1.21)/.19)-1.4*ridge*bell((a-.52)/.24)
            relief+=2.6*bell((u-91)/72)*bell((y-waterline+5)/6)
            if(master&&k>=edge){
              // Fifty radiating throat folds are part of the skin itself.
              // Their ends fall away successively towards the flippers.
              const meridian=(k-edge)/(half-edge)
              const end=470-181*(1-meridian)**2+5*sin(meridian*43)
              const jaw=ease((262-u)/81)*(.37-.22*ease(u/140))
              const strength=ease((end-u)/76)*ease((u-23)/55)*ease((meridian-jaw)*10)
              pleat=strength*(.5+.5*cos((k-edge)*PI/2))**2
              const depth=.79*pleat-.17*strength
              z-=sin(a)*depth
              y-=cos(a)*depth
            }
          } else if(porpoise){
            // Rounded melon rises behind the short, almost beakless jaw.
            relief+=2.6*bell((u-48)/28)*bell((a-.94)/.36)
            relief-=1.5*bell((u-72)/34)*bell((y-6)/4.4)
            relief+=1.63*bell((u-74)/30)*bell((y-13)/6)
            relief-=1.2*bell((u-20)/11)*bell((y-7)/4)
            relief+=1.13*bell((u-32)/28)*bell((y+10)/5)
            y+=1.72*crown*bell((u-59)/28)-1.22*chin*bell((u-29)/21)
          } else{
            y+=2.7*crown*bell((u-64)/40)-1.3*chin*bell((u-94)/42)
            relief-=1.65*bell((u-105)/26)*bell((y+3)/3.4)
            relief+=1.37*bell((u-125)/37)*bell((y-8)/5)
            relief+=1.38*bell((u-48)/39)*bell((y+14)/8)
          }
        }
        z+=sin(a)*taper*relief
      } else if(minke && k===0) y+=3.5*bell((u-137)/74)
      const p=v(500-u,y,side*z)
      const tint=close ? hide(u,y,a,side,waterline,pleat) : skin(u,y,a,side,k>=edge)
      if(seal&&close&&u<27){
        p.y=mid+r*cos(a)
        p.z=side*w*sin(a)
        const [x,pigment,weight]=muzzle(p.y,p.z)
        p.x=x
        tint.lerp(pigment,weight)
      }
      ring.push(p)
      row.push(put(p,tint))
    }
    rings.push(ring)
    if(!last) cap(row,false)
    bridge(last,row)
    last=row
  }
  cap(last,true)

  // Soften the transition from raised details to the underlying skin by
  // sampling its pigment and normal. Coordinates are still in body units.
  function feather(index,p,radius,blend,normalBlend=blend){
    if(!blend&&!normalBlend) return
    let lo=0, hi=rings.length-1
    while(lo+1<hi){
      const i=(lo+hi)>>1
      if(rings[i][0].x>p.x) lo=i
      else hi=i
    }
    const station=rings[lo][0].x-p.x<p.x-rings[hi][0].x ? lo : hi
    let best=-1, dist=radius*radius
    for(let i=0;i<=half;i++){
      const k=p.z<0&&i?2*half-i:i
      const q=rings[station][k]
      const d=(p.y-q.y)**2+(p.z-q.z)**2
      if(d<dist){ best=k; dist=d }
    }
    if(best<0) return
    const src=station*2*half+best
    const weight=ease(1-Math.sqrt(dist)/radius)
    for(let k=0;k<3;k++){
      colors[3*index+k]=mix(colors[3*index+k],colors[3*src+k],blend*weight)
    }
    joins.push([index,src,normalBlend*weight])
  }

  // Intersect a vertical slice with the actual triangulated skin. Face details
  // follow the curved jaw and neck even on the coarser rib spacing.
  function surface(u,y,side,offset=0){
    let i=0
    while(i+2<rings.length && stations[i+1][0]<u) i++
    const f=sat((u-stations[i][0])/(stations[i+1][0]-stations[i][0]))
    const a=rings[i], b=rings[i+1]
    const at=(s,j)=>s[side<0&&j ? 2*half-j : j]
    if(master){
      let lo=0, hi=half
      const height=j=>mix(at(a,j).y,at(b,j).y,f)
      while(lo+1<hi){
        const mid=(lo+hi)>>1
        if(height(mid)>y) lo=mid
        else hi=mid
      }
      const d=sat((height(lo)-y)/(height(lo)-height(hi)||1))
      const breadth=j=>mix(at(a,j).z,at(b,j).z,f)
      return v(500-u,y,mix(breadth(lo),breadth(hi),d)+offset*side)
    }
    let p=at(a,0).clone().lerp(at(b,0),f)
    for(let k=1;k<=half;k++){
      const middle=at(a,k-(side>0?1:0)).clone().lerp(at(b,k-(side<0?1:0)),f)
      const end=at(a,k).clone().lerp(at(b,k),f)
      for(const q of [middle,end]){
        if(y>=q.y) {
          p.lerp(q,sat((p.y-y)/(p.y-q.y||1)))
          p.z+=offset*side
          return p
        }
        p=q
      }
    }
    return p
  }
  function oval(p,rx,ry,rz,c,zRot=0,yRot=0,xRot=0,segments=20){
    const n=master?segments:budget(4,6,8), m=master?Math.ceil(n*.58):budget(2,3,5)
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(xRot,yRot,zRot))
    const point = (x,y,z)=>put(v(rx*x,ry*y,rz*z).applyQuaternion(rotation).add(p),c)
    const first=point(1,0,0), end=point(-1,0,0)
    let prev
    for(let i=1;i<m;i++){
      const a=i*PI/m, row=[]
      for(let k=0;k<n;k++){
        const t=k*2*PI/n
        row.push(point(cos(a),sin(a)*cos(t),sin(a)*sin(t)))
      }
      for(let k=0;k<n;k++){
        if(i===1) triangles.push(first,row[k],row[(k+1)%n])
        if(i===m-1) triangles.push(end,row[(k+1)%n],row[k])
      }
      bridge(prev,row)
      prev=row
    }
  }
  function strand(path,radii,tints,sides=6){
    let prior, span
    for(let i=0;i<path.length;i++){
      const p=path[i], d=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(i-1,0)]).normalize()
      if(!span) span=Math.abs(d.y)>.96 ? v(0,0,1) : v(0,1,0)
      const cross=span.clone().cross(d).normalize()
      span=d.clone().cross(cross).normalize()
      const row=[]
      for(let k=0;k<sides;k++){
        const a=2*PI*k/sides
        const q=p.clone().addScaledVector(span,radii[i]*cos(a)).addScaledVector(cross,radii[i]*sin(a))
        row.push(put(q,tints[i]))
      }
      if(!i) cap(row,false)
      bridge(prior,row)
      prior=row
    }
    cap(prior,true)
  }

  // A convex cornea, radial iris, eyelid margins and orbital folds all
  // conform to the local slope of the head rather than a flat decal.
  function eyeDetail(side){
    const n=master?80:16, r=eyeR, width=seal?1.21:1.25, height=seal?.735:.77
    const iris=rgb(seal?0x372a24:0x332c27), pupil=rgb(0x060b0e)
    const lid=seal?sable:back.clone().lerp(flank,.2)
    const origin=surface(eyeU,eyeY,side)
    function lens(x,y,h,s){
      if(!seal) return surface(eyeU-r*x,eyeY+r*y,side,r*h)
      // More forward-facing than a cetacean eye. Keep the cornea round,
      // and blend its outer folds into the convex skull at the edge.
      const p=v(r*x,r*y,side*r*h).applyEuler(new T.Euler(-.06*side,.88*side,0)).add(origin)
      const skin=surface(500-p.x,p.y,side)
      const above=(p.z-skin.z)*side
      const edge=ease((s-.76)/.6)
      p.z=skin.z+side*mix(above+1.64,h*r*.71,edge)
      p.x+=2.42*(1-edge)
      p.y+=.82*(1-edge)
      return p
    }
    const center=put(lens(0,0,.51,0),pupil)
    const contours=[
      [.13,.504],[.29,.49],[.42,.458],[.53,.428],[.63,.391],
      [.698,.361],[.754,.333],[.79,.307],[.83,.274],[.857,.24],
      [.879,.245],[.92,.314],[.962,.342],[1.03,.352],[1.12,.29],
      [1.21,.184],[1.253,.13],[1.284,.122],[1.345,.142],[1.50,-.09]
    ]
    let prior
    for(const [s,h] of master?contours:contours.filter((_,i)=>[1,4,7,9,12,14,16,19].includes(i))){
      const row=[]
      for(let j=0;j<n;j++){
        const a=2*PI*j/n*side, ca=cos(a), sa=sin(a)
        const almond=1-(seal?.207:.28)*ca*ca
        const arc=height*sa*almond
        const brow=.8+.2*sa
        const x=width*s*ca, y=s*(arc+(seal?-.07:.074)*ca)-.052*ca*ca
        const p=lens(x,y,h*(s>.88?brow:1),s)
        const streak=hash(j,side)*.65+.18*sin(a*24)
        const pupilRadius=(seal?.682:.61)+.06*cos(2*a)-.056*Math.max(0,sa)
        let c=pupil.clone().lerp(iris,ease((s-pupilRadius)*14)*(.48+streak))
        c.lerp(midnight,ease((s-.68)*7))
        if(s<.87){
          const sky=bell((y-.32)/.18)*bell((x+.09)/.67)
          c.lerp(pewter,.16*sky)
        } else {
          const ridge=ease((s-.88)*8)
          c.lerp(lid,ridge).multiplyScalar(1-.39*bell((s-1.26)/.038)+.12*streak)
          if(seal) c.lerp(flank,.46*ease((s-1.07)/.42))
        }
        const index=put(p,c)
        if(s>1.07) feather(index,p,18,ease((s-1.07)/.37),ease((s-1.17)/.33))
        row.push(index)
      }
      if(!prior){
        for(let i=0;i<n;i++) triangles.push(center,row[i],row[(i+1)%n])
      } else bridge(prior,row)
      prior=row
    }
    const light=lens(.246,.273,.462,.4)
    oval(light,.104*r,.076*r,.048*r,frost,.17,side*(seal?.7:.25),0,12)
    const glint=lens(.06,.326,.452,.4)
    oval(glint,.044*r,.039*r,.03*r,bone,.1,side*.3,0,9)
    const [earX,earY,size]=seal?[131,24,2.04]:orca?[184,-1,1.24]:minke?[248,-2,.84]:[143,5,1.08]
    const ear=surface(earX,earY,side)
    oval(ear,size*1.18,size*(seal?1.82:1.11),size*.32,seal?sable:slate,-.32,0,0,12)
    ear.z+=size*.23*side
    oval(ear,size*.78,size*(seal?1.37:.8),size*.18,midnight,-.32,0,0,12)
  }

  function jawDetail(side){
    const outline=minke ? [
      [.12,0,.31],[9,.35,.95],[30,.02,1.03],[72,-3.2,1.13],[111,-7.5,1.21],
      [148,-11.7,1.34],[175,-14.7,1.46],[191,-14.9,1.28],[202,-12.3,.88],[209,-9.7,.05]
    ] : orca ? [
      [.18,-5.4,.52],[6,-5.28,1],[27,-6,1.13],[52,-7,1.24],
      [79,-9.3,1.48],[98,-10.21,1.46],[112,-9,1.11],[119,-6.7,.06]
    ] : [
      [.16,-4.1,.49],[3,-4.59,.65],[13,-5.9,.78],[24,-5.28,.87],
      [44,-3.42,.99],[59,-2.17,.97],[72,-.38,.74],[81,.72,.09]
    ]
    const lip=loft(outline,10)
    lip.unshift([0,outline[0][1],outline[0][2]])
    const upper=back.clone().lerp(flank,porpoise?.21:.11)
    const lower=porpoise?slate:minke?slate:belly.clone().lerp(frost,.45)
    // Fold the upper lip over a narrow dark mouth and a round lower lip.
    const curves=[
      [2.61,-.32,upper],[1.94,.39,upper],[1.39,.82,upper],[.93,.78,upper],
      [.57,.50,midnight],[.34,.27,midnight],[-.39,.24,midnight],
      [-.67,.65,midnight],[-.87,.94,midnight.clone().lerp(lower,.14)],
      [-1.13,1.17,lower],[-1.59,1.12,lower],[-2.26,.74,lower],[-3.17,-.29,lower]
    ]
    let previous
    for(const [u,y,r] of lip){
      const row=[]
      for(const [delta,h,c] of curves){
        const p=surface(u,y+delta*r,side,h*r+.1)
        if(u<1.3) p.x+=Math.max(0,.18+h*r)*ease(1-u/1.3)
        if(!u) p.z=0
        const tint=porpoise&&delta<0?c.clone().lerp(midnight,.78*ease((18-u)/12)):c
        const index=put(p,tint)
        const edge=ease((Math.abs(delta)-1.03)/1.46)
        if(edge) feather(index,p,14,edge)
        row.push(index)
      }
      if(previous) for(let j=1;j<row.length;j++){
        const a=previous[j-1],b=previous[j],c=row[j-1],d=row[j]
        if(side>0) triangles.push(a,c,d,a,d,b)
        else triangles.push(a,d,c,a,b,d)
      }
      previous=row
    }
  }

  function crown(u,z){
    let i=0
    while(i+2<rings.length && stations[i+1][0]<u) i++
    const f=sat((u-stations[i][0])/(stations[i+1][0]-stations[i][0]))
    const point=k=>rings[i][k].clone().lerp(rings[i+1][k],f)
    let a=point(0)
    for(let k=1;k<half;k++){
      const b=point(k)
      if(b.z>=Math.abs(z)) return mix(a.y,b.y,(Math.abs(z)-a.z)/(b.z-a.z))
      a=b
    }
    return a.y
  }

  function spiracle(side){
    const n=72, x=minke?198:orca?151:163
    const section=(t,s,h)=>{
      const a=cos(t)*s,b=sin(t)*s
      const u=x+(minke?12.4*a:(orca?6:5)*b+4.6*a*a)
      const z=minke?side*(7+3.65*b+2.88*a):(orca?12.4:10.5)*a
      return v(500-u,crown(u,z)+h,z)
    }
    const lip=back.clone().lerp(flank,.19)
    const center=put(section(0,0,.19),midnight)
    let prev
    for(const [s,h,c] of [[.25,.22,midnight],[.51,.34,midnight],[.61,.88,midnight],
      [.73,1.62,back],[.85,2.18,lip],[1,2.39,lip],[1.2,1.71,back],
      [1.43,.83,back],[1.60,.26,back],[1.76,-.36,back]]){
      const row=[]
      for(let i=0;i<n;i++){
        const a=2*PI*i/n*(minke?side:-1)
        const p=section(a,s,h*(.76+.24*Math.abs(sin(a))))
        const index=put(p,c)
        if(s>1) feather(index,p,15,ease((s-1)/.7))
        row.push(index)
      }
      if(!prev){
        for(let j=0;j<n;j++) triangles.push(center,row[j],row[(j+1)%n])
      } else bridge(prev,row)
      prev=row
    }
  }

  function sealFace(side){
    // Fans of whiskers start in staggered rows of visible follicles.
    for(let i=0;i<(master?31:12);i++){
      const line=master?floor(i/8):floor(i/4), order=master?i%8:(i%4)*2
      const z=side*(10.7+2.53*order+hash(i,8)+.71*line)
      const y=12.6-3.6*line-.49*order+.96*(hash(i,6)-.5)
      const [x]=muzzle(y,z)
      const anchor=v(x,y,z)
      const direction=v(1,.19-.087*line,side*Math.abs(z)/27).normalize()
      if(master) {
        const pebble=anchor.clone().addScaledVector(direction,-.29)
        oval(pebble,.78,.72,.84,shale,-.24,.6*side,0,8)
      }
      const path=[],radii=[],tints=[]
      const length=23+17*hash(14+i,side)+1.72*order
      const base=rgb(i%4===0?0x796d5c:0xe6d5b9)
      const segments=master?13:4
      for(let j=0;j<=segments;j++){
        const t=j/segments, bend=t*t
        const p=anchor.clone().addScaledVector(direction,8*t-1.24)
        p.x+=(11-1.6*order)*t-(12+25*hash(i,side))*bend
        p.y+=(6-4.1*line+6*hash(i,3))*t-(8+9*hash(i,34))*bend
        p.z+=side*length*t
        p.y+=.22*sin(45*t+i)
        path.push(p)
        radii.push(.056+(master?.36:.59)*(1-t)**1.1*(.86+.14*sin(38*t)))
        tints.push(sable.clone().lerp(base,.48+.52*ease(5*t)))
      }
      strand(path,radii,tints,master?5:3)
    }
    if(!master)return
    for(let i=0;i<5;i++){
      const u=46+i*2, y=49.5+hash(i,side)*2
      const a=surface(u,y,side,-.45)
      const b=a.clone().add(v(-2,4,side*5))
      const c=b.clone().add(v(-4-.42*i,4,side*3))
      const d=c.clone().add(v(-4,3+hash(i,side)*4,side*(.25+hash(i,3)*2)))
      strand([a,b,c,d],[.41,.34,.19,.047],[sable,sand,sand,bone],5)
    }
  }

  function guardHairs(){
    // A layer of short flattened guard hairs follows the direction
    // of the coat and softens the hard outline of the cheeks and shoulders.
    for(let n=0;n<13700;n++){
      const i=4+floor(hash(n,41)*(rings.length-14))
      const j=floor(hash(n,5)*2*half)
      const a=rings[i][j], b=rings[i][(j+1)%(2*half)]
      const u=500-a.x
      if(u<33||u<67&&a.y>20) continue
      const t=hash(n,83), p=a.clone().lerp(b,t)
      const span=b.clone().sub(a).normalize()
      const normal=v(0,span.z,-span.y)
      const length=(u<150?2.9:5.82)*(.56+.7*hash(n,17))
      const edge=span.clone().multiplyScalar(.21+.31*hash(n,11))
      const q=p.clone().addScaledVector(normal,.78)
      q.x-=length
      const color=new T.Color().fromArray(colors,(i*half*2+j)*3)
      const tint=color.clone().multiplyScalar(.61+.89*hash(n,54))
      triangles.push(put(p.clone().sub(edge),color),put(q,tint),put(p.clone().add(edge),color))
    }
  }

  function masterFoil(path,side,paint,tail){
    const dorsal=path.every(s=>s[3]===0), foot=seal&&path[0][0]>700
    if(dorsal) path[0][2]-=porpoise?13:4
    if(dorsal&&porpoise) {
      path[0][1]=637
      path[1][1]=591
      path[1][2]=81
    }
    const steps=dorsal&&porpoise?9:5, profile=loft(path,steps)
    const n=36
    let previous
    for(let i=0;i<profile.length;i++){
      const [a,b,y,z,w]=profile[i], station=i/steps
      const f=i/(profile.length-1)
      const before=profile[Math.max(0,i-1)], after=profile[Math.min(profile.length-1,i+1)]
      const dy=tail&&i===0?0:after[2]-before[2], dz=(after[3]-before[3])*side
      const d=Math.hypot(dy,dz)
      const chord=b-a, row=[]
      const flex=dorsal ? (orca?12:1.85)*f*f : side*f*f*(tail?2.15:3.42)
      const scallop=tail?.42*sin(z*.47)+.76*sin(z*.146):.27*sin(i*.87)
      const nick=orca&&dorsal?4.6*bell((y-199)/5)+2.8*bell((y-182)/3):0
      for(let j=0;j<n;j++){
        const angle=2*PI*j/n, t=(1-cos(angle))/2
        const fluting=foot?.19*cos(PI*(station-1)) : seal?.12*cos(t*29+f*2.1):0
        const h=w*sin(angle)*(1+.34*cos(angle))*(1+fluting*ease(2*t))
        const margin=(scallop-nick)*t**5*ease(chord/32)*ease(f*5)
        const bend=dorsal?0:flex
        const p=v(500-mix(a,b,t)-margin,y-h*dz/d+bend,z*side+h*dy/d+(dorsal?flex:0))
        const underside=-h*dz<0
        let c
        if(tail){
          const light=ease((-h*dz/d+.12)/.8)
          const rim=ease(((1-t)*20-1.24+.49*sin(z*.38)))*ease(t*27)*ease((1-f)*8)
          c=back.clone().lerp(flank,.08+.31*t)
          if(!porpoise) c.lerp(frost,(1-light)*rim)
          else c.lerp(pewter,.38*(1-light)*rim)
        } else if(foot){
          c=sable.clone().lerp(flank,.33+.24*cos(PI*(station-1)))
            .lerp(shale,.5*t)
        } else if(dorsal){
          c=back.clone().lerp(flank,.038+.08*t+.07*f)
          if(orca) c.lerp(pewter,.26*bell((y-182)/6)*ease((t-.73)*6))
        } else if(minke){
          const band=station-.92*(t-.5)+.044*sin(15*t)+side*.06
          c=back.clone().lerp(flank,.28*t)
          const edge=ease((band-3.18)*3.3)*ease((5.94-band)*3.8)
          c.lerp(bone,Math.max(edge,underside?.82*ease((5.6-band)*2):0))
        } else if(seal){
          c=sable.clone().lerp(flank,.4*(1-t)+.15*sin(29*t))
            .lerp(shale,.46*ease(f*1.5))
            .multiplyScalar(1+.19*noise(t*13,station*1.1)+.18*noise(t*9,station*.67))
        } else {
          c=paint(station,t,-h*dz).clone()
          c.lerp(slate,porpoise?.46*ease(t*2)*ease((1-t)*6)*(underside?1:.3):0)
        }
        c.multiplyScalar(.96+.08*hash(i,j)+.068*noise(t*9,f*10)+.08*fluting)
        const index=put(p,c)
        if(f<.54){
          const opacity=dorsal?.88:tail?.61:seal?.76:.29
          feather(index,p,dorsal?14:seal?16:11,opacity,dorsal?.92:.67)
        }
        row.push(index)
      }
      if(!previous&&!tail) cap(row,false)
      bridge(previous,row)
      previous=row

      // Small individual tubercles on the leading edge of the porpoise fin.
      if(dorsal&&porpoise&&y>91&&y<148&&i%2===0){
        const r=.62+.62*sin((y-91)/57*PI)
        oval(v(500-a,y,flex),r,1.38*r,1.34*r,slate,.19,0,0,9)
      }
      if(seal && !foot && i%steps===0 && station>=4 && station<=8){
        const q=v(500-b,y+flex,z*side)
        strand([q.clone().add(v(5,.4,-side)),q,q.clone().add(v(-5,-.46,side*1.63)),
          q.clone().add(v(-8,-2.3,side*2.48))],[1.32,2.2,1.64,.18],
          [shale,midnight,shale,sable],8)
      }
    }
    cap(previous,true)
  }
  function ribbon(side,coords,c,offset=1,divisions=1){
    let last
    for(const [u,y,r] of coords){
      const row=[]
      for(let k=0;k<=divisions;k++){
        row.push(put(surface(u,y+r*(1-2*k/divisions),side,offset),c))
        if(last&&k){
          const a=last[k-1], b=last[k], top=row[k-1], base=row[k]
          if(side>0) triangles.push(a,top,base,a,base,b)
          else triangles.push(a,base,top,a,b,base)
        }
      }
      last=row
    }
  }

  // Foil stations give leading and trailing edges, height, lateral
  // distance from the spine and half thickness perpendicular to the span.
  function foil(path,side,paint,tail=false){
    if(master) return masterFoil(path,side,paint,tail)
    const n=budget(4,6,8)
    let row
    for(let i=0;i<path.length;i++){
      if(low && i%2 && i!==path.length-1) continue
      const [a,b,y,z,w]=path[i]
      const before=path[Math.max(0,i-1)], after=path[Math.min(path.length-1,i+1)]
      const dy=tail&&i===0 ? 0 : after[2]-before[2], dz=(after[3]-before[3])*side
      const d=Math.hypot(dy,dz)
      const current=[]
      for(let j=0;j<n;j++){
        const angle=2*PI*j/n
        const h=w*sin(angle)*(1+.26*cos(angle))
        const f=(1-cos(angle))/2
        const p=v(500-mix(a,b,f),y-h*dz/d,z*side+h*dy/d)
        current.push(put(p,paint(i,f,-h*dz)))
      }
      if(!row&&!tail) cap(current,false)
      bridge(row,current)
      row=current
    }
    cap(row,true)
  }

  if(!seal){
    const dorsal = minke ? [
      [626,751,36,0,8],[644,736,46,0,8],[657,720,54,0,7],
      [674,710,65,0,5],[693,709,76,0,3.8],[704,713,81,0,2.2],[714,716,84,0,.6]
    ] : orca ? [
      [357,596,77,0,24],[395,566,94,0,22],[417,538,110,0,19],
      [431,518,130,0,17],[444,509,163,0,14],[456,507,201,0,10],
      [469,509,243,0,8],[479,511,271,0,5],[490,511,288,0,3],[502,506,292,0,.87]
    ] : [
      [421,620,72,0,14],[443,600,85,0,13],[470,578,100,0,10],
      [505,566,123,0,7.3],[530,560,138,0,5.4],[547,557,143,0,3],[551,554,144,0,1]
    ]
    foil(dorsal,1,(i,t)=>back.clone().lerp(flank,.16*t))
  }

  for(const side of [-1,1]){
    if(!seal){
      const tail=minke ? [
        [894,943,-1,0,6],[895,952,-1,8,9],[900,955,0,19,9],
        [906,955,1,35,8],[916,957,3,60,7],[931,965,4,83,6],
        [948,978,3,103,5],[968,991,0,121,3],[988,998,-4,133,2],[998,1000,-6,137,.4]
      ] : orca ? [
        [881,947,1,0,8],[882,961,0,12,11],[885,966,-1,27,13],
        [891,965,-1,49,12],[902,965,0,74,11],[920,972,1,103,9],
        [945,987,-1,128,7],[972,998,-6,147,4],[991,1000,-11,152,1.5],[996,998,-13,153,.7]
      ] : [
        [892,945,0,0,7],[892,954,0,9,9],[895,957,0,18,11],
        [900,957,0,34,10],[912,958,1,55,9],[931,967,4,79,7],
        [953,984,6,98,5],[975,996,6,111,3],[997,1000,5,118,1]
      ]
      foil(tail,side,(i,t,h)=>{
        if(h<0 && (minke||orca) && i<tail.length-2) return frost
        return back.clone().lerp(flank,.09+.19*t)
      },true)
    } else {
      // Paired fan-shaped hind flippers. The two outside toes
      // extend beyond the webbing and the three inner toes.
      foil([
        [805,878,-3,6,13],[800,951,-3,12,17],[810,983,-4,20,16],
        [828,992,-6,27,13],[841,978,-7,33,11],[852,979,-9,41,10],
        [860,970,-10,46,9],[871,977,-11,51,8],[879,970,-12,56,7],
        [892,982,-12,62,7],[904,979,-12,66,6],[926,997,-11,74,5],
        [964,1000,-10,80,3],[990,997,-9,82,.7]
      ],side,(i,t)=>back.clone().lerp(flank,(i%2?.32:.03)+t*.14))
    }
    const pec = minke ? [
      [251,326,-24,53,9],[259,321,-29,66,9],[269,319,-35,77,8],
      [285,330,-45,93,7],[287,332,-46,95,7],[314,357,-59,118,6],
      [316,359,-60,120,6],[339,380,-71,139,5],[368,396,-82,155,3],
      [392,409,-88,165,2],[412,414,-91,169,.5]
    ] : orca ? [
      [190,302,-37,55,20],[199,288,-47,75,19],[205,292,-57,92,17],
      [216,320,-78,115,16],[226,354,-102,140,14],[240,379,-124,162,13],
      [254,394,-141,179,11],[272,398,-154,192,10],[296,395,-166,201,8],
      [312,381,-172,205,5.5],[333,366,-175,207,3],[347,352,-176,208,.7]
    ] : seal ? [
      [258,346,-21,61,20],[278,355,-27,73,19],[294,365,-34,83,17],
      [309,379,-42,91,16],[324,397,-52,97,14],[337,419,-61,102,12],
      [354,433,-69,107,9],[371,444,-77,111,8],[391,451,-84,114,6],
      [414,450,-89,116,4],[432,444,-92,117,2],[438,440,-93,117.5,.54]
    ] : [
      [180,268,-25,46,14],[191,254,-35,61,12],[208,265,-44,73,11],
      [223,284,-54,84,9],[241,312,-64,94,8],[265,332,-72,103,6],
      [287,342,-78,111,5],[316,345,-83,116,3],[336,340,-86,118,1]
    ]
    foil(pec,side,(i,t,h)=>{
      if(minke && i>=4 && i<=5) return bone
      if(minke && h<0 && i<5) return frost
      if(seal) return back.clone().lerp(flank,.55*(1-t)+.15*sin(29*t))
      return back.clone().lerp(flank,porpoise?.038+.052*t:.13+.10*t)
    })

    if(master){
      eyeDetail(side)
      if(seal) sealFace(side)
      else jawDetail(side)
      continue
    }
    if(orca&&!high){
      // White postocular patch and the long rear prong of the belly marking.
      ribbon(side,[
        [135,18,.5],[141,18,7],[151,18,12],[165,19,15],[186,21,16],
        [209,24,15],[228,28,11],[239,32,7],[248,36,.5]
      ],belly,budget(3,2.4,1.5),budget(2,2,3))
      ribbon(side,[
        [628,-42,1],[641,-37,8],[655,-30,12],[667,-25,13],[680,-20,13],
        [694,-16,12],[708,-11,10],[727,-4,7],[753,4,4],[775,9,.25]
      ],belly,low?4:2,budget(2,2,3))
    }
    if(high&&seal){ eyeDetail(side); sealFace(side); continue }
    if(low){
      if(seal){
        oval(surface(53,34,side),12,12,8,midnight,0,.84*side)
        if(side>0) oval(v(495,22,0),10,10,17,midnight)
      }
      continue
    }

    const u=eyeU,y=eyeY,r=eyeR
    const eye=surface(u,y,side)
    const gaze=seal?.84*side:.15*side
    const shift=(x,y,z)=>eye.clone().add(v(x*r,y*r,z*r*side).applyAxisAngle(v(0,1,0),gaze))
    oval(shift(0,0,-.12),r*1.37,r*1.17,r*.57,seal?rgb(0x644f39):midnight,0,gaze)
    oval(shift(0,0,.18),r,r*(seal?.95:.78),r*.53,rgb(0x090d10),0,gaze)
    if(high) oval(shift(.22,.26,.67),r*.2,r*.18,r*.11,bone,0,gaze)
    if(seal){
      if(side>0){
        oval(v(496,22,0),10,10,18,rgb(0x4e473e))
        oval(v(476,-7,0),18,9,25,rgb(0xc9b597))
      }
      const pivot=v(504,22,side*7.6)
      oval(pivot,3,7.5,3.5,midnight,0,side*.31,side*.32)
      oval(v(485,7,side*14),19,14,22,rgb(0xcdbda2))
      oval(v(479,-3,side*12),18,4.6,18,rgb(0x42362d))
    } else {
      const lip=minke ? [
        [1,0,.65],[8,0,1],[23,0,1.2],[40,-1,1.3],[75,-4,1.5],[113,-8,1.6],
        [150,-12,1.7],[181,-15,1.7],[196,-14,1.3],[205,-10,.3]
      ] : orca ? [
        [1,-5,1],[9,-5,1.3],[25,-6,1.6],[45,-7,1.8],[76,-9,1.8],
        [97,-10,1.8],[113,-9,1.6],[120,-6,.7]
      ] : [
        [1,-4,1],[7,-4.7,1.1],[17,-5.1,1.1],[29,-4.7,1.2],[50,-2.9,1.2],[65,-1.4,.9],[79,.3,.3]
      ]
      ribbon(side,lip,midnight,1.5)
    }
    if(minke){
      // Ventral throat pleats. Follow continuous station meridians,
      // from the white lower jaw to the posterior edge of the chest.
      const n=budget(0,3,15)
      for(let j=0;j<n;j++){
        const meridian=half-.28-(j+.3)*(half-edge-.4)/n
        const a=floor(meridian), f=meridian-a
        let x1,x2
        const slot=k=>side===1?k:2*half-k
        const groove=rgb(j%3===1?0xa1b2b4:0xafbdbd)
        const end=479-180*(j/n)**2
        for(let i=2;i<rings.length && stations[i][0] <= end;i++){
          const ring=rings[i], q=ring[slot(a)], s=ring[slot(a+1)]
          const offset=v(0,side*(s.z-q.z),side*(q.y-s.y)).normalize().multiplyScalar(.65)
          const fade=sat((end-stations[i][0])/90)*ease((stations[i][0]-55-113*(j/n)**4)/51)
          if(!fade)continue
          const inside=high&&q.y>stations[i][4]-16&&stations[i][0]<223
          if(inside) continue
          const tone=belly.clone().lerp(groove,fade)
          const width=.002+.038*fade
          const left=put(q.clone().lerp(s,f-width).add(offset),tone)
          const right=put(q.clone().lerp(s,f+width).add(offset),tone)
          if(x1!==undefined) {
            if(side>0) triangles.push(x1,left,right,x1,right,x2)
            else triangles.push(x1,right,left,x1,x2,right)
          }
          x1=left; x2=right
        }
      }
    }
  }
  if(master){
    if(seal) guardHairs()
    else {
      spiracle(1)
      if(minke) spiracle(-1)
    }
  } else if(!low && !seal){
    if(minke) {
      for(const s of [-1,1]){
        oval(v(302,56,s*7),14,4,6,back,-.24,s*.13)
        oval(v(303,59,s*7),10,2,2.6,midnight,-.24,s*.13)
      }
    } else {
      const [x,y]=orca?[351,77]:[335,73]
      oval(v(x,y,0),7,3.8,15,back,-.16)
      oval(v(x+1,y+2,0),3,2.1,11,midnight,-.16)
    }
  }

  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(triangles)
  g.computeVertexNormals()
  if(master){
    const normals=g.attributes.normal, n=v(), normal=v()
    for(const [index,other,mix] of joins){
      n.fromBufferAttribute(normals,index)
      normal.fromBufferAttribute(normals,other)
      if(normal.dot(n)>-.28){
        n.lerp(normal,mix).normalize()
        normals.setXYZ(index,n.x,n.y,n.z)
      }
    }
  }
  g.computeBoundingBox()
  const {min,max}=g.boundingBox, scale=size/(max.x-min.x)
  g.translate(-(max.x+min.x)/2,0,0)
  g.scale(scale,scale,scale)
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({
    vertexColors:true, roughness:seal?.79:.47, side:master?T.DoubleSide:T.FrontSide
  }))
  const group=new T.Group()
  group.name=id
  group.userData.size=size
  group.add(mesh)
  return group
}
