import * as T from '../../../vendor/three/three.module.js'

// Coastal male, 72 mm total length. The DORIS photograph descriptions of
// Michel Lonfat's breeding male inform the cheek, throat and dorsal mottling.
// https://doris.ffessm.fr/Especes/Gasterosteus-aculeatus-Epinoche-a-trois-epines-1449
const {sin,cos,PI,abs,max,min,sqrt,exp}=Math
const tau=2*PI, length=.072
const mix=(a,b,t)=>a+(b-a)*t
const blend=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t))
const tint=(a,t)=>a.map(x=>min(1,x*t))
function fade(a,b,x){
  const t=max(0,min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

// Distance aft, dorsal height, ventral height and beam radius in thousandths.
const outline=[
  [0,5,5,0],[3,13,-5,12],[17,19,-21,19],[40,27,-32,25],
  [72,40,-44,32],[98,58,-51,40],[122,68,-58,46],[162,74,-68,49],
  [201,80,-77,53],[243,91,-86,56],[290,100,-92,58],[375,100,-96,58],
  [430,96,-90,55],[500,89,-77,48],[565,80,-64,42],[620,68,-51,36],
  [682,49,-36,28],[748,26,-20,17],[797,17,-13,10],[823,17,-14,9],
  [841,21,-18,8],[852,16,-13,5],[857,2,2,0]
]
function section(u){
  let i=0
  while(i<outline.length-2 && outline[i+1][0]<u)i++
  const a=outline[max(0,i-1)],b=outline[i],c=outline[i+1],d=outline[min(i+2,outline.length-1)]
  const h=c[0]-b[0],t=(u-b[0])/h
  function value(k){
    const inSlope=(c[k]-a[k])/(c[0]-a[0]),outSlope=(d[k]-b[k])/(d[0]-b[0])
    return mix(b[k],c[k],t*t*(3-2*t))+h*t*(1-t)*mix(inSlope,-outSlope,t)
  }
  return [value(1),value(2),value(3)]
}
function cheek(u,y){
  const [top,base,w]=section(u)
  return w*sqrt(max(0,1-((2*y-base-top)/(top-base))**2))
}

// A row of 31 articulated scutes runs out into the keel of the tail.
// v runs from -1 at the belly to +1 at the back.
function surface(u,v,z,detail){
  const wave=sin(.062*u+1.5*sin(5*v)+.8*sin(.024*u))+sin(.187*u-10*v+z*.04+sin(9*v))
  const grain=sin(u*.81+z*2.3+12*v)*cos(.55*u+v*56)
  const line=.062+.13*sin(.008*u-.73)
  const across=v-line
  const panel=fade(247,285,u)*fade(842,810,u)*fade(.66,.37,abs(across))
  const flute=tau*((u-244)/19+across*across*.57-.13*across)
  const lip=(.5+.5*cos(flute))**3
  const furrow=(.5+.5*cos(flute+.95))**5
  const ridge=exp(-110*across*across)
  const keel=fade(585,760,u)*fade(850,810,u)
  const relief=panel*(1.5+detail*(lip*1.5-furrow)+ridge*(.7+keel*4.2))

  const dark=fade(.04,.81,v+.055*wave)
  const stipple=fade(.27,1.43,wave+.85*grain)
  const back=blend([.036,.099,.097],[.17,.207,.077],.48+.19*wave)
  const silver=blend([.79,.80,.66],[.29,.51,.51],fade(-.87,.22,v))
  let color=blend(silver,back,dark)
  color=tint(color,1+.079*wave+.17*grain-.61*dark*stipple)
  color=blend(color,[.037,.106,.12],.46*ridge*panel)
  color=tint(color,1+detail*panel*(.29*lip-.34*furrow+.073*sin(flute*2)))
  // The orange cheek sits higher than the belly flush and fades out
  // just behind the paired pelvic spines.
  const throat=fade(.07,-.37,v+.027*wave+.55*fade(230,423,u))*fade(485,320,u)
  const red=blend([.66,.019,.009],[.99,.135,.024],.46+.11*wave+.13*grain)
  color=blend(color,red,throat)
  return [relief,color]
}

export function build(id,level='high'){
  const lod=({low:0,medium:1,high:2,master:3})[level]??2
  const choose=(...choices)=>choices[lod]
  const positions=[],colors=[],indices=[]
  function vertex(u,y,z,c){
    positions.push((500-u)*length/1000,y*length/1000,z*length/1000)
    colors.push(...c)
    return positions.length/3-1
  }
  function tri(a,b,c,flip){
    if(flip)indices.push(a,c,b)
    else indices.push(a,b,c)
  }
  // A single vertex can close a complete ring at either end of a loft.
  function bridge(a,b,flip=false,closed=true){
    const n=max(a.length,b.length)
    for(let j=0;j<(closed?n:n-1);j++){
      const k=(j+1)%n
      if(a.length>1)tri(a[j],b[j%b.length],a[k],flip)
      if(b.length>1)tri(b[j],b[k],a[k%a.length],flip)
    }
  }
  function grid(rows,columns,flip,sample){
    let prev
    for(let i=0;i<=rows;i++){
      const row=[]
      for(let j=0;j<=columns;j++)row.push(sample(i/rows,j/columns))
      if(prev)bridge(prev,row,flip,false)
      prev=row
    }
  }

  const stations=lod===0 ? [6,42,89,122,183,244,313,393,491,569,652,740,802,841] : []
  if(lod){
    const head=choose(0,12,24,69),plates=choose(0,31,93,248)
    for(let i=1;i<head;i++)stations.push(244*(i/head)**1.35)
    for(let i=0;i<=plates;i++)stations.push(244+i*589/plates)
    stations.push(841,851)
  }
  const sides=choose(8,16,28,80)
  let prev=[vertex(0,5,0,[.15,.05,.03])]
  for(const u of stations){
    const ring=[],[top,base,w]=section(u)
    for(let j=0;j<sides;j++){
      const angle=tau*j/sides,v=cos(angle),z=w*sin(angle)
      const [relief,c]=surface(u,v,z,lod>=2?1:0)
      ring.push(vertex(u,mix(base,top,(1+v)/2),z+Math.sign(z)*relief,c))
    }
    bridge(prev,ring)
    prev=ring
  }
  bridge(prev,[vertex(857,2,0,[.15,.27,.24])])

  // The eye rises clear of the sloping cheek. A recessed black pupil
  // sits inside the blue iris and the darker orbital rim.
  function eye(side){
    const n=choose(8,14,26,56)
    const radii=choose([.52,.79,1.04],[.38,.55,.62,.77,.92,1.04],
      [.24,.41,.54,.58,.63,.78,.88,.95,1,1.04],
      Array.from({length:22},(_,i)=>1.04*(i+1)/22))
    let inner=[vertex(122,24,66*side,[.002,.004,.01])]
    for(const r of radii){
      const ring=[]
      for(let i=0;i<n;i++){
        const a=tau*i/n,dx=r*cos(a),dy=r*sin(a)
        const u=122-36*dx,y=24+35*dy
        const z=mix(66-18*r*r-7*dx-8*dy,cheek(u,y)-2,fade(.71,1.04,r))
        const iris=blend([.011,.20,.40],[.073,.82,.92],.53+.24*sin(19*a+.92*r)+.22*dy)
        let c=blend([.002,.005,.012],iris,fade(.54,.61,r))
        c=blend(c,[.013,.029,.028],fade(.81,.98,r))
        c=blend(c,[.92,.99,1],(lod<2?.31:1)*exp(-132*((dx-.275)**2+(dy-.27)**2)))
        ring.push(vertex(u,y,side*z,c))
      }
      bridge(inner,ring,side<0)
      inner=ring
    }
  }

  for(const side of [-1,1]){
    eye(side)
    if(lod>=2){
      // A small raised rim around each nasal opening.
      let inner=[vertex(63,19,side*(cheek(63,19)+.7),[.008,.012,.01])]
      const segments=choose(0,0,9,18)
      for(const r of [.55,.72,1]){
        const rim=[]
        for(let i=0;i<segments;i++){
          const a=tau*i/segments,u=63-5*r*cos(a),y=19+3.8*r*sin(a)
          const c=r<.6?[.012,.024,.015]:r<.8?[.42,.49,.32]:[.11,.18,.14]
          rim.push(vertex(u,y,side*(cheek(u,y)+(r===1?.1:1.7)),c))
        }
        bridge(inner,rim,side<0)
        inner=rim
      }
    }
    // Angular lower jaw and the thin forward-curving opercular margin.
    if(lod){
      grid(choose(0,9,18,44),choose(0,2,5,10),side>0,(t,r)=>{
        const u=1.4+79.6*t,y=5-24*t-3*sin(PI*t)+(r-.5)*(8-4*t)
        const shade=fade(.34,.07,abs(r-.5))
        const lip=blend([.76,.084,.028],[.51,.33,.20],r)
        return vertex(u,y,side*(cheek(u,y)+.55+1.8*sin(tau*r)**2),
          blend(lip,[.017,.003,.006],shade))
      })
      grid(choose(0,10,23,61),choose(0,3,6,16),side<0,(t,r)=>{
        const y=-70+127*t,u=243-40*(2*t-1)**2+(r-.78)*18
        const c=blend([.8,.051,.012],[.15,.32,.31],fade(-30,19,y))
        const edge=fade(.65,.88,r)*fade(0,.19,t)*fade(1,.82,t)
        const z=cheek(u,y)+.35+sin(PI*t)*(3*sin(PI*r)+1.4)
        return vertex(u,y,side*z,blend(tint(c,.95+.47*sin(PI*r)),[.052,.025,.013],edge))
      })
    }
  }

  // Free spines have a broad bony root, a fluted face and a single point.
  // A normal frame follows the rake of each spine, including the two
  // pelvic spines that splay outwards as well as back.
  function spine(u,y,z,sweep,rise,splay,radius){
    const axis=new T.Vector3(-sweep,rise,splay).normalize()
    const across=new T.Vector3(rise,sweep,0).normalize()
    const depth=across.clone().cross(axis)
    const steps=choose(1,3,6,19),n=choose(3,5,7,14)
    let base
    for(let i=0;i<steps;i++){
      const t=i/steps,ring=[]
      for(let j=0;j<n;j++){
        const a=tau*j/n,r=radius*(1-t)**.76*(1+.28*exp(-140*(t-.11)**2))
        const h=r*cos(a),w=r*.72*sin(a)
        const c=blend([.17,.13,.052],[.84,.76,.50],.44*t+.28+.26*cos(3*a))
        ring.push(vertex(u+sweep*t-h*across.x-w*depth.x,
          y+rise*t+h*across.y+w*depth.y,z+splay*t+w*depth.z,c))
      }
      if(base)bridge(base,ring)
      base=ring
    }
    bridge(base,[vertex(u+sweep,y+rise,z+splay,[.83,.76,.54])])
  }
  spine(291,94,0,21,89,0,6.1)
  spine(383,94,0,30,105,0,7)
  spine(537,79,0,15,43,0,4.5)
  spine(590,-54,0,22,-44,0,4.8)
  for(const s of [-1,1])spine(370,-84,s*20,86,-80,s*38,7.7)

  // Each cross-section is one ray from root to free edge. The thin
  // membranes bow between the rays and end in shallow scallops.
  function fin(rays,flip,shape){
    const samples=choose(4,rays,2*rays,6*rays)
    grid(samples,choose(1,3,6,17),flip,(f,t)=>{
      const flute=lod<2?.48:(.5+.5*cos(f*rays*tau))**3
      const [u,y,z]=shape(f,t*(1-.023*(1-flute)))
      const ray=blend([.164,.251,.22],[.42,.45,.26],flute)
      const rim=blend(ray,[.61,.69,.57],.45*fade(.85,1,t))
      return vertex(u,y,z+sin(PI*t)*(.95*flute-.4),
        tint(rim,.73+.26*t+.05*sin(101*f+13*t)))
    })
  }
  // Caudal fan, a nearly straight trailing margin with rounded corners.
  fin(12,false,(f,t)=>{
    const v=2*f-1
    return [mix(829,1000-29*v**6,t),2+v*mix(14,88-9*v**4,t),
      3.6*t*t*sin(3.7*f+.6)]
  })
  // Both soft median fins begin well aft of the broadest body section.
  for(const s of [1,-1]){
    const upper=s===1
    fin(upper?12:9,upper,(f,t)=>{
      const u=mix(upper?556:606,upper?738:750,f)
      const y=section(u)[upper?0:1]
      const height=(upper?77:57)*(1-.52*f)*(1-.56*f**4)*(.81+.19*fade(0,.19,f))
      return [u+t*(36+20*sin(PI*f)+8*f),y+s*(t*height-3),t*3*sin(PI*f)]
    })
    fin(10,s>0,(f,t)=>{
      const bow=sin(PI*f)
      return [267+8*f+t*(123+31*bow-46*f),6-33*f+t*(39-63*f),
        s*(54+t*(56+24*bow)+5*sin(PI*t))]
    })
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.39})
  const root=new T.Group()
  root.name='Three-spined stickleback · breeding male'
  root.userData.size=length
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Bony plates, spines and fins'
  root.add(mesh)
  return root
}
