import * as T from '../../../vendor/three/three.module.js'

// Pholis gunnellus. Profile in thousandths of total length from the snout.
// Head, fin insertions and spine counts follow the Fishes of the Northeastern
// Atlantic and Mediterranean and Fisheries Research Board of Canada Bull. 155.
// Pigment based on descriptions of Kåre Telnes's and Jelger Herder's photos.
// https://www.seawater.no/fauna/chordata/gunnellus.html
// https://www.verspreidingsatlas.nl/V126996
const profile=[
  // station, back, belly, half width
  [0,3,3,0],[1,6,0,4],[4,8,-6,8],[9,12,-12,12],[14,17,-17,15],
  [25,26,-24,18.8],[43,34,-32,22.3],[71,39,-39,24],[93,42,-42,25.4],
  [114,44,-44,25],[165,48,-49,24.8],[239,51,-54,25.8],[348,54,-57,26],
  [435,54,-56,24.9],[512,52,-49,23],[550,50,-44,21],[674,44,-37,17],
  [785,34,-29,12.6],[875,23,-21,8.3],[923,16,-16,5.8],[932,14,-13,4],
  [941,8,-8,2.6],[946,0,0,0]
]
const {PI,sin,cos,abs,sqrt,min,max,exp}=Math
const clamp=t=>max(0,min(1,t))
const lerp=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,x)=>{
  const t=clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
function section(u) {
  let i=0
  while(i<profile.length-2&&u>profile[i+1][0])i++
  const a=profile[max(0,i-1)],b=profile[i],c=profile[i+1],d=profile[min(i+2,profile.length-1)]
  const span=c[0]-b[0],t=clamp((u-b[0])/span)
  function sample(j){
    const m0=(c[j]-a[j])/(c[0]-a[0]),m1=(d[j]-b[j])/(d[0]-b[0])
    return lerp(b[j],c[j],t*t*(3-2*t))+span*t*(1-t)*((1-t)*m0-t*m1)
  }
  return [sample(1),sample(2),sample(3)]
}
function cheek(u,y){
  const [back,belly,width]=section(u), h=(2*y-back-belly)/(back-belly)
  return width*sqrt(max(0,1-h*h))
}

// All pigments enter the mesh as linear RGB.
const [ochre,copper,shadow,pale,ivory,ink,umber,gold,jet,glint]=[
  0xbf9053,0xaf6236,0x564035,0xe4c88e,0xf6eccc,
  0x20181b,0x754223,0xe5a545,0x0d1216,0xf7ffff
].map(c=>new T.Color(c))
const tint=(a,b,t)=>a.clone().lerp(b,clamp(t))

// The eyespots extend onto the web. Evaluate a single pattern in side
// elevation across both surfaces so each ring straddles the fin root.
function ocelli(col,u,y,back,detail){
  const k=Math.round((u-146)/66)
  if(k<0||k>11||y<back-27)return col
  const du=u-(146+66*k),dy=y-back+3.4+sin(k*4)
  const r=15.2+sin(k*7.95)-3*smooth(710,890,u)
  const d=Math.hypot(du*.95,dy)/r+.043*sin(.33*du+.47*dy+7*k)
  if(detail===0)return tint(col,ink,smooth(1.1,.4,d))
  col.lerp(ivory,smooth(1.36,1.08,d)*(.85+.1*sin(.42*du+k)))
  return col.lerp(ink,smooth(1,.74,d))
}
function flank(u,y,h,side,back,detail){
  const x=u+3.1*sin(y*.17+side+u*.05)+7*sin(y*.07+u*.035)
  const blotch=sin(x*.097+2*sin(x*.019))+sin(.16*y+.062*x+side)*.65
    +cos(.19*x-.07*y)*.44+sin(.23*x+.32*y)*.31
  const grain=sin(.63*u+.9*y)*cos(.76*y+side+sin(u*1.33))
  const col=tint(ochre,copper,.33+.29*sin(.036*u+.07*y)+.18*grain)
  col.lerp(shadow,smooth(-.45,1.2,blotch+.4*h)*.82)
  col.lerp(pale,smooth(-.85,-1.57,blotch+.26*grain)*.8)
  col.lerp(pale,smooth(-.42,-.97,h+.07*grain)*.9)
  if(u<117){
    const stripe=abs(u-44-.42*(y-21))
    col.lerp(gold,.43*smooth(-.3,-1,h))
    col.lerp(ink,.87*smooth(8,4,stripe)*smooth(-25,-5,y))
  }
  col.multiplyScalar(1+.11*grain+.07*cos(.58*x-.33*y))
  return ocelli(col,u,y,back,detail)
}

export function build(id,level='high'){
  const length=.19,unit=length/1000
  const detail={low:0,medium:1,high:2,master:3}[level]
  const pick=(a,b,c,d)=>[a,b,c,d][detail]
  const pos=[],rgb=[],indices=[]
  function vertex(u,y,z,c){
    pos.push((500-u)*unit,y*unit,z*unit)
    rgb.push(c.r,c.g,c.b)
    return pos.length/3-1
  }
  function tri(a,b,c,flip){
    if(flip)indices.push(a,c,b)
    else indices.push(a,b,c)
  }
  // Join adjacent rows. A single index describes either pole of a loft.
  function join(a,b,closed=false,flip=false){
    const n=max(a.length,b.length)
    for(let j=0;j<n-(closed?0:1);j++){
      const k=(j+1)%n
      if(a.length>1)tri(a[j],b[j%b.length],a[k],flip)
      if(b.length>1)tri(b[j],b[k],a[k%a.length],flip)
    }
  }
  function sheet(n,m,sample,flip=false){
    let last
    for(let i=0;i<=n;i++){
      const row=[]
      for(let j=0;j<=m;j++)row.push(sample(i/n,j/m))
      if(i)join(last,row,false,flip)
      last=row
    }
  }

  // Subdivide the trunk around the twelve ocelli. Even distant specimens
  // have one station centred on each spot and one between neighbouring spots.
  const stations=!detail?[1,7,21,43,73]:detail===1?[1,4,9,16,28,44,55,70,90,110]:
    [1,4,9,16,25,35,44,55,70,90,110]
  for(let pass=0;pass<pick(0,0,1,3);pass++){
    for(let i=stations.length-1;i>0;i--)stations.splice(i,0,(stations[i]+stations[i-1])*.5)
  }
  const steps=pick(2,6,10,26)
  const station=t=>113+66*t+3.5*sin(t*2*PI)
  for(let i=0;i<steps*12;i++)stations.push(station(i/steps))
  stations.push(...(detail===1?[922,936,943]:detail?[912,924,934,941,944]:[927]))
  const circumference=pick(5,12,22,62)
  // Reserve rings of vertices at the lower border of the dark core,
  // the pale rim and the surrounding skin, even on the tapering tail.
  const falls=pick([], [0,11,19.5,25], [0,6,12.7,16,19.5,24], [])
  let last=[vertex(0,3,0,copper)]
  for(const u of stations){
    const [back,belly,width]=section(u)
    const row=[]
    for(let j=0;j<circumference;j++){
      const q=min(j,circumference-j)
      let a=q*2*PI/circumference
      if(falls.length&&u>110&&u<904){
        const scale=1-.25*smooth(729,890,u),end=falls.length-1
        const phi=k=>Math.acos(1-2*scale*falls[k]/(back-belly))
        a=q<=end?phi(q):lerp(phi(end),PI,(q-end)/(circumference/2-end))
      }
      if(j>circumference/2)a=-a
      const h=cos(a),y=lerp(belly,back,(h+1)*.5)
      const z=width*sin(a)
      row.push(vertex(u,y,z,flank(u,y,h,z<0?-1:1,back,detail)))
    }
    join(last,row,true)
    last=row
  }
  join(last,[vertex(946,0,0,umber)],true)

  // Low spinous dorsal from the nape, and two short anal spines followed
  // by 42 soft rays. A small notch separates the webs from the round tail.
  for(const sign of [1,-1]){
    const top=sign>0,start=top?110:518,count=top?78:44
    const n=top?pick(25,73,156,390):pick(8,29,88,220)
    sheet(n,top?pick(1,3,5,14):pick(1,2,5,14),(t,v)=>{
      const aligned=top&&detail<2
      const base=aligned&&t<1?station(t*n/steps):lerp(start,931,t)
      const sweep=smooth(0,.16,t)*(top?12:14)
      const u=base+sweep*(aligned?v*v:v)
      const [back,belly]=section(u)
      const rib=detail>=2?(.5+.5*cos(t*count*2*PI))**2:0
      const rise=.04+.96*smooth(0,.044,t)
      const height=rise*((top?22:25)-7*smooth(.91,1,t)+1.04*sin(13*t+1)+.66*sin(24*t)+2*rib)
      const y=(top?back:belly)+sign*lerp(!detail&&!top?-14:-2,height,v)
      const z=v*(.73*sin(29*t+v)+.4*rib)
      const col=tint(top?shadow:umber,top?ochre:gold,.23+v*.51+.18*sin(41*t))
      col.lerp(pale,.24*rib+.39*smooth(.85,1,v))
      return vertex(u,y,z,top?ocelli(col,u,y,back,detail):col)
    },top)
  }

  sheet(pick(4,14,36,84),pick(1,3,7,20),(t,v)=>{
    const a=(t-.5)*PI*1.035,rib=.5+.5*cos(t*28*PI)
    const u=lerp(918,948+52*cos(a),v)
    const y=lerp(28*(t-.5),34*sin(a),v)
    const z=v*(.35*rib+.9*cos(5*t+v))
    const col=tint(umber,gold,.09+.74*v+.16*rib)
    col.lerp(pale,.25*v*smooth(.8,1,v)+.15*rib)
    return vertex(u,y,z,col)
  })

  for(const side of [-1,1]){
    // Rounded pectoral, set low and cupped away from the flank.
    sheet(pick(3,10,24,60),pick(1,2,5,14),(t,v)=>{
      const a=(t-.5)*PI*.88,rib=.5+.5*cos(t*24*PI)
      const u=lerp(119+5*t,148+34*cos(a),v)
      const y=lerp(-24+21*t,-18+27*sin(a),v)
      const z=lerp(17,39+5*sin(a),v)+5*sin(PI*v)+.4*v*rib
      const col=tint(umber,gold,.03+.65*v+.23*rib)
      col.lerp(pale,.46*smooth(.8,1,v))
      return vertex(u,y,z*side,col)
    },side<0)
    if(detail){
      // Reduced pelvic near the throat.
      sheet(pick(0,2,5,12),pick(0,1,3,5),(t,v)=>{
        const u=109+7*t+9*v,y=-40-v*(12-4*t),z=6+1.4*t+2*v
        return vertex(u,y,side*z,tint(gold,ivory,v*(1-t)))
      },side<0)
    }
    face(side)
  }

  function face(side){
    if(detail){
      // Operculum with a lifted edge and dark opening underneath.
      sheet(pick(0,6,16,47),pick(0,2,5,10),(t,v)=>{
        const arc=sin(PI*t)**.6
        const y=-33+63*t,u=114-27*(2*t-1)**2+(1+13*arc)*(v-.62)
        const z=cheek(u,y)-.14+arc*(.61+2.3*sin(PI*v)**2)
        const col=tint(copper,ochre,t+.22+.16*sin(43*t))
        col.lerp(pale,.54*sin(PI*v)**3*arc).lerp(ink,.94*smooth(.51,.85,v)*arc)
        return vertex(u,y,z*side,col)
      },side<0)
      // The projecting lower lip turns up just ahead of the upper lip.
      sheet(pick(0,6,14,42),pick(0,4,8,16),(t,v)=>{
        const u=2+32*t,mid=4-17*t-2*sin(PI*t)
        const h=2*v-1,y=mid+h*(2.15-1.95*t+4.1*sin(PI*t)**.64)
        const bulge=sin(PI*v*2)**2
        const z=cheek(u,lerp(mid,y,.4+.6*t))+.22+(1-.96*t)*(.68+2.45*bulge)
        const col=tint(ink,v<.5?pale:copper,smooth(.04,.4,abs(h)))
        col.lerp(ochre,smooth(.58,1,abs(h))*.62)
        return vertex(u,y,z*side,col)
      },side>0)
    }
    // Concentric annuli share vertices from pupil to bronze orbital rim.
    function dome(cx,cy,rx,ry,depth,n,rings,color){
      let prev=[vertex(cx,cy,side*(cheek(cx,cy)+depth),color(0,0))]
      for(const r of rings){
        const row=[]
        for(let j=0;j<n;j++){
          const a=2*PI*j/n,u=cx-rx*r*cos(a),y=cy+ry*r*sin(a)
          const z=cheek(u,y)+.25+depth*(1-.98*r*r)
          row.push(vertex(u,y,side*z,color(r,a)))
        }
        join(prev,row,true,side<0)
        prev=row
      }
    }
    if(detail>=2){
      dome(21,12,2.4,1.3,.94,pick(0,0,10,22),[.48,.69,.88,1],
        (r,a)=>r<.5?ink:tint(copper,ochre,.4+.45*sin(a)))
    }
    const rings=detail===0?[1]:detail===1?[.5,.8,1]:
      detail===2?[.34,.5,.56,.72,.8,.87,.94,1]:
      [.12,.24,.32,.4,.47,.5,.53,.58,.62,.67,.75,.8,.84,.86,.91,.97,1]
    dome(44,21,10.6,10.1,6.1,pick(5,8,22,52),rings,(r,a)=>{
      if(!detail)return jet
      const striae=.17*cos(26*a)+.11*sin(15*a+5*r)+.13*sin(9*a-4*r)
      const col=r<=.5?jet.clone():r<.83?tint(umber,gold,.44-.3*sin(a)+striae)
        :r<.91?ink.clone():tint(umber,ochre,.4+.23*sin(a)+striae)
      const d=(r*cos(a)-.23)**2+(r*sin(a)-.25)**2
      return col.lerp(glint,.94*exp(-d/.012))
    })
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.37})
  const root=new T.Group()
  root.name='Butterfish · Pholis gunnellus'
  root.userData.size=length
  root.add(new T.Mesh(geometry,material))
  return root
}
