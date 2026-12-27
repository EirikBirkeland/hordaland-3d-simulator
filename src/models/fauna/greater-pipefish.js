import * as T from '../../../vendor/three/three.module.js'

// Syngnathus acus. The small nape crest, cylindrical snout and pectorals
// distinguish it in silhouette from the snake pipefish. Ring and ray counts
// follow https://www.marlin.ac.uk/species/detail/1552
// Stations are thousandths of total length from the mouth, roof, floor, width radius.
const head=[
  [0,5,-2.3,3.5],[1,6.4,-3.6,4.6],[3,6.3,-5.5,5.1],[6,5.2,-6.2,5.3],
  [12,3.2,-6,4.6],[20,2.4,-6.1,4.3],[43,2.1,-6.8,4.45],[58,2.9,-7.2,4.9],
  [69,5.1,-8.1,5.7],[76,10.1,-9.1,6.6],[82,13.4,-10.2,7.9],[87,14,-11,8.8],
  [94,13.6,-12,9.3],[99,15.1,-12.5,9.55],[107,20.8,-13,9.85],
  [111,21.8,-13,10],[117,19,-12.8,10.2],[125,15.3,-12.4,10],[132,14.7,-12.1,9.45]
]
const body=[
  [137,14.8,-12.2,9.9],[175,15.4,-13.1,10.9],[266,15.6,-16.4,11.7],
  [344,14.6,-17.7,11.3],[401,13.8,-16.3,10.4],[420,14.6,-15.4,10.1],
  [450,14.4,-12.8,9.9],[501,13.3,-11.7,9.1],[535,11.3,-11.3,8.8],
  [670,7.2,-10,7.35],[788,1.9,-11,5.8],[884,-3.9,-12.1,3.9],
  [928,-4.8,-10.9,3],[963,-3.6,-8.5,2.4]
]
const {PI,sin,cos,abs,exp,min,max}=Math
const mix=(a,b,t)=>a+(b-a)*t
function fade(a,b,x){
  const t=max(0,min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const bell=x=>exp(-x*x)
const interpolate=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t))
function section(u){
  let k=1
  while(k<body.length-1&&u>body[k][0])k++
  const a=body[k-1],b=body[k]
  return interpolate(a,b,(u-a[0])/(b[0]-a[0]))
}
const tailSweep=u=>9*fade(565,930,u)-5*fade(930,1020,u)

export function build(id,level='high'){
  const lod={low:0,medium:1,high:2,master:3}[level]??2
  const size=.34, radial=[8,12,24,48][lod]
  const positions=[],colours=[],indices=[]
  const ink=new T.Color(0x121617),olive=new T.Color(0x515431),umber=new T.Color(0x68452c)
  const straw=new T.Color(0xb28b50),buff=new T.Color(0xdacc9b),pearl=new T.Color(0xe4e4bf)
  const scale=new T.Color()
  function vertex(u,y,z,c){
    positions.push((500-u)*size*.001,y*size*.001,(z+tailSweep(u))*size*.001)
    colours.push(c.r,c.g,c.b)
    return positions.length/3-1
  }
  // A cross-section runs from the dorsal midline towards +Z.
  function join(a,b,n){
    for(let j=0;j<n;j++){
      const k=(j+1)%n
      indices.push(a+j,b+j,b+k,a+j,b+k,a+k)
    }
  }
  function cap(ring,pole,n,reverse=false){
    for(let j=0;j<n;j++){
      const a=ring+j,b=ring+(j+1)%n
      if(reverse)indices.push(pole,b,a)
      else indices.push(pole,a,b)
    }
  }

  // A shallow funnel inside a rolled lip. The lower jaw projects forward.
  let previous=null
  const throat=vertex(lod?4:.3,1.45,0,ink)
  if(lod){
    for(const [u,r] of (lod===3?[[3.2,.59],[1.8,.68],[.65,.74],[.16,.85]]:[[.75,.7]])){
      const start=positions.length/3
      for(let j=0;j<radial;j++){
        const a=2*PI*j/radial
        vertex(u+.7*(1+cos(a)),1.4+3.65*r*cos(a),3.5*r*sin(a),
          scale.copy(ink).lerp(umber,.26*fade(.55,.85,r)))
      }
      if(previous===null)cap(start,throat,radial)
      else join(previous,start,radial)
      previous=start
    }
  }

  // A seven-edged trunk changes into four-sided tail rings behind the vent.
  // The ribs have a narrow lip, a recessed joint and a bowed face between them.
  function band([u,roof,floor,width],plate=null){
    const start=positions.length/3
    const armour=fade(120,155,u),square=fade(408,510,u)
    const isRing=plate!==null
    const groove=isRing?bell(plate/.073):0
    const rim=isRing?bell((plate-.868)/.098):0
    const hy=[1,.935,.025,-.75-.18*square,-1]
    const hz=[0,.76+.16*square,1,.73+.19*square,0]
    for(let j=0;j<radial;j++){
      const a=2*PI*j/radial,c=cos(a),s=sin(a)
      const octant=min(j,radial-j)*8/radial,k=min(3,Math.floor(octant)),t=octant-k
      const ridge=bell(min(t,1-t)*8)*fade(.1,.98,octant)*fade(3.97,3.13,octant)
      const relief=1+armour*(.046*ridge-.041*groove+.036*rim-.02*sin(t*PI))
      const h=mix(c,mix(hy[k],hy[k+1],t),armour)
      const w=mix(s,(j<radial/2?1:-1)*mix(hz[k],hz[k+1],t),armour)
      const crest=bell((u-111)/9)
      let y=(roof+floor)/2+(roof-floor)*.5*h*relief
      y-=crest*5.1*max(0,h)*(1-max(0,h)**13)
      let z=width*w*relief
      let station=u+.7*(1+c)*fade(6,0,u)
      if(isRing)station+=1.5*armour*(1-.65*square)*sin(PI*t)*(.2-h)
      const cheek=(y-1)/10
      const rimDistance=u-(127-8*cheek*cheek)
      const gill=fade(1,.68,abs(cheek))*fade(101,114,u)*abs(s)
      z*=1+gill*(.087*bell((rimDistance+1.7)/2.2)-.066*bell((rimDistance-1.5)/1.3))

      // Broad irregular saddles cross the bony joints. Bronze mottling and
      // a broken ivory stripe run along the upper and lateral keels.
      const m=sin(.339*u+4*s+6*h)*cos(.131*u-8*h)+.5*cos(.95*u+24*s)
      const bars=sin(.073*u+.82*sin(.031*u)+.79*h+.23*m)
      const fleck=sin(2.4851*u+19*s+11*h)*cos(41*s-.872*u)
      scale.copy(umber).lerp(straw,fade(-1.2,1.35,bars+.31*m)*.78)
        .lerp(olive,fade(.04,.98,h)*(.59+.17*m))
        .lerp(buff,.83*fade(-.35,-.98,h))
      if(isRing){
        const stripe=bell((octant-2)*10)+.61*bell((octant-1)*9)
        const dash=.35+.65*fade(-.4,.8,sin(.118*u+3*s)+.26*m)
        scale.lerp(pearl,stripe*dash*.48)
          .lerp(straw,.19*ridge+.22*rim).multiplyScalar(1-.32*groove)
        const pin=bell((plate-.62)/.125)*bell((octant-1.5)*6)
        scale.lerp(pearl,.45*pin*dash)
      }else{
        const jaw=1.5-4.3*u/12-.75*sin(PI*u/12)
        const lip=fade(13,8,u)*bell((y-jaw)/.68)
        const line=bell((y-1.7-.035*u)/.91)*fade(92,63,u)
        const cheekMark=bell((y+3+.145*(u-88))/.91)*fade(73,93,u)*fade(125,110,u)
        scale.lerp(pearl,.4*(line+cheekMark)*abs(s))
          .lerp(ink,.83*lip+.63*gill*bell(rimDistance/1.3))
          .lerp(buff,.34*gill*bell((rimDistance+2.4)/1.8))
        if(u<2)scale.lerp(straw,.55)
      }
      scale.multiplyScalar(.986+.067*m+.11*fleck)
      vertex(station,y,z,scale)
    }
    if(previous===null)cap(start,throat,radial)
    else join(previous,start,radial)
    previous=start
  }

  if(lod===0){
    for(const i of [0,4,8,11,12,15,17])band(head[i])
    for(const i of [0,2,3,5,6,8,9,10,11,13])band(body[i],.5)
  }else{
    const cuts=[0,1,2,6][lod]
    for(let i=0;i<head.length;i++)for(let n=0;n<cuts;n++)
      band(interpolate(head[i],head[i+1]||body[0],n/cuts))
    // Twenty trunk rings, then forty-one progressively smaller tail rings.
    for(let i=0;i<61;i++){
      const steps=lod===3?[0,.07,.16,.28,.4,.51,.62,.74,.86,.95]:
        lod===2?(i<35?[0,.53,.86]:[0,.69]):i<17?[.11,.76]:[.59]
      for(const phase of steps){
        const tail=(i+phase-20)/41
        const u=i<20?137+313*(i+phase)/20:450+513*tail*(1.3-.3*tail)
        band(section(u),phase)
      }
    }
    band(body.at(-1),0)
  }
  cap(previous,vertex(964,-6,0,umber),radial,true)

  // Concentric domes form a deep socket, raised orbit, rayed golden iris,
  // dark centre and pinpoint reflection. Both have an outward-facing pole.
  for(const side of [-1,1]){
    const rays=[6,10,18,44][lod]
    const rings=lod===0?[[1,6],[.68,12.6]]:lod===1?
      [[1.12,4],[.96,10.7],[.62,12.6],[.5,13.1]]:
      [[1.19,1],[1.09,9],[1,10.15],[.92,10.5],[.81,11.8],[.63,12.6],
        [.55,12.9],[.48,13.15],[.34,13.58],[.18,13.73]]
    const iris=new T.Color(0xb98232),gold=new T.Color(0xe1ba60)
    const pupil=new T.Color(0x080e13),glint=new T.Color(0xe8f4ed)
    let prev=null
    for(let i=0;i<rings.length;i++){
      const steps=lod===3&&i?3:1
      for(let j=1;j<=steps;j++){
        const [r,z]=interpolate(rings[i-1]||rings[i],rings[i],j/steps)
        const start=positions.length/3
        for(let k=0;k<rays;k++){
          const a=side*2*PI*k/rays,x=r*cos(a),y=r*sin(a)
          const ray=.44+.21*cos(13*a+1.4*r)+.19*sin(23*a)
          scale.copy(iris).lerp(gold,ray).lerp(ink,fade(.78,.96,r))
            .lerp(straw,fade(.96,1.08,r)).lerp(pupil,fade(.55,.48,r))
            .lerp(glint,bell((x-.26)/.108)*bell((y-.23)/.103))
          vertex(87-7.8*x,5+7.5*y,side*z,scale)
        }
        if(prev!==null)join(start,prev,rays)
        else cap(start,vertex(87,5,0,umber),rays,true)
        prev=start
      }
    }
    cap(prev,vertex(87,5,side*13.8,pupil),rays)
  }

  // Fold each ray into the membrane itself. The tail ends in a compact,
  // rounded fan. The dorsal sits on a raised saddle near mid-body.
  const web=new T.Color(0x988859),spar=new T.Color(0xc7bb84)
  function fin(kind,side,rays,steps){
    const length=[1,3,4,12][lod]
    const n=lod<2?steps[lod]:(rays-1)*(lod===3?5:2)
    const start=positions.length/3
    for(let i=0;i<=n;i++){
      const t=i/n,h=1-2*t
      const rib=lod<2?.25:(.5+.5*cos(2*PI*t*(rays-1)))**2
      const arch=sin(PI*t)**.57
      for(let j=0;j<=length;j++){
        const v=j/length,f=v*(1-.027*(1-rib)*v)
        const fold=f*(rib-.4)*.3
        let u,y,z
        if(kind==='dorsal'){
          const root=419+t*100
          u=root+f*(1.5+18.5*t)
          y=section(root)[1]-1.7+f*(5+13*arch-3*t)
          z=f*1.4*sin(t*10+v)+fold
        }else if(kind==='anal'){
          u=450+9*t+f*(2+5*t)
          y=section(450+9*t)[2]+1.4-f*(5+3*arch)
          z=fold
        }else if(kind==='caudal'){
          u=960+f*(40-9*h*h)
          y=-6+2*h+f*(12*h+3.8)
          z=fold+1.8*sin(PI*v)*cos(3*t)
        }else{
          u=136.2+2*h+f*(13+9*arch)
          y=3+h*5+f*(5.6*h-3)
          z=side*(8+f*(9+4*arch)+fold)
        }
        const stain=fade(-.15,.93,sin(23*t+4*f)+.25*cos(7*t))*bell((v-.69)/.23)
        scale.copy(web).lerp(spar,.18+.56*rib)
          .lerp(umber,.4*stain+.45*(1-v)**3)
          .lerp(pearl,.31*v**8)
        vertex(u,y,z,scale)
        if(i<n&&j<length){
          const a=start+i*(length+1)+j,b=a+length+1
          if(side>0)indices.push(a,a+1,b+1,a,b+1,b)
          else indices.push(a,b,b+1,a,b+1,a+1)
        }
      }
    }
  }
  fin('dorsal',1,40,[7,26])
  fin('anal',-1,3,[2,4])
  fin('caudal',1,10,[6,12])
  for(const side of [-1,1])fin('pectoral',side,13,[4,10])

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const root=new T.Group()
  root.name='Greater pipefish · Syngnathus acus'
  root.userData.size=size
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.54
  }))
  mesh.name=id
  root.add(mesh)
  return root
}
