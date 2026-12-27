import * as T from '../../../vendor/three/three.module.js'

// Entelurus aequoreus, adult female. Stations measured in thousandths
// of total length from the mouth. Smooth skin over 30 + 64 bony rings.
// Counts: https://www.fishbase.org/summary/Entelurus_aequoreus.html
// Colour: https://www.asturnatura.com/especie/entelurus-aequoreus
// Eye stripe: https://www.uk-fish.info/pages/snakepipefish.html
const {sin,cos,PI,exp,abs,max,min,sqrt}=Math
const tau=2*PI
const mix=(a,b,t)=>a+(b-a)*t
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const ramp=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const bell=t=>exp(-t*t)
const gold=[.64,.221,.046], russet=[.29,.064,.018], mask=[.16,.019,.009]
const ventral=[.87,.625,.31], ice=[.46,.77,.81], seam=[.076,.03,.014]
const black=[.004,.006,.008], brass=[.94,.53,.102]

// Mouth to shoulder. Each station specifies centre height and two radii.
const head=[
  [0,2.3,1.95,2.59],[2.4,1.52,3.04,3.17],[4,.86,3.26,3.06],
  [7,.03,3.16,2.76],[11,-.44,3.19,2.62],[19,-.95,3.35,2.58],
  [29,-1.09,3.97,2.91],[35,-.88,4.97,3.8],[39,-.48,6.7,5.32],
  [42,.22,8.35,6.75],[46,.5,9.14,7.2],[50,.52,9.29,7.38],
  [55,.41,9.05,7.68],[62,.22,9.33,8.12],[70,.12,9.7,8.52],
  [76,.03,9.9,8.8],[80,0,9.72,8.75],[83,0,9.81,8.63],[86,0,10,8.7]
]
const ringAt=n=>86+n*(11.96-(11.96*94-903)*n/(94*94))
function body(u){
  const t=(u-86)/903
  const r=10+2.62*sin(PI*t*1.38)-6.4*t*t
  const y=sin(PI*t)*(5.2*sin(3.7*PI*t)-2.3*sin(2*PI*t)) - 5*t**6
  const z=-6.2*sin(PI*t)*sin(2.8*PI*t)+6*t**4
  return [u,y,r,r*(.87-.045*sin(PI*t)),z]
}

export function build(id,level='high'){
  const detail=['low','medium','high','master'].indexOf(level)
  const sides=[6,6,12,32][detail], size=.45, unit=size/1000
  const points=[], colours=[], faces=[]
  function vertex(u,y,z,c){
    points.push((500-u)*unit,y*unit,z*unit)
    colours.push(...c)
    return points.length/3-1
  }
  // Stitch the preceding and succeeding circular sections or open rows.
  function connect(a,b,reverse=false,closed=true){
    const n=max(a.length,b.length)
    for(let j=0;j<(closed?n:n-1);j++){
      const j1=(j+1)%n
      const p=a[j]??a[0],q=b[j]??b[0],r=b[j1]??b[0],s=a[j1]??a[0]
      if(q!==r)reverse?faces.push(p,r,q):faces.push(p,q,r)
      if(p!==s)reverse?faces.push(p,s,r):faces.push(p,r,s)
    }
  }
  let last=[vertex(2.9,1.9,0,black)]
  function section([u,y,ry,rz,z=0],n=-1,lip=false){
    const row=[]
    for(let j=0;j<sides;j++){
      const a=tau*j/sides,h=cos(a),v=sin(a)
      let x=u,r=1,c=blend(gold,russet,ramp(.2,1,h))
      c=blend(c,ventral,ramp(.26,1,-h))
      if(n<0){
        // Oblique front rim around the recessed opening of the tube.
        x+=.78*(1+h)*max(0,1-u/2.4)
        const line=2.3-1.85*u/7-.28*sin(PI*u/7)
        const crease=bell((y+ry*h-line)/.56)*(1-ramp(4,7,u))
        const stripe=bell((y+ry*h-3.5+.10*abs(46-u))/1.43)*ramp(17,38,u)*(1-ramp(72,84,u))
        const edge=bell((u-80+6*h*h)/1.15)
        const jaw=bell((h+.6)/.116)*ramp(8,23,u)*(1-ramp(47,63,u))
        const brow=bell((h-.8)/.125)*bell((u-46)/9)
        r+=.034*edge-.074*crease+.036*jaw+.043*brow
        c=blend(c,ventral,.24*jaw+.18*brow)
        c=blend(c,mask,stripe)
        c=blend(c,seam,.6*edge+.9*crease)
        if(u===0)c=ventral
        if(lip)c=black
      }else{
        // Fine dark edges flanking a pale blue bar. Bend each bar slightly
        // around the lateral ridge instead of painting uniform hoops.
        const d=abs(n-Math.round(n))
        const flank=.21+.79*ramp(.29,.91,abs(v))
        const joint=bell(d/.126)
        const edge=bell((d-.137)/.041)
        const streak=bell((h-.49)/.086)+.6*bell((h+.54)/.076)
        x+=ramp(0,1,n)*(1-ramp(92,94,n))*(.69*h+.26*sin(3*a+.53*n))
        r+=.018*streak+.014*h**16-.017*joint+.009*edge
        c=blend(c,ventral,.22*streak)
        c=blend(c,seam,flank*.76*edge)
        const intensity=.81+.09*sin(1.91*n+a*2)+.06*sin(.21*n-.34*a)
        const band=detail===0?.11:(detail===1?.48:intensity)*bell(d/.09)
        c=blend(c,ice,flank*band)
      }
      const fleck=sin(1.21*x+13*a)*cos(.64*x-9*a)
      const stipple=max(0,abs(fleck)-.76)
      const tone=1+.09*sin(.083*x+2*h)+.055*cos(.033*x+4*a)+.095*fleck-1.28*stipple
      row.push(vertex(x,y+ry*h*r,z+rz*v*r,c.map(k=>min(1,k*tone))))
    }
    connect(last,row)
    last=row
  }

  section([.42,2.3,1.14,1.9],-1,true)
  const profile=detail?head:head.filter((_,i)=>[0,1,3,6,8,10,12,15,18].includes(i))
  for(let i=0;i<profile.length-1;i++){
    const steps=[1,1,2,6][detail]
    for(let j=0;j<steps;j++)section(blend(profile[i],profile[i+1],j/steps))
  }
  if(detail){
    const spans=[null,[0,.5],[0,.137,.5,.863],[0,.055,.092,.137,.205,.36,.56,.78,.863,.93]][detail]
    for(let i=0;i<94;i++){
      for(const t of spans)section(body(ringAt(i+t)),i+t)
    }
  }else{
    for(let i=0;i<17;i++)section(body(ringAt(i*94/17)),i*94/17)
  }
  const tail=body(989)
  section(tail,94)
  connect(last,[vertex(990,tail[1],tail[4],russet)])

  // Concentric lens, amber iris with copper radial filaments, socket and
  // moist black pupil. At close range the catchlight is a separate dome.
  for(const side of [-1,1]){
    function disc(u,y,rx,ry,layers,segments,slope=0){
      let prev
      for(const [r,z,c] of layers){
        const row=[]
        for(let i=0;i<(r?segments:1);i++){
          const a=tau*i/segments
          const tint=c===brass?.88+.11*cos(17*a+4*r):1
          row.push(vertex(u-rx*r*cos(a),y+ry*r*sin(a),side*(z-slope*r*sin(a)),c.map(k=>k*tint)))
        }
        if(prev)connect(prev,row,side<0)
        prev=row
      }
    }
    const lens=[[0,10.55,black],[.44,10.33,black],[.51,10.15,brass],
      [.68,9.92,brass],[.81,9.47,russet],[.89,9.18,seam],
      [1,8.7,ventral],[1.1,8.1,russet],[1.24,6.8,mask],[1.37,3.7,gold]]
    const rings=[[0,1,3,9],[0,1,2,3,5,6,9],[0,1,2,3,5,6,8,9],lens.map((_,i)=>i)][detail]
    disc(46,3.5,4.5,4.25,rings.map(i=>lens[i]),[6,8,16,48][detail],.62)
    if(detail>=2){
      disc(44.92,4.65,.61,.52,[[0,10.57,[1,1,1]],[1,10.03,ice]],detail===3?14:6,.14)
      // The gill opening is only a pore above the operculum.
      const pore=[[0,7.66,black],[.58,7.84,seam],[.78,7.96,ventral],[1.2,6.88,russet]]
      disc(76.7,5.78,1.21,.79,pore,detail===3?24:8,.55)
    }
  }

  // Faint scalloping and a thickness change on each ray make the narrow
  // dorsal web legible edge-on. No paired or anal fins on the adult.
  function web(isTail,columns,rows){
    let prev
    for(let i=0;i<=columns;i++){
      const a=i/columns, span=sin(a*PI), row=[]
      const ray=detail<2?.46:((1+cos(tau*a*(isTail?6:40)))*.5)**2
      const base=body(ringAt(21+12*a))
      for(let j=0;j<=rows;j++){
        const b=j/rows
        const c=blend(blend([.27,.29,.18],[.71,.72,.48],b),brass,.51*ray)
        if(isTail){
          row.push(vertex(988+b*(10+2*span),tail[1]+(a-.5)*(1.46+6.6*b),
            tail[4]+b*(.22*ray+.67*b),c))
        }else{
          const y=base[1]+base[2]-.8+b*(4.4+13*span**.53+.48*ray)
          const z=base[4]+b*(1.63*sin(9*a+b)+.38*ray)
          row.push(vertex(base[0]+b*(1.6+7*a+1.4*b),y,z,c))
        }
      }
      if(prev)connect(prev,row,!isTail,false)
      prev=row
    }
  }
  web(false,[6,20,80,240][detail],[1,2,4,14][detail])
  web(true,[2,4,12,36][detail],[1,2,3,8][detail])

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.52})
  const root=new T.Group()
  root.name='Snake pipefish • Entelurus aequoreus'
  root.userData.size=size
  const mesh=new T.Mesh(geometry,material)
  mesh.name=id
  root.add(mesh)
  return root
}
