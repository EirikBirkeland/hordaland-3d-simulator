import * as T from '../../../vendor/three/three.module.js'

// Adult Merluccius merluccius. Stations run aft from the projecting chin.
// The two long webs have matching indentations, each on a continuous base.
const {PI,cos,sin,sqrt,exp,abs,max,min}=Math
const mix=(a,b,t)=>a+(b-a)*t
const saturate=x=>max(0,min(1,x))
const bell=x=>exp(-x*x)
const tau=2*PI
const fade=(a,b,x)=>{const t=saturate((x-a)/(b-a)); return t*t*(3-2*t)}
const paint=(a,b,t)=>a.map((v,i)=>mix(v,b[i],saturate(t)))
const tint=(c,w)=>c.map(n=>saturate(n*w))
const silver=[.56,.60,.63], slate=[.064,.074,.086], bronze=[.235,.177,.125]
const ink=[.009,.008,.015], pearl=[.78,.77,.7]
const sections=[
  // station, back, belly, half width
  [1,-9,-12,6],[8,-3.2,-17,14],[15,10,-21,20],[48,26,-34,34],
  [103,45,-47,48],[181,57,-60,56],[246,64,-68,58],[340,66,-71,56],
  [454,62,-60,48],[620,50,-42,36],[780,32,-26,23],[874,21,-20,11],[907,14,-13,5]
]
function section(u){
  let i=0
  while(i<sections.length-2&&u>sections[i+1][0])i++
  const a=sections[max(0,i-1)],b=sections[i],c=sections[i+1],d=sections[min(i+2,sections.length-1)]
  const h=c[0]-b[0],t=saturate((u-b[0])/h)
  return [1,2,3].map(k=>mix(b[k],c[k],t*t*(3-2*t))+
    h*t*(1-t)*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b[k])/(d[0]-b[0])))
}
function flank(u,y){
  const [top,bottom,r]=section(u)
  const h=(2*y-top-bottom)/(top-bottom)
  return r*sqrt(max(0,1-h*h))
}

export function build(id,level='high'){
  const lod={low:0,medium:1,high:2,master:3}[level]??2
  const detail=(...args)=>args[lod]
  const p=[],rgb=[],faces=[],canines=[]
  const size=.73
  function point(u,y,z,c){
    rgb.push(...c)
    p.push((500-u)*size*.001,y*size*.001,z*size*.001)
    return p.length/3-1
  }
  function tri(a,b,c,reverse=false){
    if(reverse)faces.push(a,c,b)
    else faces.push(a,b,c)
  }
  function quad(a,b,c,d,rev){
    tri(a,b,c,rev)
    tri(a,c,d,rev)
  }
  // Rows follow individual rays or folds. Columns run away from the body.
  function sheet(n,m,rev,at){
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const q=at(i/n,j/m,j)
      if(i&&j)quad(q-m-2,q-1,q,q-m-1,rev)
    }
  }

  // Overlapping cool grey and warm brown patches fade out under the
  // lateral line. Stagger the small scale facets on the silver flanks.
  const rings=detail(1,2,5,16), steps=detail(8,16,32,88)
  const nose=point(0,-10,0,silver),base=nose+1
  const count=(sections.length-1)*rings
  for(let i=0;i<=count;i++){
    const k=min(sections.length-2,Math.floor(i/rings))
    const u=mix(sections[k][0],sections[k+1][0],i/rings-k)
    const [top,bottom,r]=section(u)
    for(let j=0;j<steps;j++){
      const a=tau*j/steps,h=cos(a)
      const y=mix(bottom,top,(1+h)/2)
      const n=sin(u*.049+1.8*sin(y*.105)+a*2)+.64*sin(u*.17-3*a)+.46*sin(23*a+u*.122)
      const freckles=sin(i*918.41+j*23.54)*sin(i*91.13-j*413.77)
      const scales=fade(192,300,u)*fade(898,812,u)*sin(a)**2
      const edge=cos(PI*i+PI*.5*j)
      const grain=freckles*.21+(lod===3?.16:0)*edge*scales
      const depth=fade(-.32,.98,h+.08*n)
      let c=paint(pearl,silver,fade(-.87,-.25,h))
      c=paint(c,slate,fade(-.32,.86,h))
      c=paint(c,bronze,depth*(.5+.28*n))
      c=paint(c,[.19,.235,.265],.5*bell((h-.18)/.33))
      c=tint(c,1+grain+.1*n*depth)
      const z=sin(a)*(r+(lod===3?.22:0)*scales*edge)
      point(u,y,z,c)
      const v=base+i*steps+j,b=base+i*steps+(j+1)%steps
      if(!i)tri(nose,v,b)
      else quad(v-steps,v,b,b-steps)
    }
  }
  const tail=point(911,1,0,slate)
  for(let j=0;j<steps;j++)tri(tail,tail-steps+(j+1)%steps,tail-steps+j)

  // Corrugated median fins. The high first dorsal folds aft over the
  // shoulder. The soft dorsal and anal each rise again behind the notch.
  const samples=detail(0,1,2,5)
  function web(t,v,rays,dark=false){
    const ray=cos(tau*rays*t)
    const c=paint(dark?slate:[.15,.15,.145],dark?[.18,.165,.14]:[.31,.32,.31],v)
    return tint(paint(c,[.065,.07,.08],fade(.81,1,v)*.86),
      1+.08*sin(t*47)+(lod>1?(.18+.13*v)*ray:0))
  }
  function sail(start,end,sign,rays,first=false){
    const n=lod?rays*samples:first?4:9
    sheet(n,detail(1,2,4,9),sign>0,(t,v)=>{
      const u=mix(start,end,t)
      const y=section(u)[sign>0?0:1]
      const rise=first?8+68*(1-t)**1.36+11*bell((t-.1)/.13):
        (13+23*bell((t-.13)/.28)+28*bell((t-.81)/.2)-5*bell((t-.49)/.09))*
        (1-.52*fade(.89,1,t))*(.66+.34*fade(0,.08,t))
      const ray=cos(tau*rays*t)
      const sweep=first?mix(43,17,t):mix(19,38,t)
      return point(u+v*sweep,y+sign*(v*(rise+.75*ray)-2.2),
        v*(1.45*sin(t*9)+ray*.78),web(t,v,rays))
    })
  }
  sail(247,337,1,9,true)
  sail(350,839,1,38)
  sail(429,838,-1,37)
  sheet(lod?18*samples:8,detail(1,2,5,10),false,(t,v)=>{
    const s=2*t-1,r=abs(s),rib=cos(tau*18*t)
    const end=981+19*r**1.54-.6*(1-rib)
    return point(mix(885-13*r,end,v),mix(1+18*s,s*(64+4*s)+rib*s*.7,v),
      v*(2.4*sin(4*t)+rib),web(t,v,18,true))
  })

  for(const side of [-1,1]){
    for(const pelvic of [false,true]){
      const rays=pelvic?6:13
      sheet(lod?rays*samples:3,detail(1,2,4,9),side>0,(t,v)=>{
        const u=pelvic?204-14*t:240+11*t
        const y=pelvic?-54-2*t:3-21*t
        const length=pelvic?90-43*t:152-90*t-13*t*t
        const down=pelvic?24+26*t:18+30*t-19*t*t
        const z=flank(u,y)-2+v*(pelvic?22:32)+8*sin(PI*v)
        const rib=cos(tau*rays*t)
        return point(u+v*length+.85*v*rib,y-v*down-5*v*sin(t*PI),
          side*(z+v*rib*.8),web(t,v,rays,!pelvic))
      })
    }
    // The gill cover casts a narrow deep crescent onto the shoulder.
    const fold=lod?[[-10,-.2,.95],[-4,2,.94],[-1,3,.78],[2,1,.08],[5,-.25,.53]]:
      [[-3,2,.73],[4,1,.08]]
    sheet(detail(5,11,20,42),fold.length-1,side<0,(t,v,j)=>{
      const [offset,bulge,tone]=fold[j]
      const u=230-54*(2*t-1)**2+offset*(.13+.87*sin(PI*t)),y=mix(-56,49,t)
      const c=paint(silver,slate,fade(.31,1,t))
      return point(u,y,side*(flank(u,y)+.26+bulge*sin(PI*t)),tint(c,tone))
    })
    if(lod){
      // The FAO key gives 127–156 lateral scales. Run 138 small
      // overlapping scallops along each side of the raised canal.
      sheet(detail(0,14,38,552),2,side>0,(t,v)=>{
        const scale=lod===3?.5+.5*cos(tau*138*t):.5
        const u=232+645*t,y=2+10*bell((t-.14)/.27)+(2+.45*scale)*(v-.5)
        return point(u,y,side*(flank(u,y)+.42+v*(1-v)*(1.1+.55*scale)),
          tint(v===.5?[.17,.181,.19]:v?[.179,.2,.205]:silver,.72+.54*scale))
      })
      if(lod===3){
        for(const row of [-1,1])for(let i=0;i<138;i++){
          sheet(4,1,row*side>0,(t,v)=>{
            const f=(i+t)/138
            const u=232+645*f
            const y=2+10*bell((f-.14)/.27)+row*(1+2.8*sin(PI*t)+v*.58)
            const z=flank(u,y)+.2+.17*sin(PI*t)+.12*v
            return point(u,y,side*z,tint(row>0?[.22,.244,.25]:[.32,.35,.36],
              .85+.15*sin(i*74)+.3*v))
          })
        }
      }
    }
    // The black gape narrows to a point below the rear of the iris. A
    // rounded pale mandibular rim sits proud of the dark lining.
    const seam=u=>{
      const t=saturate((u-9)/110)
      return -4-27*t+3*sin(PI*t)
    }
    const lips=lod?[
      [-11,-.4,silver],[-8,2.5,pearl],[-6,3.2,[.34,.30,.29]],
      [-4.5,1.6,ink],[4.6,1.6,ink],[5.9,2.8,[.21,.18,.18]],
      [7.5,2.1,[.4,.375,.35]],[10,-.3,bronze]
    ]:[[-4,2,ink],[4,2,ink]]
    sheet(detail(5,10,24,53),lips.length-1,side>0,(t,v,j)=>{
      const [height,out,c]=lips[j],u=13+106*t
      const y=seam(u)+height*(1-.85*t**2)*(.63+.37*fade(9,22,u))
      return point(u,y,side*(flank(u,y)+out*(1-.85*t*t)),c)
    })
    // Turn the lip around the projecting chin and tuck it into the snout.
    if(lod){
      sheet(detail(0,5,9,18),lips.length-1,side>0,(t,v,j)=>{
        const [height,out,c]=lips[j]
        const y=seam(13)+height*(.63+.37*fade(9,22,13))
        const z=t*(flank(13,y)+out)
        let low=1,high=13
        for(let k=0;k<11;k++){
          const u=(low+high)/2
          if(flank(u,y)>t*flank(13,y))high=u
          else low=u
        }
        const u=mix(max(.12,high-.82-.34*out),13,t**7)
        return point(u,y,side*z,c)
      })
    }
    if(lod>1){
      // Recurved canines keep their own jaw weights during breathing.
      for(const dir of [-1,1]){
        const first=p.length/3
        const n=detail(0,0,11,16),m=detail(0,0,4,8),rings=lod===3?3:1
        for(let i=-4;i<n;i++){
          const f=(i+(dir===1?.5:0))/n
          const front=i<0
          const across=(i+4)*4.45+(dir===1?3.65:1.55)
          const u=front?(dir===1?1+.033*across**2:7.55+.01*across**2):17+88*f
          const y=front?(dir===1?-8.65:-1):seam(u)-dir*5.55*(1-.85*f*f)
          const h=front?4.7+.6*cos(3*i):(5.6+1.9*cos(i*2.35))*(1-.77*f*f)
          const z=front?across:flank(u,y)+2.95*(1-.85*f*f)
          const lean=front?(dir>0?.76:-4.85*(1-z/24)):h*.47
          const begin=p.length/3
          for(let j=0;j<rings;j++)for(let k=0;k<m;k++){
            const t=j/rings,a=tau*k/m,r=(front?.76:1.1)*(1-.83*t)*(1-.5*f)
            const q=point(u+lean*(front?t:t*t)+r*cos(a),y+dir*t*h,side*z+r*sin(a),
              paint([.48,.394,.313],pearl,.24+.76*t))
            const next=begin+j*m+(k+1)%m
            if(j)quad(q-m,q,next,next-m,dir>0)
          }
          const tip=point(u+lean,y+dir*h,side*z,pearl)
          for(let k=0;k<m;k++)tri(tip,tip-m+(k+1)%m,tip-m+k,dir>0)
        }
        canines.push({first,end:p.length/3,lower:dir>0})
      }
    }

    // Concentric orbital rim, iris and domed pupil, fitted to the slope
    // of the skull. The iris is cooler on top and gold below.
    function disk(u,y,rx,ry,layers,n,center,eye=false){
      const start=p.length/3
      const depth=(a,b,rise)=>{
        const skin=flank(a,b)
        if(!eye)return side*(skin+rise)
        const tangent=flank(u,y)+.24*(a-u)-.45*(b-y)
        const r=Math.hypot((a-u)/rx,(b-y)/ry)
        return side*(mix(skin,tangent,fade(1.16,.68,r)) + rise)
      }
      for(let k=0;k<n;k++){
        const a=tau*k/n
        layers.forEach(([r,rise,colour],j)=>{
          const x=u-rx*r*cos(a),b=y+ry*r*sin(a)
          const iris=eye&&r>.59&&r<.98
          const c=iris?tint(paint(colour,[.164,.29,.316],fade(-.42,.8,sin(a))),
            .91+.19*sin(37*a)+.13*cos(17*a)):colour
          const q=point(x,b,depth(x,b,rise),c)
          const next=start+((k+1)%n)*layers.length+j
          if(j)quad(q-1,next-1,next,q,side<0)
        })
      }
      const tip=point(u,y,depth(u,y,center[0]),center[1])
      const end=start+layers.length-1
      for(let k=0;k<n;k++)tri(end+k*layers.length,end+((k+1)%n)*layers.length,tip,side<0)
    }
    const pupil=[.002,.005,.012],iris=[.647,.497,.239]
    const lens=lod?[
      [1.23,-.45,slate],[1.1,2.9,bronze],[1,3.8,ink],[.93,5,iris],
      [.7,7.1,[.293,.211,.126]],[.614,7.9,pearl],[.58,8.1,pupil],
      [.33,10.1,[.007,.016,.03]]
    ]:[[1.1,2.6,iris],[.59,8,pupil]]
    disk(103,17,22,21,lens,detail(7,14,30,72),[11,pupil],true)
    if(lod){
      disk(98,24,2.65,1.83,[[1,11.5,[.33,.52,.6]]],detail(0,6,10,20),[11.96,[.9,.96,1]])
      disk(60,19,4.9,2.92,[[1,.55,bronze],[.64,1.38,ink]],detail(0,7,12,24),[.77,ink])
      if(lod>1){
        disk(47,16,2.9,1.97,[[1,.48,bronze],[.68,1.52,ink]],lod===3?18:9,[.91,ink])
        disk(108,11,1.06,.85,[[1,10.78,[.18,.29,.4]]],lod===3?12:6,[10.93,silver])
      }
      if(lod===3){
        // Small pores of the mandibular and preopercular sensory canals.
        for(let j=0;j<13;j++){
          const u=j<8?28+13*j:131+22*sin((j-7)*.49)
          const y=j<8?seam(u)-13:-41+9*(j-8)
          disk(u,y,1.48,1.07,[[1,.28,silver],[.64,.65,slate]],8,[.37,ink])
        }
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  geometry.userData.canines=canines
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.46
  }))
  const root=new T.Group()
  root.name='European hake • Merluccius merluccius'
  root.userData.size=size
  mesh.name='Lysing'
  root.add(mesh)
  return root
}
