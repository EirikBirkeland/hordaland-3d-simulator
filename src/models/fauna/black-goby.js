import * as T from '../../../vendor/three/three.module.js'

// Gobius niger. Sections measured aft from the lower lip, in thousandths
// of total length. A broad, low head narrows to a compressed tail stock.
const sections=[
  [0,2,-21,13],[6,5,-32,32],[20,13,-44,46],[40,25,-53,56],
  [68,49,-62,66],[94,61,-67,73],[122,69,-71,79],[165,73,-76,85],
  [207,79,-80,88],[243,84,-81,85],[288,86,-82,80],[362,85,-81,73],
  [451,81,-78,62],[540,75,-69,51],[630,64,-58,40],[708,53,-49,30],
  [772,47,-44,21],[804,49,-45,16],[827,38,-36,6],[836,15,-13,2]
]
const {sin,cos,exp,abs,sqrt,pow,PI,floor,max,min}=Math
const tau=2*PI
const unit=x=>min(1,max(0,x))
const bell=x=>exp(-x*x)
const mix=(a,b,t)=>a+(b-a)*t
const shade=(a,k)=>a.map(x=>x*k)
const tint=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t))
const ink=[.005,.006,.006], ochre=[.22,.14,.066], sand=[.43,.349,.212]
function section(u) {
  let i=1
  while(i<sections.length-1 && u>sections[i][0])i++
  const a=sections[i-1],b=sections[i],c=sections[max(0,i-2)],d=sections[min(sections.length-1,i+1)]
  const span=b[0]-a[0], t=unit((u-a[0])/span)
  function interp(n){
    const ma=span*(b[n]-c[n])/(b[0]-c[0]),mb=span*(d[n]-a[n])/(d[0]-a[0])
    return mix(a[n],b[n],t*t*(3-2*t))+t*(1-t)*(ma*(1-t)-mb*t)
  }
  return [interp(1),interp(2),interp(3)]
}
function width(u,h,w){
  const face=unit((340-u)/210)
  return w*pow(max(0,1-h*h),.5-.12*face)*(1-.123*h*face)
}
function cheek(u,y) {
  const [a,b,w]=section(u)
  return width(u,2*(y-b)/(a-b)-1,w)
}
function skin(u,h,a){
  // Broken saddles cross the back. The dark row on the flank is separate.
  const noise=.5*sin(.121*u+5*cos(a*4))+.31*cos(.264*u+sin(11*a)*4)+.19*sin(29*a-u*.077)
  const fleck=sin(.43*u+3*cos(a*7))*cos(23*a+sin(.18*u)*3)
  const smudge=bell((h+.08+.12*noise)/.36)*unit(.38+.73*cos((u-225)*.056+noise))
  const saddle=bell((h-.86)/.43)*unit(.29+.63*cos(.047*u+2*noise))
  const tear=bell((u-100+25*h)/14)*bell((h-.1)/.48)
  const chin=unit((-h-.45)*1.9)
  let c=tint([.131,.104,.071],[.056,.055,.035],unit(.4+h*.68))
  c=tint(c,[.316,.272,.193],chin*(.58+.27*sin(.011*u)))
  c=tint(c,ink,unit(smudge*.84+saddle*.67+tear*.81))
  c=shade(c,1+.43*noise+.21*fleck)
  return tint(c,sand,unit((fleck-.68)*1.55))
}

export function build(id,level='high'){
  const q={low:0,medium:1,high:2,master:3}[level]??2
  const size=.123, k=size*.001
  const p=[],rgb=[],index=[]
  function put(u,y,z,c){
    // Include the forward projection of the fleshy lips in total length.
    if(q&&u<30)u=30*(u+2.314)/32.314
    rgb.push(...c)
    return p.push((500-u)*k,y*k,z*k)/3-1
  }
  function quad(a,b,c,d,flip){
    if(flip)index.push(a,d,b,b,d,c)
    else index.push(a,b,d,b,c,d)
  }
  // Rows increase first along the length of the fish, then around it.
  function ring(n,fn) {
    return Array.from({length:n},(_,j)=>fn(tau*j/n))
  }
  function join(r,s,flip=false) {
    for(let j=0;j<r.length;j++){
      const l=(j+1)%r.length
      quad(r[j],s[j],s[l],r[l],flip)
    }
  }
  function cap(r,v,flip=false){
    for(let j=0;j<r.length;j++){
      const l=(j+1)%r.length
      if(flip)index.push(v,r[l],r[j])
      else index.push(v,r[j],r[l])
    }
  }
  function grid(n,m,fn,flip=false){
    const start=p.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      fn(i/n,j/m)
      if(i&&j){
        const v=start+i*(m+1)+j
        quad(v-m-2,v-1,v,v-m-1,flip)
      }
    }
  }

  const around=[8,18,32,84][q]
  const stations=[0,12,45,94,165,243,362,494,627,725,804,836]
  const slices=[stations.length-1,35,69,192][q]
  let row
  for(let i=0;i<=slices;i++){
    const u=q?836*pow(i/slices,1.16):stations[i]
    const [top,base,w]=section(u)
    const r=ring(around,a=>{
      const h=cos(a)
      // A small overlapping scallop at the rear edge of each scale.
      const scale=unit((u-242)/34)*unit((820-u)/30)*unit(2.2+2*h)
      const rim=scale*pow(.5+.5*cos(.348*u-1.34*cos(a*23)),5)
      const relief=q===3?.81*rim:0
      const y=mix(base,top,.5+.5*h)+relief*h
      const z=Math.sign(sin(a))*width(u,h,w)+relief*sin(a)
      return put(u,y,z,shade(skin(u,h,a),1+.37*rim))
    })
    if(row)join(row,r)
    else cap(r,put(0,-10,0,ink))
    row=r
  }
  cap(row,put(837,1,0,ink),true)

  const seam=[[-9,-1,ochre],[-5,3.7,[.24,.151,.11]],[-2,4.3,[.136,.07,.041]],
    [-1,3,ink],[1,3,ink],[3,4.1,[.158,.1,.059]],[6,2.4,[.19,.137,.085]],[8,-1,ochre]]
  if(q){
    // Continue the lip folds around the tip of the snout.
    grid(6,7,(t,v)=>{
      const [dy,dz,c]=seam[Math.round(v*7)]
      const y=-9+dy
      put(-(.25+max(0,dz)*.48)*sin(t*PI),y,(2*t-1)*(cheek(0,y)+dz+.6),c)
    },true)
  }
  for(const s of [-1,1]){
    // The eye sits high on a muscular turret. Concentric rings run from
    // its buried base to the corneal dome, tipped slightly upwards.
    const rings=[
      [24,-19,[.08,.059,.033]],[32,-5,[.107,.084,.057]],
      [31,5,[.071,.044,.021]],[28,11,[.033,.023,.015]],
      [25,14,ink],[23,16,[.48,.178,.042]],[20,18,[.65,.251,.038]],
      [17,19,ochre],[15,20,[.72,.395,.093]],[14,20.4,ink],
      [10,21.8,[.003,.008,.01]],[6,22.4,[.008,.013,.019]]
    ]
    const selected=[[0,1,6,9],[0,1,4,6,8,9],[0,1,2,4,5,6,8,9,10],rings.map((_,i)=>i)][q]
    function eye(x,y,z,c){return put(94-x,52+.94*y+.342*z,s*(51+.94*z-.342*y),c)}
    let orbit
    for(const j of selected){
      const [r,z,c]=rings[j]
      const rr=ring([6,12,20,48][q],a=>{
        const iris=j>=5&&j<=8
        const grain=.76+.2*sin(17*a+.22*j)+.18*cos(5*a)
        const light=iris?min(1.38,grain*(1-.37*sin(a))):1
        return eye(r*cos(a),.93*r*sin(a),z,shade(c,light))
      })
      if(orbit)join(orbit,rr,s>0)
      else cap(rr,eye(0,0,-26,ink),s>0)
      orbit=rr
    }
    cap(orbit,eye(0,0,22.8,[.003,.006,.011]),s<0)
    if(q){
      const glint=ring(q===3?15:7,a=>eye(6+2.8*cos(a),6+2.1*sin(a),22.64,[.315,.39,.418]))
      cap(glint,eye(6,6,23.1,[.91,.94,.88]),s<0)

      // Raised opercular lip and the dark slit immediately behind it.
      const lips=[[-7,.4,ochre],[-3,3.2,[.199,.141,.087]],[0,3.5,[.071,.038,.025]],
        [1.8,2.8,ink],[4,.4,ink],[6,-1,[.06,.046,.023]]]
      grid([0,8,15,39][q],5,(t,b)=>{
        const h=2*t-1,y=-6+59*h
        const [du,dz,c]=lips[Math.round(5*b)]
        const u=241-47*h*h+du
        put(u,y,s*(cheek(u,y)+dz*(1-h*h)+.55),shade(c,.78+.16*cos(t*23)))
      },s<0)
      // A pair of fleshy lips wrapping around the snout. The mouth seam
      // follows the same gently arched curve as the jaw animation.
      grid([0,10,18,36][q],7,(t,v)=>{
        const [dy,dz,c]=seam[Math.round(v*7)]
        const u=101*t*t,h=1-.65*t*t
        const y=-9-28*t*t+3*sin(PI*t*t)+h*dy
        put(u,y,s*(cheek(u,y)+h*dz+.6),c)
      },s>0)
    }
  }

  // Flexible fins have pleated membranes. Each ray gets the same set of
  // samples from root to margin, including the elongated fourth spine.
  const steps=[1,4,10,31][q], detail=[1,1,2,6][q]
  function web(r,v,dorsal=false){
    const bar=pow(.5+.5*cos(tau*r),4)
    const stain=.5+.5*sin(21*v+.67*r+1.5*sin(.73*r+5*v)+.49*cos(3*r))
    const speck=pow(stain,4)*(.48+.49*cos(3*r+2*v))
    let color=tint([.056,.058,.049],[.17,.135,.092],.06+.7*bar)
    color=tint(color,[.188,.075,.036],.53*speck)
    color=tint(color,[.069,.136,.153],pow(1-stain,4)*(dorsal?.65:.27))
    color=shade(color,1+(.34*stain-.135)*sin(29*v+cos(r*3.7)))
    if(dorsal){
      const spot=bell((r-.52)/.93)*bell((v-.81)/.157)
      color=tint(color,ink,unit(spot*2.23))
    }
    return shade(color,.74+.33*v+.3*unit(19*(v-.949)))
  }
  const spines=[83,106,119,144,78,19]
  for(const fin of ['spiny','soft','anal']){
    const first=fin==='spiny',ventral=fin==='anal',dir=ventral?-1:1
    const rays=first?5:ventral?11:13
    const begin=first?272:ventral?472:454,end=first?425:ventral?694:711
    const samples=q?rays*detail:5
    grid(samples,steps,(t,v)=>{
      const u=mix(begin,end,t),r=rays*t,tooth=pow(sin(PI*r),2)
      const root=section(u)[ventral?1:0]-dir*5
      const j=min(4,floor(r))
      const height=first?mix(spines[j],spines[j+1],r-j):
        (ventral?63:76)*(1-.52*t**5+.085*sin(t*PI))
      const sweep=first?15+13*t+29*sin(t*PI):28+60*t
      const y=root+dir*v*(height-(first?9:3)*tooth*v*v)
      const z=sin(v*3.7+t*2.7)*3*v-1.65*tooth*sin(v*2.7)
      put(u+v*sweep+9*v*(v-1),y,z,web(r,v,!ventral))
    },!ventral)
    // The membrane ends beneath the longest spine. Continue that ray
    // into a slim, swept-back filament with a flexible tip.
    if(first&&q)for(let r=0;r<=5;r++){
      if(q===1&&r!==3)continue
      const t=r/5,u=mix(begin,end,t)
      const root=section(u)[0]-5, sweep=15+13*t+29*sin(t*PI)
      const count=q===1?3:q===2?10:24
      const segments=q===3?8:4
      let last
      for(let i=0;i<=count;i++){
        const f=i/count,v=f*(r===3?1.104:1.012)
        const x=u+v*sweep+9*v*(v-1)+(r===3?11:0)*f**10
        const y=root+spines[r]*v
        const z=sin(v*3.7+t*2.7)*3*v
        const radius=(r===3?2.28:1.67)*(1-.46*f-.45*f**8)
        const c=tint(web(r,v,true),ochre,.14)
        const next=ring(segments,a=>put(x-radius*cos(a),y,z+radius*sin(a),c))
        if(last)join(last,next)
        else cap(next,put(x,y,z,c))
        if(i===count)cap(next,put(x,y+.32,z,c),true)
        last=next
      }
    }
  }

  // Rounded caudal fin. The stock continues into its base.
  grid(q?16*detail:8,steps,(t,v)=>{
    const h=1-2*t,r=16*t
    const root=793+17*(1-h*h)
    const edge=1000-75*(1-sqrt(1-.993*h*h))-2*sin(PI*r)**2
    const y=1+mix(39*h,97*h,v)
    const c=tint(web(r,v),ink,.5*bell((v-.09)/.105)*bell(h/.52))
    put(mix(root,edge,v),y,v*(3*sin(v*3+h)-2*sin(PI*r)**2),c)
  },true)

  for(const s of [-1,1]){
    // Broad pectoral fans with a convex leading face and cupped lower edge.
    grid(q?16*detail:5,steps,(t,v)=>{
      const h=1-2*t,r=16*t,fold=sin(PI*r)**2
      const extent=97+87*sqrt(1-.997*h*h)+15*h
      const u=250-11*h+extent*v-3*fold*v*v
      const y=mix(-8+35*h,-21+79*h,v)-7*sin(v*PI)
      const z=77-5*h*h+v*(45-9*h-20*h*h)+(19-3*fold)*sin(2.83*v)
      const c=tint(web(r,v),ink,.52*bell((v-.13)/.12)*bell((h-.64)/.42))
      put(u,y,s*z,c)
    },s>0)
  }

  // The dark pelvic fins meet to form a shallow suction disc below the
  // throat. Roll its lip inwards, leaving a recess on the ventral side.
  const cup=q?[[.57,-70],[.88,-89],[1,-100],[.937,-104],[.77,-99],[.38,-91]]:[[.63,-69],[1,-101]]
  let prev
  for(const [r,y] of cup){
    const rr=ring([8,16,32,72][q],a=>{
      const pleat=.5+.5*cos(10*a)
      return put(301-78*r*cos(a),y+2.7*r*pleat,r*54*sin(a)*(1-.15*cos(a)),
        shade([.024,.02,.016],.58+.55*pleat+(r>.92?.32:0)))
    })
    if(prev)join(prev,rr,true)
    else cap(rr,put(301,-68,0,ink),true)
    prev=rr
  }
  cap(prev,put(301,-89,0,ink))

  // Fine sensory papillae and the tubular anterior nares on the snout.
  if(q>=2)for(const s of [-1,1]){
    function papilla(u,y,r,nostril){
      const z=cheek(u,y)
      const loop=(radius,d,c)=>ring(q===3?9:5,a=>
        put(u-radius*cos(a),y+radius*sin(a),s*(z+d),shade(c,.8+.2*sin(a))))
      const foot=loop(r,-r*.86,[.07,.053,.034])
      const rim=loop(r*.69,nostril?6:1.18,nostril?ochre:shade(sand,.56))
      join(foot,rim,s>0)
      if(nostril){
        const inner=loop(r*.47,5,ink)
        join(rim,inner,s>0)
        cap(inner,put(u,y,s*(z+3),ink),s<0)
      }else cap(rim,put(u,y,s*(z+1.7),[.29,.229,.143]),s<0)
    }
    papilla(43,11,5.5,true)
    const n=q===3?16:6
    for(let j=0;j<n;j++){
      const t=j/(n-1)
      papilla(72+80*t,12-13*sin(t*PI),1.76+.48*cos(j*3),false)
      if(q===3){
        papilla(95+74*t,-19-9*sin(t*PI),1.52,false)
        papilla(102+70*t,-44+10*t,1.2,false)
        papilla(155+52*t,39-8*sin(t*PI),1.61,false)
      }
    }
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.58})
  const group=new T.Group()
  group.userData.size=size
  group.name='Black goby · Svartkutling (Gobius niger)'
  const fish=new T.Mesh(geometry,material)
  fish.name='Black goby with raised first dorsal fin'
  group.add(fish)
  return group
}
