import * as T from '../../../vendor/three/three.module.js'

const {PI,cos,sin,min,max,abs,floor} = Math
const tau = 2*PI
const smooth = (a,b,x) => T.MathUtils.smoothstep(x,a,b)
const mantle = 0x99a6b5, pearl = 0xebece7, white = 0xf9f9f3, slate = 0x252932

// One continuous, cambered section per wing. Shoulder, elbow, carpus and
// primaries travel on successively delayed arcs. The wrist draws in on the
// recovery stroke. Bake this once for all birds, including the distant flock.
function articulate(phase,flap,fold,bank,look) {
  const lift = sin(phase)*flap, recovery = max(0,cos(phase))*flap
  const a = .18+.76*lift
  const b = .045+flap*.92*sin(phase-.34)
  const c = -.17+flap*sin(phase-.81)-.33*recovery
  const sa=sin(a),ca=cos(a),sb=sin(b),cb=cos(b),sc=sin(c),cc=cos(c)
  const neckShift = .073*fold
  return ({x,y,z,part,u,v}) => {
    const side = z>0?1:-1
    switch(part) {
      case 'wing': {
        const s=abs(z)
        if(fold) {
          // Wrap mantle and coverts around the breast. The folded primaries
          // cross over the tail, just proud of the white rectrices.
          const front=.068+.015*sin(s*8)-.96*max(0,s-.32)
          const rear=-.143-.12*s-.37*max(0,s-.46)
          const X=front+(rear-front)*u+.08*x
          const q=2.04*smooth(.024,.40,s)*(1-u*.98*smooth(.13,.565,s))*(1-.98*smooth(.65,.729,s))
          const taper=1-.94*smooth(.08,.31,-X)
          const Y=(.057+y)*cos(q)*taper+.14*X+.014*smooth(.39,.63,s)
          const Z=(.067+y)*sin(q)*taper
          return [X,Y,side*Z]
        }
        const arm=min(.187,s-.036),fore=max(0,min(.178,s-.223)),hand=max(0,s-.401)
        const distal=smooth(.25,.73,s)
        const twist=.15*flap*cos(phase-.3)*smooth(.065,.45,s)
        const Y=.031+arm*sa+fore*sb+hand*sc+y+twist*v+bank*z*.10
        const Z=.036+arm*ca+fore*cb+hand*cc*(1-.14*recovery)
        return [x-.092*recovery*distal,Y,side*Z]
      }
      case 'feet':
        if(fold)return [x,y,z]
        // Hocks trail aft and webbing closes against the lower rump in flight.
        return [y-.006-.4*x,-.033-.16*x+.13*(y+.12),z*.65]
      case 'head': {
        const dx=x-.191
        return [.191-neckShift+dx*cos(look)-z*sin(look),y+.072*fold,z*cos(look)+dx*sin(look)]
      }
      case 'body': return fold?[u,v,z]:[x,y,z]
      case 'tail':
        return [x,y+.18*x*fold+.013*lift*u+bank*z*.18,z*(1-.33*fold)]
      default: return [x,y+.18*x*fold,z]
    }
  }
}

// Dimensions in metres, bill towards +X. The same topology is shared by all
// key poses within a detail level. Colour and indices are constant.
function plumage(far) {
  const pts=[],index=[],colors=[],col=new T.Color()
  function vertex(x,y,z,tint,part='',u=0,v=0,shade=1) {
    pts.push({x,y,z,part,u,v})
    col.setHex(tint).multiplyScalar(shade).toArray(colors,colors.length)
  }
  function rows(n,m,point,side=1,closed=true) {
    const start=pts.length
    for(let i=0;i<n;i++)for(let j=0;j<m;j++) {
      point(i,j)
      if(!i||(!closed&&j===m-1))continue
      const p=start+(i-1)*m+j, q=start+(i-1)*m+(j+1)%m
      if(side>0)index.push(p,q,q+m,p,q+m,p+m)
      else index.push(p,q+m,q,p,p+m,q+m)
    }
  }
  function loft(sections,sides,part,paint) {
    rows(sections.length,sides,(i,j)=>{
      const [x,y,h,w,u=0]=sections[i],angle=j*tau/sides
      const top=cos(angle),shade=.87+.13*smooth(-1,.12,top)
      vertex(x,y+h*top,w*sin(angle),paint(i,top),part,u,y,shade)
    })
  }

  // The deep breast narrows to the tail base, leaving a white rump behind
  // the grey saddle. The neck changes curvature as the feet take weight.
  const body=[
    [-.208,.015,.002,.003,-.208,-.017,0],[-.177,.012,.024,.032,-.177,-.016,0],
    [-.121,.007,.043,.049,-.121,-.012,0],[-.065,.001,.058,.061,-.065,-.009,0],
    [.007,-.005,.066,.066,.007,-.005,.04],[.054,-.005,.064,.063,.048,.001,.19],
    [.081,-.002,.059,.058,.073,.012,.38],[.10,.004,.053,.052,.089,.027,.63],
    [.116,.013,.046,.046,.101,.045,.86],[.133,.023,.042,.041,.108,.062,1.16],
    [.15,.032,.039,.037,.112,.077,1.39],[.166,.039,.036,.035,.115,.093,1.48],
    [.182,.046,.03,.03,.118,.112,1.54]
  ]
  const sides=far?6:16
  rows(body.length,sides,(i,j)=>{
    const [x,y,h,w,rx,ry,bend]=body[i],top=cos(j*tau/sides)
    const tint=i>1&&i<6&&top>.43?mantle:top<-.45?0xe3e5e2:pearl
    vertex(x,y+h*top,w*sin(j*tau/sides),tint,'body',rx-h*top*sin(bend),ry+h*top*cos(bend),
      .87+.13*smooth(-1,.12,top))
  })
  loft([[.14,.044,0,0],[.142,.044,.013,.013],[.147,.045,.021,.021],
    [.156,.048,.032,.03],[.168,.051,.039,.037],[.181,.052,.0415,.039],
    [.19,.052,.042,.04],[.207,.053,.039,.037],[.222,.052,.031,.031],
    [.232,.047,.023,.023],[.239,.047,.012,.012],[.24,.047,0,0]],far?6:18,'head',()=>white)

  // Slightly decurved upper mandible and red gonys spot below.
  loft([[.214,.049,.01,.014],[.232,.049,.013,.011],[.257,.049,.01,.008],
    [.272,.048,.01,.007],[.282,.046,.011,.006],[.288,.042,.008,.005],
    [.293,.039,0,0]],far?4:10,'head',(i,h)=>
    i>2&&i<6&&h<-.14?0xb03924:h<-.25?0xc59438:i>=5?0xe8c584:0xe5b648)
  for(const side of [-1,1]) {
    if(!far) {
      // Concentric orbital skin, pale iris, black pupil, corneal highlight.
      const spot=(x,y,z,r,bands)=>{
        rows(bands.length,10,(i,j)=>{
          const [radius,dz,tint]=bands[i],a=tau*j/10
          vertex(x+r*radius*cos(a),y+r*radius*sin(a),side*(z+dz*r),tint,'head')
        },side)
      }
      spot(.204,.057,.0354,.0073,[
        [1.1,-.17,0xad8873],[.94,.1,0xa04a32],[.81,.32,0x302f29],
        [.66,.45,0xe2d29c],[.45,.54,0xf3e2aa],[.35,.6,0x1a1b1d],[0,.67,0x101722]])
      spot(.205,.058,.0401,.0008,[[1,0,0xa4acb1],[0,.4,white]])
      spot(.247,.053,.009,.0017,[[1,0,0xb97a32],[0,.27,0x533826]])
      // The dark mouth seam tapers away before the tip of the upper bill.
      rows(4,2,(i,j)=>{
        const [x,y,z]=[[.223,.045,.015],[.237,.045,.011],[.268,.045,.0075],[.285,.042,.0058]][i]
        vertex(x,y+j*.001,side*z,0x593e26,'head')
      },-side,false)
    }
    const knuckle=side>0?.004:-.004
    const joints=[[.002,-.046,.011],[-.016,-.091,.006],[-.017,-.103,.007],
      [.004+knuckle,-.164,.004],[.009+knuckle,-.18,.006]]
    const N=far?3:7
    rows(joints.length,N,(i,j)=>{
      const [x,y,r]=joints[i],angle=j*tau/N
      vertex(x+r*cos(angle),y,side*.026+r*sin(angle),i<2?0xbd958e:0xd3a093,'feet')
    })
    rows(3,5,(i,j)=>{
      const f=i/2
      vertex(.008+knuckle+f*(.048-.005*abs(j-2)-(j%2)*.007),-.18-.005*f,
        side*.026+(j-2)*(.002+.008*f),j%2?0xb7776a:0xd8a799,'feet')
    },1,false)
    if(!far)for(const digit of [-1,0,1])rows(4,5,(i,j)=>{
      const f=i/3,a=tau*j/5,r=(.0032-.0021*f)
      vertex(.007+knuckle+f*(.057-.009*abs(digit)),-.178-.005*f+r*cos(a),
        side*.026+digit*(.004+.019*f)+r*sin(a),i===3?0x735c56:0xcf978b,'feet')
    })
  }

  // Fanned tail, with a scallop at the end of each feather.
  const fan=far?6:24
  rows(fan+1,4,(i,j)=>{
    const f=2*i/fan-1,tip=[0,.5,1,.46][j]
    const x=-.139-tip*(.166-.013*f*f+(i%2)*.0018)
    vertex(x,.018-.012*f*f+(j===1?.006:j===3?-.005:0),f*(.031+.056*tip),
      j===3||!(i%2)?0xdedfd9:white,'tail',tip)
  })

  // Leading edge, trailing edge, half depth. Narrow notches in the outer
  // primaries and a white trailing margin keep the planform legible in a bank.
  const stations=[
    [.024,.096,-.112,.018],[.096,.093,-.126,.021],[.16,.077,-.14,.018],
    [.225,.067,-.147,.016],[.29,.081,-.131,.015],[.35,.102,-.108,.014],
    [.405,.11,-.092,.012],[.454,.092,-.096,.011],[.501,.063,-.106,.009],
    [.548,.027,-.122,.008],[.593,-.009,-.139,.007],[.634,-.049,-.147,.006],
    [.669,-.083,-.154,.005],[.702,-.115,-.157,.0035],[.728,-.151,-.155,.0013]]
  const sections=[]
  for(let i=0;i<stations.length;i++) {
    const s=stations[i]
    sections.push([...s,0])
    if(far||i===stations.length-1)continue
    const t=stations[i+1]
    for(const f of [.34,.72])sections.push(s.map((x,k)=>x+(t[k]-x)*f).concat(f===.34?1:-1))
  }
  const foil=far?[[0,0],[.41,1],[.92,.16],[1,0],[.47,-.5]]:
    [[0,0],[.046,.46],[.21,.91],[.42,1],[.65,.72],[.84,.42],[.94,.23],[1,.08],
     [.92,.02],[.71,-.14],[.45,-.33],[.21,-.43],[.046,-.32]]
  for(const side of [-1,1]) {
    rows(sections.length,foil.length,(i,j)=>{
      const [s,leading,trailing,h,scallop]=sections[i]
      const [u,profile]=foil[j],top=j<=(far?3:7)
      const tip=smooth(.43,.637,s),margin=smooth(.66,1,u)
      const x=leading+(trailing-leading)*u+margin*scallop*(.002+.008*tip)
      const z=side*(s-margin*tip*scallop*.003)
      const y=h*profile+.002*scallop*margin
      let tint=top?mantle:0xd5dadb
      if(u>.87)tint=white
      if(s>.578-.094*u)tint=top?slate:0x424750
      if(s>.707||s>.526&&u>.962&&scallop!==1)tint=pearl
      if((s>.67&&s<.695&&u>.13&&u<.81)||(s>.64&&s<.665&&u>.54&&u<.81))tint=white
      const ridge=(.021+.045*margin)*max(0,scallop)*smooth(.12,.52,u)
      vertex(x,y,z,tint,'wing',u,x-.5*(leading+trailing),1-ridge)
    },side)
  }

  function form(phase=0,flap=0,fold=0,bank=0,look=0) {
    const deform=articulate(phase,flap,fold,bank,look)
    const xyz=new T.BufferAttribute(new Float32Array(pts.length*3),3)
    for(let i=0;i<pts.length;i++){
      const p=deform(pts[i])
      xyz.setXYZ(i,p[0],p[1],p[2])
    }
    const g=new T.BufferGeometry()
    g.setIndex(index)
    g.setAttribute('position',xyz)
    g.computeVertexNormals()
    return g
  }
  const geometry=form()
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const poses=Array.from({length:8},(_,i)=>form(i*tau/8,1))
  poses.push(form(0,0,1),form(0,0,0,1),form(0,0,0,0,PI/2),form(0,0,0,0,-PI/2))
  for(const key of ['position','normal'])geometry.morphAttributes[key]=poses.map(g=>g.attributes[key])
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),.86)
  return geometry
}

export function gulls() {
  const nearby=plumage(false),distant=plumage(true)
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  material.addEventListener('dispose',()=>{ nearby.dispose();distant.dispose() })
  return function makeGull() {
    const bird=new T.Mesh(nearby,material)
    bird.name='European herring gull'
    bird.lod=far=>{bird.geometry=far?distant:nearby}
    bird.pose=(phase,flap=1,spread=1,turn=0,look=0)=>{
      // Cyclic Catmull-Rom interpolation preserves the speed through the
      // stroke and eases the reversal. Glide is the unweighted base shape.
      const w=bird.morphTargetInfluences
      const step=phase*8/tau,k=floor(step),t=step-k,t2=t*t,t3=t2*t,amp=flap*spread
      w.fill(0)
      w[(k-1)&7]=.5*amp*(-t+2*t2-t3)
      w[k&7]=.5*amp*(2-5*t2+3*t3)
      w[(k+1)&7]=.5*amp*(t+4*t2-3*t3)
      w[(k+2)&7]=.5*amp*(-t2+t3)
      w[8]=1-spread
      w[9]=turn*spread
      // Interpolate the independent sine/cosine components of head yaw.
      w[10]=.5*(1-cos(look)+sin(look))
      w[11]=.5*(1-cos(look)-sin(look))
    }
    return bird
  }
}
