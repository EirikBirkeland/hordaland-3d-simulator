import * as T from '../../../vendor/three/three.module.js'

// Centrolabrus exoletus in breeding colour. Distances from the lips,
// upper and lower contours and half breadth in thousandths of length.
const shape=[
  [0,-2,-11,8],[7,4,-17,16],[21,8,-28,21],[51,23,-47,31],
  [91,53,-67,47],[140,89,-86,60],[201,118,-107,70],
  [280,140,-124,77],[370,149,-129,80],[465,142,-123,74],
  [554,124,-108,61],[650,93,-79,44],[736,61,-54,30],
  [790,52,-46,22],[823,53,-47,16],[844,49,-43,10],[856,26,-21,5]
]
const {PI,cos,sin,sqrt,abs,exp,round,min,max}=Math
const tau=2*PI
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>min(1,max(0,x))
const step=(a,b,v)=>{const x=clamp((v-a)/(b-a));return x*x*(3-2*x)}
const bell=x=>exp(-x*x)
const grain=(u,v)=>{const x=sin(2.197*u+73.27*v)*19317;return x-Math.floor(x)}
const gape=u=>-6-12*u/61-4*sin(PI*u/61)
const rim=y=>287-50*((y+12)/89)**2
const canal=u=>.53-.45*step(498,710,u)+.05*cos((u-385)*.015)
function section(u){
  let i=0
  while(i<shape.length-2 && shape[i+1][0]<u)i++
  const a=shape[max(0,i-1)],b=shape[i],c=shape[i+1],d=shape[min(i+2,shape.length-1)]
  const span=c[0]-b[0],t=clamp((u-b[0])/span)
  const along=k=>mix(b[k],c[k],t*t*(3-2*t))+t*(1-t)*span*
    ((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b[k])/(d[0]-b[0]))
  return [along(1),along(2),along(3)]
}
function breadth(u,y){
  const [hi,lo,w]=section(u),h=(2*y-hi-lo)/(hi-lo)
  return w*sqrt(max(0,1-h*h))*(1-.065*h)
}
const gold=0xd59439,rust=0xad4a29,bronze=0x704129,ink=0x321d24
const azure=0x3aafdc,glacier=0x87e2e7,indigo=0x1c4c78

export function build(id,level='high'){
  const lod=['low','medium','high','master'].indexOf(level)
  const choose=(a,b,c,d)=>[a,b,c,d][lod]
  const size=.143,scale=size/1000,position=[],colors=[],faces=[],swatches=new Map()
  const colour=c=>{
    if(typeof c!=='number')return c
    if(!swatches.has(c))swatches.set(c,new T.Color(c))
    return swatches.get(c)
  }
  const dye=(a,b,x)=>colour(a).clone().lerp(colour(b),clamp(x))
  function vertex(u,y,z,c){
    c=colour(c)
    position.push((500-u)*scale,y*scale,z*scale)
    colors.push(c.r,c.g,c.b)
    return position.length/3-1
  }
  function tri(a,b,c,flip=false){
    if(flip)faces.push(a,c,b)
    else faces.push(a,b,c)
  }
  // First direction runs along the fish or across a fan. Second follows
  // a section or a single ray. Closed contours share their seam vertices.
  function loft(n,m,sample,flip=false,loop=false){
    const stride=m+(loop?0:1)
    for(let i=0;i<=n;i++)for(let j=0;j<stride;j++){
      const k=sample(n?i/n:0,j/m,i,j)
      if(!i||(!loop&&j===m))continue
      const next=loop&&j===m-1?k+1-m:k+1
      tri(k-stride,k,next,flip)
      tri(k-stride,next,next-stride,flip)
    }
  }
  function disc(side,u,y,rx,ry,n,rings,sample){
    const centre=sample(u,y,0,0,0)
    const start=centre+1
    for(let j=0;j<n;j++)tri(centre,start+j,start+(j+1)%n,side<0)
    loft(rings.length-1,n,(_,s,i)=>{
      const a=tau*s,r=rings[i]
      return sample(u-rx*r*cos(a),y+ry*r*sin(a),r,a,i+1)
    },side<0,true)
  }

  // A darkened crescent at the trailing edge of each scale. Quarter-row
  // shifts and a changing pitch carry the pattern over the caudal stalk.
  const turns=choose(8,16,40,112),stations=choose(13,31,66,203)
  loft(stations,turns,(t,s)=>{
    const u=856*(t-.061*sin(tau*t))
    const [hi,lo,w]=section(u),h=cos(tau*s),y=mix(lo,hi,.5+.5*h)
    const side=sin(tau*s),row=7*h+.39*sin(.014*u)+.11*sin(.1*y)
    const tier=round(row),af=(u-272)/22+.5*tier-.93*(row-tier)**2
    const edge=bell((af-round(af))/.163)
    const flank=step(274,320,u)*step(855,817,u)*step(1,.77,abs(h))
    const salt=grain(round(af),tier+Math.sign(side)*17)
    const mottled=.5+.2*cos(.06*u+.078*y)+.17*sin(.031*u-.093*y)+.12*sin(.125*u-.134*y)
    let c=dye(gold,rust,step(-.29,.6,h)*(.47+.53*mottled))
    c.lerp(colour(0x544431),step(.21,1,h)*(.49+.51*mottled))
    c.lerp(colour(0xf5dda9),step(-.17,-.97,h))
    c.lerp(colour(0x62766c),.28*bell((h-canal(u))/.19)*flank)
    c.lerp(colour(ink),.47*bell((u-794-8*h)/21))
    if(u<295){
      c.lerp(colour(0xeb6f36),.52*bell((y-17)/58))
      c.lerp(colour(ink),.52*bell((u-rim(y))/5)*step(94,79,abs(y+12)))
      c.lerp(colour(0xf5b070),.73*step(42,3,u))
      if(u<61)c.lerp(colour(ink),.68*bell((y-gape(u))/4))
    }
    c.multiplyScalar(.94+.09*grain(u,h)+flank*(.19*(salt-.41)-.27*edge))
    const ridge=lod===3?flank*(.37-.94*edge):0
    return vertex(u,y,side*(w*(1-.065*h)+ridge),c)
  },false,true)
  const front=vertex(0,-6,0,ink),back=vertex(858,2,0,bronze)
  for(let j=0;j<turns;j++){
    const k=(j+1)%turns,base=stations*turns
    tri(front,j,k)
    tri(back,base+k,base+j)
  }

  for(const sign of [-1,1]){
    const skin=(u,y,d,c)=>vertex(u,y,sign*(breadth(u,y)+d),c)
    // Reddish copper iris with a green-gold internal ring, a dark limb,
    // a domed cornea and a small reflection on the upper front quadrant.
    const radii=choose([.5,.81,1.16],[.46,.53,.65,.9,1.04,1.23],
      [.28,.47,.51,.57,.69,.86,.96,1.05,1.13,1.26],
      [.15,.3,.42,.48,.5,.53,.55,.59,.64,.7,.79,.86,.92,.96,1,1.05,1.12,1.19,1.28])
    disc(sign,147,37,30,29,choose(6,12,22,46),radii,(u,y,r,a)=>{
      const c=r<.51?0x06121a:r<.6?0xf6d884:r<.96?
        dye(0xb44921,0xeab24f,.39+.23*sin(19*a)+.17*cos(13*a)+.2*sin(a)):
        r<1.05?0x352427:r<1.13?0x5c9590:bronze
      return skin(u,y,19-12*r*r,c)
    })
    if(lod>0){
      disc(sign,140,45,3.9,3,choose(0,6,9,14),[1],(u,y)=>skin(u,y,18.6,0xe2fffd))
      // Mouth seam and folded upper lip. Narrow bands of shadow at the
      // joins avoid painting the entire snout black in the small meshes.
      loft(choose(0,8,17,36),choose(0,4,6,12),(t,v)=>{
        const u=61*t,q=2*v-1
        const folds=q>0?.5+.5*cos(tau*(t*6+q*.18)):0
        const y=gape(u)+q*(5.9-3.7*t)
        const c=dye(ink,dye(0xc96e45,0xffbb88,.39+q*.23+folds*.36),step(.05,.4,abs(q)))
        return skin(u,y,(1-t*.93)*(1+3.9*sin(abs(q)*PI)+folds),c)
      },sign>0)
      loft(choose(0,15,27,58),choose(0,4,6,10),(t,v)=>{
        const y=mix(-101,77,t),u=rim(y)+mix(-15,5,v)
        const c=v>.74?ink:v>.36?dye(0xc17837,glacier,.68*bell((v-.58)/.15)):rust
        const taper=step(0,.13,t)*step(1,.85,t)
        return skin(u,y,-1+1.5*taper+4.9*sin(PI*t)*bell((v-.55)/.25),c)
      },sign<0)
    }
    if(lod>1){
      for(const [x,h] of [[70,14],[92,25]]){
        disc(sign,x,h,4,3.2,choose(0,0,7,13),[.54,.78,1.18],(u,y,r)=>
          skin(u,y,r<.6?1.6:2.7,r<.6?ink:r<1?gold:bronze))
      }
    }
    if(lod>0){
      // Discontinuous turquoise bands fan out across the operculum.
      const streaks=[[43,1,112,23],[69,-12,184,-7],[97,-33,250,-25],
        [146,-57,248,-55],[182,17,269,6],[180,46,245,63],[192,38,255,33]]
      for(const [x,y,end,h] of streaks){
        loft(choose(0,6,10,31),choose(0,2,2,4),(t,v)=>{
          const u=mix(x,end,t)
          const z=mix(y,h,t)+4.3*sin(6*t+.04*x)+2.1*sin(12*t+.2*y)
          const w=(1.15+3.75*sin(PI*t))*(1+.22*cos(.19*u))
          return skin(u,z+w*(2*v-1),1.5+.78*sin(PI*v),dye(indigo,glacier,.9*sin(PI*v)))
        },sign>0)
      }
    }
    // Each little pool of colour lies on its own scale. Skip a few
    // scales and break up the rows as they approach the narrow tail.
    if(lod>0)for(let j=-3;j<=4;j++)for(let i=1;i<=22;i++){
      const seed=grain(i+37*sign,j),u=292+(i-.5*(j%2))*22+4*seed
      if(seed<choose(1,.88,.46,.46)||u>739&&abs(j)>2)continue
      const [hi,lo]=section(u),y=mix(lo,hi,.51+.075*(j-.4*sin(.014*u)))+4.2*(seed-.5)
      const w=(3+4*grain(i,j))*(u>721?.74:1)
      disc(sign,u,y,1.22*w,.64*w,choose(0,4,6,10),lod===3?[.55,.86,1]:[1],
        (x,h,r)=>skin(x,h,1.9-.94*r,dye(glacier,indigo,.87*r*r)))
    }
    if(lod===3)for(let i=0;i<25;i++){
      const u=294+21*i,[a,b]=section(u),y=mix(b,a,.5+.5*canal(u))
      disc(sign,u,y,2.9,1.7,8,[.5,1],(x,h,r)=>skin(x,h,2.6,r<.7?0x45332b:0xefd390))
    }
  }

  // Corrugated membranes, with shallow scallops between the spines and
  // a continuous cool margin over the softer posterior rays.
  function fin(rays,rows,segments,place,flip,paired=false){
    loft(segments,rows,(s,v)=>{
      const rib=(.5+.5*cos(tau*rays*s))**3
      const tip=v*(1-(1-rib)*v*v*(paired?.024:.048))
      const relief=sin(PI*v)*sin(tau*rays*s)*1.3
      const c=dye(paired?0xad7335:0x99503e,paired?0xd9b678:0xe2894c,
        .14+.31*v+.22*sin(11*s+4*v)+.18*grain(rays*s,v))
      c.lerp(colour(paired?0xf2d493:0xf6b263),rib*(.56-.15*v))
      c.lerp(colour(azure),bell((v-.52-.055*sin(11*s))/.088)*(paired?.12:.63))
      c.lerp(colour(indigo),step(.68,.89,v)*(paired?.31:.79))
      c.lerp(colour(glacier),step(.89,.994,v)*(paired?.53:.93))
      return place(s,tip,v,relief,c)
    },flip)
  }
  for(const dorsal of [true,false]){
    const k=dorsal?1:-1
    // 19 anterior spines and 6 soft rays above, 5 and 7 below.
    fin(dorsal?24:11,choose(2,4,9,19),dorsal?choose(8,24,48,120):choose(4,11,22,55),
      (s,t,v,f,c)=>{
        const root=mix(dorsal?242:497,734,s)
        const [a,b]=section(root)
        const crest=step(dorsal?.67:.34,.92,s)
        const height=(dorsal?49:41)+11*sin(PI*s)+13*crest-24*step(.92,1,s)-24*step(.13,0,s)
        const u=root+t*(20+34*s+18*crest)+4*sin(PI*v)
        return vertex(u,(dorsal?a:b)+k*(height*t-4),f+1.4*sin(6*s)*t,c)
      },dorsal)
  }
  // The tail carries a broad arcuate charcoal band inside a clear blue
  // margin. Its rounded tips flare from a narrow, slightly raised stalk.
  fin(14,choose(3,6,10,25),choose(6,14,28,84),(s,t,v,f,c)=>{
    const h=2*s-1,u=mix(815+17*h*h,1000-18*h*h-15*h**6,t)
    const y=3+h*mix(45,114,t)+3*t*sin(PI*s)
    const band=bell((v-.708+.04*h*h)/.126)
    c.lerp(colour(0x282739),.89*band)
    c.lerp(colour(azure),.75*bell((v-.32-.039*cos(tau*s))/.066))
    return vertex(u,y,2.7*sin(PI*v)*h+f,c)
  },false)
  for(const sign of [-1,1]){
    fin(13,choose(1,3,6,14),choose(4,13,26,65),(s,t,v,f,c)=>{
      const u=307+19*s+t*(150-74*s**3+12*sin(PI*s))
      const y=-3-47*s+t*(32-76*s)+7*sin(PI*v)
      const z=73-4*s+63*t*(1-.32*s)+13*sin(PI*v)+f
      return vertex(u,y,sign*z,c)
    },sign>0,true)
    fin(5,choose(1,3,6,14),choose(2,5,10,25),(s,t,v,f,c)=>{
      const u=322+39*s+t*(94-17*s)
      const y=-114-6*s-t*(70-51*s*s)
      const z=26+t*(30-19*s)+f
      return vertex(u,y,sign*z,c)
    },sign<0,true)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.42})
  const root=new T.Group()
  root.name='Rock cook · Centrolabrus exoletus · breeding male'
  root.userData.size=size
  root.add(new T.Mesh(geometry,material))
  return root
}
