import * as T from '../../../vendor/three/three.module.js'

// Symphodus melops, nesting male. Stations [distance from snout, dorsal
// edge, ventral edge, half breadth], in thousandths of the full length.
const stations=[
  [0,-5,-17,7],[5,1,-23,19],[14,5,-31,23],[30,11,-42,28],
  [53,23,-55,35],[96,57,-76,49],[146,89,-96,61],[204,119,-121,73],
  [276,143,-139,82],[358,154,-149,85],[446,151,-144,80],
  [531,137,-124,69],[622,105,-93,52],[714,69,-63,35],
  [777,53,-53,24],[824,55,-54,18],[847,52,-50,12],[862,26,-24,4]
]
const {sin,cos,abs,floor,round,exp,sqrt,PI,min,max}=Math
const tau=2*PI, mix=(a,b,t)=>a+(b-a)*t, sat=t=>max(0,min(1,t))
const fade=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const bell=x=>exp(-x*x)
const noise=(i,j)=>{const r=sin(i*63.793+j*87.144)*41237.5;return r-floor(r)}
function section(u){
  let i=1
  while(i<stations.length-1&&u>stations[i][0])i++
  const a=stations[max(i-2,0)],b=stations[i-1],c=stations[i],d=stations[min(i+1,stations.length-1)]
  const span=c[0]-b[0],t=sat((u-b[0])/span)
  const at=k=>mix(b[k],c[k],t*t*(3-2*t))+span*t*(1-t)*
    ((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b[k])/(d[0]-b[0]))
  return [at(1),at(2),at(3)]
}
const gill=y=>298-65*((y+14)/93)**2
const mouth=u=>mix(-11,-29,u/81)-4*sin(PI*u/81)
const lateral=u=>.54-.47*fade(537,705,u)+.047*cos((u-353)/64)
function width(u,y){
  const [top,base,w]=section(u)
  return w*sqrt(max(0,1-((2*y-top-base)/(top-base))**2))
}

export function build(id,level='high'){
  const size=.169,unit=size/1000
  const detail=['low','medium','high','master'].indexOf(level)
  const pick=(a,b,c,d)=>[a,b,c,d][detail]
  const pos=[],rgb=[],idx=[],palette=new Map()
  function colour(h){
    if(typeof h!=='number')return h
    if(!palette.has(h))palette.set(h,new T.Color(h))
    return palette.get(h)
  }
  const paint=(a,b,t)=>colour(a).clone().lerp(colour(b),sat(t))
  function point(u,y,z,c){
    c=colour(c)
    pos.push((500-u)*unit,y*unit,z*unit)
    rgb.push(c.r,c.g,c.b)
    return pos.length/3-1
  }
  function tri(a,b,c,rev){if(rev)idx.push(c,b,a);else idx.push(a,b,c)}
  function quad(a,b,c,d,rev){tri(a,b,c,rev);tri(a,c,d,rev)}
  function sheet(n,m,rev,sample){
    const start=pos.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      sample(i/n,j/m,i,j)
      const k=start+i*(m+1)+j
      if(i&&j)quad(k-m-2,k-1,k,k-m-1,rev)
    }
  }

  // Broken saddle bands, an arched lateral line and staggered rows of
  // large scales. The trailing arc of each scale catches light in relief.
  function skin(u,y,v,side){
    const grit=noise(u+side,round(143*v))-.5
    const wash=sin(.028*u+.024*y+1.2*sin(.037*y))+.54*cos(.059*u-.03*y)
    const bar=sin(.041*u-.6*v+.52*sin(9*v+u*.012))
    const rowIndex=24/PI*Math.asin(v)+.09*sin(.02*u)
    const j=round(rowIndex),row=rowIndex-j
    const x=(u-260)/17.45+.5*(j%2)+.072*sin(6*v)
    const i=round(x),f=x-i
    const cell=noise(i+47*side,j+3),patch=sat(.45+.32*wash+.56*(cell-.5))
    const arc=f+.98*row*row
    const tile=fade(.56,.1,Math.hypot(arc,row*.97))
    const rim=bell((arc-.32)*8)
    const adult=fade(258,306,u)*fade(862,830,u)
    const flank=paint(0x97462d,0x426d50,patch)
    flank.lerp(colour(0x326a54),.52*fade(-.4,.6,v))
    flank.lerp(colour(0x303e26),.7*fade(.58,1,v))
    flank.lerp(colour(0xd8bc77),.91*fade(-.28,-1,v))
    const lights=fade(-.5,.4,cell+.32*wash-.21)*fade(.95,.54,abs(v))
    flank.lerp(colour(cell>.71?0x77d2b2:0x3fb29d),lights*(.12+.7*tile))
    flank.lerp(colour(0x164c42),.36*rim)
    const fleck=bell((arc+.21)*7)*bell((row-.19)*7)*fade(.56,.96,noise(j,i+side))
    flank.lerp(colour(0xfcdb90),.65*fleck)
    flank.multiplyScalar((.92+.16*bar-.19*rim+.19*grit)*(.99-.18*fade(.33,.84,bar)))
    const trace=bell((v-lateral(u))*pick(7,13,18,34))
    flank.lerp(colour(0xb9c678),trace*(.18+.41*tile))
    const face=paint(0xba5831,0x7b3524,.43+.26*wash-.13*grit)
    face.lerp(colour(0x52582d),.91*fade(.2,.9,v))
    face.lerp(colour(0xcfaa6f),.93*fade(-.35,-1,v))
    face.lerp(colour(0x6e372d),.78*bell((y-mouth(u))/5)*fade(85,59,u))
    const edge=bell((u-gill(y))/6)*fade(92,66,abs(y+14))
    const c=face.lerp(flank,adult).multiplyScalar(1-.3*edge)
    const rise=adult*fade(.93,.64,abs(v))*(.36*tile+.55*rim+.22*trace)*pick(0,0,.6,1)
    return [c,rise]
  }
  // Four samples per scale on the master keep the small crescents from
  // blurring into broad bands. Reserve closer rings for the soft lips.
  const slices=pick(12,34,74,193),around=pick(8,20,36,168)
  function station(i){
    if(!detail)return [0,15,53,105,171,251,365,492,616,710,773,827,859][i]
    const t=i/slices
    if(detail!==3)return 862*(.34*t+.33*(1-cos(PI*t)))
    if(i<50)return 260*(i/50)**1.36
    return i<=182?260+(i-50)*17.45/4:mix(835.85,862,(i-182)/11)
  }
  for(let i=0;i<=slices;i++){
    const u=station(i)
    const [top,base,w]=section(u)
    for(let j=0;j<around;j++){
      const baseAngle=tau*j/around
      const a=detail===3?baseAngle-.068*sin(2*baseAngle):baseAngle
      const v=sin(a),y=mix(base,top,.5+.5*v)
      const [c,rise]=skin(u,y,v,cos(a)>0?1:-1)
      const k=point(u,y,(w+rise)*cos(a),c)
      const next=j===around-1?k-j:k+1
      if(i)quad(k-around,next-around,next,k,false)
    }
  }
  for(const rear of [false,true]){
    const first=rear?slices*around:0
    const mid=rear?point(862,1,0,0x76553d):point(0,-11,0,0x321915)
    for(let j=0;j<around;j++)tri(mid,first+j,first+(j+1)%around,!rear)
  }

  for(const side of [-1,1]){
    const surface=(u,y,h,c)=>point(u,y,side*(width(u,y)+h),c)
    function disc(n,radii,sample){
      const centre=sample(0,0,0)
      for(let j=0;j<radii.length;j++){
        for(let i=0;i<n;i++){
          const k=sample(radii[j],i*tau/n,j+1),next=i===n-1?k-i:k+1
          if(j===0)tri(centre,k,next,side<0)
          else quad(k-n,k,next,next-n,side<0)
        }
      }
    }
    // Mid-height caudal spot and postorbital comma. The comma narrows
    // towards the lower edge of the orbit and follows its curvature.
    const layers=pick([1],[.78,1],[.64,.91,1],[.48,.77,.92,1])
    for(const tail of [true,false]){
      disc(pick(6,11,19,38),layers,(r,a)=>{
        const v=r*sin(a),x=r*cos(a)
        const u=tail?809-23*x:195-11*x*(1+.37*v)-10*v*v+2*v
        const y=tail?2+21*v:39+24*v
        return surface(u,y,pick(4,2,1.4,1.28),
          paint(0x0a1519,tail?0x5e6833:0x763928,fade(.83,1.1,r)))
      })
    }
    // Cornea, pupil, copper iris, limbal ring and turquoise orbital rim.
    const rings=pick([.48,.7,1],[.48,.55,.74,.9,1],[.33,.48,.51,.57,.66,.83,.89,.98,1.1],
      [.16,.3,.44,.49,.505,.55,.65,.76,.83,.88,.92,.98,1.03,1.11,1.17])
    disc(pick(6,12,24,52),rings,(r,a)=>{
      const u=149-26*r*cos(a),y=42+25*r*sin(a)
      const fleck=.39+.18*sin(17*a)+.19*sin(a)+.31*noise(round(a*51),1)
      let c=r<.5?0x06161b:r<.56?0xf4d679:r<.86?paint(0x793a20,0xf5ad40,fleck):
        r<.94?0x2c1e1d:r<1.06?0x40b59d:0x733a24
      const rise=14*sqrt(max(0,1-r*r))+4*bell((r-1)*10)+1.2
      return surface(u,y,rise,c)
    })
    if(!detail)continue
    disc(pick(0,5,9,15),[1],(r,a)=>surface(144-3.5*r*cos(a),49+2.7*r*sin(a),15.8-.3*r,0xe8faff))
    disc(pick(0,7,12,24),[.59,.76,1],(r,a)=>surface(88-5.5*r*cos(a),24+3.8*r*sin(a),
      2+2*bell((r-.76)*7),r<.65?0x271d13:0xc9934d))
    // Thickened lips wrap around a fine dark seam.
    sheet(pick(0,7,15,36),pick(0,4,6,10),side>0,(t,s)=>{
      const v=2*s-1,u=81*t
      const h=1+6.4*(1-t)**.55*bell((abs(v)-.53)*3.9)
      const c=paint(0xd19f69,0x913e2d,s+.18*cos(4*t))
      surface(u,mouth(u)+v*(5+4*sin(PI*t))*(1-.8*t),h,c.lerp(colour(0x2c1918),bell(v*6)))
    })
    // Turquoise markings sweep around the jaw and split across the
    // operculum. Their independent paths terminate just inside the gill.
    const lines=[
      [48,274,3,-5,11,3.2],[84,280,-28,-35,7,2.8],
      [133,268,-57,-66,11,1.5],[222,285,19,46,9,5.7],
      [186,246,82,69,6,1.2],[109,202,-64,-94,6,1.1]
    ]
    for(const [from,to,a,b,wave,phase] of lines.slice(0,pick(0,4,6,6))){
      sheet(pick(0,8,19,48),pick(0,1,3,5),side>0,(t,s)=>{
        const u=mix(from,to,t)
        const y=mix(a,b,t)+wave*sin(6*t+phase)+3*sin(.087*u+phase)
        const span=(3.6+1.6*sin(t*9+phase))*(.38+.86*sin(PI*t)**.5)
        const c=paint(0x219991,0x69ebc6,.58+.31*sin(u*.074+phase)-.28*abs(2*s-1))
        surface(u,y+span*(2*s-1),1.2+.61*sin(PI*s),c)
      })
    }
    sheet(pick(0,11,24,54),pick(0,3,5,8),side<0,(t,s)=>{
      const y=mix(-107,79,t)
      const u=gill(y)+(s-.58)*(3+14*sin(PI*t))
      const c=s>.7?0x38241d:s>.41?0xd89957:0x914327
      surface(u,y,.65+4.4*sin(PI*t)*bell((s-.5)*4),c)
    })
  }

  // The fins are thin pleated membranes. A peak in each pleat follows
  // the paler ray to its tip, with a narrow blue-green distal margin.
  function web(count,coarse,rows,rev,kind,sample){
    const n=pick(coarse,count,2*count,5*count)
    sheet(n,rows,rev,(t,v)=>{
      const ray=(.5+.5*cos(t*tau*count))**2
      const fleck=sin(t*31+v*9+2*sin(13*t))
      const amber=kind==='paired',tail=kind==='tail'
      const c=paint(amber?0x95743a:0x784539,amber?0xbaa159:0x447665,.5+.43*fleck)
      c.lerp(colour(amber?0xe2c374:0xcb8350),(.16+.5*ray)*(1-.5*v))
      if(!amber)c.lerp(colour(0x54cbbb),.73*bell((v-.48)*10)*fade(-.53,.6,fleck))
      c.lerp(colour(amber?0xd4b767:0x6acac1),fade(.89,1,v)*(tail?.78:.62))
      const [u,y,z]=sample(t,v,ray)
      point(u,y,z,c)
    })
  }
  // Fifteen dorsal spines and nine softer rays behind them. The anal
  // fin carries three spines and ten rays. Both finish in a rounded lobe.
  for(const dorsal of [true,false]){
    const s=dorsal?1:-1
    web(dorsal?23:12,dorsal?8:5,pick(1,2,5,12),dorsal,'central',(t,v,ray)=>{
      const root=mix(dorsal?255:505,dorsal?723:715,t)
      const h=section(root)[dorsal?0:1]
      const sail=dorsal?49+25*fade(.52,.85,t):44+17*fade(.35,.75,t)
      const r=sail*(.52+.48*fade(0,.12,t))*(1-.86*fade(.84,1,t))
      const u=root+v*(18+t*47+14*sin(PI*t))+5*sin(PI*v)
      return [u,h+s*mix(-4,r-(1-ray)*5*fade(1,.85,t),v),v*(2.8*sin(8*t)+2.3*(ray-.5))]
    })
  }
  web(14,6,pick(1,3,5,14),false,'tail',(t,v,ray)=>{
    const r=t*2-1
    const u=mix(827-8*r*r,1000-28*r*r-21*r**8,v)
    const y=r*(49+57*v+6*sin(PI*v))
    return [u,y,2.7*ray+v*4*cos(PI*r)]
  })
  for(const side of [-1,1]){
    web(12,4,pick(1,2,5,11),side<0,'paired',(t,v,ray)=>{
      const u=mix(315+11*t,397+72*t+47*sin(PI*t)**.68,v)
      const y=mix(-48+46*t,-118+127*t-9*sin(tau*t),v)+10*sin(PI*v)
      const z=width(315+11*t,-48+46*t)-5+v*(42+24*sin(PI*t))+14*sin(PI*v)+2*ray*fade(0,.38,v)
      return [u,y,z*side]
    })
    web(5,3,pick(1,2,4,10),side<0,'paired',(t,v,ray)=>{
      const u=mix(308+47*t,425+45*t+13*sin(PI*t),v)
      const y=mix(-122-9*t,-201+29*t,v)
      const z=side*(31+v*(37-18*t)+2*ray)
      return [u,y,z]
    })
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.49})
  const root=new T.Group(),fish=new T.Mesh(geometry,material)
  root.name='Corkwing wrasse · Grønngylt'
  root.userData.size=size
  fish.name='Symphodus melops · territorial male'
  root.add(fish)
  return root
}
