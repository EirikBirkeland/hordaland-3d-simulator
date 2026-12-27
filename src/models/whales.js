import * as T from '../../vendor/three/three.module.js'

export const ids = ['pilot-whale','fin-whale','humpback']

// Lines plans in thousandths of total length. Each transverse station
// records distance aft of the nose, deck, keel, half beam, and jaw height.
// Foil stations give leading & trailing edge, elevation, span and thickness.
const pilot = {
  size:5.6, eye:[119,-4,4.65], vent:122, chin:102, arm:222,
  body:[
    [0,-9,-11,2,-10],[1,-5,-17,10,-10],[5,0,-23,19,-10],
    [8,10,-27,26,-10],[12,36,-31,33,-11],[19,52,-37,41,-12],
    [34,68,-43,50,-14],[56,77,-49,59,-16],[82,82,-54,65,-16],
    [104,83,-58,68,-15],[120,81,-61,69,-12],[160,80,-68,72,-2],
    [212,84,-77,80,5],[275,91,-86,88,4],[352,98,-91,91,4],
    [413,98,-91,92,4],[470,95,-87,87,4],[543,87,-77,76,5],
    [620,75,-61,60,7],[695,62,-45,42,9],[755,50,-33,28,9],
    [809,40,-26,19,7],[854,32,-20,14,6],[884,25,-16,12,4],
    [904,18,-13,14,2],[922,12,-10,17,1],[939,5,-5,11,0],[943,1,-1,2,0]
  ],
  dorsal:[
    [216,557,78,0,24],[234,534,90,0,21],[267,484,103,0,18],
    [290,438,119,0,15],[322,426,136,0,11],[353,436,150,0,9],
    [380,445,158,0,6],[399,442,162,0,4],[413,427,164,0,1.5],
    [417,420,164.3,0,.45]
  ],
  flipper:[
    [162,269,-25,43,17],[177,269,-39,64,15],[186,270,-52,80,13],
    [200,272,-70,96,11],[217,284,-91,110,10],[233,304,-104,117,9],
    [257,330,-115,124,7],[292,357,-126,131,6],[335,386,-139,137,4],
    [374,403,-150,142,2.4],[404,416,-158,146,1.2],[417,419,-161,147,.4]
  ],
  tail:[
    [870,945,0,0,9],[873,960,0,9,10],[876,966,0,23,11],
    [884,964,0,44,11],[896,963,1,66,10],[918,970,2,90,8],
    [944,984,1,112,6],[969,996,-2,128,4],[992,1000,-5,138,1.6],[998,999,-6,140,.3]
  ]
}
const fin = {
  size:20.8, eye:[214,-5,2.65], vent:191, chin:200, arm:284,
  body:[
    [0,5,3,1,4],[2,7,-1,5,4],[7,8,-6,9,3.4],[17,9,-10,13,3],
    [40,11,-16,19,2],[69,14,-21,26,1],[103,19,-27,34,0],
    [134,27,-33,41,-1],[160,35,-39,47,-4],[178,42,-43,51,-11],
    [191,46,-46,53,-15],[200,48,-48,54,-12],[212,49,-50,56,-7],[240,52,-54,59,-4],
    [276,55,-58,62,-2],[323,60,-62,65,-1],[384,64,-64,66,0],
    [442,65,-63,64,0],[512,63,-59,58,2],[580,58,-52,48,3],
    [643,52,-43,37,4],[680,48,-36,31,5],[727,41,-30,24,6],
    [773,35,-23,18,6],[825,30,-17,12,6],[862,24,-14,9,5],
    [894,19,-11,8,4],[918,12,-8,10,2],[936,6,-5,12,0],[944,.9,-.9,1,0]
  ],
  dorsal:[
    [601,759,39,0,10],[623,750,47,0,8],[646,719,53,0,6],
    [662,713,57,0,5],[681,707,64,0,4],[695,706,71,0,3],
    [704,710,75,0,2],[712,713,77,0,.4]
  ],
  flipper:[
    [243,320,-16,39,11],[253,316,-21,55,9],[257,312,-28,65,8],
    [263,311,-39,78,7],[275,319,-54,94,6],[293,331,-68,110,5],
    [315,347,-82,126,4],[338,359,-91,136,3],[355,364,-97,142,1.5],
    [369,370,-99,144,.3]
  ],
  tail:[
    [887,945,0,0,6],[887,957,0,7,7],[889,962,1,17,9],
    [894,962,2,32,8],[904,962,4,49,7],[924,969,6,71,6],
    [948,982,6,91,5],[972,995,5,105,3],[993,1000,3,113,1],[998,999,2,115,.25]
  ]
}
const hump = {
  size:14.8, eye:[229,-4,3.36], vent:191, chin:215, arm:292,
  body:[
    [0,-1,-3,1,-2],[1,3,-10,10,-2],[5,9,-19,19,-1],[14,14,-26,30,1],
    [30,17,-30,39,2],[53,20,-34,47,2],[89,24,-40,54,0],
    [127,29,-48,60,-3],[160,37,-56,64,-8],[185,48,-61,66,-15],
    [203,54,-65,67,-20],[214,55,-68,68,-17],[228,56,-70,70,-8],
    [250,60,-74,75,-5],[290,68,-79,81,-3],[344,75,-83,85,-3],
    [402,78,-84,85,-3],[477,78,-79,80,-1],[545,74,-68,68,3],
    [594,69,-57,55,6],[627,68,-49,45,8],[659,66,-41,37,10],
    [693,55,-34,30,10],[732,45,-27,23,9],[770,39,-22,17,8],
    [808,33,-19,13,7],[853,27,-15,10,6],[886,19,-12,10,4],
    [906,12,-9,14,1],[924,6,-5,13,0],[933,.8,-.8,1,0]
  ],
  dorsal:[
    [562,721,46,0,16],[579,713,61,0,13],[605,690,69,0,11],
    [625,673,75,0,9],[637,668,80,0,7],[648,667,87,0,5],
    [657,671,92,0,3],[668,673,93.5,0,1.6],[673,674,94,0,.4]
  ],
  flipper:[
    [237,352,-18,52,17],[251,343,-28,72,16],[259,334,-43,90,14],
    [263,330,-60,111,13],[266,332,-80,135,13],[276,348,-100,160,12],
    [292,367,-118,183,10],[313,383,-134,203,9],[336,398,-148,222,7],
    [361,413,-161,239,6],[389,428,-171,253,5],[418,442,-179,265,4],
    [441,454,-184,272,2],[458,460,-187,276,.45]
  ],
  tail:[
    [848,935,0,0,9],[848,951,.4,9,11],[850,967,1,22,13],
    [855,970,2,39,13],[861,968,4,58,12],[873,964,6,84,11],
    [890,965,9,108,9],[914,973,10,132,7],[940,986,8,152,6],
    [962,997,5,164,4],[981,1000,1,171,2],[996,998,-1,173,.5]
  ]
}

const {PI,abs,sin,cos,exp,floor,min,max}=Math
const clamp=t=>min(1,max(0,t))
const lerp=(x,y,t)=>x+t*(y-x)
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const bell=t=>exp(-t*t)
const rand=(a,b=1)=>{const n=sin(a*87.17+b*7.73)*27915.348;return n-floor(n)}
function field(x,y){
  const i=floor(x),j=floor(y),sx=smooth(x-i),sy=smooth(y-j)
  return 2*lerp(lerp(rand(i,j),rand(i+1,j),sx),lerp(rand(i,j+1),rand(i+1,j+1),sx),sy)-1
}
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const rgb=h=>new T.Color(h)
const coal=rgb(0x0d1317),pearl=rgb(0xe5e5db),steel=rgb(0x929fa5),pumice=rgb(0xb6bfbb)
const tint=(a,b,f)=>a.clone().lerp(b,clamp(f))

// Shape-preserving cubic Hermite spans, with zero slopes at local extrema.
function station(path,i,t,axis=0){
  const a=path[i-1],b=path[i],c=path[i+1],d=path[i+2]
  const h=c[axis]-b[axis]
  return b.map((v,j)=>{
    const w=c[j], m=(w-v)/h
    const slope=n=>m*n>0?2*h*m*n/(m+n):0
    const left=a?slope((v-a[j])/(b[axis]-a[axis])):w-v
    const right=d?slope((d[j]-w)/(d[axis]-c[axis])):w-v
    return lerp(v,w,smooth(t))+t*(1-t)*((1-t)*left-t*right)
  })
}
function sample(path,count,axis){
  const rows=[path[0]]
  for(let i=0;i<path.length-1;i++){
    const n=count(path[i],path[i+1])
    for(let j=1;j<n;j++) rows.push(station(path,i,j/n,axis))
    if(n || i===path.length-2) rows.push(path[i+1])
  }
  return rows
}

// The wing tips taper very abruptly. Weight incident faces by corner
// angle so the broad upper surface does not swallow the thin rim.
function smoothNormals(geometry){
  const p=geometry.attributes.position.array,indices=geometry.index.array
  const normals=new Float32Array(p.length)
  const a=vec(),b=vec(),c=vec(),normal=vec()
  function contribute(i,weight){
    normals[i]+=normal.x*weight
    normals[i+1]+=normal.y*weight
    normals[i+2]+=normal.z*weight
  }
  for(let i=0;i<indices.length;i+=3){
    const u=indices[i]*3,v=indices[i+1]*3,w=indices[i+2]*3
    a.fromArray(p,u)
    b.fromArray(p,v).sub(a)
    c.fromArray(p,w).sub(a)
    normal.crossVectors(b,c)
    const area=normal.length()
    if(!area)continue
    const dot=b.dot(c)
    const alpha=Math.atan2(area,dot),beta=Math.atan2(area,b.lengthSq()-dot)
    normal.multiplyScalar(1/area)
    contribute(u,alpha)
    contribute(v,beta)
    contribute(w,PI-alpha-beta)
  }
  geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
  geometry.normalizeNormals()
}

export function build(id,detail='high'){
  const plan=[pilot,fin,hump][ids.indexOf(id)]
  if(!plan) throw new RangeError('Unknown whale '+id)
  const P=plan===pilot,H=plan===hump,F=plan===fin
  const master=detail==='master',low=detail==='low',high=detail==='high'
  const lod=(l,m,h,s)=>master?s:low?l:high?h:m
  const p=[],c=[],index=[]
  const {eye:[ex,ey,er],arm,chin,vent}=plan
  const back=rgb(P?0x172026:F?0x343d44:0x202a30)
  const flank=rgb(P?0x293239:F?0x596064:0x353f45)
  const haze=rgb(0x78878a),slate=rgb(0x354049)
  const rakeMarks=P?[
    [[432,23,-.44,22],[595,7,.61,12],[712,2,-.31,27]],
    [[341,-19,.59,17],[576,28,-.39,15],[683,-9,-.26,22]]
  ]:F?[
    [[723,-4,-.49,19],[351,12,.21,21]],
    [[628,2,.44,24],[145,11,-.06,13]]
  ]:[
    [[346,15,-.21,15],[616,12,-.71,22],[465,-31,.45,14]],
    [[428,-7,.34,31],[734,11,-.34,16]]
  ]
  function add(q,tone){
    p.push(q.x,q.y,q.z)
    c.push(min(tone.r,1),min(tone.g,1),min(tone.b,1))
    return p.length/3-1
  }
  function bridge(a,b,flip=false){
    if(!a)return
    if(flip) [a,b]=[b,a]
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length
      index.push(a[j],b[j],b[k],a[j],b[k],a[k])
    }
  }
  function cap(a,rev){
    const center=vec(0,0,0),color=rgb(0)
    for(const i of a){
      center.x+=p[3*i]; center.y+=p[3*i+1]; center.z+=p[3*i+2]
      color.r+=c[3*i]; color.g+=c[3*i+1]; color.b+=c[3*i+2]
    }
    const pivot=add(center.multiplyScalar(1/a.length),color.multiplyScalar(1/a.length))
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length
      index.push(pivot,a[rev?k:j],a[rev?j:k])
    }
  }

  // The right mandible of a fin whale is pale. Its left counterpart
  // stays dark right down to the folds of the throat.
  function shade(x,y,z,a,side,groove,crease){
    const cloud=field(x/41,z/24+y/28)
    // Blend differently oriented patches over the full girth to avoid
    // stretch in the mottling where the back curves into the shoulders.
    const fleck=.55*field((x-.36*z)/8,(z+.42*y)/7)
      +.45*field((x+.47*y)/6,(y-.56*z)/6)
    const grain=rand(x*13,z+y)-.5
    const q=a+.013*cloud+.008*fleck
    let tone=tint(back,flank,smooth((q-.33)/.9))
    if(F){
      // Feathered right-side blaze, then two much thinner curved chevrons.
      const path=x+122*q-44*q*q+11*cloud+4*fleck
      const blaze=bell((path-289)/(33+21*q))*bell((q-.68)/.4)
      const arch=bell((path-354+8*side)/14)*bell((q-.49)/.43)
      const sweep=q-.94+.26*sin((x-431)/96)+.02*cloud
      tone.lerp(steel,clamp(blaze*(side>0?.93:.25)+arch*.38+.26*bell(sweep/.13)*bell((x-515)/165)))
      tone.lerp(haze,.56*bell((path-382)/23)*bell((q-.41)/.3))
      tone.lerp(back,.65*bell((q-.66+.21*bell((x-120)/69))/.063)*bell((x-148)/78))
      const jaw=smooth((chin+7-x)/20)
      const line=1.39+.11*smooth((x-610)/155)+.13*bell((x-266)/31)-.12*bell((x-452)/112)
      const border=lerp(line,side>0?1.014:1.51,jaw)
      tone.lerp(pearl,smooth((q-border+.026)/.067))
      tone.lerp(back,.77*bell((x-ex-20)/54)*bell((y+6+.31*(x-ex))/4.3))
      tone.lerp(coal,.28*bell((x-292)/92)*bell((q-1.36)/.07))
    }else if(H){
      const cloudy=field((x+.39*z)/18,z/14+y/11)
      const patch=field(x/56+cloud*.2,(z+.32*x)/27)
      const edge=1.36+.28*bell((x-70)/92)+.19*bell((x-528)/96)
      const bib=smooth((q-edge+.2*patch+.10*cloudy+.105*fleck)/.13)
      const wash=smooth((x-38)/149)*smooth((614-x)/205)
      tone.lerp(pearl,bib*wash*clamp(.75+.29*cloudy+.18*fleck))
      const flecks=smooth((fleck-.37+grain*.34)*4)
      const chin=bell((x-76)/93)*bell((q-1.35)/.59)
      tone.lerp(pumice,.34*bell((x-287)/46)*bell((q-1.32)/.19))
      tone.lerp(steel,(.064+chin*.23+.095*bell((x-ex)/24))*flecks)
      tone.lerp(coal,.47*bell((x-303)/66)*bell((y+12-.11*(x-302))/6))
    }else{
      const saddle=bell((x-523+104*q+53*q*q)/82)*bell(q/.47)
      tone.lerp(haze,.32*saddle+.17*bell((x-ex)/42)*bell((q-.82)/.079))
      tone.lerp(coal,.58*bell((x-ex-4)/28)*bell((y-ey+.12*(x-ex))/7))
      // A split double lobe under the chin fades into fine lateral hooks
      // and a thread down the midline. Work in width units on the belly.
      if(a>1.35){
        const v=abs(z)+1.7*cloud+.69*fleck
        const start=86+33*bell(v/2.6)+.024*(v-21)**2+side*2.7
        const width=2.4+31*bell((x-123)/53)+13*bell((x-199)/54)+15*bell((x-510)/61)
          +8*bell((x-595)/70)
        const bib=smooth((x-start)/10)*smooth((width+4-v)/7)*smooth((668-x)/31)
        const hook=bell((v-25-.47*(x-156))/4.1)*bell((x-177)/25)
        const fork=bell(v/2.2)*bell((x-641)/27)
        const power=.45+.49*bell((x-140)/118)+.18*bell((x-633)/24)
        tone.lerp(pearl,clamp(power*bib+.45*hook-.7*fork))
      }
    }
    const orbit=bell((x-ex)/(er*2.5))*bell((y-ey)/(er*1.7))
    tone.lerp(coal,clamp(.73*orbit+.82*crease))
    if(master){
      // Asymmetric, healed parallel rake marks.
      for(const [u,v,m,n] of rakeMarks[side>0?0:1]){
        if(abs(u-x)>n*2.5)continue
        const line=y-v-m*(x-u)+.003*(x-u)**2
        const scar=bell(line/1.1)+.74*bell((line-4)/1.2)+.57*bell((line+5)/1.05)
        tone.lerp(steel,(P?.19:H?.16:.12)*scar*bell((x-u)/n)*smooth(abs(z)/9))
      }
    }
    return tone.multiplyScalar(1+.10*cloud+.105*fleck+.13*grain-(F?.21:.39)*groove)
  }

  const topN=lod(2,5,14,P?58:55),botN=lod(2,5,P?15:32,F?132:H?80:46),half=topN+botN
  const sections=sample(plan.body,(a,b)=>master?Math.ceil((b[0]-a[0])/(a[0]<242?2:4.2))
    :high?Math.ceil((b[0]-a[0])/(a[0]<300?10:19)):low?Number(plan.body.indexOf(a)%2===0):1)
  const rings=[],pigment=[]
  let previous
  for(const [x,deck,keel,w,lip] of sections){
    const row=[],nodes=[]
    const jaw=smooth((chin+5-x)/14)*smooth(x/13)
    const tail=bell((x-829)/92)
    for(let j=0;j<2*half;j++){
      const k=min(j,2*half-j),s=j>half?-1:1
      let a=k<=topN?k/topN:1+(k-topN)/botN
      const t=a-1
      // Splay the pleats under the chin. Transport their sample points
      // with the skin so narrow grooves don't fade in and out of phase.
      if(!P&&t>0&&t<1){
        a+=t*(1-t)*(.33*bell((x-253)/98)-.34*bell((x-87)/80)
          +.066*sin(13*t+x/79)+.029*sin(21*t+s)*sin(x/116))
      }
      const angle=a*PI/2,sy=cos(angle),sz=sin(angle)
      let z=w*sz,y=lip+sy*(a<1?deck-lip:lip-keel)
      const delta=y-lip
      const seam=jaw*bell(delta/(master?1.28:high?2.2:.25))
      const fold=bell((delta+4.4)/4)*jaw
      const shoulder=bell((x-arm)/46)*bell((y+32)/22)
      const eye=bell((x-ex)/(er*1.45))*bell((y-ey)/(er*1.22))
      let relief=4.6*shoulder-1.23*eye+1.3*fold-1.95*seam
      const temple=y-ey+(x-ex)*.18
      relief+=bell((x-ex-2)/(er*5.7))*(1.63*bell((temple-2*er)/(1.5*er))
        -.98*bell((temple+1.7*er)/er)+1.17*bell((temple+2.96*er)/(1.34*er)))
      const shoulderArc=y+16+.0023*(x-arm)**2
      const axilla=bell((x-arm-8)/39)*bell(shoulderArc/14)
      relief+=axilla*(master?.78*sin(shoulderArc*(P?.91:1.25))-.68:-1.2)
      let groove=0
      if(P){
        relief+=3.8*jaw*bell((delta-33)/26)-3.4*bell((x-23)/29)*bell((delta-8)/5)
        relief-=1.9*bell((x-162)/25)*bell((a-.58)/.31)
        y+=2.1*bell((x-49)/32)*bell(a/.34)
        y+=1.7*bell((x-646)/35)*bell((2-a)/.038)
      }else{
        // Slightly flattened rostrum, single median ridge and lateral lips.
        relief+=jaw*((H?2.21:1.2)*fold-2.9*bell((delta-9)/8))
        y+=bell((x-109)/81)*smooth(x/17)*((H?2.2:3.5)*bell(a/.081)
          -1.22*bell((a-.24)/.15)+(H?1.5:.86)*bell((a-.53)/.12))
        y+=3.3*bell((x-vent+5)/20)*bell(a/.27)
        relief-=1.9*bell((x-191)/39)*bell((y-3+.2*(x-211))/5)
        if(a>=1 && !low){
          const end=(H?533:584)-281*(1-t)**2+12*sin(t*36+s*2)
          const margin=(H?.11:.03)+.20*smooth((x-98)/187)
          const mask=smooth((x-(H?35:16))/56)*smooth((end-x)/74)*smooth((t-margin)*11)
          const cycles=lod(0,2,H?8:10,H?10:33)
          groove=mask*(.5+.5*cos(t*cycles*2*PI))**(master?2:1)
          const depth=(groove-mask*.27)*(H?1.84:.39)*(.89+.11*sin(59*t)+.15*sin(x/35-17*t))
          z-=depth*sz
          y-=depth*sy
        }
      }
      y+=tail*(bell(a/.14)*(F?3.9:2.6)-bell((2-a)/.19)*2.06)
      relief-=tail*(P?1.5:1.08)*(bell((a-.51)/.23)+bell((a-1.52)/.23))
      if(H)y+=3.7*bell((x-631)/51)*bell(a/.21)
      if(master){
        relief+=.26*field(x/23,s*a*6)+.092*field(x/5,s*a*15)
        relief-=1.55*bell((x-arm-27)/26)*bell((y+42)/8)
        relief+=.29*sin((x-35*a)/5.2)*bell((x-286)/45)
      }
      z+=sz*relief*smooth(x/5)*smooth((936-x)/36)
      const point=vec(500-x,y,s*z)
      nodes.push(point)
      row.push(add(point,shade(x,y,s*z,a,s,groove,seam+.30*axilla)))
    }
    rings.push(nodes)
    pigment.push(row)
    if(!previous)cap(row,false)
    bridge(previous,row)
    previous=row
  }
  cap(previous,true)

  // Interpolate a meridian on the actual skin to anchor the face details.
  function segment(x){
    let i=0,r=sections.length-1
    while(r-i>1){
      const j=(i+r)>>1
      if(sections[j][0]<x)i=j
      else r=j
    }
    return i
  }
  function skin(x,k,side,paint=false){
    const i=segment(x)
    const f=clamp((x-sections[i][0])/(sections[i+1][0]-sections[i][0]))
    const a=floor(k),b=k-a
    const at=(m,r)=>{
      const j=(2*half+side*r)%(2*half)
      if(!paint)return rings[m][j]
      if(paint===true)return new T.Color().fromArray(c,3*pigment[m][j])
      return vec().fromBufferAttribute(paint,pigment[m][j])
    }
    const blend=m=>at(m,a).clone().lerp(at(m,a+1),b)
    return blend(i).lerp(blend(i+1),f)
  }
  function meridian(x,value,s,fromTop=false){
    let l=0,r=fromTop?topN:half
    for(let i=0;i<12;i++){
      const k=(l+r)/2
      const q=skin(x,k,s)
      if(fromTop?abs(q.z)<value:q.y>value)l=k
      else r=k
    }
    return (l+r)/2
  }
  // Interpolate skin colour and normal into the bases of the fins.
  // The pleats run behind the shoulder and should fade into the root.
  const blends=[]
  function join(x,k,s,weight){
    blends.push([p.length/3,x,k,s,weight])
  }
  function attachment(point,tone,dorsal){
    const x=500-point.x,s=point.z<0?-1:1
    const k=meridian(x,dorsal?abs(point.z):point.y,s,dorsal)
    const q=skin(x,k,s)
    const d=dorsal?point.y-q.y:s*(point.z-q.z)
    const weight=smooth(1-abs(d)/(dorsal?12:15))
    if(weight<=0)return
    join(x,k,s,weight*.83)
    tone.lerp(skin(x,k,s,true),weight*.92)
  }

  // Rounded leading edge with a fine, tapered trailing edge. The foil
  // section turns with the flipper as it falls away from the shoulder.
  function foil(type,s){
    const path=plan[type],dorsal=type==='dorsal',tail=type==='tail',pec=type==='flipper'
    const n=lod(4,6,12,dorsal?32:48)
    const axis=dorsal?2:3
    let curves=sample(path,(a,b)=>{
      if(master)return Math.ceil((b[axis]-a[axis])/(H && !dorsal?1.25:2.8))
      if(high && H && pec)return 4
      if(high && (pec||tail))return 2
      if(low)return Number(path.indexOf(a)%2===1)
      return 1
    },axis)
    if(tail){
      // One continuous span with a deep central notch.
      curves=[...curves.slice(1).reverse().map(([a,b,y,z,w])=>[a,b,y,-z,w]),...curves]
    }
    let prior
    for(let i=0;i<curves.length;i++){
      const [lead,trail,y,z,w]=curves[i]
      const prev=curves[max(0,i-1)],next=curves[min(curves.length-1,i+1)]
      const dy=next[2]-prev[2],dz=s*(next[3]-prev[3])
      const len=Math.hypot(dy,dz),span=dorsal?0:abs(z)/path.at(-1)[3]
      const row=[]
      const scallop=H&&tail?(.53+.47*cos(z*1.16+.83*sin(z*.43)))**2:0
      const nick=H&&tail?3.3*bell((z-79)/2.8)+3.9*bell((z+123)/1.6)+4*bell((z+44)/3.2):0
      let knob=0
      if(pec&&H){
        // Uneven rows of leading-edge tubercles. Larger by the elbow.
        for(const [u,r] of [[112,3],[129,5.7],[146,4.4],[159,7.2],[176,5.6],[194,5.1],
          [211,6.3],[224,4.5],[236,4.1],[244,3.2],[257,3.8],[266,2.35]]){
          knob+=r*bell((z-u-1.6*s*sin(u))/(r*.86))
        }
      }
      for(let j=0;j<n;j++){
        const angle=2*PI*j/n,f=.5-.5*cos(angle)
        const under=sin(angle)*s
        let h=w*sin(angle)*(1+.36*cos(angle))
        let x=lerp(lead,trail,f)
        if(H&&pec){
          x-=knob*1.36*(1-f)**4
          h*=1+knob*.028*(1-f)**2
          x-=1.3*(.5+.5*sin(z*.65+s))**3*f**4*bell((z-190)/68)
        }
        if(tail){
          x-=(2.4*scallop+nick)*f**5*smooth((span-.06)/.14)*smooth((1-span)/.12)
          h+=2.2*sin(f*PI)*sin(z/49)*sin(z/58)
        }
        if(pec){
          h+=s*(span**2*(f-.33)*(trail-lead)*.25-2.7*sin(f*PI))
          const root=bell((span-(P?.46:F?.43:.32))/.086)
          if(master)h*=1+.073*root*sin((z+5*f)*(P?1.07:.85))
        }
        const tone=tint(back,flank,.18+.2*f)
        const lateral=pec?s*z:z
        const mottling=field(lateral/16,x/11),wear=field(lateral/5,x/4),salt=rand(lateral,x)-.5
        if(dorsal){
          tone.lerp(steel,.065*smooth((f-.89)/.11))
          if(H)x-=2*bell((y-83)/1.52)*f**5
          if(P){
            x-=(2.1*bell((y-117)/1.3)+1.24*bell((y-139)/1.92))*f**6
            tone.lerp(haze,.2*bell((x-459)/72)*bell((y-103)/18))
          }
        }else if(H){
          const rough=mottling*.16+wear*.13+salt*.07
          if(tail){
            const lace=field(z/39,x/31)
            const boundary=.13+.065*sin(z/12)+rough
            const mask=smooth((min(f,1-f)-boundary+.17*lace+.04)/.13)
            const patch=mask*smooth((span-.049+rough*.38)/.12)*smooth((.96-span+rough*.6)/.08)
            tone.lerp(pearl,under>0?patch:.056*smooth((wear+.31*salt-.39)/.59))
            tone.lerp(pumice,.36*scallop*smooth((f-.81)/.19))
          }else{
            const base=smooth((span-.34+rough*.61)/.19)
            const splash=field(x/32,lateral/23)
            const elbow=bell((span-.48)/.18)*bell((f-.28)/.15)
            const patch=span-.16*f+.20*splash+rough-.21*elbow
            const white=under>0?.94:.93*smooth((patch-.33)/.27)
            const dapple=smooth((wear*.51+salt*.58+mottling*.28-.29)*4)
            const dross=bell((1-span)/.13)*smooth((.49-f+rough)*3)
            tone.lerp(pearl,base*white*(1-.81*dapple)*(1-.65*dross))
            tone.lerp(pumice,.17*bell((1-f)/.068))
          }
        }else if(F){
          const frost=under>0?smooth((min(f,1-f)+.05*mottling)/.18):0
          tone.lerp(pearl,.92*frost)
          if(pec){
            const rim=bell((f-.09-.02*wear)/.043)*smooth((span-.52)/.23)
            tone.lerp(steel,.32*rim+.21*bell((span-.72)/.17)*bell((f-.42)/.32))
            tone.lerp(back,.82*bell((1-span)/.069))
          }
        }else{
          if(pec){
            const crease=bell((span-.61-.13*f)/.035)
            tone.lerp(haze,.095*crease+.06*bell((span-.54)/.2)*max(0,under))
            tone.lerp(coal,.58*bell((f-.79)/.26)*bell((span-.82)/.21))
          }
          tone.lerp(flank,.47*max(0,under))
        }
        tone.multiplyScalar(.99+.069*mottling+.05*wear+.10*salt)
        const asymmetry=pec?span**2*s*(H?8:4):0
        const foot=dorsal?smooth((x-(H?656:F?695:410))/(H?65:F?63:97)):0
        const point=vec(500-x,y-h*dz/len+asymmetry-foot*(H?17:F?10:4),z*s+h*dy/len)
        if((master||high)&&(dorsal||(pec&&span<(H?.41:.59))))attachment(point,tone,dorsal)
        row.push(add(point,tone))
      }
      if(!prior)cap(row,false)
      bridge(prior,row)
      prior=row
    }
    cap(prior,true)
  }
  foil('dorsal',1)
  foil('tail',1)
  for(const s of [-1,1])foil('flipper',s)

  // Each section is a contour from the buried base towards the centre.
  // Positive winding is increasing polar angle in the local tangent plane.
  function relief(base,normal,axis,sections,count,paint){
    const n=normal.clone().normalize()
    const v=n.clone().cross(axis).normalize(),u=v.clone().cross(n).normalize()
    let prior
    for(let i=0;i<sections.length;i++){
      const row=[]
      for(let j=0;j<count;j++){
        const theta=j*2*PI/count
        const [x,y,h,col]=paint(sections[i],cos(theta),sin(theta),theta)
        const point=base.clone().addScaledVector(u,x).addScaledVector(v,y).addScaledVector(n,h)
        row.push(add(point,col))
      }
      bridge(prior,row,true)
      prior=row
    }
    cap(prior,false)
  }
  // Follow the socket surface out to the long posterior lid crease.
  // Each contour gives width, height, relief, colour and lid extension.
  function eye(s){
    const iris=rgb(H?0x31414d:0x352f29),black=rgb(0x060c11)
    const orbit=master?[
      [3.58,2.63,-.26,flank,1.25],[3.19,2.35,.035,flank,1.23],
      [2.99,2.17,.11,flank,1.15],[2.85,2.03,.035,back,1.08],
      [2.74,1.94,.14,flank,1.04],[2.59,1.74,.18,flank,.98],
      [2.47,1.62,.076,coal,.95],[2.32,1.49,.23,back,.9],
      [2.08,1.27,.35,slate,.87],[1.86,1.1,.38,flank,.83],
      [1.71,.93,.31,back,.78],[1.57,.88,.39,slate,.74],
      [1.39,.77,.43,back,.68],[1.23,.6,.37,coal,.58],
      [1.03,.51,.33,black,.26],[.95,.48,.34,slate,.08],
      [.78,.445,.42,coal,0],[.61,.407,.48,iris,0],[.47,.37,.51,iris,0],
      [.41,.318,.53,black,0],[.29,.23,.55,black,0],[.10,.084,.56,black,0]
    ]:high?[[3,2,-.19,flank,.91],[2.31,1.63,.066,back,.8],
      [1.81,1.14,.34,flank,.7],[1.45,.76,.32,back,.49],
      [1.03,.53,.29,coal,.18],[.47,.29,.5,black,0]]
      :[[2,1.41,-.18,back,.7],[1,.55,.39,coal,.12]]
    const count=lod(0,6,14,48)
    let prior
    for(const [w,h,d,col,extension] of orbit){
      const row=[]
      for(let j=0;j<count;j++){
        const t=2*PI*j/count,u=cos(t),v=s*sin(t)
        const corner=extension*max(0,-u)**2*(H?1.35:F?.93:1.05)
        const dx=w*u-corner
        const arch=1-.38*bell((w-1.25)/.74)*u*u
        const dy=h*v*arch*(v>0?1.12:.83)*(H?1:P?.84:.76)
          -(P?.13:H?.038:.096)*dx-.07*corner+.13*extension*sin(3*t+.61*s)*s
        const x=ex-er*dx,y=ey+er*dy
        const k=meridian(x,y,s)
        const point=skin(x,k,s)
        const cleft=bell(v/.195)*smooth((w-1)/.4)*smooth((2.9-w)/1.2)
        const outside=smooth((w-1.27)/1.9)
        const raised=(d*(1-.73*cleft)+max(0,v)*extension*.053)
          *(1-outside*.7)*(H?.87:P?.68:.61)
        point.z+=s*er*raised
        const tone=tint(col,skin(x,k,s,true),outside)
        if(outside>.03)join(x,k,s,outside)
        tone.lerp(coal,.89*cleft)
        if(w<.78){
          if(col===iris)tone.multiplyScalar(.91-.31*v+.09*sin(27*t))
          tone.lerp(steel,.34*bell((dx-.19)/.105)*bell((dy-.16)/.064))
        }
        row.push(add(point,tone.multiplyScalar(.93+.11*sin(17*t)+.13*rand(w,j))))
      }
      bridge(prior,row,true)
      prior=row
    }
    cap(prior,false)
  }

  function nostril(s){
    const q=skin(vent,P?0:topN*.072,s)
    const fore=skin(vent-4,0,s).sub(skin(vent+4,0,s))
    const normal=vec(-fore.y,fore.x,P?0:s*.092*fore.x)
    const across=vec(0,0,1)
    const axis=P?across:fore.clone().normalize().addScaledVector(across,-.23*s)
    const rows=master?[
      [1.75,1.63,-3.9,back],[1.38,1.23,.38,flank],[1.19,1.04,1.22,back],
      [1,.85,1.82,flank],[.96,.64,1.69,back],[.89,.35,.98,coal],
      [.70,.22,.86,coal],[.14,.04,.79,coal]
    ]:[[1.33,1.29,-1,back],[1,.9,2,flank],[.87,.44,1.7,coal]]
    relief(q,normal,axis,rows,master?36:8,([w,h,d,col],x,y)=>{
      const bend=P?3*(1-x*x):s*1.55*(1-x*x)
      return [x*w*(P?12.6:9.8),h*y*(P?4.5:3.3)+bend,d+.46*y-.8*x*x,col]
    })
  }
  if(!low){
    for(const s of [-1,1]){
      eye(s)
      if((high||master)&&(!P||s>0))nostril(s)
    }
  }

  // Sensory tubercles stand in three staggered rows along the flat crown,
  // with a second, irregular chain curving around the lower jaw.
  function tubercle(x,t,s,r,seed){
    const k=t<1?topN*t:topN+botN*(t-1)
    const q=skin(x,k,s)
    const along=skin(x-2,k,s).sub(skin(x+2,k,s))
    const across=skin(x,k-1,s).sub(skin(x,k+1,s))
    const n=along.clone().cross(across).multiplyScalar(s).normalize()
    const tone=tint(back,flank,.58+rand(seed)*.36)
    const crest=tint(flank,steel,.036+.13*rand(seed+2))
    const curve=master?[
      [1.48,-.09,tone],[1.22,.025,tone],[.93,.09,tone],[.71,.26,tone],
      [.55,.42,tone],[.36,.53,crest],[.2,.57,crest],[.071,.51,coal]
    ]:[[1.1,-.21,tone],[.42,.56,crest]]
    let prior
    const count=master?21:5
    for(const [w,d,col] of curve){
      const row=[]
      for(let j=0;j<count;j++){
        const a=j*2*PI/count
        const taper=w*r*(1+.062*sin(3*a+seed)+.044*cos(5*a+seed))
        const u=x-taper*cos(a)*4/along.length()
        const meridian=k-taper*.89*sin(a)*s*2/across.length()
        const point=skin(u,meridian,s).addScaledVector(n,r*d)
        const ground=skin(u,meridian,s,true)
        if(w>=.93)join(u,meridian,s,smooth((w-.84)/.36))
        row.push(add(point,tint(ground,col,smooth((1.04-w)*1.19))))
      }
      bridge(prior,row,true)
      prior=row
    }
    cap(prior,false)
    if(!master||rand(seed,7)>(t>1&&x<58?.75:.22))return
    // A few grouped, fluted shell coronas on the chin and head.
    for(let i=0;i<2+floor(3*rand(seed));i++){
      const a=seed+i*2.1,lateral=i>0?.34:0
      const dir=along.clone().normalize().multiplyScalar(r*lateral*cos(a))
        .addScaledVector(across.clone().normalize(),r*lateral*sin(a))
      const base=q.clone().addScaledVector(n,r*(i?.48:.53)).add(dir)
      const scale=r*(i?.095+.082*rand(seed,i):.214)
      const rings=[[1,-.41,back],[1,.11,steel],[.8,.54,pumice],[.56,.64,pearl],[.36,.52,flank],[.23,.23,coal]]
      relief(base,n,along,rings,18,([w,d,col],u,v,a)=>{
        const flute=.87+.14*cos(6*a)
        return [u*w*scale*flute,v*w*scale*flute,scale*(d+.12*cos(6*a)),col]
      })
    }
  }
  if(H&&(high||master)){
    let j=0
    for(const x of [15,33,56,76,101,124,146,166]){
      tubercle(x,.012,1,4.6+1.94*rand(x),j++)
    }
    for(const s of [-1,1]){
      for(const x of [12,29,48,69,91,114,139,163,182]){
        tubercle(x+2*s*sin(x),.66+.09*rand(x,s),s,4.8+2*rand(x),j++)
      }
      for(const x of [9,20,34,50,69,88,112,136,158]){
        tubercle(x,1.084+.09*rand(x,s),s,3.55+1.66*rand(2*x,s),j++)
      }
      if(master)for(const x of [8,15,26,34,47,72]){
        tubercle(x,1.35+.18*rand(x,s),s,2.8+1.69*rand(x),j++)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
  geometry.setIndex(index)
  geometry.computeBoundingBox()
  const bounds=geometry.boundingBox
  const scale=plan.size/(bounds.max.x-bounds.min.x)
  geometry.translate(-.5*(bounds.max.x+bounds.min.x),0,0)
  geometry.scale(scale,scale,scale)
  smoothNormals(geometry)
  const normals=geometry.attributes.normal,local=vec()
  for(const [i,x,k,s,w] of blends){
    local.fromBufferAttribute(normals,i)
    const skinNormal=skin(x,k,s,normals).normalize()
    if(local.dot(skinNormal)<-.6)continue
    local.lerp(skinNormal,w).normalize()
    normals.setXYZ(i,local.x,local.y,local.z)
  }
  const whale=new T.Group()
  whale.name=id
  whale.userData.size=plan.size
  const part=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:H?.52:.42}))
  part.name=id
  whale.add(part)
  return whale
}
