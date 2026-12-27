import * as T from '../../../vendor/three/three.module.js'

// Trachinus draco. Stations run aft from the projecting lower jaw.
// Photo reference https://artsdatabanken.no/arter/takson/26556
// Meristics and markings https://www.fao.org/4/x0170f/x0170f83.pdf p. 1397
const {PI,sin,cos,abs,max,min,exp,sqrt}=Math
const tau=2*PI
const lerp=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,x)=>T.MathUtils.smoothstep((x-a)/(b-a),0,1)
const gauss=x=>exp(-x*x)
const ink=[.006,.009,.014], umber=[.105,.059,.03], moss=[.144,.166,.067]
const pearl=[.83,.784,.587], straw=[.617,.433,.176], amber=[.81,.365,.051]
const azure=[.095,.39,.57], teal=[.021,.072,.105], violet=[.38,.304,.389]
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
const light=(color,k)=>color.map(v=>min(v*k,1))

// Dorsal and ventral profiles and half breadth, in thousandths of length.
// A broad orbital shelf gives way to a compressed, tapering trunk.
const stations=[
  [0,24,14,7],[5,29,4,15],[14,28,-13,23],[26,34,-27,29],
  [54,44,-44,39],[87,53,-55,45],[108,58,-60,49],[143,65,-66,53],
  [200,74,-72,55],[258,77,-76,52],[330,76,-77,47],[442,69,-72,41],
  [548,60,-63,36],[670,46,-48,29],[764,32,-34,21],
  [827,24,-25,13],[854,24,-25,10],[875,26,-27,4]
]
function section(u){
  let i=1
  while(i<stations.length-1 && stations[i][0]<u)i++
  const a=stations[max(i-2,0)],b=stations[i-1],c=stations[i],d=stations[min(i+1,stations.length-1)]
  const span=c[0]-b[0],t=(u-b[0])/span
  function at(j){
    const s0=span*(c[j]-a[j])/(c[0]-a[0]),s1=span*(d[j]-b[j])/(d[0]-b[0])
    return lerp(b[j],c[j],t*t*(3-2*t))+t*(1-t)*lerp(s0,-s1,t)
  }
  const top=at(1),bottom=at(2)
  return [(top+bottom)/2,(top-bottom)/2,at(3)]
}
const breadth=(u,w,h)=>w*(1+h*h*(.091+.163*smooth(310,113,u)))
function sideAt(u,y){
  const [cy,r,w]=section(u),h=(y-cy)/r
  return breadth(u,w,h)*sqrt(max(0,1-h*h))
}

function skin(u,y,z,h,lod){
  const ripple=sin(u*.071+y*.093+sin(.17*z))*cos(.135*y-1.4*sin(u*.058))
  const spot=sin(.156*u+.113*z)*cos(.24*y+1.63*sin(.145*u+.12*z))
  const grain=sin(22.327*u+16.1*y+48.33*z)*cos(88.2*y-11.4*z)
  const cloud=.52+.25*sin(.043*u+2*h+.06*z)+.32*ripple+.16*spot
  let c=mix(pearl,[.53,.46,.234],smooth(-.86,.44,h))
  const back=mix(moss,umber,smooth(.17,.96,cloud))
  c=mix(c,back,smooth(.12,.98,h+.18*cloud+.19*ripple))
  // Broken umber streaks slant down toward the tail. Cobalt at their
  // forward edges turns to golden yellow low on the flanks.
  const flank=smooth(178,270,u)*smooth(871,786,u)
  const phase=(u+.86*y+5.1*sin(.023*u+.021*y)+2.4*sin(y*.088+.16*z))/35
  const line=cos(tau*phase),dash=sin(.09*u-.113*y+.061*z)
  const run=flank*smooth(-.61,-.04,h)*smooth(.95,.47,h)
  const width=[.08,.34,.52,.67][lod]
  c=mix(c,teal,run*smooth(width-.38,.92,line+.22*dash)*.96)
  c=mix(c,azure,run*smooth(width-.16,.97,cos(tau*phase+1.18)+.23*spot)*.87)
  c=mix(c,amber,.57*flank*smooth(-.92,-.46,h)*smooth(.32,-.24,h)*smooth(-.4,.9,-line))
  const cheek=1-smooth(168,245,u)
  c=mix(c,umber,.76*cheek*smooth(-.4,.16,h)*smooth(.09,.79,spot+.32*ripple))
  c=mix(c,azure,.31*cheek*gauss((y-16+8*sin(.045*u))/4))
  const scales=sin(u*.74+.52*y)*sin(.78*y+.054*z)
  return light(c,.98+.143*ripple+.093*spot+.16*grain+.081*scales*flank)
}

export function build(id,level='high'){
  const lod={low:0,medium:1,high:2,master:3}[level]??2
  const n=(...values)=>values[lod],size=.284,k=size/1000
  const positions=[],colors=[],indices=[]
  function vertex(u,y,z,rgb){
    positions.push((500-u)*k,y*k,z*k)
    colors.push(...rgb)
    return positions.length/3-1
  }
  function face(a,b,c,flip){
    if(flip)indices.push(a,c,b)
    else indices.push(a,b,c)
  }
  function sheet(m,r,draw,flip=false,loop=false){
    const stride=loop?r:r+1,start=positions.length/3
    for(let i=0;i<=m;i++)for(let j=0;j<stride;j++){
      draw(i/(m||1),j/r)
      if(i===m||j===r)continue
      const a=start+i*stride+j,b=start+i*stride+(j+1)%stride
      face(a,a+stride,b,flip)
      face(b,a+stride,b+stride,flip)
    }
    return [start,start+m*stride]
  }
  function cap(row,r,pole,flip=false){
    for(let j=0;j<r;j++)face(pole,row+j,row+(j+1)%r,flip)
  }
  const girth=n(8,16,24,80)
  const [snout,tail]=sheet(n(12,44,109,282),girth,(t,a)=>{
    // Let the rings lean with the oblique scale rows. This preserves
    // the stripe direction even on the coarser swimming meshes.
    const x=875*t*(.43+.57*t),h=cos(a*tau)
    const lean=n(0,.5,.74,.74)*smooth(165,354,x)*smooth(875,690,x)
    const u=x-lean*h*section(x)[1],[cy,r,w]=section(u)
    const z=breadth(u,w,h)*sin(a*tau),y=cy+r*h
    const brow=12*gauss((u-102)/34)*gauss((abs(z)-24)/17)*smooth(.46,.86,h)
    vertex(u,y+brow,z,skin(u,y,z,h,lod))
  },false,true)
  cap(snout,girth,vertex(0,19,0,straw))
  cap(tail,girth,vertex(875,-.5,0,moss),true)

  // Convex eyes face both above and to the side. Concentric polar bands
  // keep the black pupil and narrow orange iris intact at a distance.
  for(const s of [-1,1]){
    const seg=n(6,12,24,52)
    const angles=n([.5,1,2.08],[.48,.62,.85,1.08,1.5,2.24],
      [.29,.49,.56,.64,.79,.91,1.01,1.11,1.29,1.63,2.08,2.65],
      Array.from({length:32},(_,i)=>(i+1)*PI/33))
    function orbit(v,a,c){
      const x=22*cos(a)*sin(v),y=20*sin(a)*sin(v),z=20*cos(v)
      return vertex(98-x,48+.8*y+.6*z,s*(33+.8*z-.6*y),c)
    }
    const [pupil,base]=sheet(angles.length-1,seg,(u,t)=>{
      const a=t*tau,v=angles[Math.round(u*(angles.length-1))]
      const fibers=.26+.17*sin(a*19+v*6)+.09*cos(a*31-v*4)
      let c=mix([.84,.215,.039],pearl,fibers)
      c=mix(c,ink,smooth(.63,.49,v))
      c=mix(c,ink,.9*smooth(1.01,1.13,v))
      c=mix(c,mix(umber,moss,fibers),smooth(1.19,1.5,v))
      c=mix(c,[.94,1,1],.89*gauss((v-.38)/.127)*gauss((a-.93)/.24))
      orbit(v,a,c)
    },s<0,true)
    cap(pupil,seg,orbit(0,0,ink),s<0)
    cap(base,seg,orbit(PI,0,moss),s>0)
  }

  // Tapered bony spines with a dark groove down one face.
  function spine(root,end,radius,shaft,tip){
    const axis=new T.Vector3(...end).sub(new T.Vector3(...root)).normalize()
    const b=new T.Vector3(-axis.y,axis.x,0).normalize()
    const c=new T.Vector3().crossVectors(axis,b)
    const seg=n(3,4,7,12),steps=n(1,2,4,10)
    const [base,last]=sheet(steps-1,seg,(u,q)=>{
      const t=steps===1?0:u*(steps-1)/steps,a=tau*q,r=radius*(1-t)**.83
      const offset=b.clone().multiplyScalar(r*cos(a)).addScaledVector(c,r*sin(a))
      vertex(lerp(root[0],end[0],t)+offset.x,lerp(root[1],end[1],t)+offset.y,
        lerp(root[2],end[2],t)+offset.z,light(mix(shaft,tip,t*t),.84+.16*cos(2*a)))
    },false,true)
    cap(base,seg,vertex(...root,shaft))
    cap(last,seg,vertex(...end,tip),true)
  }

  for(const s of [-1,1]){
    // Projecting jaw with a dark seam between two light ridges.
    sheet(n(4,10,19,48),n(1,2,6,14),(t,v)=>{
      const u=9+125*t,w=.57+.43*sin(PI*t)
      const y=25-65*t-9*sin(PI*t)+(v-.5)*w*(lod?14:5)
      const fold=sin(2*PI*v)**2
      const inset=lod>1?2.1*(2*v-1)**8:0
      const z=sideAt(u,y)+w*(n(3,2.8,1.4,.94)+2.1*fold)-inset
      const lip=mix(pearl,straw,v)
      vertex(u,y,s*z,lod?mix(lip,ink,gauss((v-.5)/.17)):umber)
    },s>0)
    // The convex gill margin follows the curved opercular hinge.
    sheet(n(3,9,18,52),n(1,2,5,15),(t,v)=>{
      const y=-58+103*t,u=217-52*(2*t-1)**2+13*(v-.6)
      const z=sideAt(u,y)+1.3+3.1*sin(PI*v)*sin(PI*t)-(lod>1?2*(2*v-1)**8:0)
      const lip=mix(straw,pearl,.41+.28*cos(11*t))
      vertex(u,y,s*z,mix(lip,teal,smooth(.49,.85,v)))
    },s<0)
    spine([171,16,s*50],[236,5,s*63],7.7,umber,pearl)
    if(lod){
      spine([74,46,s*26],[70,65,s*32],3.9,moss,straw)
      spine([84,54,s*23],[79,71,s*24],3.4,moss,pearl)
    }
    if(lod>1){
      // Lateral sensory canal above the centre line.
      sheet(n(0,0,49,149),n(0,0,2,5),(t,v)=>{
        const u=214+630*t,y=21*(1-t)**1.8+4+3.1*(v-.5)
        const z=sideAt(u,y)+1.12-.71*t
        vertex(u,y,s*z,mix(moss,pearl,.47+.29*cos(t*397)+.15*v))
      },s>0)
    }
  }

  // Dorsal membrane stops just below each hard point. Its black pigment
  // fades away behind the first four spines.
  const bases=[229,247,264,282,300,315,328]
  const tips=[247,272,293,309,322,331,334]
  const heights=[163,169,155,141,122,101,78]
  sheet(n(6,12,24,60),n(1,3,7,22),(q,t)=>{
    const x=q*6,i=min(5,Math.floor(x)),fraction=x-i
    const at=a=>lerp(a[i],a[i+1],fraction)
    const notch=sin(PI*fraction)**2
    const u=at(bases),v=t*(1-.094*notch*t*t)
    const [cy,r]=section(u),top=max(78,at(heights)-(lod?7:0))
    const dark=mix(ink,teal,.11+.18*notch+.18*(1-t))
    vertex(lerp(u,at(tips),v),lerp(cy+r-5,top,v),1.2*notch*v,
      mix(dark,straw,.81*smooth(.55,.96,q+.09*(1-t))))
  },true)
  if(lod)for(let i=0;i<6;i++){
    spine([bases[i],70,0],[tips[i],heights[i],0],3.6-.24*i,i<4?teal:umber,i<4?moss:pearl)
  }

  // One column for each ray, interleaved with shallow folds in the
  // membrane. All fins share this cross-section, with different margins.
  function web(columns,rows,gaps,place,color,flip){
    sheet(columns,rows,(q,t)=>{
      const crest=cos(q*tau*gaps),ridge=(.5+.5*crest)**3
      const v=t*(1-.027*(1-ridge)*t**3)
      const line=mix(color(q,t),pearl,.29*ridge)
      const shade=.83+.138*ridge+.043*sin(64*t+9*q)
      vertex(...place(q,v,crest),light(line,shade))
    },flip)
  }
  for(const up of [-1,1]){
    const dorsal=up>0,start=dorsal?339:303
    const gaps=dorsal?29:31
    web(n(6,gaps,gaps*2,gaps*5),n(1,3,5,16),gaps,(q,v,r)=>{
      const u=lerp(start,808,q),[cy,h]=section(u)
      const length=(dorsal?46:38)*(1-.41*q+.13*sin(q*PI))*(1-.58*q**7)
      const sweep=22+22*q+12*q**9
      return [u+v*sweep-4*sin(PI*v),cy+up*(h-4+v*length),v*(1.6*r+2*sin(9*q))]
    },(q,t)=>{
      const root=dorsal?mix(moss,straw,.47+.17*cos(q*27)):violet
      return mix(mix(root,pearl,.42*t),dorsal?straw:azure,.44*smooth(.78,.99,t))
    },dorsal)
  }
  // Nearly truncate caudal with rounded corners and a smoky outer edge.
  web(n(6,14,28,84),n(1,4,8,25),14,(q,v,r)=>{
    const a=q*2-1
    return [lerp(851,1000-29*a**6,v),lerp(23*a,74*a+4*sin(PI*a),v)-1,
      v*(2.4*sin(PI*v)+r)]
  },(q,t)=>{
    const fan=mix(straw,violet,.26+.19*cos(17*q)+.33*t)
    return mix(fan,teal,.8*smooth(.83,1,t+.019*sin(q*13)))
  },false)
  for(const s of [-1,1]){
    // Concave-edged pectorals spread away from the body.
    web(n(4,12,24,72),n(1,3,6,19),12,(q,v,r)=>{
      const u=220+17*sin(PI*q)+14*q
      const outer=371-29*sin(q*PI)-33*q
      return [lerp(u,outer,v),lerp(-4-34*q,17-92*q,v)-6*sin(v*PI),
        s*(49-7*q+v*(56+16*sin(q*PI)+r)+8*sin(PI*v))]
    },(q,t)=>mix(mix(umber,straw,.46+.44*t),azure,.36*smooth(.73,.96,t)),s>0)
    // Small jugular pelvic fins, well forward of the pectorals.
    web(n(2,5,10,30),n(1,2,4,11),5,(q,v,r)=>{
      return [lerp(172-17*q,251-39*q,v),lerp(-56-5*q,-83-16*q,v),
        s*(14+9*q+v*(23+10*q+r))]
    },(q,t)=>mix(straw,pearl,.47+.31*t),s<0)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.54})
  const root=new T.Group()
  root.name='Greater weever · Trachinus draco'
  root.userData.size=size
  const fish=new T.Mesh(geometry,material)
  fish.name='Greater weever'
  root.add(fish)
  return root
}
