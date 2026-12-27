import {buildGrenadier} from './specimens/rupestris.js'
import * as T from '../../vendor/three/three.module.js'

export const ids = ['rabbitfish', 'velvet-lanternshark', 'grenadier', 'silvery-lightfish', 'spurdog']

// Coordinates below are in thousandths of total length, measured aft from
// the snout. Stations specify distance, back, belly and half-width.
const fish = {
  spurdog: {
    length: .97, eye:[75,9,14.1,11.8], mouth:[65,112,4.3], gill:153,
    body:[[0,6,1,2],[3,10,-4,10],[14,12,-10,18],[30,16,-16,24],
      [53,22,-26,32],[83,28,-33,39],[123,35,-41,46],[164,42,-47,53],
      [206,49,-53,56],[276,55,-57,57],[358,55,-57,53],[440,47,-54,47],
      [533,38,-46,39],[611,30,-35,32],[673,24,-25,24],[737,18,-18,19],
      [780,16,-14,17],[807,14,-12,15],[861,45,16,10],[916,80,61,6],[982,115,111,1]],
    colors:[0x353e40,0x4b5b5d,0x77837e,0xeae5df,0x4b5656,0x31383a,0xbcb48a,0x101e1d],
    fins:[
      [355,445,1,[[389,89],[405,108],[418,116],[428,115],[442,102],[461,77],[480,59],[493,54]]],
      [657,711,1,[[683,51],[702,60],[714,61],[723,56],[728,44],[737,33],[751,27]]]
    ],
    pairs:[
      [[193,-15],[244,-38],[[211,-38,90],[234,-64,128],[262,-83,157],[280,-87,160],
        [293,-80,145],[290,-66,115],[285,-54,88],[295,-41,59],[307,-34,47]]],
      [[527,-34],[583,-32],[[555,-54,52],[591,-61,68],[608,-58,70],[619,-50,55],[640,-35,30]]]
    ]
  },
  rabbitfish: {
    length: 1.03, eye: [88,19,21.8,19.5], mouth: [27,72,5.6], gill: 151,
    body: [[0,-9,-14,4],[4,-2,-20,12],[13,7,-24,22],[26,15,-27,29],[39,26,-35,36],
      [58,41,-47,42],[88,54,-53,48],[122,63,-59,50],[162,64,-61,48],[202,60,-58,44],
      [250,55,-54,40],[313,42,-40,31],[387,32,-22,22],[478,24,-10,14],
      [554,19,-6,10],[635,13,-4,6],[704,8,-1,4],[794,4,0,2],[877,1,-2,1.3],[1000,-6,-7,.5]],
    colors: [0x463333,0x695450,0x928278,0xc2b4ae,0x918783,0x33292e,0xe0d9b7,0x1f292a],
    fins: [
      [154,227,1,[[194,152],[205,160],[213,158],[222,146],[234,110],[243,83],[257,67]]],
      [235,642,1,[[244,65],[271,80],[308,83],[434,66],[548,53],[611,44],[643,24]]],
      [645,825,1,[[651,23],[673,26],[724,20],[804,8],[830,4]]],
      [550,604,-1,[[557,-17],[581,-22],[617,-14]]],
      [620,814,-1,[[631,-18],[656,-27],[699,-23],[789,-8],[823,-2]]]
    ],
    pairs: [
      [[150,-13],[205,-42],[[159,-6,98],[177,-11,161],[209,-20,206],[246,-21,228],
        [288,-33,230],[305,-44,218],[315,-72,183],[307,-86,142],[292,-73,89],[294,-56,54]]],
      [[330,-30],[383,-19],[[357,-51,50],[389,-62,79],[430,-76,105],[452,-79,101],[455,-58,64],[460,-32,28]]]
    ]
  },
  'velvet-lanternshark': {
    length:.43, eye:[96,-1,19,16.1], mouth:[81,139,5.2], gill:171,
    body:[[0,3,-4,5],[6,7,-10,17],[23,12,-18,30],[56,23,-31,44],
      [91,33,-39,51],[136,42,-42,55],[182,48,-47,57],[238,54,-54,56],
      [300,58,-58,54],[388,57,-58,53],[470,49,-55,47],[552,39,-47,37],
      [628,32,-34,30],[686,24,-28,21],[744,18,-22,17],[792,17,-18,14],
      [845,34,2,10],[911,63,43,5],[982,96,91,1]],
    colors:[0x202932,0x374558,0x837570,0x0e111c,0x3a525e,0x242330,0x3d4141,0x195065],
    fins:[
      [322,388,1,[[354,99],[364,101],[380,96],[389,88],[394,72],[406,64],[416,61]]],
      [603,680,1,[[635,96],[654,109],[672,110],[688,105],[698,92],[708,65],[731,36]]]
    ],
    pairs:[
      [[209,-13],[263,-39],[[229,-35,86],[277,-60,114],[306,-71,121],[326,-77,113],[331,-70,99],[323,-51,63],[334,-39,43]]],
      [[521,-36],[586,-32],[[553,-56,44],[589,-62,61],[622,-57,51],[647,-36,27]]]
    ]
  },
  grenadier: {
    length: .86, eye:[99,14,35,34], mouth:[15,132,7], gill:225,
    body:[[0,-9,-18,8],[5,2,-26,22],[17,13,-33,37],[33,24,-53,46],
      [62,43,-67,57],[101,63,-78,65],[158,81,-84,71],[220,93,-87,70],
      [272,95,-91,62],[332,87,-83,52],[401,70,-59,40],[496,51,-30,26],
      [589,38,-16,18],[696,27,-8,12],[804,18,-4,7],[919,10,-1,4],[1000,3,1,.8]],
    colors:[0x514847,0x77675f,0x9d9083,0xb6aaa0,0x746764,0x433c40,0xe2b879,0x162330],
    fins:[
      [251,328,1,[[299,188],[317,181],[335,151],[346,121],[354,97]]],
      [400,987,1,[[420,81],[465,73],[556,63],[703,45],[869,26],[950,15],[999,4]]],
      [345,985,-1,[[365,-92],[404,-91],[467,-77],[576,-53],[725,-31],[911,-13],[999,1]]]
    ],
    pairs:[
      [[228,11],[252,-29],[[294,12,112],[364,10,128],[401,-5,123],[377,-28,110],[339,-48,91],[307,-53,71]]],
      [[207,-78],[256,-78],[[265,-132,47],[319,-143,56],[324,-126,47],[326,-102,33]]]
    ]
  },
  'silvery-lightfish': {
    length:.058, eye:[128,22,48,47], mouth:[2,156,7.3], gill:261,
    body:[[0,24,10,7],[9,37,-2,15],[24,47,-24,21],[46,55,-43,26],[79,70,-59,32],
      [123,85,-76,42],[174,92,-91,48],[218,97,-99,51],[287,102,-104,52],
      [360,103,-102,49],[465,94,-93,45],[546,81,-79,39],[624,71,-69,31],
      [718,52,-49,23],[798,36,-35,16],[853,34,-31,12],[879,16,-13,5]],
    colors:[0x17141e,0x383748,0xd5dadf,0xa2a8b7,0x8e939f,0x363444,0xebeae7,0x060710],
    fins:[
      [509,605,1,[[545,150],[555,158],[572,151],[600,127],[637,96],[662,81]]],
      [683,828,1,[[697,61],[773,53],[821,51],[842,40]]],
      [601,824,-1,[[641,-123],[660,-122],[684,-109],[733,-88],[791,-67],[846,-44]]]
    ],
    pairs:[
      [[253,-34],[270,-59],[[309,-23,64],[373,-4,78],[420,11,91],[400,-11,88],[361,-39,75],[327,-51,68]]],
      [[486,-83],[516,-77],[[534,-111,39],[584,-119,50],[610,-117,54],[592,-99,44],[569,-89,30]]]
    ]
  }
}

const {sin,cos,PI,abs,min,max,exp} = Math
const mix = (a,b,t) => a+(b-a)*t
const limit = a => max(0,min(a,1))
const bump = v => exp(-v*v)
const dye = (a,b,t) => a.clone().lerp(b,limit(t))

// Interpolate the control points of a free fin margin or a sensory canal.
function path(points,t) {
  const last=points.length-1, i=min(last-1,Math.floor(t*last)), r=t*last-i
  return points[i].map((v,k)=>mix(v,points[i+1][k],r))
}

// A smooth free edge for close-up membranes. At extremal points use zero
// slope, keeping sharp lobe tips inside the total length of the specimen.
function curved(points,t) {
  const end=points.length-1, i=min(end-1,Math.floor(t*end)), u=t*end-i
  const tangent=(a,b)=>a*b<=0 ? 0 : 2*a*b/(a+b)
  return points[i].map((a,j)=>{
    const b=points[i+1][j], d=b-a
    const v=i===0 ? d : tangent(a-points[i-1][j],d)
    const w=i+1===end ? d : tangent(d,points[i+2][j]-b)
    return mix(a,b,u*u*(3-2*u))+u*(1-u)*(v*(1-u)-w*u)
  })
}

const noise=(i,j)=>{
  const x=sin(413.1*i+123.89*j)*17567.333
  return 2*(x-Math.floor(x))-1
}
// Spurdog spots follow, and occasionally straddle, the line of the back.
// Clusters are asymmetric and many spots are only half as large as their neighbours.
const dogSpots=[[168,.55,.96],[192,.56,1.22],[205,.51,1.18],[226,.55,1.29],[231,.53,.92],
  [251,.54,1.53],[260,.53,.81],[270,.51,1.02],[284,.48,1.72],[288,.54,.98],[302,.50,1.07],
  [316,.47,1.16],[321,.44,1.32],[332,.46,1.64],[348,.42,.87],[353,.45,1.46],[366,.38,1.31],
  [371,.39,.84],[379,.40,.88],[386,.33,1.04],[401,.32,1.57],[411,.36,.92],[417,.30,1.06],
  [424,.28,1.35],[438,.28,.82],[445,.30,.93],[453,.29,.73],[482,.21,1.31],[487,.23,1.12],
  [496,.21,.83],[536,.18,.85],[575,.15,.92]]

export function build(id,detail='high') {
  if(id==='grenadier')return buildGrenadier(detail)
  if (!ids.includes(id)) throw new RangeError('Unknown fish '+id)
  const master=detail==='master'
  const spec=fish[id], high=detail==='high'||master, low=detail==='low'
  const chimera=id==='rabbitfish', lantern=id==='velvet-lanternshark', rat=id==='grenadier'
  const pearl=id==='silvery-lightfish', dog=id==='spurdog', shark=dog||lantern
  const lod=(a,b,c,d=a)=>master ? d : high ? a : low ? c : b
  const [back,shoulder,side,belly,web,edge,iris,pupil]=spec.colors.map(c=>new T.Color(c))
  const black=new T.Color(0x080d17), white=new T.Color(0xf4faf4)
  const positions=[], colors=[], indices=[], glow=[]
  const unit=spec.length/1000
  const group=new T.Group()
  group.name=id
  group.userData.size=spec.length

  function point(x,y,z,c,emission=0) {
    positions.push((500-x)*unit,y*unit,z*unit)
    colors.push(limit(c.r),limit(c.g),limit(c.b))
    glow.push(emission)
    return positions.length/3-1
  }
  function stitch(a,b,wrap=false,flip=false) {
    for(let i=0;i<a.length-(wrap ? 0 : 1);i++) {
      const j=(i+1)%a.length
      if(flip) indices.push(a[i],b[i],a[j],b[i],b[j],a[j])
      else indices.push(a[i],a[j],b[i],b[i],a[j],b[j])
    }
  }
  function strip(n,m,vertex,flip=false,wrap=false) {
    let last
    for(let i=0;i<=n;i++) {
      const row=[]
      for(let j=0;j<(wrap ? m : m+1);j++) row.push(vertex(i/n,j/m,i,j))
      if(i) stitch(last,row,wrap,flip)
      last=row
    }
  }
  // The inspector mesh carries orbital and jaw muscles, the horizontal
  // myoseptum and (on spurdog) the raised keel immediately ahead of the tail.
  // Use the same offsets for attachments and for the actual skin vertices.
  function canal(x) {
    if(lantern) return .09+.36*bump((x-310)/218)
    if(chimera) return .11+.26*bump((x-144)/156)
    return .07+.32*bump((x-266)/174)
  }
  function relief(x,v,y,w) {
    const [ex,ey,rx,ry]=spec.eye
    const orbit=Math.hypot((x-ex)/rx,(y-ey)/ry)
    const cheek=bump((x-spec.gill*.71)/52)*bump((v+.32)*3.4)
    const root=bump((x-spec.pairs[0][0][0]-14)/29)*bump((v+.4)*3.45)
    const line=canal(x)
    const trunk=limit((x-spec.gill)/77)
    let d=(1.8*bump((orbit-1.055)*5.8)-1.5*bump(orbit*1.34)) + 2.4*cheek+2.6*root
    d+=trunk*(1.2*bump((v-.38)*4)+1.1*bump((v+.32)*4)-.77*bump((v-line)*12))
    if(shark) {
      d+=3.8*bump((x-54)/51)*bump((v+.43)*4.6)
      d-=1.4*bump((x-143)/22)*bump((v+.52)*5)
      // Flatten the cheeks ahead of the jaw and hollow the five branchial folds.
      d+=1.9*bump((x-ex+3)/27)*bump((y-ey-ry-3)/6)
      d-=1.3*bump((x-ex-rx-15)/9)*bump((y-ey-12)/7)
      const g=(x-spec.gill+2.7)/(dog ? 9 : 8)
      d+=.72*cos(2*PI*(g+.051*y/8))*bump((g-2)/2.6)*bump((v+.25)*3.1)
      if(dog) d+=6.5*bump((x-778)/68)*bump(v*8.5)
    } else if(chimera) {
      d+=3.1*bump((x-22)/18)*bump((v-.07)*3)
      d-=1.55*bump((x-48)/15)*bump((v+.23)*3.2)
      d+=2.1*bump((x-122)/19)*bump((v+.06)*3.4)
      d+=1.65*bump((x-44)/18)*bump((v-.45)*4.6)
    } else if(pearl) {
      // Fold of the gill plate and the rounded adductor of the jaw.
      const plate=x-216+34*v*v
      d+=2.6*bump(plate/19)-1.8*bump((plate+20)/9)
      d+=1.1*bump((x-98)/60)*bump((y+40)/14)
      const ripple=sin((x+26*v-4*v*v)*.269+.32*sin(v*7))
      d+=.54*ripple*bump((v-.12)*1.9)*limit((x-237)/50)*limit((740-x)/132)
    } else if(rat) {
      d+=3.3*bump((x-9)/10)*bump((y+14)/8)
      d+=1.7*bump((x-128)/64)*bump((v+.53)*9)
    }
    const end=shark ? 861 : chimera ? 677 : 890
    return d*w*w*limit((x-2)/13)*limit((end-x)/120)
  }
  const umber=new T.Color(0x6d4135), nacre=new T.Color(0xe2e1d7), steel=new T.Color(0x58758c)
  const bronze=new T.Color(0xb48962), frosted=new T.Color(0xa6bdca), graphite=new T.Color(0x24202b)
  function closeSkin(x,v,w,y,halfHeight,i,j) {
    const salt=noise(i,j)
    const variation=sin(x*.039+v*6.8+sin(.073*x-v*4))*cos(x*.031-8*v+w)
    const grain=sin(.28*x+6*v+2*w)*sin(y*.61+sin(x*.08))
    const head=1-limit((x-spec.gill+27)/48)
    const line=canal(x)
    const flank=bump((v-line)*6)
    const [ex,ey,rx,ry]=spec.eye
    const shade=bump((Math.hypot((x-ex)/rx,(y-ey)/ry)-1.15)*4.3)
    let c=dye(side,shoulder,1.6*v+.06*variation).lerp(back,limit(2.5*v-1.48))
    if(chimera) {
      // A narrow ivory seam divides the marbled sides from a chestnut saddle.
      // Sinuous, interconnecting loops break into small reticulations on the head.
      const h=limit((x-105)/86), end=limit((811-x)/227)
      const u=v+.038*variation+.019*grain
      const field=sin(.14*x+1.32*sin(.091*y+.036*x)+.42*w)
        +.86*cos(.225*y+.061*x+1.05*sin(.093*x-.137*y))
        +.56*sin(.294*x-.118*y+1.48*sin(.168*y+.03*x))
      const mesh=bump((field+.14*salt)*1.65)
      const seam=bump((u-.681)*20)
      const wash=limit((u+.72)*2.01)*end
      c.lerp(belly,limit(-v*1.16)).lerp(umber,.15*wash)
      c.lerp(steel,.28*bump((u+.41)*6)).lerp(back,.24*head)
      c.lerp(nacre,(.07+.61*h)*wash*mesh*limit((.72-u)*8))
      c.lerp(umber,.42*wash*limit((u-.695)*19))
      c.lerp(nacre,h*(.8*seam+.26*bump((u-line-.08)*21)))
      c.lerp(white,.12*limit(variation+.43)*wash)
      c.lerp(steel,.21*bump((x-123)/61)*bump((v+.39)*3.4))
      const mask=limit((96-x)/58)*bump((v-.21)*2.6)
      c.lerp(umber,.41*mask).lerp(back,.38*limit((salt+.31)*1.5)*mask)
      c.lerp(nacre,.16*bump((x-61)/20)*bump((y+11)/12))
      c.lerp(white,.29*limit(variation+.35)*bump((x-115)/50)*bump((v-.65)*5))
      c.lerp(back,.32*limit((x-551)/185))
    } else if(dog) {
      const border=-.26+.097*sin(.017*x)+.14*bump((x-154)/42)-.25*bump((x-71)/33)
      const wash=limit(.48+2.96*(border-v)+.077*variation+.035*grain+.029*salt)
      c.lerp(steel,.083+.051*variation).lerp(belly,wash)
      c.lerp(back,.22*head*limit(v+.56)).lerp(back,.22*bump((v+.03)*5))
      c.lerp(frosted,.19*bump((v-line-.144)*9)).lerp(shoulder,.23*flank)
      c.lerp(side,limit(.53+.17*variation)*bump((x-161)/45)*bump((v+.37)*5.5))
      c.lerp(nacre,.03*limit((salt-.89)*9)*limit(v+.5))
      c.lerp(back,.42*bump((x-87)/43)*bump((y-8+.26*(x-71))/9))
      c.lerp(shoulder,.59*bump((x-36)/29)*bump((v+.56)*5))
      if(master) for(let k=0;k<dogSpots.length;k++) {
        const [u,a,r]=dogSpots[k]
        if(abs(u-x)>13) continue
        const du=(x-u+(w<0 ? noise(k,12)*3 : 0))/(r*1.14)
        const dv=(v-a+(w<0 ? noise(k,17)*.057 : 0))*halfHeight/r
        const d=Math.hypot(du,dv)+.091*salt+.092*grain
        c.lerp(white,limit(1.87-1.36*d)*(.75+.16*noise(k,5)))
      }
    } else if(lantern) {
      // Dark saddle and counterilluminating belly separated by a band of
      // bronze, pebbled skin. The black flank mark trails off to a fine spur.
      const border=-.445+.048*sin(x*.021)+.15*bump((x-186)/82)+.25*bump(x/57)
      const spur=bump((v+.11+.16*sin((x-571)*.024))*6.2)*limit((x-526)/30)*limit((718-x)/50)
      const wedge=limit((x-584)/38)*limit((730-x)/61)*limit(1.1-3.4*(v+.29))
      const patch=bump((x-753)/39)*bump((v+.247)*3)
      const dark=limit(.5+14*(border-v)+.14*grain+.12*salt+.12*variation)
      const speck=limit((salt+.45*grain-.29)*1.36)
      c.lerp(bronze,.42*bump((v+.23)*3.3)).lerp(steel,.36*bump((v-.26)*6))
      c.lerp(frosted,.14*flank).lerp(black,.57*speck)
      c.lerp(black,.31*bump((x-ex)/42)*bump((y+13)/13))
      c.lerp(belly,max(dark,limit(1.64*spur),wedge,limit(patch*1.61)))
      c.lerp(frosted,.058*speck*(1-.88*dark))
      const muzzle=limit((181-x)/66)
      c.lerp(steel,.55*muzzle*bump((v+.62)*7))
      c.lerp(black,.68*muzzle*bump((v-.04)*3.6))
      c.lerp(frosted,.45*muzzle*bump((v+.78)*5.71)*bump((x-38)/45))
      c.lerp(frosted,.36*speck*muzzle*bump((v-.37)*4.5))
      c.lerp(steel,.48*bump((y-ey-17+.06*(x-ex))/3.6)*bump((x-ex)/43))
    } else if(pearl) {
      // Highly directional, striated silver over a violet-black back.
      const field=limit((x-200)/96)*limit((856-x)/172)
      const phase=(x+26*v-4*v*v)*.269+.32*sin(v*7)+.15*variation
      const glint=.5+.5*cos(phase+.16*sin(y*.31)+.12*salt)
      const crests=glint**4*field
      const dorsum=limit((v-.674+.033*grain+.021*variation+.043*salt)*9)
      const plate=x-216+34*v*v
      const keel=limit((x-244)/53)*limit((568-x)/80)
      c=dye(side,belly,limit(-v*1.7))
      c.lerp(steel,.074+.087*variation).lerp(nacre,.32*glint*field)
      c.lerp(white,.69*crests).lerp(edge,.51*(1-glint)**4*field)
      c.lerp(white,.42*bump((v-.45+.033*grain)*9)).lerp(back,dorsum)
      c.lerp(graphite,.91*bump((v+.41+.011*variation)*9)*keel)
      c.lerp(steel,.51*bump((v+.62)*4)*field)
      c.lerp(black,.51*bump((v+.98)*14)*keel)
      c.lerp(steel,.75*bump((v+.76)*11))
      c.lerp(black,.55*bump((plate+23)/12)*bump((v-.26)*2))
      c.lerp(graphite,.71*bump((x-122)/88)*bump((y+39)/26))
      c.lerp(black,.65*bump((x-205+v*25)/11)*bump((v+.41)*3))
      c.lerp(graphite,.63*bump((x-217-v*8)/8)*bump((v-.37)*2.3))
      c.lerp(black,.51*bump((x-49+v*19)/14)*bump((v+.41)*2.3))
      c.lerp(graphite,.66*bump((x-167-v*15)/35)*bump((v+.72)*9))
      c.lerp(frosted,.31*bump((x-205+v*25)/15)*bump((v+.1)*4))
      c.lerp(graphite,.68*bump((x-17)/27))
    } else {
      c.lerp(belly,limit(-v*1.8)).lerp(steel,.19+.1*variation)
      c.lerp(edge,.66*bump((x-132)/86)*bump((v+.72)*3))
      c.lerp(shoulder,.33*flank).lerp(back,.31*head)
    }
    if(shark) c.lerp(web,limit((x-742)/98)*.92)
    c.lerp(edge,.49*shade)
    const muscle=cos(.31*x+2.45*abs(v-.1)+.21*variation)*(.028+.032*flank)*(1-head)
    return c.multiplyScalar(1+.062*variation+.04*grain+salt*(shark ? .1 : .068)+muscle)
  }
  function paint(x,v,w,i,j) {
    const grain=sin(x*.873+34*v+18*w)*sin(15*w+4*v-.318*x)
    let hue=dye(side,shoulder,v*1.8).lerp(back,limit((v-.52)*2.05))
    if(dog) {
      const bound=-.36+.14*sin(x*.017)+.24*bump((x-215)/35)
      hue.lerp(belly,limit((bound-v)*4+.32)).lerp(shoulder,.38*bump((v-.08)*17))
    } else if(lantern) {
      const line=-.43+.075*sin(x*.021)+.68*bump((x-596)/38)+.39*bump((x-756)/18)
      hue.lerp(belly,limit(.5+7*(line-v))).lerp(black,.44*bump((v-.12)*6))
      hue.lerp(iris,.17*bump((x-124)/19)*bump((v-1)*10))
    } else {
      hue.lerp(belly,limit(-v*1.5))
      if(chimera) {
        const swirls=sin(.082*x+1.9*sin(v*5+.024*x))+cos(13*v+1.5*sin(x*.044))
        const stripe=bump((v-.52+.086*sin(x*.042))*8)
        hue.lerp(belly,limit(.73*stripe+.68*swirls+.25*grain)*limit(v+.66))
        hue.lerp(back,limit(-swirls*.82)*limit(1+v))
      } else if(pearl) {
        hue.lerp(white,.86*bump((v-.12)*5)).lerp(edge,.85*bump((v+.71)*9))
        hue.lerp(iris,.19*bump((x-243)/53)*bump(v*3))
      } else {
        const scale=((i+j)%2 ? -.12 : .15)+.065*sin(6*v+x*.058)
        hue.lerp(edge,.43*bump((x-132)/84)*bump((v+.75)*4))
        hue.multiplyScalar(1+scale*limit((x-188)/61))
      }
    }
    if(shark) hue.lerp(web,limit((x-753)/85)*.92)
    return hue.multiplyScalar(1+grain*(pearl ? .15 : .095))
  }

  // Preserve the principal changes of profile at each level of detail.
  const stations=[], sections=lod(32,12,8,dog ? 192 : chimera ? 160 : 144), controls=spec.body
  for(let i=0;i<controls.length-1;i++) {
    if(low && i>1 && i%3===2 && i<controls.length-3) continue
    const p=controls[max(i-1,0)], a=controls[i], b=controls[i+1], q=controls[min(i+2,controls.length-1)]
    const d=b[0]-a[0]
    const step=a[0]<spec.gill ? 1.06 : a[0]>(chimera ? 545 : 760) ? 3.7 : chimera||dog ? 1.36 : 2
    const cuts=lod(Math.ceil(d/(a[0]<spec.gill ? 5 : a[0]>692 ? 19 : 9.5)),Math.ceil(d/55),1,Math.ceil(d/step))
    for(let k=0;k<cuts;k++) {
      const t=k/cuts
      stations.push(a.map((v,j)=>{
        const m=(b[j]-p[j])/(b[0]-p[0]), n=(q[j]-v)/(q[0]-a[0])
        return mix(v,b[j],t*t*(3-2*t))+d*t*(1-t)*(m*(1-t)-n*t)
      }))
    }
  }
  stations.push(controls.at(-1))
  if(master && !pearl) {
    const [,top,bot,w]=stations[0], radius=(top-bot)*.5, mid=(top+bot)*.5
    const depth=.67*stations[1][0]
    stations[0][0]=depth
    for(let k=4;k>0;k--) {
      const a=k*PI/10
      stations.unshift([depth*(1-cos(a)),mid+radius*sin(a),mid-radius*sin(a),w*sin(a)])
    }
    stations.unshift([0,mid+radius*.2,mid-radius*.2,w*.2])
  }
  strip(stations.length-1,sections,(_,t,i,j)=>{
    const [x,top,bot,width]=stations[i], v=sin(2*PI*t), w=cos(2*PI*t)
    if(high) {
      const y=mix(bot,top,.5+.5*v), d=relief(x,v,y,w)
      const texture=noise(i,j)*(chimera ? .018 : rat ? .068 : .035)*min(1,width/12)
      return point(x,y,width*w+Math.sign(w)*(d+texture*w*w),closeSkin(x,v,w,y,.5*(top-bot),i,j))
    }
    return point(x,mix(bot,top,.5+.5*v),width*w,paint(x,v,w,i,j))
  },false,true)
  const firstTail=sections*(stations.length-1)
  if(master) {
    const [x0,a,b]=stations[0], [x1,c,d]=stations.at(-1)
    const fore=point(x0,(a+b)/2,0,closeSkin(0,0,0,(a+b)/2,(a-b)/2,0,0))
    const aft=point(x1,(c+d)/2,0,web)
    for(let j=0;j<sections;j++) {
      const next=(j+1)%sections
      indices.push(fore,next,j,aft,firstTail+j,firstTail+next)
    }
  } else for(let j=1;j<sections-1;j++) indices.push(0,j+1,j,firstTail,firstTail+j,firstTail+j+1)
  function hull(x) {
    let i=0
    if(master) {
      let end=stations.length-1
      while(end-i>1) {
        const j=(end+i)>>1
        if(stations[j][0]<x) i=j
        else end=j
      }
    } else while(i<stations.length-2 && x>stations[i+1][0]) ++i
    const a=stations[i],b=stations[i+1]
    const t=limit((x-a[0])/(b[0]-a[0]))
    return [mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)]
  }
  // Project fine details onto the facets of the current LOD.
  function skin(x,y) {
    const [top,bot,w]=hull(x)
    const v=limit(abs(2*y-top-bot)/(top-bot)), step=2*PI/sections
    const a=min(sections/4-1,Math.floor(Math.asin(v)/step))*step
    const arc=mix(cos(a),cos(a+step),(v-sin(a))/(sin(a+step)-sin(a)))
    return high ? w*arc+relief(x,Math.sign(2*y-top-bot)*v,y,arc) : w*arc
  }
  function finColor(t,r,i) {
    let c=dye(shoulder,web,.25+.85*r)
    if(chimera) c.lerp(frosted,.42*bump((r-.67)*2))
    if(pearl) c.lerp(side,.35*r)
    c.lerp(edge,limit((r-.72)*3.4))
    return c.multiplyScalar((i%2 ? .92 : 1.08)*(1-.124*sin(6*t)))
  }
  // The inspection fins have two skins around a fleshy leading edge, a
  // convex root and a rippled trailing margin. Rays bifurcate near the
  // tips in the bony fishes. Adipose tissue has no fin rays.
  function membrane(n,m,rays,thickness,paired,vertex,caudal=false) {
    const attachment=[], edgeRows=[]
    for(const face of [1,-1]) {
      let last
      const leading=[], trailing=[]
      for(let i=0;i<=n;i++) {
        const t=i/n, row=[]
        for(let j=0;j<=m;j++) {
          const r=j/m, g=noise(i,j)
          const phase=2*PI*(t*rays+.13*sin(12*t+1.9*r)+.045*sin(41*t-2*r))
          const branch=!shark&&!chimera ? limit((r-.59)*4) : 0
          const ray=rays ? mix((.5+.5*cos(phase))**4,(.5+.5*cos(2*phase))**2,branch) : 0
          const axial=Math.pow(max(0,sin(PI*t)),.46)
          const span=1-r
          const leadingMass=bump((t-.074)*8.7)
          const thicknessAtPoint=thickness*axial*Math.pow(span,.76)*(.53+.8*leadingMass)
          const ridge=ray*(shark ? .087 : chimera ? .113 : .33)*Math.pow(span,.39)
          const h=.095+thicknessAtPoint+ridge
            +(caudal&&shark ? 2.24*axial*bump((r-.18)*5.1) : 0)
          const scallop=(1-ray)*r**6*axial*(shark ? .0017 : chimera ? .014 : .011)
          const [x,y,z]=vertex(t,r*(1-scallop))
          const c=dye(shoulder,web,.22+.91*r)
          if(chimera) {
            // Dusky basal shield and flecked, amber patch on the broad wings.
            const root=limit(1.4-3*r+.076*g)
            const spots=.5+.5*sin(.51*x+.33*z+.94*sin(.21*x)+1.26*sin(.29*z))
            const shield=paired ? limit((.52-r)*14+.14*g)*limit((.78-t)*7+.18*g) : 0
            const seam=limit((r-.76)*4.4+.07*g)
            c.lerp(frosted,.36*(1-root)).lerp(umber,.31*root)
            c.lerp(edge,.69*shield)
            if(paired) {
              c.lerp(bronze,shield*limit((spots-.43)*2.4)*bump((t-.28-.17*r)*6.6))
              c.lerp(nacre,.28*limit(.76*spots-.29)*bump((r-.53)*14))
            } else {
              c.lerp(steel,.38*root).lerp(back,.42*seam)
              c.lerp(frosted,.24*bump((r-.21)*12))
            }
            c.lerp(edge,seam*limit(.49+.45*t+.053*g))
            c.lerp(edge,.48*limit((r-.953)*22))
          }
          if(shark) {
            const underside=paired && face<0
            const gradient=limit(1-r*1.33+.13*sin(8*t))
            const silver=limit((r-.965)*31)*limit(.63+t)
            c.lerp(back,.43*leadingMass).lerp(edge,.35*gradient)
            if(dog) {
              const mark=caudal ? bump((r-.5)*4.8)*limit(1.21-t*2.36) :
                bump((r-.18)*6.8)*limit(t+.43)
              c.lerp(edge,.73*mark).lerp(side,.32*bump((r-.64)*5.2))
              if(underside) c.lerp(belly,.92-.65*r)
              c.lerp(nacre,silver*(caudal ? .61 : .81))
            } else {
              const sheen=limit((r-.38)*2.1+.11*sin(t*8))
              c.lerp(belly,.71*gradient).lerp(steel,.42*sheen)
              c.lerp(frosted,(paired ? .41 : .18)*sheen*(.53+.47*t))
              c.lerp(black,.46*bump((r-.16)*5.4)*limit(t*3))
              c.lerp(frosted,.18*silver)
            }
          }
          if(pearl) {
            // Pale ray ends and black flecks along the principal rays.
            c.lerp(side,.34+.32*r).lerp(nacre,.33*ray)
            c.lerp(graphite,.52*limit((g-.43)*1.95)*ray)
            c.lerp(steel,.35*bump((r-.145)*5.2))
            if(caudal) c.lerp(edge,.64*limit(1.2-4*r))
          }
          const ink=(shark ? .042 : chimera ? .16 : .33)*(ray-.26)+.096*g+.075*sin(7*t+.93*r)
          c.multiplyScalar(1+ink)
          row.push(point(x,y+(paired ? face*h : 0),z+(paired ? 0 : face*h),c))
        }
        if(last) stitch(last,row,false,face<0)
        leading.push(row[0])
        trailing.push(row[m])
        if(i===0 || i===n) {
          if(face===1) edgeRows.push(row)
          else stitch(edgeRows[i ? 1 : 0],row,false,i===0)
        }
        last=row
      }
      if(face>0) attachment.push(leading,trailing)
      else {
        stitch(attachment[0],leading)
        stitch(attachment[1],trailing,false,true)
      }
    }
  }
  const rows=lod([0,.23,.47,.79,.95,1],[0,.71,1],[0,1])
  spec.fins.forEach(([from,to,sign,tips],k)=>{
    if(master) {
      const adipose=pearl && k===1
      const rays=adipose ? 0 : min(64,Math.round((to-from)/8)+5)
      const height=shark ? 31 : k===0 ? 26 : 15
      const thickness=shark ? 7.4 : k===0 ? 3.4 : 1.9
      membrane(adipose ? 44 : rays*6,height,rays,thickness,false,(t,r)=>{
        const [a,b]=curved(tips,t)
        const x=pearl && k===2 ? mix(from,to,t*t) : mix(from,to,t)
        const y=hull(x)[sign>0 ? 0 : 1]-sign*(shark ? 3.9 : pearl ? 4.35 : 2.74)
        const sweep=chimera&&k===0 ? 7.6 : shark ? (dog&&k===0 ? 5 : 3) : 0
        const lift=(1-t)*sin(PI*r)
        const edgeLift=r*r*(1.35*sin(6*t)+.4*sin(23*t))
        const fold=chimera && k>0 ? 1.93*sin(11*t+.55*r)*r*r : 0
        return [mix(x,a,r)-sweep*lift,mix(y,b,r),edgeLift+fold]
      })
      return
    }
    const n=lod(min(44,10+Math.ceil((to-from)/15)),min(24,8+Math.ceil((to-from)/32)),tips.length-1)
    strip(n,rows.length-1,(t,_,i,j)=>{
      const r=rows[j], x=mix(from,to,pearl && k===2 ? t*t : t), y=hull(x)[sign>0 ? 0 : 1]-sign*3
      const [a,b]=path(tips,t)
      const serration=i%2 && !shark && !low ? (rat ? 2.2 : 1) : 0
      const curve=(chimera && k===0 ? 7 : shark&&(!dog||k===1) ? 3 : dog ? 5 : 0)*sin(PI*r)*(1-t)
      const c=finColor(t,r,i)
      if(shark || (chimera && k===0)) c.lerp(edge,.45*(i===0))
      if(dog) c.lerp(nacre,.49*limit((r-.92)*13))
      if(lantern) c.lerp(frosted,.13*r*r)
      if(pearl) c.lerp(side,.54)
      return point(mix(x,a,r)-curve,mix(y,b-sign*serration,r),r*1.7*sin(PI*t*3),c)
    },sign<0)
  })

  // Shark caudal fin follows the upward bend in the vertebral column. The
  // pearlside's two lobes instead radiate from a straight caudal peduncle.
  if(shark) {
    // Each pair of stations spans the upper crest to the ventral free edge.
    // The rear part of the upper lobe carries a subterminal notch in spinax.
    const rails=dog ? [
      [783,13,785,-12],[806,17,819,-43],[822,26,838,-70],[829,32,850,-77],
      [834,36,857,-70],[841,41,856,-38],[846,44,862,-16],[863,55,887,4],
      [904,83,925,28],[937,106,966,61],[972,121,987,92],[989,125,997,108],[998,122,1000,116]
    ] : [
      [785,14,784,-12],[803,22,810,-41],[821,34,835,-74],[828,38,845,-69],
      [837,45,864,-44],[881,71,908,-7],[923,89,939,32],[940,96,948,53],
      [947,98,961,45],[976,104,988,76],[992,104,997,91],[998,102,1000,98]
    ]
    function span(t,r) {
      const [x,y,u,v]=curved(rails,t)
      const bow=sin(PI*r)*sin(t*PI)
      return [mix(x,u,r)-3*bow,mix(y,v,r)+1.7*bow,.88*bow*sin(13*t)]
    }
    if(master) membrane(210,35,36,5.94,false,span,true)
    else strip(lod(38,23,12),rows.length-1,(t,_,i,j)=>{
      const r=rows[j], [x,y,z]=span(t,r)
      const c=dye(back,web,r)
      if(dog) c.lerp(nacre,.38*limit((r-.935)*16))
      else c.lerp(steel,.44*r)
      return point(x,y,z,c)
    })
  } else if(pearl) {
    const tips=[[1000,-92],[998,-87],[995,-78],[964,-47],[927,-8],[926,8],[968,46],[995,80],[998,87],[1000,92]]
    if(master) {
      const ribs=22
      membrane(ribs*6,23,ribs,3.5,false,(t,r)=>{
        const [x,y]=curved(tips,t)
        const base=833
        const u=x===1000 && r>.997 ? 1 : r
        return [mix(base,x,u),mix((2*t-1)*33,y,u),u*u*(sin(2*PI*t)*2+sin(t*23))]
      },true)
    } else strip(lod(36,24,12),rows.length-1,(t,_,i,j)=>{
      const r=rows[j], [x,y]=path(tips,t)
      const base=833
      const color=finColor(t,r,i)
      color.lerp(side,.46*r)
      return point(mix(base,x,r),mix((2*t-1)*33,y,r),2*r*sin(t*PI*2),color)
    },true)
  }

  // Fine tapered rods (leading dorsal spines and the grenadier's chin barbel).
  function rod(points,base,tip) {
    if(master) {
      const barbel=points.at(-1)[1]<0
      const count=barbel ? 24 : 48
      strip(count,18,(t,a)=>{
        const [x,y,r]=curved(points,t)
        const q=a*PI*2, ridge=cos(q*(barbel ? 2 : 5))
        const radius=r*(1+.047*ridge+.023*sin(27*t+2*q))
        const c=dye(base,tip,.18+.82*t)
        c.multiplyScalar(1+.12*ridge+.086*sin(t*45+a*7))
        return point(x+radius*cos(q),y,radius*sin(q)*.85,c)
      },!barbel,true)
      if(chimera) {
        // A file of tiny recurved points on the trailing side of the spine.
        for(let k=0;k<14;k++) {
          const s=.55+.028*k, [x,y,r]=curved(points,s)
          strip(4,6,(t,a)=>{
            const radius=(.85-.24*s)*(1-.94*t)
            return point(x+r*.77+2.48*t,y+radius*cos(a*2*PI)-1.16*t*t,radius*sin(a*2*PI),dye(web,belly,t))
          },false,true)
        }
      }
      return
    }
    const n=lod(4,3,1)
    strip(n,lod(6,4,3),(t,a)=>{
      const [x,y,r]=path(points,t)
      return point(x+r*cos(2*PI*a),y,r*sin(2*PI*a),dye(base,tip,t))
    },points[0][1]<points.at(-1)[1],true)
  }
  if(chimera) rod([[151,58,5],[168,119,3.8],[198,176,.54]],edge,belly)
  if(dog) {
    rod([[355,48,4],[369,73,3.2],[390,91,.5]],back,belly)
    rod([[657,20,3.9],[670,42,2.8],[686,54,.6]],back,belly)
  }
  if(lantern) {
    rod([[322,51,4],[338,83,2.7],[357,105,.5]],edge,nacre)
    rod([[602,31,5],[618,75,3.6],[644,109,.5]],edge,nacre)
  }
  if(rat) {
    rod([[251,90,4],[285,164,2.5],[309,201,.45]],web,side)
    rod([[41,-52,3.4],[42,-79,2.2],[54,-96,.65]],edge,side)
  }

  const aqua=new T.Color(0x81dad2), bone=new T.Color(0xe6d5b6)
  for(const sign of [-1,1]) {
    const flip=sign<0
    function localColor(x,y) {
      const [top,bot,w]=hull(x)
      const v=2*limit((y-bot)/(top-bot))-1
      const lateral=sign*Math.sqrt(max(0,1-v*v))
      return closeSkin(x,v,lateral,y,(top-bot)/2,Math.floor(x),Math.floor(y+w))
    }
    spec.pairs.forEach(([[x0,y0],[x1,y1],tips],k)=>{
      if(master) {
        const rays=k ? 12 : chimera ? 37 : shark ? 23 : 15
        const thickness=k ? 4.8 : pearl ? 3.8 : 8.4
        const spread=k ? 7 : chimera ? 21 : shark ? 13 : 7
        membrane(rays*6,k ? 17 : 32,rays,thickness,true,(t,r)=>{
          const [a,b,c]=curved(tips,t)
          const u=mix(x0,x1,t), v=mix(y0,y1,t)
          const root=max(1,skin(u,v)-6.4)
          const arch=spread*sin(PI*r)*(.9-.45*t)
          const sweep=spread*(.09+.25*(1-t))*sin(PI*r)
          const twist=(chimera ? 4.2 : 1.6)*r*r*(sin(PI*t*1.4)+.18*cos(14*t))
          return [mix(u,a,r)-sweep,mix(v,b,r)+arch+twist,sign*mix(root,c,r)]
        })
        return
      }
      const n=lod(k ? 10 : 22,k ? 6 : 12,tips.length-1)
      const spread=k ? 6 : chimera ? 23 : 11
      strip(n,rows.length-1,(t,_,i,j)=>{
        const r=rows[j], u=mix(x0,x1,t), v=mix(y0,y1,t), [a,b,c]=path(tips,t)
        const x=mix(u,a,r)-spread*.23*sin(PI*r)
        const y=mix(v,b,r)+spread*sin(PI*r)*(.94-.52*t)
        const z=mix(max(1,skin(u,v)-5),c,r)
        const shade=finColor(t,r,i)
        if(dog) shade.lerp(belly,.42*limit((r-.92)*13))
        if(lantern) shade.lerp(frosted,.33*r*r)
        if(pearl) shade.lerp(side,.56)
        if(chimera) {
          shade.lerp(edge,.59*limit((.55-r)*3))
          shade.lerp(bronze,.66*bump((r-.37)*6)*bump((t-.26)*4))
        }
        return point(x,y,z*sign,shade)
      },flip)
    })

    // Circular patches hug the hull. Separate rings let the cornea, iris and
    // orbital rim share one smooth surface with the adjacent skin.
    function disk(cx,cy,rx,ry,n,center,rings) {
      const middle=point(cx,cy,sign*(skin(cx,cy)+center[0]),center[1],center[2])
      let prev
      for(const [r,h,pigment,emission] of rings) {
        const row=[]
        for(let i=0;i<n;i++) {
          const a=2*PI*i/n, x=cx+rx*r*cos(a), y=cy+ry*r*sin(a)
          const c=typeof pigment==='function' ? pigment(a,i) : pigment
          row.push(point(x,y,sign*(skin(x,y)+h),c,emission))
        }
        if(prev) stitch(prev,row,true,flip)
        else for(let j=0;j<n;j++) {
          if(flip) indices.push(middle,row[j],row[(j+1)%n])
          else indices.push(middle,row[(j+1)%n],row[j])
        }
        prev=row
      }
    }
    const [ex,ey,rx,ry]=spec.eye
    const irisTone=(a,i)=>dye(iris,white,.08+.15*cos(2*a)).multiplyScalar((.94-.38*sin(a))*(i%2 ? .85 : 1))
    const eyeDepth=ry*(shark ? .43 : .36)
    const eyeRings=low ? [[.64,.78,black],[1,.21,iris]] :
      [[.62,.77,black],[.71,.63,iris],[.88,.45,irisTone],[1,.32,black],[1.16,.05,side]]
    // Convex cornea, recessed iris and a dark limbus inside an asymmetric lid.
    function closeEye() {
      const samples=master ? 144 : 36, center=skin(ex,ey)
      const zSlope=(skin(ex+rx*.23,ey)-skin(ex-rx*.23,ey))/(rx*.46)
      const ySlope=(skin(ex,ey+ry*.23)-skin(ex,ey-ry*.23))/(ry*.46)
      const depth=ry*(shark ? .53 : .46)
      const abyss=new T.Color(0x060910), ocean=new T.Color(chimera ? 0x38423d : lantern ? 0x22758a : 0x263237)
      const eyeStone=new T.Color(chimera ? 0xc4ccc7 : dog ? 0x9d9472 : pearl ? 0xc4c7ce : 0x24242c)
      const border=dog ? .62 : lantern ? .608 : chimera ? .617 : .445
      const middle=point(ex-.055*rx,ey-.028*ry,sign*(center+depth-.055*rx*zSlope-.028*ry*ySlope),
        dye(abyss,pupil,.73).lerp(ocean,lantern ? .41 : pearl ? .024 : .084))
      let prev
      for(let k=1;k<=45;k++) {
        if(!master && ![5,10,15,20,23,24,26,29,32,34,35,37,39,41,43,45].includes(k)) continue
        const row=[]
        const r=k<24 ? border*k/24 : k<34 ? mix(border,.88,(k-24)/10) : .88+.03*(k-34)
        for(let i=0;i<samples;i++) {
          const a=i*2*PI/samples, u=cos(a), v=sin(a)
          const lid=limit((r-.776)/.36)
          const canthus=shark ? (lantern ? .6 : .42)*u*u*lid : 0
          const eccentric=(pearl || chimera) ? .019*sin(4*a+.2)+.009*cos(9*a-.31) : 0
          const px=u*r*(1+canthus+eccentric)-.055*limit(1-r/.88)
          const py=v*r*(1-(shark ? .139*u*u*lid : 0)+eccentric)-.028*limit(1-r/.88)
            +(shark ? -.14*u*lid+(lantern ? .118 : .058)*lid : .033*u*lid)
          const x=ex+px*rx, y=ey+py*ry
          const surface=skin(x,y)
          const curve=depth*(1-.79*r*r)
          const dome=center+zSlope*rx*px+ySlope*ry*py+curve
          const lidFold=ry*((shark ? .142-.052*u : .094)*bump((r-1.062)*19)+.028*bump((r-1.15)*36))
          const base=surface+lidFold+.21-.37*limit((r-1.15)/.06)
          const z=mix(max(dome,surface+ry*.077),base,limit((r-.834)/.224))
          const ragged=noise(i,10)*.008+.004*sin(9*a)
          let c
          if(r<border) {
            // A very soft corneal reflection. Keep specular response in the
            // material and avoid stamping the same bright white dot on each eye.
            const reflection=bump((py-.27+.31*px*px)*14)*limit(1.1-abs(px)*2.7)
            const depthTint=bump(px*1.82)*bump((py+.23)*3.1)
            c=dye(abyss,pupil,.73*(1-r))
            c.lerp(ocean,lantern ? .3+.37*depthTint : (pearl ? .035 : .12)*depthTint)
            c.lerp(steel,reflection*(pearl ? .16 : .071))
            const gleam=bump((px+.09+.16*py)*10)*bump((py-.27)*9)
            c.lerp(frosted,(lantern ? .064 : chimera ? .22 : .13)*gleam)
            if(dog) c.lerp(eyeStone,.77*limit((py-.24-.28*px*px+.08*px+.014*noise(i,k))*6.1))
            if(lantern) c.multiplyScalar(.64+.42*bump(px*2.4)*bump(py*3)+.062*noise(i,k))
          } else if(r<.91) {
            const t=limit((r-border+ragged)/(.91-border))
            const ray=noise(i,4)*.075+.043*sin(a*38+t*1.9)+noise(i,k)*.106
            const scattering=limit(.71+.38*sin(PI*t)+ray-.24*v)
            c=dye(eyeStone,iris,.28+.18*sin(8*a+2*t))
            const gold=limit(.27+.43*sin(a*3.3)+.14*sin(a*7+t))
            if(dog || chimera) c.lerp(bronze,.26*gold).lerp(white,.64*limit(-v+.33*u))
            if(pearl) c.lerp(white,.45*limit(1.15-t)).lerp(steel,.57*limit(.87*v-.42*u))
            if(pearl) c.lerp(graphite,.48*limit(v+.27*u)*bump((t-.72-.19*u)*5.4))
            if(chimera) c.lerp(graphite,.64*limit(v+.35*u)*bump((t-.62)*3.7))
            if(dog) c.lerp(graphite,.42*limit(v+.49*u)*bump((t-.68)*4.23))
            if(lantern) c.lerp(frosted,.28*bump((t-.912)*12))
            const pepper=limit((noise(i,k)-.46)*1.8+ray)
            c.lerp(abyss,limit(.026+.45*bump(t*10)+.74*bump((t-1)*9)+(pearl ? .1 : .59)*pepper))
            c.multiplyScalar(max(.1,scattering+ray*(pearl ? .34 : .91)))
          } else {
            c=dye(black,edge,.31*limit((r-.912)*19))
            const rim=bump((r-1.035)*21)
            if(shark) {
              const opening=limit(.5+.89*(lantern ? v-u*.32 : -v-u*.16))
              c.lerp(lantern ? frosted : nacre,(.29+.67*opening)*bump((r-1.009)*14))
              c.lerp(white,.52*opening*rim)
              c.lerp(black,.72*bump((r-1.108)*23)*limit(v+.36))
            } else {
              c.lerp(shoulder,.73*limit((r-.995)*14)).lerp(side,.48*rim)
              c.lerp(steel,.2*bump((r-.96)*26))
            }
            c.multiplyScalar(1+.11*noise(i,k)+.066*sin(12*a+r))
            if(r>1.064) c.lerp(localColor(x,y),limit((r-1.064)*7))
          }
          row.push(point(x,y,sign*z,c))
        }
        if(prev) stitch(prev,row,true,flip)
        else for(let j=0;j<samples;j++) {
          const next=row[(j+1)%samples]
          if(flip) indices.push(middle,row[j],next)
          else indices.push(middle,next,row[j])
        }
        prev=row
      }
    }
    function aperture(cx,cy,rx,ry,spiracle) {
      const core=point(cx,cy,sign*(skin(cx,cy)+.18),black)
      let prev
      for(const [r,h,c] of [[.34,.23,black],[.72,.31,black],[.78,.57,edge],[.91,1.3,shoulder],
        [1,1.64,side],[1.14,1,shoulder],[1.28,.14,side]]) {
        const row=[]
        for(let i=0;i<36;i++) {
          const a=i*PI/18,u=cos(a),v=sin(a)
          const x=cx+rx*r*(u+(spiracle ? .49 : -.25)*v)
          const y=cy+ry*r*(v+.17*cos(2*a))
          const lip=spiracle ? limit(.61+.47*u) : limit(.72-.37*u-.41*v)
          const value=c.clone().multiplyScalar(.76+.25*v+.1*sin(7*a))
          if(r>.78) value.lerp(localColor(x,y),limit(.45+(r-.88)*1.4))
          if(lantern&&!spiracle&&r>.76) value.lerp(frosted,.34*limit(-v-.44*u))
          row.push(point(x,y,sign*(skin(x,y)+h*(.43+lip)),value))
        }
        if(prev) stitch(prev,row,true,flip)
        else for(let i=0;i<36;i++) {
          if(flip) indices.push(core,row[i],row[(i+1)%36])
          else indices.push(core,row[(i+1)%36],row[i])
        }
        prev=row
      }
      if(!spiracle && !pearl) {
        // Folded anterior nasal flap and a partial view into the rosette.
        strip(18,7,(t,r)=>{
          const x=cx+rx*mix(-.86,lantern ? .38 : .59,r)*(.94-.27*t)
          const y=cy+ry*((2*t-1)*(lantern ? .37-.29*r : .73-.52*r)+.24*sin(r*PI))
          const z=skin(x,y)+2.2+.61*sin(r*PI)-.83*t
          const c=dye(shoulder,side,r*.72).multiplyScalar(.83+.14*sin(t*48))
          return point(x,y,sign*z,c)
        },flip)
      }
    }
    if(high) closeEye()
    if(master) {
      const nose=lantern ? [30,-7,4.6,7.4] : dog ? [35,-13,5.1,3.5] : chimera ? [21,-17,4.3,3.2] : rat ? [29,-8,5.4,3.1] : [41,34,5,3]
      aperture(...nose,false)
      if(shark) aperture(ex+rx+(dog ? 13 : 27),ey+(dog ? 12 : 15),dog ? 4.5 : 6.2,dog ? 3.6 : 5.5,true)
      if(shark || chimera) {
        // Scattered pores in rows on the electroreceptive snout.
        const count=chimera ? 23 : lantern ? 21 : 27
        for(let j=0;j<5;j++) for(let k=0;k<count;k++) {
          const t=(k+.5)/count
          const x=4+(chimera ? 52 : lantern ? 144 : 61)*t+noise(k,j)*1.29
          const [top,bot]=hull(x)
          const v=limit(lantern ? .085+.102*j+.276*bump((t-.15)*6.5)+.028*sin(7*t+j)+.023*noise(j,k) :
            .141+j*.135+.094*sin(6*t+j)+.029*noise(j,k))
          const y=mix(bot,top,v)
          if(Math.hypot(x-nose[0],y-nose[1])<8.4 || Math.hypot(x-ex,y-ey)<rx*1.21) continue
          if(chimera && x<39 && y>-12) continue
          const d=(chimera ? .48 : lantern ? .66 : .33)+.16*noise(k+j,31)
          const c=localColor(x,y)
          const rim=lantern ? dye(c,frosted,.68) : chimera ? dye(c,bronze,.34) : c
          disk(x,y,d,d*.91,8,[.21,edge],[[.48,.22,dye(edge,c,.25)],[.84,.35,rim],[1.24,.14,c]])
        }
      }
    } else if(!high) disk(ex,ey,rx,ry,lod(20,12,7),[eyeDepth+1,pupil],eyeRings.map(([r,h,c])=>[r,h*eyeDepth+.8,c]))
    if(!low && !master) {
      if(!high) disk(ex-rx*.29,ey+ry*.23,rx*.127,ry*.091,lod(8,5,3),
        [eyeDepth+2,white],[[1,eyeDepth+1.45,dye(iris,white,.77)]])
      const nose=lantern ? [30,-7,4.6,7.4] : dog ? [35,-13,5.1,3.5] : chimera ? [21,-17,4.3,3.2] : rat ? [29,-8,5.4,3.1] : [41,34,5,3]
      disk(...nose,lod(8,5,4),[2,black],[[.75,2,black],[1.35,.95,shoulder]])
      if(shark) {
        const u=ex+rx+(dog ? 13 : 27)
        disk(u,ey+(dog ? 12 : 15),dog ? 4.5 : 6.2,dog ? 3.6 : 5.5,lod(10,6,4),[1.2,black],[[.8,1.4,black],[1.06,2.9,edge],[1.27,.7,side]])
      }
    }

    // Lip folds sweep up from underneath the rostrum on the sharks, rabbitfish
    // and grenadier. The pearlside has a superior mouth and projecting jaw.
    const [a,b,w]=spec.mouth
    const folds=high ? [[0,belly],[.29,black],[.67,black],[1,side]] : [[.2,black],[.8,edge]]
    if(master) {
      const groove=new T.Color(lantern ? 0x070810 : 0x21151b)
      const lip=new T.Color(chimera ? 0x875b54 : rat ? 0x715552 : lantern ? 0x91a4b5 : 0x817375)
      const profile=[[-1,-.16],[-.82,.5],[-.58,1.3],[-.4,1.54],[-.29,1.14],[-.2,.43],
        [-.12,.27],[.03,.28],[.17,.35],[.26,.86],[.4,1.68],[.61,1.58],[.83,.68],[1,-.1]]
      strip(66,profile.length-1,(s,_,i,j)=>{
        const t=pearl ? s : s*s, [f,h]=profile[j]
        const span=w*(.72+.14*sin(PI*t)-.26*t)*(.023+.977*limit((1-t)*5))
        const delta=f*span
        const x=mix(a,b,t)-(pearl ? 0 : delta*(1-t))
        const [top,bot]=hull(x)
        const opening=shark ? .19 : rat ? .257 : .2
        const turn=shark ? 2.2*bump((t-.882)/.11) : rat ? 2.9*bump((t-.81)/.14) : 0
        const y=pearl ? mix(21,-44,t)-13*sin(PI*t)-10*bump((t-.19)*8)+delta*(.37+.63*limit(5*t)) :
          bot+((top-bot)*opening+delta)*t+sin(PI*t)*(rat ? 6 : 4)-turn
        const strength=(.35+.65*limit((1-t)*9))*(rat ? 1.6 : chimera ? 1.16 : pearl ? 1.33 : .81)
        const d=(h+.13+.06*sin(87*t))*strength
        const z=i ? skin(x,y)+d*(pearl ? 1 : s) : 0
        const c=localColor(x,y)
        c.lerp(lip,(shark ? .77 : .53)*limit(1-abs(f)*.89))
        c.lerp(groove,limit((.4-abs(f))*6)).lerp(black,.89*limit((.23-abs(f))*6))
        c.multiplyScalar(1-.075*cos(197*t)-.033*noise(i,j))
        return point(x,y-d*(pearl ? 0 : 1-s),z*sign,c)
      },flip)
      // The cut edge of the paired upper tooth plates of the rabbitfish.
      if(chimera) {
        strip(9,7,(t,r)=>{
          const z=sign*(.32+5.8*t)
          const x=25.8+2.6*t+1.3*sin(PI*r)
          const y=hull(x)[1]-.86-1.56*r*(1-.46*t)+.033*z*z
          return point(x,y,z,dye(umber,bone,.5+.45*r))
        },flip)
      }
    } else strip(lod(13,7,3),folds.length-1,(s,_,i,j)=>{
      const [v,c]=folds[j], t=pearl ? s : s*s, width=(v-.5)*w
      const x=mix(a,b,t)-(pearl ? 0 : width*(1-t))
      const [top,bot]=hull(x)
      const opening=shark ? .165 : rat ? .27 : .19
      const y=pearl ? mix(21,-44,t)-13*sin(PI*t)-10*bump((t-.19)*8)+width*(.3+.7*limit(5*t))
        : bot+((top-bot)*opening+width)*t+sin(PI*t)*(rat ? 6 : 3)
      const lift=high ? 1.1+1.3*sin(PI*v) : 1.95
      const z=i ? skin(x,y)+lift*(pearl ? 1 : s) : 0
      const shade=high ? dye(localColor(x,y),c,(v===0||v===1 ? .21 : .89)*limit(6*(1-t))) : c
      return point(x,y-lift*(pearl ? 0 : 1-s),sign*z,shade)
    },flip)

    if(master && (shark || chimera)) {
      // Shallow creases emerge from the labial corner below the cheek.
      // The rear fold of spinax extends from the lips nearly to the first slit.
      const seams=lantern ? [
        [[116,-29],[136,-27],[151,-28],[166,-24]],
        [[43,-3],[60,-14],[74,-20],[88,-21]],
        [[49,12],[70,17],[91,19],[119,18],[136,21]]
      ] : dog ? [
        [[96,-19],[107,-21],[118,-21],[130,-25]],
        [[35,-13],[46,-11],[57,-11],[63,-8]]
      ] : [
        [[9,-11],[18,-14],[26,-20],[30,-25]],
        [[21,-17],[30,-15],[35,-18],[30,-24]]
      ]
      for(const line of seams) {
        strip(39,8,(t,r)=>{
          const [x,y]=curved(line,t)
          const taper=.09+.91*sin(t*PI)
          const q=2*r-1, py=y+(lantern ? 2.86 : 1.75)*q*taper
          const ridge=bump((q-.48)*3.9)*taper
          const z=skin(x,py)+.14+.62*ridge
          const c=localColor(x,py)
          c.lerp(shark ? black : edge,.81*taper*bump(q*4))
          c.lerp(lantern ? frosted : nacre,(lantern ? .34 : .16)*ridge)
          return point(x,py,z*sign,c)
        },flip)
      }
      if(chimera) {
        // Copper-brown polygonal pits are densest above the nasal opening.
        for(let j=0;j<9;j++) for(let i=0;i<19;i++) {
          const x=10+1.52*i+.86*(j%2)+.17*noise(i,j)
          const y=-9+j*1.43+.31*(x-18)+.18*noise(j,i)
          const strength=limit((12.8-Math.hypot((x-24)*.74,y+1)+noise(i,j)*1.64)/6)
          if((x<14 && y>3) || strength<.14) continue
          const c=localColor(x,y)
          const radius=.72+.08*noise(j,i)
          disk(x,y,radius,radius,6,[.14,dye(c,bronze,.21*strength)],
            [[.82,.16,dye(c,umber,.21*strength)],[1,.11,dye(c,back,.55*strength)]])
        }
      }
    }
    if(pearl && high) {
      const silver=new T.Color(0xdddce0)
      // Raised maxillary edge and the thin, overlapping membrane at the cheek.
      strip(lod(18,8,4,61),lod(6,2,1,17),(t,r)=>{
        const profile=curved([[19,-3],[34,-15],[51,-24],[84,-32],[116,-39],[154,-45],[179,-39],[196,-32]],t)
        const v=2*r-1, swell=Math.pow(max(.0001,sin(t*PI)),.66)
        const x=profile[0]+v*swell*4.2
        const y=profile[1]-swell*6.4+v*(1+8.1*swell)
        const z=skin(x,y)+.22+swell*(.41+2.2*(1-v*v))
        const c=dye(steel,silver,.59+.26*noise(Math.floor(t*37),Math.floor(r*12)))
        c.lerp(edge,limit(.7*bump((v+.91)*4)+.64*bump((v-.91)*5)))
        c.lerp(frosted,.52*bump((v-.31)*6)).lerp(localColor(x,y),1-swell*(1-v*v*.92))
        return point(x,y,sign*z,c)
      },flip)
      for(let j=0;j<6;j++) {
        const x0=92+16.4*j
        strip(master ? 16 : 5,master ? 8 : 3,(t,r)=>{
          const v=2*r-1, swell=.16+.84*sin(t*PI)
          const x=x0+t*(6+j)+swell*(8.1*v-2.6)
          const y=mix(-46,-59-3*j,t)
          const c=dye(graphite,nacre,.41+.32*v+.19*t)
          c.lerp(localColor(x,y),1-swell*(1-v*v)*.58)
          return point(x,y,sign*(skin(x,y)+.17+1.34*swell*(1-v*v)),c)
        },!flip)
      }
    }
    if(!low) {
      const gillCount=shark ? 5 : 1
      for(let k=0;k<gillCount;k++) {
        const g=spec.gill+k*(dog ? 9 : 8), width=shark ? 5 : chimera ? 7 : 13
        if(master) {
          const cut=[[-1,-.11],[-.73,.22],[-.48,1.21],[-.25,2.05],[-.12,2.22],[-.05,1.71],
            [.014,.68],[.087,.31],[.159,.29],[.226,.43],[.33,.88],[.54,.45],[.64,-.12]]
          strip(shark ? 32 : 51,cut.length-1,(t,_,i,j)=>{
            const [offset,h]=cut[j], flare=sin(t*PI)
            const taper=.015+.985*Math.pow(max(0,flare),.71)
            const bow=shark ? 2.3-.24*k : chimera ? 11 : 28
            const x=g-bow*(1-flare)+offset*width*taper-(shark ? 4*t : 0)+.35*sin(9*t+1.15*k)
            const [top,bot]=hull(x)
            const y=shark ? mix(-26+1.42*k,1.8-1.5*k,t) : mix(bot*.848,top*(chimera ? .17 : .59),t)
            const z=skin(x,y)+(.17+h*taper*(shark ? .65 : 1.28))
            const c=localColor(x,y)
            c.lerp(shoulder,.21*bump((offset+.29)*4))
            if(shark) c.lerp(lantern ? frosted : belly,.47*bump((offset+.15)*4.8)*taper)
            c.lerp(black,limit(1.14-abs(offset-.123)*4.66)*limit(taper*4))
            c.multiplyScalar(1+.15*bump((offset+.195)*10)+.037*sin(15*t)+.029*noise(i,j))
            return point(x,y,sign*z,c)
          },!flip)
          continue
        }
        const cuts=high ? [[-.56,side,1],[-.21,shark ? shoulder : belly,3],[.03,black,2],[.43,edge,.7]] :
          [[-.39,shark ? side : belly,1.3],[-.05,black,2.4],[.42,edge,1.2]]
        strip(shark ? lod(5,4,2) : lod(13,10,4),cuts.length-1,(t,_,i,j)=>{
          const [offset,c,h]=cuts[j], s=sin(t*PI)
          const x=g-(shark ? 2 : chimera ? 11 : 28)*(1-s)+offset*width*(s+.12)-(shark ? 4*t : 0)
          const [top,bot]=hull(x)
          const y=shark ? mix(-26+1.42*k,1.8-1.5*k,t) : mix(bot*.84,top*(chimera ? .16 : .57),t)
          return point(x,y,sign*(skin(x,y)+h),c)
        },!flip)
      }
      // Lateral line, including the raised keel near the spurdog's tail.
      if(!pearl) {
        const line=stations.filter(([u])=>u>=spec.gill-18 && u<(chimera ? 706 : shark ? 792 : 911))
        strip(line.length-1,master ? 8 : high ? 2 : 1,(t,r,i)=>{
          const x=line[i][0],[top,bot]=hull(x)
          const taper=.08+.92*limit(12*min(t,1-t))
          if(master) {
            const y=mix(bot,top,.5+.5*canal(x))+(r-.5)*2.5*taper
            const rim=bump((abs(r-.5)-.259)*12)
            const z=skin(x,y)+.123+(chimera ? .39 : .154)*rim*taper
            const c=localColor(x,y)
            const pore=bump((r-.5)*7.8)
            c.lerp(edge,(chimera ? .84 : .32)*pore).lerp(side,.19*rim)
            if(lantern) c.lerp(frosted,.36*rim*limit(cos(x*.68)))
            if(chimera) c.lerp(bronze,.77*limit(cos(x*1.46))*pore)
            return point(x,y,sign*z,c.multiplyScalar(1+.069*cos(x*1.22)))
          }
          const y=mix(bot,top,.5+.5*canal(x))+(r-.5)*(dog&&x>642 ? 2.73 : 1.52)*taper
          const z=skin(x,y)+.59+taper*(r===.5 ? (dog ? 4.5*bump((x-778)/112) : .9) : 0)
          return point(x,y,sign*z,high ? localColor(x,y).lerp(r===.5 ? edge : side,r===.5 ? .44 : .16) :
            r===0 ? edge : shark ? shoulder : belly)
        },flip)
      }
      if(chimera || rat) {
        // Chimaera head canals branch around the orbit. Grenadiers have a
        // shorter bony ridge running back from the blunt scute on the nose.
        const grooves=master&&chimera ? [
          [[4,-9],[17,3],[27,9],[41,5],[57,-5],[73,-9],[94,-8],[109,0],[122,17],[134,23],[147,23],[158,26]],
          [[8,-14],[19,-6],[32,-4],[41,5],[50,17],[56,31],[68,41]],
          [[26,-19],[41,-20],[54,-18],[73,-5],[87,-13],[105,-29],[118,-34],[131,-30],[144,-18]],
          [[107,4],[115,-6],[130,-8],[141,-4],[149,5]],
          [[103,39],[113,32],[122,19],[132,11],[139,10]],
          [[41,-20],[45,-30],[60,-37],[83,-43],[107,-39],[118,-34]]
        ] : chimera ? [
          [[7,-7],[21,6],[41,5],[55,-4],[81,-9],[107,2],[127,23],[164,27]],
          [[14,-11],[25,-5],[41,5],[53,24],[58,33]],
          [[46,-17],[63,-15],[81,-5],[96,-23],[120,-35],[142,-26]],
          [[105,4],[118,-9],[132,-6],[147,4]]
        ]:[[[7,-12],[27,-15],[48,-23],[83,-33],[125,-34],[180,-19]]]
        for(const p of grooves) {
          if(master) {
            const n=(p.length-1)*9
            strip(n,10,(t,r,i,j)=>{
              const [x,v]=curved(p,t)
              const [x0,y0]=curved(p,max(0,t-.002)), [x1,y1]=curved(p,min(1,t+.002))
              const mag=Math.hypot(x1-x0,y1-y0)||1
              const taper=.026+.974*limit(min(t,1-t)*17)
              const width=rat ? 10 : 2.14+.52*sin(17*t)+1.15*bump(x/36)
              const s=(r-.5)*width*taper
              const u=x-s*(y1-y0)/mag, y=v+s*(x1-x0)/mag
              const lip=bump((abs(r-.5)-.213)*9)
              const rise=rat ? 2.6*bump((r-.5)*4.2) : .29*lip
              const z=skin(u,y)+.135+taper*rise
              const c=localColor(u,y)
              c.lerp(edge,rat ? .25*bump((r-.7)*4) : .79*bump((r-.5)*7.8))
              c.lerp(nacre,rat ? .16*bump((r-.38)*5) : .092*lip)
              c.multiplyScalar(1+.043*noise(i,j))
              return point(u,y,z*sign,c)
            },flip)
            continue
          }
          strip((p.length-1)*lod(3,2,1),high ? 2 : 1,(t,r)=>{
            const [x,v]=curved(p,t), y=v+(r-.5)*(rat ? 7 : 2.3)
            const z=skin(x,y)+(high ? .33 : 1.5)+(rat ? 3 : .48)*sin(r*PI)
            const tone=high ? r===.5 : r===0
            return point(x,y,sign*z,tone ? (rat ? side : edge) : (rat ? shoulder : side))
          },flip)
        }
      }
      if(dog && !master) {
        for(let k=0;k<dogSpots.length;k+=high ? 1 : 2) {
          const [x,v,r]=dogSpots[k]
          const [top,bot]=hull(x), y=mix(bot,top,.5+.5*v)
          disk(x,y,r*1.3,r*1.1,lod(7,5,4),[1.5,white],[[1,.67,dye(side,white,.38)]])
        }
      }
    }
    if(master && (rat || pearl)) {
      // Thin overlapping scale fields. Each scale is anchored to the local
      // section. Successive rows interleave, diminish and converge aft.
      // The grenadier has a lanceolate keel and rows of minute spinules.
      const rows=rat ? 13 : 10
      const start=rat ? 237 : 282, finish=rat ? 841 : 839
      const rose=new T.Color(0xb598a7), opal=new T.Color(0x89b8c0)
      for(let j=-rows;j<=rows;j++) {
        const lat=(j+.3)/rows
        const angle=lat*(pearl ? .91 : 1.16)
        for(let i=0;i<(rat ? 104 : 52);i++) {
          const u=(i+.5+.49*abs(j%2))/(rat ? 104 : 52)
          const t=rat ? 1.35*u-.35*u*u : u
          const x=mix(start,finish,t)+(rat ? .5 : 1.1)*noise(i,j)
          const [a,b]=hull(x)
          const y=mix(b,a,.5+.5*sin(angle))+.38*noise(j,i)
          const height=(a-b)*cos(angle)*(rat ? .048 : .056)
          const len=rat ? (1.35-.7*u)*8.2 : 13.7
          const distanceFromLine=abs(y-mix(b,a,.5+.5*canal(x)))
          if(rat && (distanceFromLine<1.45 || height<.92)) continue
          if(pearl && j<0 && y-b<(x<528 ? .327 : .191)*(a-b)+1) continue
          const blend=limit((x-start+9+26*noise(i,j))/57)*limit((finish-x)/(rat ? 244 : 55))
          const lift=blend*limit((height-.65)/(rat ? 5.2 : 7))
          if(lift<.19) continue
          const c=localColor(x,y).multiplyScalar(1+.042*noise(i+2,j-1))
          if(pearl) c.lerp(noise(i+41,j-3)<0 ? opal : rose,.045+.025*noise(j-2,i))
          strip(rat ? 4 : 5,rat ? 6 : 4,(s,v,k,l)=>{
            const q=2*v-1, arc=.089+.91*Math.pow(max(0,sin(PI*s)),.53)
            const tx=x+len*(s-.5)+height*(rat ? .08*abs(q) : -.21*q+.045*abs(q))
            const ty=y+q*height*arc*.59-lat*s*.22*height
            const spine=rat ? (1-abs(q))*.18+.21*bump(q*6) : .23*(1-q*q)
            const h=-.13+lift*(.2+arc*(1-q*q)*(.14+spine)+s*.061)
            const pigment=c.clone()
            if(rat) {
              pigment.multiplyScalar(1+(l%2 ? .043 : -.037)-.14*abs(q)*s)
              if(k===3 && l===3) pigment.lerp(side,.09)
            } else {
              pigment.lerp(white,.27*bump((s-.808)*9))
              pigment.lerp(steel,.21*bump((s-.97)*9))
            }
            pigment.lerp(localColor(tx,ty),1-(rat ? .76 : .17)*lift)
            return point(tx,ty,sign*(skin(tx,ty)+h),pigment)
          },flip)
        }
      }
    }
    if(master && shark) {
      // Small crowns of the dermal denticles break up the grazing highlight.
      // Each has a broad base with a narrow, swept central cusp.
      const count=dog ? 194 : 167
      for(let row=0;row<20;row++) for(let i=0;i<count;i++) {
        const u=(i+.5+.24*noise(row,i))/count
        const x=mix(79,789,u)+1.4*noise(i+sign,row)
        const [top,bot]=hull(x)
        const v=.175+.724*row/19+.015*noise(i+2,row)
        const y=mix(bot,top,v)
        if(x<spec.gill+46 && (v<.81 || x<ex+rx+8)) continue
        if(abs(v-.5-.5*canal(x))<.024) continue
        const size=(.74+.17*noise(i,row))*(dog ? .81 : 1.06)
        const c=localColor(x,y)
        const left=point(x-.54*size,y-.42*size,sign*(skin(x-.54*size,y-.42*size)+.056),c)
        const right=point(x-.54*size,y+.42*size,sign*(skin(x-.54*size,y+.42*size)+.056),c)
        const peak=point(x,y,sign*(skin(x,y)+.206*size),c.clone().multiplyScalar(1.29))
        const tip=point(x+size,y+.1*size,sign*(skin(x+size,y+.1*size)+.12*size),c.clone().multiplyScalar(.84))
        if(flip) indices.push(right,left,peak,peak,left,tip,right,peak,tip)
        else indices.push(left,right,peak,left,peak,tip,peak,right,tip)
      }
    }
    if(pearl || lantern) {
      // A paired chain of light organs on the pearlside. On the velvet belly
      // they are finer, more diffuse and concentrated on the ventral surface.
      function photophores(from,to,n,latitude,r,phase) {
        for(let i=0;i<n;i++) {
          const x=mix(from,to,(i+.5)/n)+(master&&lantern ? noise(i,phase+sign)*1.35 : 0)
          const [top,bot]=hull(x)
          const y=mix(bot,top,latitude+(lantern ? .04*sin(3.7*i+phase) : .005*cos(2*i)))
          const radius=min(r,(top-bot)*.079), h=.8+radius*.28
          const level=(pearl ? .56 : .26)*(.81+.19*cos(i*1.32))
          const center=pearl ? dye(nacre,frosted,.63) : dye(belly,aqua,.089)
          if(master) {
            const d=radius*(.92+.086*noise(i,phase))
            if(lantern) {
              // Measure the radius along the belly, so the apertures remain
              // round as they pass beneath the animal and face downward.
              const angle=Math.acos(1-2*latitude)+.061*noise(i+sign*3,phase+41)
              const tangent=Math.hypot(hull(x)[2]*cos(angle),.5*(top-bot)*sin(angle))
              const light=level*(.65+.34*noise(i-sign,phase+13))
              function bead(r,u,h,c,emission) {
                const px=x+d*r*cos(u)
                const a=angle+d*r*sin(u)/tangent
                const [upper,lower,w]=hull(px)
                const v=-cos(a), z=sin(a), py=mix(lower,upper,.5+.5*v)
                const pz=w*z+relief(px,v,py,z)
                return point(px,py+h*v,(pz+h*z)*sign,c,emission)
              }
              const middle=bead(0,0,.31,center,light)
              const rim=[], surround=[]
              for(let k=0;k<8;k++) {
                const u=PI*k/4
                rim.push(bead(.56,u,.27,dye(center,belly,.63),light*.67))
                surround.push(bead(1,u,.14,belly,0))
              }
              for(let k=0;k<8;k++) {
                if(flip) indices.push(middle,rim[k],rim[(k+1)%8])
                else indices.push(middle,rim[(k+1)%8],rim[k])
              }
              stitch(rim,surround,true,flip)
              continue
            }
            const rim=new T.Color(0x8c7d99), glint=new T.Color(0xc3d3da)
            const elongated=phase===2
            const height=elongated ? 1.53 : .99
            // The backing extends up the side to a pointed end and encloses
            // the tilted ovoid reflector. Each cup opens downwards.
            strip(elongated ? 15 : 9,8,(t,u)=>{
              const v=2*u-1, reach=elongated ? 2.58 : 1.47
              const sweep=Math.pow(max(.001,1-t),.56)*(.88+.32*sin(PI*t))
              const px=x+d*(.43*t+v*sweep)
              const py=y+d*(mix(-.38,reach,t)+.11*v)
              const shell=dye(graphite,black,.51*(1-t))
              shell.lerp(steel,.31*bump((v-.28)*4)).lerp(localColor(px,py),limit((abs(v)-.31)*1.6+.79*t*t))
              return point(px,py,sign*(skin(px,py)+.14+1.52*sweep*(1-v*v)),shell)
            },flip)
            const lens=(a)=>dye(glint,rim,.54+.45*sin(a))
            const collar=(a)=>dye(graphite,belly,.36-.36*sin(a))
            const bezel=(a)=>dye(rim,black,limit(.27+.61*sin(a)))
            const housing=[
              [.28,3.03,glint,level],[.48,2.88,center,level*.92],[.61,2.47,lens,level*.74],
              [.69,2.13,rim,level*.43],[.74,1.88,bezel,.025],[.8,1.71,collar,0],
              [.96,1.08,collar,0],[1.13,.19,(a)=>dye(localColor(x+d*cos(a),y+d*sin(a)),steel,.27),0]
            ]
            disk(x,y,d,d*height,24,[3.13,center,level],housing)
            continue
          }
          const rings=high&&pearl ? [[.67,h,frosted,.57*level],[.9,.94,edge,0],[1.09,.36,steel,0]] :
            [[1,h,pearl ? steel : belly,level*.57]]
          disk(x,y,radius*1.05,radius*(pearl ? 1 : .69),lod(pearl ? 8 : 5,5,4),[h+.57,center,level],rings)
        }
      }
      if(pearl) {
        photophores(84,166,lod(6,4,2),.069,4.7,1)
        photophores(166,247,lod(6,4,1),.081,5.42,5)
        photophores(268,495,lod(12,8,3),.248,6.37,2)
        if(high) photophores(266,489,12,.043,4.17,6)
        photophores(505,592,lod(6,4,1),.118,5.8,3)
        if(high) photophores(589,605,1,.216,5.9,7)
        photophores(602,745,lod(15,7,2),.132,4.62,4)
        photophores(755,841,lod(8,6,2),.156,4.95,8)
      } else if(master) {
        // Sparse lateral light organs grade into dense underside fields.
        for(let j=0;j<5;j++) photophores(143+7*(j%3),549+j*4,77-j,.002+.00185*j*j,1,j+13)
        for(let j=0;j<6;j++) photophores(148+19*(j%3),550+j*4,84-j*6,.052+.032*j,.96,j*2)
        for(let j=0;j<4;j++) photophores(576+9*j,679-6*j,18-j*2,.249+.067*j,.98,j)
        for(let j=0;j<3;j++) photophores(715+8*j,791-7*j,15-j*2,.154+.063*j,.85,j)
      } else if(low) {
        photophores(182,591,5,.137,2.8,1)
      } else {
        photophores(128,556,lod(32,15,5),.135,2.1,1)
        photophores(546,642,lod(9,5,2),.295,2.1,2)
        photophores(729,808,lod(7,4,2),.209,1.6,3)
        if(high) {
          photophores(160,566,28,.065,1.8,2)
          photophores(573,617,5,.42,2,1)
        }
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('glow',new T.Float32BufferAttribute(glow,1))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({
    vertexColors: true, side: T.DoubleSide,
    roughness: pearl ? .32 : lantern ? .78 : .54, metalness: pearl ? .16 : .025
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name=id+' '+detail
  group.add(mesh)
  return group
}
