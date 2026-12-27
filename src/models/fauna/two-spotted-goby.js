// Male Pomatoschistus flavescens. The Jason Gregory photograph (see the
// species record) informs the copper sides, blue spots and two dark marks.
// Counts and papillae after P. J. Miller, Gobies of the British Isles, 14–15.
// Distances here are thousandths of total length, u running aft from the lips.
import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,PI,abs,sqrt,min,max,exp}=Math
const tau=PI*2
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>min(1,max(0,t))
const bell=t=>exp(-t*t)
const rgb=(a,b,t)=>a.map((v,i)=>mix(v,b[i],clamp(t)))
const shade=(a,t)=>a.map(v=>clamp(v*t))
const ink=[.008,.005,.007], gold=[.85,.47,.085], silver=[.66,.67,.49]
const copper=[.46,.125,.043], umber=[.11,.047,.018], aqua=[.074,.58,.91]

// Crown, ventral contour and breadth of a laterally compressed swimmer.
const outline=[
  [0,6,6,0],[3,12,-4,12],[13,18,-17,20],[43,32,-36,33],
  [78,51,-48,43],[111,59,-54,48],[165,62,-62,56],
  [217,67,-67,54],[286,74,-72,52],[347,76,-74,50],
  [438,69,-68,46],[527,59,-55,38],[621,47,-43,29],
  [703,36,-33,20],[756,32,-30,16],[798,34,-32,13],
  [826,37,-34,8],[837,32,-30,3]
]
function crossSection(u){
  let i=1
  while(i<outline.length-1&&u>outline[i][0])i++
  const a=outline[i-1],b=outline[i],p=outline[max(0,i-2)],q=outline[min(i+1,outline.length-1)]
  const h=b[0]-a[0],t=clamp((u-a[0])/h)
  function value(k){
    const m=(b[k]-p[k])/(b[0]-p[0]),n=(q[k]-a[k])/(q[0]-a[0])
    return mix(a[k],b[k],t*t*(3-2*t))+h*t*(1-t)*((1-t)*m-t*n)
  }
  return [value(1),value(2),value(3)]
}
const jaw=u=>6-29*u/96-4*sin(PI*u/96)
const cover=y=>215-41*((2*y+9)/97)**2
function width(u,y,[top,low,w]=crossSection(u)){
  const h=(2*y-top-low)/(top-low||1)
  const cheek=bell((u-158)/56)*bell((y+12)/42)
  const rim=bell((u-cover(y)+6)/10)*bell(y/47)
  return (w+3*cheek+3*rim)*sqrt(max(0,1-h*h))
}
function skin(u,y,h){
  const m=sin(.11*u+.17*y)*cos(.08*u-.22*y)+.65*cos(.29*u-.11*y)
  const saddle=cos(.044*u+.55*sin(.018*u)+.027*y)
  const flank=rgb(copper,umber,.37+h*.51+.18*m)
  let c=rgb(flank,silver,(-h-.19)*1.36)
  c=rgb(c,[.61,.37,.16],(saddle-.12)*.77*clamp(2*h-.68))
  const bars=bell((h-.12)/.42)*clamp((u-238)/70)
  c=shade(c,1+.13*m-.42*bars*(.5+.5*sin(.091*u+.038*y)))
  if(u<222){
    c=rgb(c,[.07,.16,.16],bell((u-163)/45)*bell((y+5)/29)*.72)
    c=rgb(c,ink,.67*bell((u-cover(y))/5)*bell(y/47))
    if(u<97)c=rgb(c,ink,.86*bell((y-jaw(u))/3))
  }
  return c
}

export function build(id,level='high'){
  const lod={low:0,medium:1,high:2,master:3}[level]??2
  const choose=(...a)=>a[lod]
  const size=.052, k=size/1000, points=[],colors=[],faces=[]
  function add(u,y,z,c){
    points.push((500-u)*k,y*k,z*k)
    colors.push(...c)
    return points.length/3-1
  }
  function tri(a,b,c,side=1){
    if(side<0)faces.push(a,c,b)
    else faces.push(a,b,c)
  }
  // Stack rings from front to back, or from the centre of an eye or
  // marking outwards. A single central vertex keeps the poles clean.
  function loft(n,count,centre,point,side=1,end=null){
    const start=add(...centre)
    for(let i=0;i<count;i++){
      const row=start+1+i*n
      for(let j=0;j<n;j++){
        const a=add(...point(i,j*tau/n)),b=row+(j+1)%n
        if(i===0)tri(start,a,b,side)
        else {
          tri(a-n,a,b,side)
          tri(a-n,b,b-n,side)
        }
      }
    }
    if(end){
      const pole=add(...end)
      for(let j=0;j<n;j++)tri(pole-n+j,pole,pole-n+(j+1)%n,side)
    }
  }
  function sheet(n,m,point,side=1){
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const d=add(...point(i/n,j/m))
      if(!i||!j)continue
      tri(d-m-2,d-1,d,side)
      tri(d-m-2,d,d-m-1,side)
    }
  }
  const count=choose(0,38,83,233)
  const rings=lod ? Array.from({length:count},(_,i)=>{
    const t=(i+1)/count
    return 837*(t-.117*sin(PI*t))
  }) : [7,33,77,112,169,219,290,373,484,607,701,759,797,826]
  const profile=rings.map(crossSection)
  loft(choose(8,16,32,76),rings.length,[0,6,0,ink],(i,a)=>{
    const u=rings[i],h=cos(a),r=profile[i]
    const y=mix(r[1],r[0],.5+.5*h)
    const z=Math.sign(sin(a))*width(u,y,r)
    return [u,y,z,skin(u,y,h)]
  },1,[841,1,0,umber])

  // Small curved patches follow the changing surface rather than painting
  // the spot onto the nearest body vertices. The caudal halo thins aft.
  function patch(side,u,y,w,h,n,bands,depth,paint){
    loft(n,bands.length,[u,y,side*(width(u,y)+depth),paint(0,0)],(i,a)=>{
      const r=bands[i],x=u-w*r*cos(a),v=y+h*r*sin(a)
      return [x,v,side*(width(x,v)+depth*(1-.28*r*r)),paint(r,a)]
    },side)
  }

  for(const side of [-1,1]){
    const bands=choose([1],[.76,.87,1],[.5,.8,.86,.97,1],[.22,.5,.77,.82,.87,.96,1])
    for(const tail of [false,true]){
      const u=tail?795:375
      patch(side,u,tail?1:4,tail?26:23,tail?24:19,choose(8,12,22,52),bands,choose(4,1.9,.97,.49),
        (r,a)=>r<.85?rgb(ink,[.029,.012,.016],.45*r+.15*sin(9*a)):
          !lod?ink:tail?rgb(umber,gold,.73+.44*cos(a-.68)):rgb(ink,copper,r===1?.72:.14))
    }
    if(lod){
      // Two irregular chains of iridescent chromatophores.
      for(let j=0;j<11;j++){
        const u=417+33*j+5*sin(4*j),y=3+4*cos(2.62*j)
        patch(side,u,y,9+2*cos(j),5+sin(4*j),choose(0,5,8,15),lod===3?[.56,.82,1]:[1],
          choose(0,2,1.22,.63),(r,a)=>rgb([.53,.94,1],aqua,r*.89+.15*cos(a)))
        if(lod>1 && j%3!==1)
          patch(side,u+16,y-14,4,2.9,choose(0,0,6,12),[1],.86,(r)=>shade(aqua,1-.58*r))
      }
    }

    // Lateral eyes with a convex clear lens, radial iris and raised socket.
    const iris=choose([.51,.74,1],[.45,.56,.62,.8,.94,1.1],
      [.36,.52,.57,.61,.65,.78,.92,.97,1.05,1.14],
      [.14,.31,.43,.5,.55,.57,.59,.63,.67,.72,.79,.86,.91,.95,.99,1.04,1.09,1.14])
    const pupil=[.002,.006,.011]
    loft(choose(6,14,28,64),iris.length,[101,24,side*66,pupil],(i,a)=>{
      const r=iris[i],u=101-36*r*cos(a),y=24+34*r*sin(a)
      const rays=.63+.18*sin(17*a+3*r)+.14*cos(31*a)+.14*sin(a*5)
      const edge=rgb(umber,gold,rays)
      const c=r<.58?pupil:r<.66?gold:r<.95?edge:r<1?ink:rgb(umber,copper,.41)
      const lid=width(u,y)+2
      const z=mix(max(lid,66-20*r*r-7*r*sin(a)),lid,clamp((r-.93)*5))
      return [u,y,side*z,c]
    },side)
    if(lod){
      loft(choose(0,5,9,18),1,[93,32,side*64.55,[1,1,1]],(i,a)=>{
        const u=93-3.9*cos(a),y=32+2.8*sin(a)
        return [u,y,side*(66.46-20*(((101-u)/36)**2+((y-24)/34)**2)-7*(y-24)/34),[.66,.85,.9]]
      },side)
      // Lip folds wrap around the snout and meet at the mandibular hinge.
      sheet(choose(0,10,17,40),choose(0,2,4,8),(s,t)=>{
        const u=.3+95.7*s*s,y=jaw(u)+(t-.5)*(7+7*sin(PI*s))*(1-.53*s)
        const c=abs(t-.5)<.16?ink:t<.5?[.63,.33,.17]:[.4,.13,.056]
        return [u,y,side*(width(u,y)+s**.5*(1.7+2.7*sin(t*tau)**2)),c]
      },-side)
      // Gill cover with a bevel tapering above and below the cheek.
      sheet(choose(0,9,19,43),choose(0,2,5,9),(s,t)=>{
        const y=-53+97*s,u=cover(y)-10+13*t
        const c=t>.76?ink:rgb([.081,.12,.08],[.82,.46,.15],.9*sin(PI*t))
        return [u,y,side*(width(u,y)+(1+2.7*sin(PI*t))*sin(PI*s)),c]
      },side)
      for(const [u,y,w] of [[34,21,4.7],[56,28,2.8]]){
        patch(side,u,y,w,w*.85,choose(0,6,10,18),[.51,.79,1],3,
          r=>r<.56?ink:r>.9?umber:copper)
      }
    }
    if(lod>=2){
      for(let j=0;j<16;j++){
        const a=.61+2.33*j/15
        const u=101+45*cos(a),v=24-41*sin(a)
        patch(side,u,v,1.8,1.42,lod===3?9:5,[1],1.53,r=>rgb(gold,umber,r))
      }
    }
    if(lod===3){
      // Thirty-seven staggered columns of overlapping ctenoid scale rims.
      for(let i=0;i<37;i++)for(let j=-5;j<=5;j++){
        const u=235+i*15.52+(j%2?7:0)
        const [top,low]=crossSection(u),h=(top-low)*.069
        const y=(top+low)*.5+j*h*1.13
        if(abs(y)<13&&u>397 || Math.hypot(u-375,y-4)<30 || Math.hypot(u-795,y)<34)continue
        const base=skin(u,y,(2*y-top-low)/(top-low))
        sheet(6,2,(s,t)=>{
          const a=2.55*(s-.5),r=.78+.22*t
          const x=u+11*r*cos(a),v=y+h*r*sin(a)
          const c=shade(base,[1,1.3,.62][2*t])
          return [x,v,side*(width(x,v)+.18+.42*sin(PI*t)),c]
        },side)
      }
    }
  }

  // Fluted fins with seven spines in D1, eleven rays in D2 and the anal,
  // and seventeen rays in each paired fan. The pale web between rays bows.
  function web(rays,low,point,side,banded=false){
    const n=choose(low,rays,3*rays,7*rays),m=choose(1,3,6,17)
    sheet(n,m,(s,t)=>{
      const rib=clamp(.5+.5*cos(tau*rays*s))**3
      let c=rgb([.22,.135,.081],[.5,.46,.32],.76*t+.15)
      if(banded){
        const red=bell((t-.39-.06*cos(4*s))/.11)+bell((t-.81)/.104)
        c=rgb(c,[.63,.059,.021],red)
        if(t===1)c=[.17,.38,.43]
      }
      const [u,y,z]=point(s,t,rib)
      return [u,y,z,shade(c,.75+.57*rib)]
    },side)
  }
  for(const [start,end,sign,height,sweep] of [[281,447,1,99,55],[474,685,1,73,68],[480,684,-1,51,61]]){
    const first=start===281
    web(first?6:10,first?4:5,(s,t,rib)=>{
      const root=mix(start,end,s),u=root+t*(sweep+17*sin(PI*s))
      const y=crossSection(root)[sign===1?0:1]
      const crown=first?(.78+.36*sin(PI*s)-.56*s*s):(.95+.06*sin(PI*s)-.51*s*s)
      return [u,y+sign*(-4+t*(height*crown-3*(1-rib))),t*(rib+1.7*sin(4*s))]
    },-sign,sign===1)
  }
  web(16,6,(s,t,rib)=>{
    const a=2*s-1
    return [mix(812,993+7*a*a-4*(1-rib),t),1+a*mix(34,89,t),t*(rib+2*sin(PI*t))]
  },1)
  for(const side of [-1,1]){
    web(16,4,(s,t,rib)=>{
      const u=221+12*s+t*(100+48*sin(PI*s)-14*s)
      const y=mix(17-51*s,-7-85*s,t)+2*t*rib
      return [u,y,side*(49-11*s*s+t*(46+28*sin(PI*s))+7*sin(PI*t)+1.8*rib)]
    },-side)
  }
  // A shallow cup formed by the joined pelvic fins, open underneath.
  web(10,4,(s,t,rib)=>{
    const a=2*s-1
    return [243+t*(131-50*a*a),-61-t*(27+8*a*a+rib),a*(14+26*t)]
  },1)

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const root=new T.Group()
  root.name='Two-spotted goby · male'
  root.userData.size=size
  const body=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.44}))
  body.name='Pomatoschistus flavescens'
  root.add(body)
  return root
}
