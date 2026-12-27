import * as T from '../../../vendor/three/three.module.js'

// A 13 cm coastal sprat. Stations give distance from the lower lip,
// upper edge, lower edge and half thickness, all in thousandths.
const hull=[
  [0,13,13,0],[5,17,6,5],[12,24,-1,10],[32,35,-15,17],
  [60,49,-31,25],[83,57,-42,31],[121,67,-55,37],
  [169,76,-67,42],[207,81,-77,45],[277,87,-89,48],
  [344,90,-93,49],[416,89,-91,48],[490,83,-83,44],
  [575,68,-67,38],[650,52,-51,30],[732,35,-34,21],
  [790,26,-25,14],[817,24,-23,11],[839,25,-24,9],
  [851,19,-18,6],[858,0,0,0]
]
const {PI,sin,cos,max,min,sqrt,abs,exp}=Math
const mix=(a,b,t)=>a+(b-a)*t
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const shade=(c,v)=>c.map(x=>min(1,x*v))
const fade=(a,b,x)=>max(0,min(1,(x-a)/(b-a)))
const bell=t=>exp(-t*t)
const tau=2*PI
const ink=[.005,.011,.023], pearl=[.84,.91,.89], slate=[.07,.16,.2]
function section(u) {
  let i=1
  while(u>hull[i][0])i++
  const a=hull[i-1], b=hull[i], c=hull[max(0,i-2)], d=hull[min(hull.length-1,i+1)]
  const step=b[0]-a[0], t=(u-a[0])/step
  // Cubic interpolation keeps the flanks continuous at the shoulder.
  function value(k){
    const left=step*(b[k]-c[k])/(b[0]-c[0])
    const right=step*(d[k]-a[k])/(d[0]-a[0])
    return mix(a[k],b[k],t*t*(3-2*t))+t*(1-t)*mix(left,-right,t)
  }
  return [value(1),value(2),value(3)]
}
// In cross section the back is rounded and the belly narrows sharply
// to the toothed edge. Use the same contour for the attached features.
const belly=(h,u)=>1-.47*fade(-.29,-1,h)**2*fade(75,207,u)*fade(773,632,u)
function skin(u,y){
  const [top,base,w]=section(u)
  const h=(2*y-top-base)/(top-base)
  return w*sqrt(max(0,1-h*h))*belly(h,u)
}

export function build(id,level='high'){
  const lod=['low','medium','high','master'].indexOf(level)
  const steps=(a,b,c,d)=>[a,b,c,d][lod]
  const size=.13, unit=size/1000
  const pos=[], rgb=[], faces=[]
  function vertex(u,y,z,c){
    pos.push((500-u)*unit,y*unit,z*unit)
    rgb.push(...c)
    return pos.length/3-1
  }
  function triangle(a,b,c,reverse=false){
    if(reverse)faces.push(a,c,b)
    else faces.push(a,b,c)
  }
  function bridge(a,b,reverse=false,closed=false){
    for(let j=0;j<a.length-(closed?0:1);j++){
      const k=(j+1)%a.length
      triangle(a[j],b[j],b[k],reverse)
      triangle(a[j],b[k],a[k],reverse)
    }
  }
  function patch(n,m,reverse,emit){
    let row
    for(let i=0;i<=n;i++){
      const next=[]
      for(let j=0;j<=m;j++) next.push(emit(i/n,j/m))
      if(i)bridge(row,next,reverse)
      row=next
    }
  }
  function cap(p,row,reverse){
    for(let j=0;j<row.length;j++)triangle(p,row[j],row[(j+1)%row.length],reverse)
  }

  // Blue-black crown, green shoulders, reflective flanks. The scales
  // overlap in staggered rows. At close range each lip lifts the skin.
  const stations=lod===0?[10,35,61,83,128,178,212,280,356,470,570,675,765,823,847]:
    hull.slice(0,-1).flatMap(([a],i)=>{
      const b=hull[i+1][0], count=Math.ceil((b-a)/steps(1,31,12,3.5))
      return Array.from({length:count},(_,j)=>mix(a,b,j/count))
    }).slice(1)
  const rings=steps(8,16,32,96)
  const tip=vertex(0,13,0,[.32,.38,.39])
  let row
  for(const u of stations){
    const [top,base,w]=section(u)
    const next=[]
    const scaly=fade(206,247,u)*fade(844,790,u)
    for(let j=0;j<rings;j++){
      const angle=tau*j/rings, h=cos(angle), f=sin(angle)
      const y=mix(base,top,.5+.5*h)
      const rowNumber=(Math.acos(h)/PI-.5)*14
      const band=Math.round(rowNumber), edge=2*(rowNumber-band)
      const phase=tau*(u/16.8+band*.5+.32*edge*edge)
      const rim=cos(phase)
      const ridge=scaly*(1-edge*edge)*(.5+.5*rim)**3
      const lift=lod===3?ridge*.48:0
      const z=(w+lift)*f*belly(h,u)
      const luster=sin(.038*u+4*h)+.5*sin(.081*u+15*h)
      let color=blend([.55,.67,.74],pearl,fade(.22,-.7,h))
      color=blend(color,[.25,.51,.5],fade(.22,.6,h+.024*luster))
      color=blend(color,[.035,.116,.15],fade(.55,.8,h+.03*luster))
      color=blend(color,[.01,.026,.046],fade(.78,1,h))
      if(u<211){
        // The smooth gill cover has a pale crescent below the eye and
        // a dark green reflection running up to the nape.
        const cheek=bell((u-136)/47)*bell((y+22)/26)
        color=blend(color,pearl,.84*cheek)
        color=blend(color,slate,.72*bell((u-165)/41)*bell((y-28)/24))
      }
      const grain=sin(25*u+17*j)*sin(13*j-u)
      const relief=lod>=2?(.16*ridge-.085*scaly*sin(phase))*(lod===2?.38:1)+.045*grain:0
      color=shade(color,.96+.036*luster+relief)
      next.push(vertex(u,y+h*lift,z,color))
    }
    if(row)bridge(row,next,false,true)
    else cap(tip,next,false)
    row=next
  }
  cap(vertex(858,0,0,slate),row,true)

  function disk(side,n,radii,emit){
    const centre=emit(0,0,0)
    let last
    for(let i=0;i<radii.length;i++){
      const row=[]
      for(let j=0;j<n;j++)row.push(emit(radii[i],tau*j/n,i+1))
      if(i)bridge(last,row,side<0,true)
      else cap(centre,row,side<0)
      last=row
    }
  }
  for(const side of [-1,1]){
    const radii=steps([.59,1],[.5,.61,.72,.94,1.08],
      [.31,.53,.59,.64,.74,.92,1,1.1],
      [.2,.32,.47,.57,.59,.62,.65,.73,.83,.91,.95,1,1.03,1.12])
    disk(side,steps(8,16,28,64),radii,(r,a)=>{
      const u=83-21*r*cos(a), y=18+21*r*sin(a)
      const dome=10.3*(1-(r/1.1)**2)
      let c=ink
      if(r>.59&&r<=1){
        const glint=.51+.33*cos(a*2+.83)+.13*sin(19*a)
        c=blend([.27,.32,.27],[.89,.9,.71],glint)
        if(r===.62||r===.65)c=[.68,.5,.21]
      }
      if(r>1.09)c=slate
      if(r<.55)c=blend(ink,[.035,.073,.12],.5+.5*sin(a))
      return vertex(u,y,side*(skin(u,y)+dome+.75),c)
    })
    if(lod>0){
      // Small corneal reflection and olfactory pore.
      disk(side,steps(0,6,10,20),[1],(r,a)=>{
        const u=78-r*2.35*cos(a),y=24+r*1.7*sin(a)
        const d=((u-83)**2+(y-18)**2)/23.1**2
        return vertex(u,y,side*(skin(u,y)+11.7-10.3*d),pearl)
      })
      disk(side,steps(0,6,10,16),[.65,1],(r,a)=>{
        const u=43-3.5*r*cos(a),y=25+2.25*r*sin(a)
        return vertex(u,y,side*(skin(u,y)+1.7-.48*r),r===1?slate:ink)
      })
    }
    const lip=lod<2?[[-1.6,ink],[1.6,ink]]:
      [[-5,slate],[-3,pearl],[-1.6,ink],[1,ink],[2.8,[.4,.51,.53]]]
    patch(steps(3,9,18,41),lip.length-1,side>0,(t,q)=>{
      const [dy,c]=lip[Math.round(q*(lip.length-1))]
      const u=mix(4,92,t), y=16-35*t-5*sin(PI*t)+dy*(1-.6*t*t)
      return vertex(u,y,side*(skin(u,y)+1.35+.6*sin(PI*q)),c)
    })
    const rim=lod<2?[[-2,slate],[2,ink]]:
      [[-12,slate],[-8,[.46,.6,.61]],[-4,pearl],[-1,slate],[1,ink],[3,[.18,.29,.31]]]
    patch(steps(3,9,22,52),rim.length-1,side<0,(t,q)=>{
      const [du,c]=rim[Math.round(q*(rim.length-1))]
      const u=207-49*(2*t-1)**2+du*(.22+.78*sin(PI*t)),y=mix(-63,55,t)
      return vertex(u,y,side*(skin(u,y)+steps(3.3,1.6,1.2,1.2)+2.7*sin(PI*q)*sin(PI*t)),c)
    })
  }

  // Fan the caudal rays into two narrow points with a deep central cut.
  // Raised ray crests and darker webs also continue onto the median fins.
  const rib=(t,n)=>lod<2?.45:(.5+.5*cos(tau*t*n))**2
  function web(r,v,edge){
    let c=blend([.22,.31,.34],[.46,.54,.5],r)
    c=blend(c,[.046,.082,.108],.55*edge+.36*v*v)
    return c
  }
  patch(steps(8,18,38,114),steps(2,4,7,15),false,(t,v)=>{
    const k=2*t-1, f=abs(k), r=rib(t,19)
    const u=mix(842-22*f*f,890+110*f**1.27,v)
    const y=k*mix(21,111-7*(1-f),v)+(k>0?3:0)*k*v
    const z=sin(PI*v)*(1.9*k+.96*(r-.5))
    return vertex(u,y,z,web(r,v,f**8))
  })
  for(const dorsal of [true,false]){
    const n=dorsal?15:18, sign=dorsal?1:-1
    patch(steps(4,9,2*n,6*n),steps(1,3,5,12),dorsal,(t,v)=>{
      const u=dorsal?mix(474,576,t):mix(646,770,t)
      const y=section(u)[dorsal?0:1]
      const sail=dorsal?82-64*t**.64:26-14*t+6*t**7
      const rake=dorsal?57-29*t:39-9*t
      const r=rib(t,n)
      return vertex(u+rake*v,y+sign*mix(-3,sail,v),sin(PI*v)*(r+1),
        web(r,v,(1-t)**7))
    })
  }
  for(const side of [-1,1])for(const front of [true,false]){
    const n=front?14:7
    patch(steps(3,6,2*n,5*n),steps(1,3,5,11),side>0,(t,v)=>{
      const u=front?216+12*t:433+7*t
      const y=front?-21-28*t:-73-11*t
      const z=skin(u,y)-1
      const r=rib(t,n)
      const tipU=front?351-47*t-25*t*t:527-48*t
      const tipY=front?-46-20*t-5*sin(PI*t):-113+4*t-2*sin(PI*t)
      const tipZ=front?73-10*t:44-18*t
      const arc=sin(PI*v)
      return vertex(mix(u,tipU,v),mix(y,tipY,v)-3*arc,
        side*(mix(z,tipZ,v)+arc*(6+.36*r)),web(r,v,(1-t)**7))
    })
  }
  // Overlapping, backward-pointing scutes project from the ventral keel.
  if(lod>=2)for(let i=0;i<31;i++){
    const start=184+i*14.6
    const depth=1.6+.9*sin(PI*i/31)
    for(const side of [-1,1]){
      patch(steps(0,0,2,6),steps(0,0,1,4),side>0,(t,v)=>{
        const u=start+18*t-6*v
        const y=section(u)[1]-depth*t+v*(13-7*t)
        const z=v*(13-6*t)+2.8*sin(PI*v)
        return vertex(u,y,side*z,blend(pearl,[.29,.4,.41],v*.38+t**4*.54))
      })
    }
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.35,metalness:.12})
  const group=new T.Group()
  group.name='European sprat · Brisling'
  group.userData.size=size
  const fish=new T.Mesh(geometry,material)
  fish.name='Sprattus sprattus'
  group.add(fish)
  return group
}
